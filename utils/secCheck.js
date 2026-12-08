const apiService = require('./api.js');
const apiConfig = require('../config/api.js');

const RISKY_MESSAGE = '所发布内容含违规信息';
const FAILED_MESSAGE = '内容检测失败，请稍后重试';
const MAX_BYTES = 1024 * 1024;
const REQUEST_TIMEOUT = 30000;
const CACHE_MAX = 50;

const passedCache = {};
const cacheOrder = [];

function remember(key) {
  if (passedCache[key]) return;
  passedCache[key] = true;
  cacheOrder.push(key);
  if (cacheOrder.length > CACHE_MAX) {
    const oldest = cacheOrder.shift();
    delete passedCache[oldest];
  }
}

function fileInfo(path) {
  return new Promise((resolve) => {
    wx.getFileSystemManager().getFileInfo({
      filePath: path,
      success: (res) => resolve(res || {}),
      fail: () => resolve({})
    });
  });
}

function readBase64(path) {
  return new Promise((resolve, reject) => {
    wx.getFileSystemManager().readFile({
      filePath: path,
      encoding: 'base64',
      success: (res) => resolve(res.data),
      fail: reject
    });
  });
}

function compressOnce(path, quality) {
  return new Promise((resolve) => {
    wx.compressImage({
      src: path,
      quality,
      success: (res) => resolve(res.tempFilePath),
      fail: () => resolve('')
    });
  });
}

function shrinkToLimit(path, size) {
  if (size > 0 && size <= MAX_BYTES) return Promise.resolve(path);
  const qualities = [60, 30, 10];
  let index = 0;
  const step = () => {
    if (index >= qualities.length) return Promise.resolve('');
    const quality = qualities[index];
    index += 1;
    return compressOnce(path, quality).then((next) => {
      if (!next) return step();
      return fileInfo(next).then((info) => {
        if (info.size && info.size <= MAX_BYTES) return next;
        return step();
      });
    });
  };
  return step();
}

function mimeOf(path) {
  return /\.png$/i.test(path || '') ? 'image/png' : 'image/jpeg';
}

function requestImage(base64, mime) {
  return apiService.post(
    apiConfig.endpoints.secImage,
    { image: base64, mime },
    { needAuth: true, silent: true, timeout: REQUEST_TIMEOUT }
  );
}

function checkImage(path) {
  if (!path) return Promise.resolve(true);

  return fileInfo(path)
    .then((info) => {
      const key = path + '#' + (info.size || 0);
      if (passedCache[key]) return true;

      return shrinkToLimit(path, info.size || 0).then((prepared) => {
        if (!prepared) return Promise.reject(new Error('failed'));
        return readBase64(prepared)
          .then((base64) => requestImage(base64, mimeOf(prepared)))
          .then((res) => {
            const pass = !!(res && res.data && res.data.pass);
            if (!pass) return Promise.reject(new Error('risky'));
            remember(key);
            return true;
          });
      });
    })
    .catch((err) => {
      if (err && err.message === 'risky') return Promise.reject(new Error('risky'));
      return Promise.reject(new Error('failed'));
    });
}

function checkText(text) {
  const content = (text || '').trim();
  if (!content) return Promise.resolve(true);

  return apiService
    .post(
      apiConfig.endpoints.secText,
      { content },
      { needAuth: true, silent: true, timeout: REQUEST_TIMEOUT }
    )
    .then((res) => {
      if (res && res.data && res.data.pass) return true;
      return Promise.reject(new Error('risky'));
    })
    .catch((err) => {
      if (err && err.message === 'risky') return Promise.reject(new Error('risky'));
      return Promise.reject(new Error('failed'));
    });
}

function checkImages(paths) {
  const list = (paths || []).slice();
  if (!list.length) return Promise.resolve({ passed: [], riskyCount: 0 });

  wx.showLoading({ title: '内容检测中', mask: true });

  const passed = [];
  let riskyCount = 0;
  let index = 0;

  const step = () => {
    if (index >= list.length) return Promise.resolve({ passed, riskyCount });
    const path = list[index];
    index += 1;
    return checkImage(path)
      .then(() => {
        passed.push(path);
        return step();
      })
      .catch((err) => {
        if (err && err.message === 'risky') {
          riskyCount += 1;
          return step();
        }
        throw err;
      });
  };

  return step()
    .then((result) => {
      wx.hideLoading();
      return result;
    })
    .catch((err) => {
      wx.hideLoading();
      return Promise.reject(err);
    });
}

function toastError(err) {
  const title = err && err.message === 'risky' ? RISKY_MESSAGE : FAILED_MESSAGE;
  wx.showToast({ title, icon: 'none' });
}

module.exports = {
  checkText,
  checkImage,
  checkImages,
  toastError,
  RISKY_MESSAGE,
  FAILED_MESSAGE
};
