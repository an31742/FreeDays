const helper = require('../../utils/canvasHelper.js');
const secCheck = require('../../../utils/secCheck.js');

const PAPER_W = 413;
const PAPER_H = 579;
const PX_PER_MM = 4.13;
const SPECS = [[25, 35], [35, 49], [33, 48]];

Page({
  data: {
    srcPath: '',
    specIndex: 0,
    specList: ['一寸 25×35mm', '二寸 35×49mm', '小二寸 33×48mm', '自定义'],
    customW: '35',
    customH: '49',
    gap: '8',
    cols: '2',
    rows: '2',
    wmText: '',
    resultPath: ''
  },

  choose() {
    helper
      .chooseImages(1)
      .then((paths) =>
        secCheck.checkImages(paths).then(({ passed, riskyCount }) => {
          if (riskyCount) wx.showToast({ title: secCheck.RISKY_MESSAGE, icon: 'none' });
          if (!passed.length) return;
          this.setData({ srcPath: passed[0], resultPath: '' });
          this.autoLayout();
        })
      )
      .catch((err) => {
        if (err && err.message === 'failed') secCheck.toastError(err);
      });
  },

  onSpecChange(e) {
    this.setData({ specIndex: Number(e.detail.value) });
    this.autoLayout();
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  photoSize() {
    let wmm;
    let hmm;
    if (this.data.specIndex === 3) {
      wmm = parseFloat(this.data.customW);
      hmm = parseFloat(this.data.customH);
    } else {
      wmm = SPECS[this.data.specIndex][0];
      hmm = SPECS[this.data.specIndex][1];
    }
    if (!wmm || !hmm || wmm <= 0 || hmm <= 0) return { w: 103, h: 145 };
    return { w: Math.round(wmm * PX_PER_MM), h: Math.round(hmm * PX_PER_MM) };
  },

  autoLayout() {
    const size = this.photoSize();
    const gap = Math.max(0, parseInt(this.data.gap, 10) || 0);
    const cols = Math.max(1, Math.floor((PAPER_W + gap) / (size.w + gap)));
    const rows = Math.max(1, Math.floor((PAPER_H + gap) / (size.h + gap)));
    this.setData({ cols: String(Math.min(cols, 6)), rows: String(Math.min(rows, 8)) });
  },

  drawWatermark(ctx, canvasW, canvasH, text) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#ff2d2d';
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(canvasW / 2, canvasH / 2);
    ctx.rotate(-Math.PI / 6);
    const stepX = 190;
    const stepY = 110;
    for (let y = -canvasH; y < canvasH; y += stepY) {
      for (let x = -canvasW; x < canvasW; x += stepX) {
        ctx.fillText(text, x, y);
      }
    }
    ctx.restore();
  },

  render() {
    if (!this.data.srcPath) {
      wx.showToast({ title: '请先选择照片', icon: 'none' });
      return;
    }

    secCheck
      .checkText(this.data.wmText)
      .then(() => this.renderPaper())
      .catch((err) => secCheck.toastError(err));
  },

  renderPaper() {
    const size = this.photoSize();
    const gap = Math.max(0, parseInt(this.data.gap, 10) || 0);
    const cols = Math.max(1, parseInt(this.data.cols, 10) || 1);
    const rows = Math.max(1, parseInt(this.data.rows, 10) || 1);
    const wmText = (this.data.wmText || '').trim();

    wx.showLoading({ title: '生成中', mask: true });
    helper
      .setupCanvas(this, '#mainCanvas', PAPER_W, PAPER_H)
      .then(({ canvas, ctx }) =>
        helper.loadImage(canvas, this.data.srcPath).then((img) => {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, PAPER_W, PAPER_H);
          const gridW = cols * size.w + (cols - 1) * gap;
          const gridH = rows * size.h + (rows - 1) * gap;
          const startX = Math.round((PAPER_W - gridW) / 2);
          const startY = Math.round((PAPER_H - gridH) / 2);
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              helper.drawCover(ctx, img, startX + c * (size.w + gap), startY + r * (size.h + gap), size.w, size.h);
            }
          }
          if (wmText) this.drawWatermark(ctx, PAPER_W, PAPER_H, wmText);
          return helper.exportCanvas(this, canvas, PAPER_W, PAPER_H, 0.92);
        })
      )
      .then((path) => {
        wx.hideLoading();
        this.setData({ resultPath: path });
      })
      .catch(() => {
        wx.hideLoading();
        wx.showToast({ title: '生成失败', icon: 'none' });
      });
  },

  save() {
    if (!this.data.resultPath) {
      wx.showToast({ title: '请先生成预览', icon: 'none' });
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

  preview() {
    if (!this.data.resultPath) return;
    wx.previewImage({ urls: [this.data.resultPath] });
  },

  onUnload() {
    helper.releaseCanvas(this, '#mainCanvas');
  }
});
