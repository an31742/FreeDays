const qr = require('../../utils/qrcode.js');
const localStore = require('../../utils/localStore.js');
const track = require('../../utils/track.js');
const secCheck = require('../../utils/secCheck.js');

const HISTORY_KEY = 'tool_qrcode_history_v1';
const HISTORY_MAX = 20;

const FG_COLORS = ['#000000', '#1e3a8a', '#065f46', '#7c2d12'];
const BG_COLORS = ['#ffffff', '#f8fafc', '#fef3c7'];
const ECL_LIST = ['L（7%）', 'M（15%）', 'Q（25%）', 'H（30%）'];
const ECL_VALUES = ['L', 'M', 'Q', 'H'];

function pad2(n) {
  return n < 10 ? '0' + n : '' + n;
}

function timeLabel(ts) {
  const d = new Date(ts);
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

function wifiEscape(str) {
  return String(str || '').replace(/([\\;,:"])/g, '\\$1');
}

function ensureAlbumAuth() {
  return new Promise((resolve) => {
    wx.getSetting({
      success: (res) => {
        const state = res.authSetting['scope.writePhotosAlbum'];
        if (state === true) return resolve(true);
        if (state === false) return resolve(false);
        wx.authorize({
          scope: 'scope.writePhotosAlbum',
          success: () => resolve(true),
          fail: () => resolve(false)
        });
      },
      fail: () => resolve(false)
    });
  });
}

function saveToAlbum(filePath) {
  return ensureAlbumAuth().then((ok) => {
    if (!ok) return Promise.reject(new Error('no-auth'));
    return new Promise((resolve, reject) => {
      wx.saveImageToPhotosAlbum({ filePath, success: () => resolve(true), fail: reject });
    });
  });
}

Page({
  data: {
    tab: 0,
    typeIndex: 0,
    typeList: ['网址', '纯文本', 'WiFi', '电话', '短信', '名片'],
    url: '',
    text: '',
    wifiSsid: '',
    wifiPass: '',
    wifiEncIndex: 0,
    wifiEncList: ['WPA/WPA2', 'WEP', '无密码'],
    phone: '',
    smsPhone: '',
    smsBody: '',
    vName: '',
    vPhone: '',
    vEmail: '',
    vCompany: '',
    vAddress: '',
    eclIndex: 1,
    eclList: ECL_LIST,
    fgIndex: 0,
    bgIndex: 0,
    margin: '4',
    logoPath: '',
    resultPath: '',
    resultInfo: '',
    generating: false,
    scanResult: null,
    history: [],
    showHistory: false
  },

  onLoad() {
    this.loadHistory();
  },

  onTab(e) {
    this.setData({ tab: Number(e.currentTarget.dataset.tab) });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  onTypeChange(e) {
    this.setData({ typeIndex: Number(e.detail.value), resultPath: '' });
  },

  onEclChange(e) {
    this.setData({ eclIndex: Number(e.detail.value) });
  },

  onWifiEncChange(e) {
    this.setData({ wifiEncIndex: Number(e.detail.value) });
  },

  onColorTap(e) {
    const field = e.currentTarget.dataset.field;
    const index = Number(e.currentTarget.dataset.index);
    this.setData({ [field]: index });
  },

  chooseLogo() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      success: (res) => {
        this.setData({ logoPath: res.tempFiles[0].tempFilePath });
      }
    });
  },

  clearLogo() {
    this.setData({ logoPath: '' });
  },

  buildContent() {
    const t = this.data.typeIndex;
    if (t === 0) {
      let url = (this.data.url || '').trim();
      if (!url) return '';
      if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(url)) url = 'https://' + url;
      return url;
    }
    if (t === 1) return (this.data.text || '').trim();
    if (t === 2) {
      const ssid = (this.data.wifiSsid || '').trim();
      if (!ssid) return '';
      const enc = ['WPA', 'WEP', 'nopass'][this.data.wifiEncIndex];
      const pass = enc === 'nopass' ? '' : wifiEscape(this.data.wifiPass);
      return 'WIFI:T:' + enc + ';S:' + wifiEscape(ssid) + ';P:' + pass + ';;';
    }
    if (t === 3) {
      const phone = (this.data.phone || '').trim();
      return phone ? 'tel:' + phone : '';
    }
    if (t === 4) {
      const phone = (this.data.smsPhone || '').trim();
      if (!phone) return '';
      const body = (this.data.smsBody || '').trim();
      return 'sms:' + phone + (body ? '?body=' + encodeURIComponent(body) : '');
    }
    const name = (this.data.vName || '').trim();
    if (!name) return '';
    const lines = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + name, 'FN:' + name];
    if (this.data.vPhone) lines.push('TEL:' + this.data.vPhone.trim());
    if (this.data.vEmail) lines.push('EMAIL:' + this.data.vEmail.trim());
    if (this.data.vCompany) lines.push('ORG:' + this.data.vCompany.trim());
    if (this.data.vAddress) lines.push('ADR:;;' + this.data.vAddress.trim());
    lines.push('END:VCARD');
    return lines.join('\n');
  },

  generate() {
    if (this.data.generating) return;
    const content = this.buildContent();
    if (!content) {
      wx.showToast({ title: '请填写内容', icon: 'none' });
      return;
    }
    secCheck
      .checkText(content)
      .then(() => this.renderQr(content))
      .catch((err) => secCheck.toastError(err));
  },

  renderQr(content) {
    const ecl = ECL_VALUES[this.data.eclIndex];
    let encoded;
    try {
      encoded = qr.encode(content, ecl);
    } catch (err) {
      wx.showToast({ title: '内容过长，请精简', icon: 'none' });
      return;
    }

    this.setData({ generating: true });
    wx.showLoading({ title: '生成中', mask: true });

    const margin = Math.max(0, Math.min(20, parseInt(this.data.margin, 10) || 0));
    const total = encoded.size + margin * 2;
    const cell = Math.max(2, Math.floor(560 / total));
    const canvasSize = total * cell;
    const fg = FG_COLORS[this.data.fgIndex];
    const bg = BG_COLORS[this.data.bgIndex];
    const logoPath = this.data.logoPath;

    this.getCanvas()
      .then((canvas) => {
        canvas.width = canvasSize;
        canvas.height = canvasSize;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, canvasSize, canvasSize);
        ctx.fillStyle = fg;
        for (let y = 0; y < encoded.size; y++) {
          for (let x = 0; x < encoded.size; x++) {
            if (encoded.modules[y][x]) {
              ctx.fillRect((x + margin) * cell, (y + margin) * cell, cell, cell);
            }
          }
        }
        if (!logoPath) return { canvas, ctx };
        return new Promise((resolve) => {
          const img = canvas.createImage();
          img.onload = () => {
            const logoSize = Math.floor(canvasSize * 0.22);
            const box = Math.floor(logoSize * 1.22);
            const left = Math.floor((canvasSize - box) / 2);
            ctx.fillStyle = bg;
            ctx.fillRect(left, left, box, box);
            ctx.drawImage(img, left + Math.floor((box - logoSize) / 2), left + Math.floor((box - logoSize) / 2), logoSize, logoSize);
            resolve({ canvas, ctx });
          };
          img.onerror = () => resolve({ canvas, ctx });
          img.src = logoPath;
        });
      })
      .then(({ canvas }) => this.exportCanvas(canvas, canvasSize))
      .then((path) => {
        wx.hideLoading();
        this.setData({
          resultPath: path,
          resultInfo: '版本 V' + encoded.version + ' · 纠错 ' + encoded.ecl + ' · ' + encoded.size + '×' + encoded.size + ' 模块',
          generating: false
        });
      })
      .catch(() => {
        wx.hideLoading();
        this.setData({ generating: false });
        wx.showToast({ title: '生成失败', icon: 'none' });
      });
  },

  getCanvas() {
    return new Promise((resolve, reject) => {
      wx.createSelectorQuery()
        .select('#qrCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res || !res[0] || !res[0].node) return reject(new Error('canvas not found'));
          resolve(res[0].node);
        });
    });
  },

  exportCanvas(canvas, size) {
    return new Promise((resolve, reject) => {
      wx.canvasToTempFilePath({
        canvas,
        x: 0,
        y: 0,
        width: size,
        height: size,
        destWidth: size,
        destHeight: size,
        fileType: 'png',
        success: (res) => resolve(res.tempFilePath),
        fail: reject
      });
    });
  },

  previewResult() {
    if (!this.data.resultPath) return;
    wx.previewImage({ urls: [this.data.resultPath] });
  },

  saveImage() {
    if (!this.data.resultPath) {
      wx.showToast({ title: '请先生成二维码', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '保存中', mask: true });
    const persist = new Promise((resolve) => {
      wx.saveFile({
        tempFilePath: this.data.resultPath,
        success: (res) => resolve(res.savedFilePath),
        fail: () => resolve(this.data.resultPath)
      });
    });
    persist
      .then((path) => saveToAlbum(path))
      .then(() => {
        wx.hideLoading();
        track.track('tool_save', { toolId: 'qrcode' });
        wx.showToast({ title: '已保存到相册', icon: 'success' });
      })
      .catch((err) => {
        wx.hideLoading();
        if (err && err.message === 'no-auth') {
          wx.showModal({
            title: '需要相册权限',
            content: '请在设置中开启「保存到相册」后重试',
            confirmText: '去设置',
            success: (r) => {
              if (r.confirm) wx.openSetting({});
            }
          });
        } else {
          wx.showToast({ title: '保存失败', icon: 'none' });
        }
      });
  },

  startScan(e) {
    const fromCamera = e.currentTarget.dataset.camera === '1';
    wx.scanCode({
      onlyFromCamera: fromCamera,
      scanType: ['qrCode', 'barCode'],
      success: (res) => {
        const content = res.result || '';
        if (!content) return;
        const parsed = this.parseContent(content);
        this.setData({ scanResult: parsed });
        this.addHistory(parsed);
      },
      fail: () => {}
    });
  },

  parseContent(content) {
    const text = String(content || '').trim();
    if (/^https?:\/\//i.test(text)) {
      return { type: 'url', title: '网址', content: text };
    }
    if (/^tel:/i.test(text)) {
      return { type: 'tel', title: '电话', content: text, phone: text.replace(/^tel:/i, '') };
    }
    if (/^smsto?:/i.test(text)) {
      const body = text.split('?body=')[1] || '';
      const phone = text.replace(/^smsto?:/i, '').split('?')[0];
      let bodyText = body;
      try {
        bodyText = decodeURIComponent(body);
      } catch (e) {}
      return { type: 'sms', title: '短信', content: text, phone, body: bodyText };
    }
    if (/^wifi:/i.test(text)) {
      const get = (key) => {
        const m = text.match(new RegExp('(?:^|;)' + key + ':((?:\\\\.|[^;\\\\])*)', 'i'));
        if (!m) return '';
        return m[1].replace(/\\(.)/g, '$1');
      };
      return { type: 'wifi', title: 'WiFi', content: text, ssid: get('S'), password: get('P'), enc: get('T') || 'WPA' };
    }
    if (/^begin:vcard/i.test(text)) {
      const pick = (key) => {
        const m = text.match(new RegExp('^' + key + '[^:]*:(.*)$', 'im'));
        return m ? m[1].trim() : '';
      };
      return {
        type: 'vcard',
        title: '名片',
        content: text,
        name: pick('FN') || pick('N'),
        phone: pick('TEL'),
        email: pick('EMAIL'),
        company: pick('ORG')
      };
    }
    return { type: 'text', title: '文本', content: text };
  },

  copyContent() {
    const r = this.data.scanResult;
    if (!r) return;
    let value = r.content;
    if (r.type === 'wifi') value = r.password || '';
    wx.setClipboardData({
      data: value,
      success: () => wx.showToast({ title: '已复制', icon: 'success' })
    });
  },

  callPhone() {
    const r = this.data.scanResult;
    if (!r || !r.phone) return;
    wx.makePhoneCall({ phoneNumber: r.phone });
  },

  sendSms() {
    const r = this.data.scanResult;
    if (!r || !r.phone) return;
    wx.showModal({
      title: '发送短信',
      content: '将复制短信内容与号码，请在短信 App 中粘贴发送',
      confirmText: '复制',
      success: (res) => {
        if (!res.confirm) return;
        const data = r.phone + (r.body ? '\n' + r.body : '');
        wx.setClipboardData({
          data,
          success: () => wx.showToast({ title: '已复制', icon: 'success' })
        });
      }
    });
  },

  addHistory(parsed) {
    const list = localStore.get(HISTORY_KEY, []) || [];
    list.unshift({
      id: Date.now(),
      type: parsed.type,
      title: parsed.title,
      content: parsed.content,
      timeLabel: timeLabel(Date.now())
    });
    localStore.set(HISTORY_KEY, list.slice(0, HISTORY_MAX));
    this.loadHistory();
  },

  loadHistory() {
    const list = localStore.get(HISTORY_KEY, []) || [];
    this.setData({ history: list });
  },

  toggleHistory() {
    this.setData({ showHistory: !this.data.showHistory });
  },

  onHistoryTap(e) {
    const id = Number(e.currentTarget.dataset.id);
    const item = this.data.history.filter((h) => h.id === id)[0];
    if (!item) return;
    this.setData({ scanResult: this.parseContent(item.content) });
  },

  clearHistory() {
    wx.showModal({
      title: '确认清空',
      content: '确定清空所有识别记录吗？',
      success: (res) => {
        if (!res.confirm) return;
        localStore.set(HISTORY_KEY, []);
        this.loadHistory();
      }
    });
  }
});
