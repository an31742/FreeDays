// utils/api.js
// API 请求工具。对外保持 get / post / put / delete / login / wxLogin / checkLoginStatus /
// autoLogin / setToken / getToken / clearToken / triggerRelogin 接口不变，
// 并维持响应信封契约 { code, message, data?, error?, details?, timestamp }（code===200 成功，401 未授权），
// 保证 pages/index 的 get('/festivals') 无需改动。
//
// 相比旧版：
//   - 401 并发只触发一次重新登录（loginLock + 防抖），不 toast 轰炸
//   - checkLoginStatus() 解码 exp 判断是否真正过期，而非只看 token 是否存在
//   - 访问令牌临近过期且存在 refresh_token 时，请求前自动刷新
//   - 网络失败静默（本地优先场景，离线是常态），由调用方决定提示
const apiConfig = require('../config/api.js');

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64Decode(str) {
  let output = '';
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < str.length; i++) {
    const val = BASE64_CHARS.indexOf(str.charAt(i));
    if (val < 0) continue;
    buffer = (buffer << 6) | val;
    bits += 6;
    if (bits >= 8) {
      output += String.fromCharCode((buffer >> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return output;
}

// base64url 解码（不依赖 atob/escape，兼容小程序运行环境）
function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = base64Decode(padded);
    // 二进制串按 UTF-8 逐字节还原（payload 可能含中文昵称等）
    let out = '';
    let i = 0;
    while (i < binary.length) {
      const c1 = binary.charCodeAt(i);
      if (c1 < 0x80) {
        out += binary[i];
        i++;
      } else if (c1 >= 0xc0 && c1 < 0xe0) {
        out += binary[i] + binary[i + 1];
        i += 2;
      } else if (c1 >= 0xe0 && c1 < 0xf0) {
        out += binary[i] + binary[i + 1] + binary[i + 2];
        i += 3;
      } else if (c1 >= 0xf0 && c1 < 0xf8) {
        out += binary[i] + binary[i + 1] + binary[i + 2] + binary[i + 3];
        i += 4;
      } else {
        i++;
      }
    }
    return JSON.parse(decodeURIComponent(out));
  } catch (e) {
    return null;
  }
}

class ApiService {
  constructor() {
    this.baseURL = apiConfig.baseURL;
    this.timeout = apiConfig.timeout;
    this.debug = apiConfig.debug;
    this.token = wx.getStorageSync('access_token') || '';
    this._loginLock = null; // 并发 401 只触发一次 wx.login
    this._reloginTimer = null; // 401 重登防抖
  }

  /**
   * 设置访问令牌
   */
  setToken(token) {
    this.token = token;
    wx.setStorageSync('access_token', token);
  }

  /**
   * 获取访问令牌
   */
  getToken() {
    if (!this.token) {
      this.token = wx.getStorageSync('access_token') || '';
    }
    return this.token;
  }

  /**
   * 清除访问令牌
   */
  clearToken() {
    this.token = '';
    wx.removeStorageSync('access_token');
  }

  /**
   * 通用请求方法（async：调用方 await 或 .then 均可）
   */
  async request(options = {}) {
    const {
      url,
      method = 'GET',
      data = {},
      header = {},
      needAuth = true,
      silent = false,
      timeout,
      _skipAuthRefresh = false
    } = options;

    // 构建完整 URL 与请求头
    const fullUrl = url.startsWith('http') ? url : `${this.baseURL}${url}`;
    const requestHeader = {
      'Content-Type': 'application/json',
      ...header
    };

    // 鉴权：token 临近过期且存在 refresh_token 时，请求前自动刷新一次
    if (needAuth) {
      const token = this.getToken();
      if (token) {
        if (!_skipAuthRefresh && this.isTokenNearExpiry(token)) {
          const ok = await this.tryRefresh();
          requestHeader['Authorization'] = `Bearer ${ok ? this.getToken() : token}`;
        } else {
          requestHeader['Authorization'] = `Bearer ${token}`;
        }
      }
    }

    if (this.debug && !silent) {
      console.log('API Request:', { url: fullUrl, method, data, header: requestHeader });
    }

    return new Promise((resolve, reject) => {
      wx.request({
        url: fullUrl,
        method,
        data,
        header: requestHeader,
        timeout: timeout || this.timeout,
        success: (res) => this._handleResponse(res, { needAuth, silent, resolve, reject }),
        fail: (error) => {
          if (this.debug) {
            console.error('API Request Failed:', error);
          }
          // 本地优先场景网络失败是常态，静默 reject，由调用方决定提示
          reject(this._makeError('NETWORK_ERROR', 0, '网络连接失败，请检查网络设置', {
            errMsg: error && error.errMsg
          }));
        }
      });
    });
  }

  _handleResponse(res, { needAuth, silent, resolve, reject }) {
    if (this.debug && !silent) {
      console.log('API Response:', res);
    }
    const { statusCode, data: responseData } = res;

    // HTTP 401 = 登录失效：清 token + 防抖重登，不 toast 轰炸
    if (statusCode === 401) {
      if (needAuth) {
        this.clearToken();
        this.scheduleRelogin();
        reject(this._makeError('HTTP_ERROR', 401, '登录已过期，请重新登录', responseData));
      } else {
        // 未带 token 的请求（如登录本身）返回 401 → 正常错误提示
        reject(this._makeError('HTTP_ERROR', 401, this._httpMessage(401), responseData, !silent));
      }
      return;
    }

    if (statusCode >= 200 && statusCode < 300) {
      if (responseData && responseData.code === 200) {
        resolve(responseData);
      } else if (responseData && responseData.code === 401) {
        // 业务层 401 兜底（正常后端会映射为 HTTP 401，这里防御处理）
        if (needAuth) {
          this.clearToken();
          this.scheduleRelogin();
        }
        reject(this._makeError('BUSINESS_ERROR', 401, responseData.message || '登录已过期', responseData));
      } else {
        const code = responseData && responseData.code;
        reject(this._makeError(
          'BUSINESS_ERROR',
          typeof code === 'number' ? code : 400,
          (responseData && responseData.message) || '业务处理失败',
          responseData,
          !silent
        ));
      }
      return;
    }

    // 其他 HTTP 错误
    reject(this._makeError('HTTP_ERROR', statusCode, this._httpMessage(statusCode), responseData, !silent));
  }

  _makeError(type, code, message, data, toast) {
    const error = { type, code, message, data };
    if (toast) {
      wx.showToast({ title: message, icon: 'none', duration: 2000 });
    }
    return error;
  }

  _httpMessage(statusCode) {
    switch (statusCode) {
      case 400:
        return '请求参数错误';
      case 401:
        return '登录已过期，请重新登录';
      case 403:
        return '没有权限访问';
      case 404:
        return '请求的资源不存在';
      case 500:
        return '服务器内部错误';
      case 502:
      case 503:
      case 504:
        return '服务暂时不可用';
      default:
        return '请求失败';
    }
  }

  /**
   * 解码 JWT 载荷
   */
  decodeToken(token) {
    return decodeJwtPayload(token);
  }

  /**
   * token 是否临近过期（默认提前 5 分钟）
   */
  isTokenNearExpiry(token, marginSec) {
    const payload = this.decodeToken(token);
    if (!payload || !payload.exp) return false;
    const margin = marginSec || 300;
    return payload.exp * 1000 < Date.now() + margin * 1000;
  }

  /**
   * 检查登录状态：解码 exp 判断是否真正过期，而非只看 token 是否存在
   */
  checkLoginStatus() {
    const token = this.getToken();
    if (!token) return false;
    const payload = this.decodeToken(token);
    if (!payload) return false;
    if (payload.exp && payload.exp * 1000 <= Date.now()) {
      this.clearToken();
      return false;
    }
    return true;
  }

  /**
   * 用 refresh_token 换新 access_token
   */
  async tryRefresh() {
    const refreshToken = wx.getStorageSync('refresh_token');
    if (!refreshToken) return false;
    try {
      const res = await this.post(apiConfig.endpoints.refresh, { refresh_token: refreshToken }, { needAuth: false });
      if (res && res.code === 200 && res.data && res.data.access_token) {
        this.setToken(res.data.access_token);
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  /**
   * 防抖重登：多请求 401 收敛为一次
   */
  scheduleRelogin() {
    if (this._reloginTimer) clearTimeout(this._reloginTimer);
    this._reloginTimer = setTimeout(() => {
      this._reloginTimer = null;
      this.ensureLoggedIn().catch(() => {});
    }, 1000);
  }

  /**
   * 触发重新登录（兼容旧调用）
   */
  triggerRelogin() {
    this.scheduleRelogin();
  }

  /**
   * 并发 401 只触发一次 wx.login（loginLock）
   */
  ensureLoggedIn() {
    if (this._loginLock) return this._loginLock;
    this._loginLock = this.login()
      .then((data) => {
        // 重登成功后立即同步一次
        try {
          const sync = require('../services/sync.js');
          sync.syncNow().catch(() => {});
        } catch (e) {
          // services 未初始化时忽略
        }
        return data;
      })
      .catch((e) => {
        console.warn('重新登录失败:', (e && e.message) || e);
        throw e;
      })
      .finally(() => {
        this._loginLock = null;
      });
    return this._loginLock;
  }

  /**
   * GET 请求
   */
  get(url, params = {}, options = {}) {
    const queryString = this.buildQueryString(params);
    const fullUrl = queryString ? `${url}?${queryString}` : url;
    return this.request({ url: fullUrl, method: 'GET', ...options });
  }

  /**
   * POST 请求
   */
  post(url, data = {}, options = {}) {
    return this.request({ url, method: 'POST', data, ...options });
  }

  /**
   * PUT 请求
   */
  put(url, data = {}, options = {}) {
    return this.request({ url, method: 'PUT', data, ...options });
  }

  /**
   * DELETE 请求
   */
  delete(url, options = {}) {
    return this.request({ url, method: 'DELETE', ...options });
  }

  /**
   * 构建查询字符串
   */
  buildQueryString(params) {
    const query = Object.keys(params)
      .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
      .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
      .join('&');
    return query;
  }

  /**
   * 用户登录（保存 access_token / refresh_token / user_info）
   */
  async login() {
    const loginRes = await this.wxLogin();
    const response = await this.post(apiConfig.endpoints.login, { code: loginRes.code }, { needAuth: false });
    const data = response && response.data;
    if (data && data.access_token) {
      this.setToken(data.access_token);
      if (data.refresh_token) {
        wx.setStorageSync('refresh_token', data.refresh_token);
      }
      if (data.user) {
        wx.setStorageSync('user_info', data.user);
      }
      console.log('Login successful');
      return data;
    }
    throw new Error('登录失败：未获取到访问令牌');
  }

  /**
   * 微信登录
   */
  wxLogin() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: resolve,
        fail: reject
      });
    });
  }

  /**
   * 自动登录（如果 token 缺失或已过期）
   */
  async autoLogin() {
    if (this.checkLoginStatus()) return true;
    try {
      await this.login();
      return true;
    } catch (error) {
      console.warn('自动登录失败，进入离线模式:', (error && error.message) || error);
      return false;
    }
  }
}

// 创建全局实例
const apiService = new ApiService();

module.exports = apiService;
