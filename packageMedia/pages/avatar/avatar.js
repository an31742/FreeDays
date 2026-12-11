const helper = require('../../utils/canvasHelper.js');
const painter = require('../../utils/avatarPainter.js');

const PREVIEW_MAX = 276;
const EXPORT_SIZE = 1024;
const HISTORY_MAX = 30;

function snapshot(data) {
  return {
    hair: data.hair,
    eyes: data.eyes,
    mouth: data.mouth,
    acc: data.acc,
    shape: data.shape,
    bg: data.bg,
    outfit: data.outfit
  };
}

Page({
  data: {
    groups: painter.OPTION_GROUPS,
    activeGroup: 0,
    activeValue: 0,
    options: painter.OPTION_GROUPS[0].options,
    hair: 0,
    eyes: 0,
    mouth: 0,
    acc: 0,
    shape: 0,
    bg: 1,
    outfit: 0,
    shapeList: painter.SHAPES,
    bgColors: painter.BG_COLORS,
    previewSize: 240,
    canUndo: false,
    canRedo: false,
    saving: false
  },

  onLoad() {
    this.canvas = null;
    this.ctx = null;
    this.dpr = 2;
    this.history = [snapshot(this.data)];
    this.historyIndex = 0;

    let size = 240;
    try {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      size = Math.min(PREVIEW_MAX, Math.round(info.windowWidth * 0.64));
    } catch (e) {}
    this.setData({ previewSize: size });
  },

  onReady() {
    helper
      .getCanvas(this, '#avatarCanvas')
      .then((canvas) => {
        let dpr = 2;
        try {
          const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
          dpr = info.pixelRatio || 2;
        } catch (e) {}
        const size = this.data.previewSize;
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.dpr = dpr;
        this.draw();
      })
      .catch(() => {});
  },

  config() {
    const d = this.data;
    return {
      hair: d.hair,
      eyes: d.eyes,
      mouth: d.mouth,
      acc: d.acc,
      shape: d.shape,
      bg: d.bg,
      outfit: d.outfit
    };
  },

  draw() {
    if (!this.ctx) return;
    const size = this.data.previewSize;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    painter.drawAvatar(this.ctx, size, this.config());
  },

  apply(next) {
    const merged = Object.assign({}, this.data, next);
    const key = painter.OPTION_GROUPS[merged.activeGroup].key;
    const patch = Object.assign({ activeValue: merged[key] }, next);
    this.setData(patch, () => {
      this.draw();
      this.pushHistory();
    });
  },

  pushHistory() {
    const stack = (this.history || []).slice(0, this.historyIndex + 1);
    stack.push(snapshot(this.data));
    while (stack.length > HISTORY_MAX) stack.shift();
    this.history = stack;
    this.historyIndex = stack.length - 1;
    this.syncHistoryState();
  },

  syncHistoryState() {
    this.setData({
      canUndo: this.historyIndex > 0,
      canRedo: this.historyIndex < this.history.length - 1
    });
  },

  onGroupTap(e) {
    const index = Number(e.currentTarget.dataset.index);
    const group = painter.OPTION_GROUPS[index];
    if (!group) return;
    this.setData({
      activeGroup: index,
      options: group.options,
      activeValue: this.data[group.key]
    });
  },

  onOptionTap(e) {
    const index = Number(e.currentTarget.dataset.index);
    const group = painter.OPTION_GROUPS[this.data.activeGroup];
    if (!group) return;
    const patch = {};
    patch[group.key] = index;
    this.apply(patch);
  },

  onShapeTap(e) {
    this.apply({ shape: Number(e.currentTarget.dataset.index) });
  },

  onBgTap(e) {
    this.apply({ bg: Number(e.currentTarget.dataset.index) });
  },

  randomize() {
    this.apply(painter.randomConfig());
  },

  undo() {
    if (this.historyIndex <= 0) return;
    this.historyIndex -= 1;
    const snap = this.history[this.historyIndex];
    this.setData(Object.assign({}, snap), () => {
      this.draw();
      this.syncActiveValue();
      this.syncHistoryState();
    });
  },

  redo() {
    if (this.historyIndex >= this.history.length - 1) return;
    this.historyIndex += 1;
    const snap = this.history[this.historyIndex];
    this.setData(Object.assign({}, snap), () => {
      this.draw();
      this.syncActiveValue();
      this.syncHistoryState();
    });
  },

  syncActiveValue() {
    const key = painter.OPTION_GROUPS[this.data.activeGroup].key;
    this.setData({ activeValue: this.data[key] });
  },

  save() {
    if (this.data.saving) return;
    this.setData({ saving: true });
    wx.showLoading({ title: '导出中', mask: true });

    helper
      .getCanvas(this, '#exportCanvas')
      .then((canvas) => {
        canvas.width = EXPORT_SIZE;
        canvas.height = EXPORT_SIZE;
        const ctx = canvas.getContext('2d');
        painter.drawAvatar(ctx, EXPORT_SIZE, this.config());
        return new Promise((resolve, reject) => {
          wx.canvasToTempFilePath({
            canvas,
            x: 0,
            y: 0,
            width: EXPORT_SIZE,
            height: EXPORT_SIZE,
            destWidth: EXPORT_SIZE,
            destHeight: EXPORT_SIZE,
            fileType: 'png',
            quality: 1,
            success: (res) => resolve(res.tempFilePath),
            fail: reject
          });
        });
      })
      .then((path) => helper.persistFile(path))
      .then((path) => helper.saveToAlbum(path))
      .then(() => {
        wx.hideLoading();
        this.setData({ saving: false });
        wx.showToast({ title: '已保存到相册', icon: 'success' });
      })
      .catch((err) => {
        wx.hideLoading();
        this.setData({ saving: false });
        if (err && err.message === 'no-auth') helper.promptAuth();
        else wx.showToast({ title: '保存失败，请重试', icon: 'none' });
      });
  },

  onShareAppMessage() {
    return {
      title: '随手拼一个卡通头像',
      path: '/packageMedia/pages/avatar/avatar'
    };
  },

  onUnload() {
    helper.releaseCanvas(this, '#avatarCanvas');
    helper.releaseCanvas(this, '#exportCanvas');
    this.canvas = null;
    this.ctx = null;
  }
});
