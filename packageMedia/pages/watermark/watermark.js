const helper = require('../../utils/canvasHelper.js');
const secCheck = require('../../../utils/secCheck.js');

const MAX_COUNT = 9;
const POSITIONS = ['左上', '上中', '右上', '左中', '居中', '右中', '左下', '下中', '右下'];
const COLORS = ['#ffffff', '#000000', '#ff2d2d', '#ffd700', '#3b82f6'];

Page({
  data: {
    list: [],
    type: 0,
    text: '仅供使用',
    fontSize: '36',
    colorIndex: 0,
    colors: COLORS,
    opacity: 50,
    posIndex: 8,
    positions: POSITIONS,
    rotation: '-30',
    tile: false,
    wmPath: '',
    wmScale: '20',
    processing: false
  },

  chooseImages() {
    const rest = MAX_COUNT - this.data.list.length;
    if (rest <= 0) {
      wx.showToast({ title: '最多 ' + MAX_COUNT + ' 张', icon: 'none' });
      return;
    }
    helper
      .chooseImages(rest)
      .then((paths) =>
        secCheck.checkImages(paths).then(({ passed, riskyCount }) => {
          if (riskyCount) wx.showToast({ title: secCheck.RISKY_MESSAGE, icon: 'none' });
          if (!passed.length) return;
          const startIndex = this.data.list.length;
          const items = passed.map((p, i) => ({
            src: p,
            name: '图片 ' + (startIndex + i + 1),
            out: ''
          }));
          this.setData({ list: this.data.list.concat(items) });
        })
      )
      .catch((err) => {
        if (err && err.message === 'failed') secCheck.toastError(err);
      });
  },

  chooseWatermark() {
    helper
      .chooseImages(1)
      .then((paths) =>
        secCheck.checkImages(paths).then(({ passed, riskyCount }) => {
          if (riskyCount) wx.showToast({ title: secCheck.RISKY_MESSAGE, icon: 'none' });
          if (!passed.length) return;
          this.setData({ wmPath: passed[0] });
        })
      )
      .catch((err) => {
        if (err && err.message === 'failed') secCheck.toastError(err);
      });
  },

  onTypeTap(e) {
    this.setData({ type: Number(e.currentTarget.dataset.type) });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  onOpacity(e) {
    this.setData({ opacity: e.detail.value });
  },

  onPosTap(e) {
    this.setData({ posIndex: Number(e.currentTarget.dataset.idx) });
  },

  onColorTap(e) {
    this.setData({ colorIndex: Number(e.currentTarget.dataset.idx) });
  },

  onTileChange(e) {
    this.setData({ tile: e.detail.value });
  },

  remove(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const list = this.data.list.slice();
    list.splice(idx, 1);
    this.setData({ list });
  },

  preview(e) {
    const path = e.currentTarget.dataset.path;
    if (!path) return;
    wx.previewImage({ urls: [path] });
  },

  drawTextWatermark(ctx, w, h, alpha) {
    const text = (this.data.text || '').trim();
    if (!text) return;
    const fontSize = Math.max(12, parseInt(this.data.fontSize, 10) || 36);
    const color = COLORS[this.data.colorIndex] || '#ffffff';
    const angle = ((parseFloat(this.data.rotation) || 0) * Math.PI) / 180;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.font = fontSize + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (this.data.tile) {
      const stepX = Math.max(60, fontSize * 5);
      const stepY = Math.max(60, fontSize * 3);
      ctx.translate(w / 2, h / 2);
      ctx.rotate(angle);
      const diag = Math.max(w, h);
      for (let y = -diag; y < diag; y += stepY) {
        for (let x = -diag; x < diag; x += stepX) {
          ctx.fillText(text, x, y);
        }
      }
      ctx.restore();
      return;
    }

    const metrics = ctx.measureText(text);
    const textW = metrics.width;
    const textH = fontSize;
    const pad = Math.round(Math.min(w, h) * 0.04);
    const pos = this.data.posIndex;
    const col = pos % 3;
    const row = Math.floor(pos / 3);
    let cx;
    let cy;
    if (col === 0) cx = pad + textW / 2;
    else if (col === 1) cx = w / 2;
    else cx = w - pad - textW / 2;
    if (row === 0) cy = pad + textH / 2;
    else if (row === 1) cy = h / 2;
    else cy = h - pad - textH / 2;

    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  },

  drawImageWatermark(ctx, w, h, alpha, wmImg) {
    const scale = Math.max(1, Math.min(100, parseInt(this.data.wmScale, 10) || 20)) / 100;
    const wmW = Math.max(1, Math.round(w * scale));
    const wmH = Math.max(1, Math.round((wmW * wmImg.height) / wmImg.width));
    ctx.save();
    ctx.globalAlpha = alpha;
    if (this.data.tile) {
      const stepX = Math.max(20, Math.round(wmW * 1.3));
      const stepY = Math.max(20, Math.round(wmH * 1.3));
      for (let y = 0; y < h; y += stepY) {
        for (let x = 0; x < w; x += stepX) {
          ctx.drawImage(wmImg, x, y, wmW, wmH);
        }
      }
      ctx.restore();
      return;
    }
    const pad = Math.round(Math.min(w, h) * 0.04);
    const pos = this.data.posIndex;
    const col = pos % 3;
    const row = Math.floor(pos / 3);
    let x;
    let y;
    if (col === 0) x = pad;
    else if (col === 1) x = Math.round((w - wmW) / 2);
    else x = w - wmW - pad;
    if (row === 0) y = pad;
    else if (row === 1) y = Math.round((h - wmH) / 2);
    else y = h - wmH - pad;
    ctx.drawImage(wmImg, x, y, wmW, wmH);
    ctx.restore();
  },

  apply() {
    if (!this.data.list.length) {
      wx.showToast({ title: '请先选择图片', icon: 'none' });
      return;
    }
    if (this.data.processing) return;
    const isText = this.data.type === 0;
    if (isText && !(this.data.text || '').trim()) {
      wx.showToast({ title: '请输入水印文字', icon: 'none' });
      return;
    }
    if (!isText && !this.data.wmPath) {
      wx.showToast({ title: '请选择水印图片', icon: 'none' });
      return;
    }

    secCheck
      .checkText(isText ? this.data.text : '')
      .then(() => this.runApply(isText))
      .catch((err) => secCheck.toastError(err));
  },

  runApply(isText) {
    const total = this.data.list.length;
    const alpha = Math.max(0, Math.min(100, Number(this.data.opacity) || 0)) / 100;
    let index = 0;
    this.setData({ processing: true });
    wx.showLoading({ title: '处理中 0/' + total, mask: true });

    helper
      .getCanvas(this, '#mainCanvas')
      .then((canvas) =>
        (isText ? Promise.resolve(null) : helper.loadImage(canvas, this.data.wmPath)).then((wmImg) => {
          const step = () => {
            if (index >= total) {
              wx.hideLoading();
              this.setData({ processing: false });
              wx.showToast({ title: '处理完成', icon: 'success' });
              return Promise.resolve();
            }
            const item = this.data.list[index];
            return helper.loadImage(canvas, item.src).then((img) => {
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d');
              ctx.clearRect(0, 0, img.width, img.height);
              ctx.drawImage(img, 0, 0);
              if (isText) this.drawTextWatermark(ctx, img.width, img.height, alpha);
              else this.drawImageWatermark(ctx, img.width, img.height, alpha, wmImg);

              return helper
                .exportCanvas(this, canvas, img.width, img.height, 0.92)
                .then((path) => {
                  const key = 'list[' + index + ']';
                  this.setData({ [key + '.out']: path });
                })
                .catch(() => {})
                .then(() => {
                  index += 1;
                  wx.showLoading({ title: '处理中 ' + index + '/' + total, mask: true });
                  return step();
                });
            });
          };
          return step();
        })
      )
      .catch(() => {
        wx.hideLoading();
        this.setData({ processing: false });
        wx.showToast({ title: '处理失败', icon: 'none' });
      });
  },

  saveAll() {
    const paths = this.data.list.filter((i) => i.out).map((i) => i.out);
    if (!paths.length) {
      wx.showToast({ title: '请先添加水印', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '保存中 0/' + paths.length, mask: true });
    helper
      .saveBatch(paths, (done, total) => {
        wx.showLoading({ title: '保存中 ' + done + '/' + total, mask: true });
      })
      .then((count) => {
        wx.hideLoading();
        wx.showToast({ title: '已保存 ' + count + ' 张', icon: 'success' });
      })
      .catch((err) => {
        wx.hideLoading();
        if (err && err.message === 'no-auth') helper.promptAuth();
        else wx.showToast({ title: '保存失败', icon: 'none' });
      });
  },

  onUnload() {
    helper.releaseCanvas(this, '#mainCanvas');
  }
});
