// app.js
// 本地优先启动流程：
//   1. 先同步初始化本地存储（迁移旧数据 + 写入默认分类），不阻塞首屏渲染
//   2. 异步登录，绝不全屏 loading 遮罩
//   3. 登录成功后：状态存储置 online，立即后台同步（推脏数据 + 拉服务端变更）
//   4. 关键修复：移除旧的 wx.removeStorageSync('transactions')——那会在每次登录时清空本地数据！
const apiService = require('./utils/api.js');
const storage = require('./services/storage.js');
const sync = require('./services/sync.js');
const statusStore = require('./utils/status.js');
const track = require('./utils/track.js');
const cardRegistry = require('./config/cardRegistry.js');

App({
  onLaunch() {
    // 保留模板的日志行为
    try {
      const logs = wx.getStorageSync('logs') || [];
      logs.unshift(Date.now());
      wx.setStorageSync('logs', logs.slice(0, 50));
    } catch (e) {
      // ignore
    }

    // 本地优先：初始化本地存储（幂等，含旧数据迁移），不阻塞渲染
    storage.init();

    // 工具页进入/离开埋点（tool_open / tool_complete）
    this.setupToolTrace();

    // 异步登录 + 后台同步，绝不阻塞首屏
    this.autoLogin();
  },

  setupToolTrace() {
    this._toolId = '';
    this._toolAt = 0;
    if (typeof wx.onAppRoute !== 'function') return;
    const routeMap = {};
    cardRegistry.getAll().forEach((c) => {
      if (c.pageUrl) routeMap[c.pageUrl.charAt(0) === '/' ? c.pageUrl.slice(1) : c.pageUrl] = c.id;
    });
    wx.onAppRoute((res) => {
      const path = res && res.path ? res.path : '';
      const next = routeMap[path] || '';
      if (this._toolId && this._toolId !== next) {
        const duration = Date.now() - this._toolAt;
        if (duration >= 1000) track.track('tool_complete', { toolId: this._toolId, duration });
      }
      if (next && next !== this._toolId) {
        this._toolId = next;
        this._toolAt = Date.now();
        track.track('tool_open', { toolId: next });
      } else if (!next) {
        this._toolId = '';
      }
      track.setCurrentToolId(next);
    });
  },

  // 自动登录（异步，无遮罩）
  async autoLogin() {
    try {
      const success = await apiService.autoLogin();
      if (success) {
        this.setOnlineStatus(true);
        console.log('[app] 登录成功，开始后台同步');
        // 登录后立即同步：推本地 pending + 拉服务端变更
        sync.syncNow().catch(() => {});
      } else {
        this.setOnlineStatus(false);
        console.log('[app] 离线模式，本地数据仍可正常使用');
      }
    } catch (error) {
      console.warn('[app] autoLogin error:', error);
      this.setOnlineStatus(false);
    }
  },

  // 同步本地数据到服务器（兼容旧调用）
  async syncLocalDataToServer() {
    sync.syncNow().catch(() => {});
  },

  // 退出前台时清仓 pending 数据（不防抖）
  onHide() {
    sync.flush();
  },

  globalData: {
    userInfo: null,
    isOnline: false, // 兼容旧页面 isOnlineMode() 判断；Phase 5 后页面改用本地优先 + status 订阅
    apiService: null,
    adEnabled: false // 广告位总开关，默认关闭，后续由云控/配置接口开启
  },

  // 获取API服务实例
  getApiService() {
    if (!this.globalData.apiService) {
      this.globalData.apiService = apiService;
    }
    return this.globalData.apiService;
  },

  // 检查是否在线（兼容旧页面；Phase 5 后页面不再依赖此判断）
  isOnlineMode() {
    return apiService.checkLoginStatus() && !!this.globalData.isOnline;
  },

  // 设置在线状态：同步到 globalData（旧页面）与 statusStore（新页面订阅）
  setOnlineStatus(status) {
    this.globalData.isOnline = !!status;
    statusStore.setOnline(!!status);
  }
});
