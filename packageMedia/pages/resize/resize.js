const helper = require('../../utils/canvasHelper.js');
const secCheck = require('../../../utils/secCheck.js');

const RATIOS = [1, 4 / 3, 16 / 9];
const MAX_SIDE = 4000;
const MAX_COUNT = 9;

Page({
  data: {
    list: [],
    modeIndex: 0,
    modeList: ['比例 1:1', '比例 4:3', '比例 16:9', '自定义宽高'],
    customW: '1080',
    customH: '1080',
    fitIndex: 0,
    fitList: ['裁剪（居中填充）', '拉伸（变形填满）'],
    processing: false
  },

  choose() {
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
            out: '',
            sizeLabel: '',
            dimLabel: ''
          }));
          this.setData({ list: this.data.list.concat(items) });
        })
      )
      .catch((err) => {
        if (err && err.message === 'failed') secCheck.toastError(err);
      });
  },

  onModeChange(e) {
    this.setData({ modeIndex: Number(e.detail.value) });
  },

  onFitChange(e) {
    this.setData({ fitIndex: Number(e.detail.value) });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  targetSize(img) {
    const idx = this.data.modeIndex;
    if (idx === 3) {
      const w = parseInt(this.data.customW, 10);
      const h = parseInt(this.data.customH, 10);
      if (!w || !h || w <= 0 || h <= 0) return { w: img.width, h: img.height };
      return { w: Math.min(w, MAX_SIDE), h: Math.min(h, MAX_SIDE) };
    }
    const ratio = RATIOS[idx];
    let w = Math.min(img.width, MAX_SIDE);
    let h = Math.round(w / ratio);
    if (h > MAX_SIDE) {
      h = MAX_SIDE;
      w = Math.round(h * ratio);
    }
    return { w, h };
  },

  process() {
    if (this.data.processing) return;
    if (!this.data.list.length) {
      wx.showToast({ title: '请先选择图片', icon: 'none' });
      return;
    }
    const total = this.data.list.length;
    const crop = this.data.fitIndex === 0;
    let index = 0;
    this.setData({ processing: true });
    wx.showLoading({ title: '处理中 0/' + total, mask: true });

    let canvasNode = null;

    helper
      .getCanvas(this, '#mainCanvas')
      .then((canvas) => {
        canvasNode = canvas;
        const step = () => {
          if (index >= total) {
            wx.hideLoading();
            this.setData({ processing: false });
            wx.showToast({ title: '处理完成', icon: 'success' });
            return Promise.resolve();
          }
          const item = this.data.list[index];
          return helper.loadImage(canvasNode, item.src).then((img) => {
            const target = this.targetSize(img);
            canvasNode.width = target.w;
            canvasNode.height = target.h;
            const ctx = canvasNode.getContext('2d');
            ctx.clearRect(0, 0, target.w, target.h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, target.w, target.h);
            if (crop) helper.drawCover(ctx, img, 0, 0, target.w, target.h);
            else ctx.drawImage(img, 0, 0, target.w, target.h);

            return helper
              .exportCanvas(this, canvasNode, target.w, target.h, 0.92)
              .then((path) => helper.getFileSize(path).then((size) => ({ path, size, target })))
              .then(({ path, size, target: t }) => {
                const key = 'list[' + index + ']';
                this.setData({
                  [key + '.out']: path,
                  [key + '.sizeLabel']: helper.formatSize(size),
                  [key + '.dimLabel']: t.w + '×' + t.h
                });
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
      .catch(() => {
        wx.hideLoading();
        this.setData({ processing: false });
        wx.showToast({ title: '处理失败', icon: 'none' });
      });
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

  saveAll() {
    const paths = this.data.list.filter((i) => i.out).map((i) => i.out);
    if (!paths.length) {
      wx.showToast({ title: '请先处理图片', icon: 'none' });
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
