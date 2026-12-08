const helper = require('../../utils/canvasHelper.js');
const secCheck = require('../../../utils/secCheck.js');

const QUALITY_MAP = [20, 50, 80];
const MAX_COUNT = 9;

Page({
  data: {
    list: [],
    modeIndex: 1,
    modeList: ['低画质(20)', '中画质(50)', '高画质(80)', '自定义'],
    customQuality: '60',
    processing: false,
    doneCount: 0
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
            origSize: 0,
            origLabel: '读取中',
            compPath: '',
            compSize: 0,
            compLabel: '',
            ratio: '',
            status: 'pending'
          }));
          this.setData({ list: this.data.list.concat(items) });
          passed.forEach((p, i) => {
            helper.getFileSize(p).then((size) => {
              const key = 'list[' + (startIndex + i) + ']';
              this.setData({
                [key + '.origSize']: size,
                [key + '.origLabel']: helper.formatSize(size)
              });
            });
          });
        })
      )
      .catch((err) => {
        if (err && err.message === 'failed') secCheck.toastError(err);
      });
  },

  onModeChange(e) {
    this.setData({ modeIndex: Number(e.detail.value) });
  },

  onInput(e) {
    this.setData({ customQuality: e.detail.value });
  },

  quality() {
    const idx = this.data.modeIndex;
    if (idx === 3) {
      const q = parseInt(this.data.customQuality, 10);
      if (!q || q < 1 || q > 100) return 60;
      return q;
    }
    return QUALITY_MAP[idx];
  },

  compressAll() {
    if (this.data.processing) return;
    if (!this.data.list.length) {
      wx.showToast({ title: '请先选择图片', icon: 'none' });
      return;
    }
    const quality = this.quality();
    this.setData({ processing: true, doneCount: 0 });
    wx.showLoading({ title: '压缩中 0/' + this.data.list.length, mask: true });

    let index = 0;
    const step = () => {
      if (index >= this.data.list.length) {
        wx.hideLoading();
        this.setData({ processing: false });
        wx.showToast({ title: '压缩完成', icon: 'success' });
        return;
      }
      const item = this.data.list[index];
      helper
        .compressImage(item.src, quality)
        .then((compPath) => helper.getFileSize(compPath).then((size) => ({ compPath, size })))
        .then(({ compPath, size }) => {
          const key = 'list[' + index + ']';
          const orig = this.data.list[index].origSize || 1;
          const ratio = Math.max(0, Math.round((1 - size / orig) * 100));
          this.setData({
            [key + '.compPath']: compPath,
            [key + '.compSize']: size,
            [key + '.compLabel']: helper.formatSize(size),
            [key + '.ratio']: ratio + '%',
            [key + '.status']: 'done'
          });
        })
        .catch(() => {
          const key = 'list[' + index + ']';
          this.setData({ [key + '.status']: 'fail' });
        })
        .then(() => {
          index += 1;
          this.setData({ doneCount: index });
          wx.showLoading({ title: '压缩中 ' + index + '/' + this.data.list.length, mask: true });
          step();
        });
    };
    step();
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
    const paths = this.data.list.filter((i) => i.compPath).map((i) => i.compPath);
    if (!paths.length) {
      wx.showToast({ title: '请先压缩图片', icon: 'none' });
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
  }
});
