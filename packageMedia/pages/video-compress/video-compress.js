const track = require('../../utils/track.js');

const QUALITY_LIST = [
  { value: 'low', label: '低（体积最小）' },
  { value: 'medium', label: '中（推荐）' },
  { value: 'high', label: '高（画质优先）' }
];

function fileSize(path) {
  try {
    return wx.getFileSystemManager().statSync(path).size;
  } catch (e) {
    return 0;
  }
}

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return '0 MB';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}

function formatDuration(sec) {
  const s = Math.round(sec || 0);
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return m > 0 ? m + ' 分 ' + (rest < 10 ? '0' + rest : rest) + ' 秒' : rest + ' 秒';
}

function getVideoInfo(src) {
  return new Promise((resolve) => {
    wx.getVideoInfo({
      src,
      success: (res) => resolve(res),
      fail: () => resolve(null)
    });
  });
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

Page({
  data: {
    supported: true,
    isPC: false,
    videoPath: '',
    videoInfo: null,
    originSizeText: '',
    mode: 0,
    qualityIndex: 1,
    qualityList: QUALITY_LIST.map((q) => q.label),
    bitrate: '1000',
    fps: '24',
    resolution: 50,
    processing: false,
    result: null
  },

  onLoad() {
    const sysInfo = wx.getSystemInfoSync();
    const platform = (sysInfo.platform || '').toLowerCase();
    const isPC = platform === 'windows' || platform === 'mac';
    const supported = typeof wx.compressVideo === 'function' && wx.canIUse('compressVideo');
    this.setData({ isPC, supported });
  },

  onModeTap(e) {
    this.setData({ mode: Number(e.currentTarget.dataset.mode) });
  },

  onQualityChange(e) {
    this.setData({ qualityIndex: Number(e.detail.value) });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  onResolutionChange(e) {
    this.setData({ resolution: e.detail.value });
  },

  chooseVideo() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['video'],
      sourceType: ['album', 'camera'],
      maxDuration: 600,
      sizeType: ['original'],
      success: (res) => {
        const file = res.tempFiles[0];
        const path = file.tempFilePath;
        const size = file.size || fileSize(path);
        this.setData({
          videoPath: path,
          originSizeText: formatSize(size),
          result: null
        });
        getVideoInfo(path).then((info) => {
          if (!info) {
            this.setData({ videoInfo: { durationText: formatDuration(file.duration), resolutionText: '未知', bitrateText: '未知' } });
            return;
          }
          const bitrate = info.bitrate ? Math.round(info.bitrate) : 0;
          this.setData({
            videoInfo: {
              durationText: formatDuration(info.duration),
              resolutionText: info.width + ' × ' + info.height,
              bitrateText: bitrate ? (bitrate >= 1000 ? (bitrate / 1000).toFixed(0) + ' Mbps' : bitrate + ' kbps') : '未知'
            }
          });
        });
      }
    });
  },

  compress() {
    if (this.data.processing) return;
    if (!this.data.videoPath) {
      wx.showToast({ title: '请先选择视频', icon: 'none' });
      return;
    }

    const options = { src: this.data.videoPath };
    if (this.data.mode === 0) {
      options.quality = QUALITY_LIST[this.data.qualityIndex].value;
    } else {
      const bitrate = parseInt(this.data.bitrate, 10);
      const fps = parseFloat(this.data.fps);
      if (!bitrate || bitrate <= 0) {
        wx.showToast({ title: '请输入有效码率', icon: 'none' });
        return;
      }
      if (!fps || fps <= 0 || fps > 60) {
        wx.showToast({ title: '帧率需在 1~60', icon: 'none' });
        return;
      }
      options.bitrate = bitrate;
      options.fps = fps;
      options.resolution = Math.max(0.1, Math.min(1, this.data.resolution / 100));
    }

    this.setData({ processing: true, result: null });
    wx.showLoading({ title: '压缩中', mask: true });

    wx.compressVideo(Object.assign({}, options, {
      success: (res) => {
        const path = res.tempFilePath;
        const newSize = fileSize(path);
        const originSize = fileSize(this.data.videoPath);
        const ratio = originSize > 0 ? Math.max(0, (1 - newSize / originSize) * 100) : 0;
        wx.hideLoading();
        this.setData({
          processing: false,
          result: {
            path,
            originText: formatSize(originSize),
            newText: formatSize(newSize),
            ratioText: ratio.toFixed(1)
          }
        });
      },
      fail: (err) => {
        wx.hideLoading();
        this.setData({ processing: false });
        const msg = err && err.errMsg && err.errMsg.indexOf('cancel') >= 0 ? '已取消' : '压缩失败，请重试';
        wx.showToast({ title: msg, icon: 'none' });
      }
    }));
  },

  saveResult() {
    const result = this.data.result;
    if (!result) return;
    wx.showLoading({ title: '保存中', mask: true });

    const persist = new Promise((resolve) => {
      wx.saveFile({
        tempFilePath: result.path,
        success: (res) => resolve(res.savedFilePath),
        fail: () => resolve(result.path)
      });
    });

    persist
      .then((filePath) => ensureAlbumAuth().then((ok) => {
        if (!ok) return Promise.reject(new Error('no-auth'));
        return new Promise((resolve, reject) => {
          wx.saveVideoToPhotosAlbum({ filePath, success: resolve, fail: reject });
        });
      }))
      .then(() => {
        wx.hideLoading();
        track.track('tool_save', { toolId: 'video-compress' });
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

  previewResult() {
    if (!this.data.result) return;
    if (typeof wx.previewMedia !== 'function') {
      wx.showToast({ title: '当前版本不支持预览，请保存后查看', icon: 'none' });
      return;
    }
    wx.previewMedia({
      sources: [{ url: this.data.result.path, type: 'video' }]
    });
  }
});
