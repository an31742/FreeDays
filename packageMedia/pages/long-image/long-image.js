const helper = require('../../utils/canvasHelper.js');
const secCheck = require('../../../utils/secCheck.js');

const MAX_COUNT = 20;
const MAX_SIDE = 8000;
const BASE_SIDE = 1080;

Page({
  data: {
    list: [],
    direction: 0,
    directionList: ['纵向拼接', '横向拼接'],
    gap: '8',
    bgColor: '#ffffff',
    colors: ['#ffffff', '#000000', '#f1f5f9', '#fde68a', '#bfdbfe'],
    resultPath: '',
    generating: false,
    dragIndex: -1,
    rowH: 0,
    pageStyle: ''
  },

  onLoad() {
    const rowH = Math.round((120 / 750) * helper.getWindowWidth());
    this.setData({ rowH });
  },

  choose() {
    const rest = MAX_COUNT - this.data.list.length;
    if (rest <= 0) {
      wx.showToast({ title: '最多 ' + MAX_COUNT + ' 张', icon: 'none' });
      return;
    }
    helper
      .chooseImages(Math.min(rest, 9))
      .then((paths) =>
        secCheck.checkImages(paths).then(({ passed, riskyCount }) => {
          if (riskyCount) wx.showToast({ title: secCheck.RISKY_MESSAGE, icon: 'none' });
          if (!passed.length) return;
          const list = this.data.list.concat(passed.map((p) => ({ path: p })));
          this.setData({ list, resultPath: '' });
        })
      )
      .catch((err) => {
        if (err && err.message === 'failed') secCheck.toastError(err);
      });
  },

  onDirectionChange(e) {
    this.setData({ direction: Number(e.detail.value), resultPath: '' });
  },

  onInput(e) {
    this.setData({ gap: e.detail.value });
  },

  onColorTap(e) {
    this.setData({ bgColor: e.currentTarget.dataset.color, resultPath: '' });
  },

  removeItem(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const list = this.data.list.slice();
    list.splice(idx, 1);
    this.setData({ list, resultPath: '' });
  },

  onLongPress(e) {
    this.setData({ dragIndex: Number(e.currentTarget.dataset.idx), pageStyle: 'overflow:hidden;' });
    wx.vibrateShort({ type: 'light' });
    this.createSelectorQuery()
      .select('#orderList')
      .boundingClientRect((rect) => {
        if (rect) this.listTop = rect.top;
      })
      .exec();
  },

  onTouchMove(e) {
    const from = this.data.dragIndex;
    if (from < 0 || !this.listTop) return;
    const rowH = this.data.rowH || 60;
    const y = e.touches[0].clientY;
    let to = Math.floor((y - this.listTop) / rowH);
    to = Math.max(0, Math.min(this.data.list.length - 1, to));
    if (to === from) return;
    const list = this.data.list.slice();
    const moved = list.splice(from, 1)[0];
    list.splice(to, 0, moved);
    this.setData({ list, dragIndex: to });
  },

  onTouchEnd() {
    if (this.data.dragIndex >= 0) this.setData({ dragIndex: -1, resultPath: '', pageStyle: '' });
  },

  render() {
    if (this.data.list.length < 1) {
      wx.showToast({ title: '请先选择图片', icon: 'none' });
      return;
    }
    if (this.data.generating) return;
    this.setData({ generating: true });
    wx.showLoading({ title: '拼接中', mask: true });

    const vertical = this.data.direction === 0;
    const gap = Math.max(0, parseInt(this.data.gap, 10) || 0);
    const bgColor = this.data.bgColor;
    const list = this.data.list.slice();

    helper
      .getCanvas(this, '#mainCanvas')
      .then((canvas) =>
        Promise.all(list.map((item) => helper.loadImage(canvas, item.path))).then((imgs) => ({ canvas, imgs }))
      )
      .then(({ canvas, imgs }) => {
        let canvasW;
        let canvasH;
        let scale = 1;
        const sizes = imgs.map((img) => ({ w: img.width, h: img.height }));

        if (vertical) {
          const maxW = sizes.reduce((m, s) => Math.max(m, s.w), 0);
          canvasW = Math.min(maxW, BASE_SIDE);
          scale = canvasW / maxW;
          const heights = sizes.map((s) => Math.round(s.h * scale));
          canvasH = heights.reduce((a, b) => a + b, 0) + gap * (sizes.length - 1);
          if (canvasH > MAX_SIDE) {
            const k = MAX_SIDE / canvasH;
            canvasW = Math.round(canvasW * k);
            canvasH = MAX_SIDE;
            scale *= k;
          }
        } else {
          const maxH = sizes.reduce((m, s) => Math.max(m, s.h), 0);
          canvasH = Math.min(maxH, BASE_SIDE);
          scale = canvasH / maxH;
          const widths = sizes.map((s) => Math.round(s.w * scale));
          canvasW = widths.reduce((a, b) => a + b, 0) + gap * (sizes.length - 1);
          if (canvasW > MAX_SIDE) {
            const k = MAX_SIDE / canvasW;
            canvasH = Math.round(canvasH * k);
            canvasW = MAX_SIDE;
            scale *= k;
          }
        }

        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvasW, canvasH);

        let offset = 0;
        imgs.forEach((img) => {
          const dw = Math.round(img.width * scale);
          const dh = Math.round(img.height * scale);
          if (vertical) {
            ctx.drawImage(img, 0, offset, dw, dh);
            offset += dh + gap;
          } else {
            ctx.drawImage(img, offset, 0, dw, dh);
            offset += dw + gap;
          }
        });

        return helper.exportCanvas(this, canvas, canvasW, canvasH, 0.92);
      })
      .then((path) => {
        wx.hideLoading();
        this.setData({ resultPath: path, generating: false });
      })
      .catch(() => {
        wx.hideLoading();
        this.setData({ generating: false });
        wx.showToast({ title: '拼接失败', icon: 'none' });
      });
  },

  preview() {
    if (!this.data.resultPath) return;
    wx.previewImage({ urls: [this.data.resultPath] });
  },

  save() {
    if (!this.data.resultPath) {
      wx.showToast({ title: '请先拼接图片', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '保存中', mask: true });
    helper
      .persistFile(this.data.resultPath)
      .then((saved) => helper.saveToAlbum(saved))
      .then(() => {
        wx.hideLoading();
        wx.showToast({ title: '已保存到相册', icon: 'success' });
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
