const helper = require('../../utils/canvasHelper.js');
const secCheck = require('../../../utils/secCheck.js');

const MODE_GRID = [[3, 3], [2, 2]];
const PREVIEW_W = 900;

Page({
  data: {
    srcPath: '',
    modeIndex: 0,
    modeList: ['3×3（九宫格）', '2×2（四宫格）', '自定义行列'],
    customRows: '3',
    customCols: '3',
    rows: 3,
    cols: 3,
    previewPath: '',
    pieces: [],
    processing: false
  },

  choose() {
    helper
      .chooseImages(1)
      .then((paths) =>
        secCheck.checkImages(paths).then(({ passed, riskyCount }) => {
          if (riskyCount) wx.showToast({ title: secCheck.RISKY_MESSAGE, icon: 'none' });
          if (!passed.length) return;
          this.setData({ srcPath: passed[0], pieces: [], previewPath: '' });
          this.syncGrid();
          this.renderPreview();
        })
      )
      .catch((err) => {
        if (err && err.message === 'failed') secCheck.toastError(err);
      });
  },

  onModeChange(e) {
    this.setData({ modeIndex: Number(e.detail.value), pieces: [] });
    this.syncGrid();
    this.renderPreview();
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value, pieces: [] });
    this.syncGrid();
    this.renderPreview();
  },

  syncGrid() {
    const idx = this.data.modeIndex;
    let rows;
    let cols;
    if (idx === 2) {
      rows = Math.min(8, Math.max(1, parseInt(this.data.customRows, 10) || 3));
      cols = Math.min(8, Math.max(1, parseInt(this.data.customCols, 10) || 3));
    } else {
      rows = MODE_GRID[idx][0];
      cols = MODE_GRID[idx][1];
    }
    this.setData({ rows, cols });
  },

  renderPreview() {
    if (!this.data.srcPath) return Promise.resolve();
    const rows = this.data.rows;
    const cols = this.data.cols;
    return helper
      .getCanvas(this, '#mainCanvas')
      .then((canvas) =>
        helper.loadImage(canvas, this.data.srcPath).then((img) => {
          const scale = Math.min(1, PREVIEW_W / img.width);
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.lineWidth = 3;
          for (let c = 1; c < cols; c++) {
            const x = Math.round((w / cols) * c);
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
          for (let r = 1; r < rows; r++) {
            const y = Math.round((h / rows) * r);
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
          return helper.exportCanvas(this, canvas, w, h, 0.92);
        })
      )
      .then((path) => this.setData({ previewPath: path }))
      .catch(() => {});
  },

  split() {
    if (!this.data.srcPath) {
      wx.showToast({ title: '请先选择图片', icon: 'none' });
      return;
    }
    if (this.data.processing) return;
    const rows = this.data.rows;
    const cols = this.data.cols;
    const total = rows * cols;
    this.setData({ processing: true, pieces: [] });
    wx.showLoading({ title: '切分中', mask: true });

    helper
      .getCanvas(this, '#mainCanvas')
      .then((canvas) =>
        helper.loadImage(canvas, this.data.srcPath).then((img) => {
          const cellW = Math.floor(img.width / cols);
          const cellH = Math.floor(img.height / rows);
          if (cellW < 1 || cellH < 1) return Promise.resolve([]);

          const pieces = [];
          let index = 0;
          const step = () => {
            if (index >= total) return Promise.resolve(pieces);
            const r = Math.floor(index / cols);
            const c = index % cols;
            canvas.width = cellW;
            canvas.height = cellH;
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, cellW, cellH);
            ctx.drawImage(img, c * cellW, r * cellH, cellW, cellH, 0, 0, cellW, cellH);
            return helper.exportCanvas(this, canvas, cellW, cellH, 0.92).then((path) => {
              pieces.push({ path, label: '第 ' + (index + 1) + ' 张' });
              this.setData({ pieces: pieces.slice() });
              index += 1;
              wx.showLoading({ title: '切分中 ' + index + '/' + total, mask: true });
              return step();
            });
          };
          return step();
        })
      )
      .then((pieces) => {
        wx.hideLoading();
        this.setData({ pieces, processing: false });
        if (!pieces.length) wx.showToast({ title: '切分失败', icon: 'none' });
      })
      .catch(() => {
        wx.hideLoading();
        this.setData({ processing: false });
        wx.showToast({ title: '切分失败', icon: 'none' });
      });
  },

  previewPiece(e) {
    const path = e.currentTarget.dataset.path;
    const urls = this.data.pieces.map((p) => p.path);
    wx.previewImage({ current: path, urls });
  },

  saveAll() {
    const paths = this.data.pieces.map((p) => p.path);
    if (!paths.length) {
      wx.showToast({ title: '请先切分图片', icon: 'none' });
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
