function promptAuth() {
  wx.showModal({
    title: '需要相册权限',
    content: '请在设置中开启「保存到相册」权限后重试',
    confirmText: '去设置',
    success: (res) => {
      if (res.confirm) openAlbumSetting();
    }
  });
}

function getWindowWidth() {
  try {
    if (wx.getWindowInfo) return wx.getWindowInfo().windowWidth;
    return wx.getSystemInfoSync().windowWidth;
  } catch (e) {
    return 375;
  }
}

function chooseImages(count) {
  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count: count || 9,
      mediaType: ['image'],
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: (res) => resolve(res.tempFiles.map((f) => f.tempFilePath)),
      fail: reject
    });
  });
}

function compressImage(src, quality) {
  const q = Math.max(1, Math.min(100, Math.round(quality || 80)));
  return new Promise((resolve, reject) => {
    wx.compressImage({
      src,
      quality: q,
      success: (res) => resolve(res.tempFilePath),
      fail: reject
    });
  });
}

function getFileSize(path) {
  return new Promise((resolve) => {
    wx.getFileSystemManager().getFileInfo({
      filePath: path,
      success: (res) => resolve(res.size || 0),
      fail: () => resolve(0)
    });
  });
}

function formatSize(size) {
  if (!size) return '0KB';
  if (size < 1024) return size + 'B';
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + 'KB';
  return (size / 1024 / 1024).toFixed(2) + 'MB';
}

function loadImage(canvas, src) {
  return new Promise((resolve, reject) => {
    const img = canvas.createImage();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src = src;
  });
}

function getCanvas(page, selector) {
  return new Promise((resolve, reject) => {
    wx.createSelectorQuery()
      .in(page)
      .select(selector)
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          reject(new Error('canvas not found'));
          return;
        }
        resolve(res[0].node);
      });
  });
}

function setupCanvas(page, selector, width, height) {
  return getCanvas(page, selector).then((canvas) => {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    return { canvas, ctx };
  });
}

function exportCanvas(page, canvas, width, height, quality) {
  const w = width || canvas.width;
  const h = height || canvas.height;
  return new Promise((resolve, reject) => {
    wx.canvasToTempFilePath(
      {
        canvas,
        x: 0,
        y: 0,
        width: w,
        height: h,
        destWidth: w,
        destHeight: h,
        fileType: 'jpg',
        quality: quality === undefined ? 0.92 : quality,
        success: (res) => resolve(res.tempFilePath),
        fail: reject
      },
      page
    );
  });
}

function ensureAlbumAuth() {
  return new Promise((resolve) => {
    wx.getSetting({
      success: (res) => {
        const state = res.authSetting['scope.writePhotosAlbum'];
        if (state === true) {
          resolve(true);
          return;
        }
        if (state === false) {
          resolve(false);
          return;
        }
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

function openAlbumSetting() {
  return new Promise((resolve) => {
    wx.openSetting({
      success: (res) => resolve(!!res.authSetting['scope.writePhotosAlbum']),
      fail: () => resolve(false)
    });
  });
}

function persistFile(tempFilePath) {
  return new Promise((resolve) => {
    wx.saveFile({
      tempFilePath,
      success: (res) => resolve(res.savedFilePath),
      fail: () => resolve(tempFilePath)
    });
  });
}

function saveToAlbum(filePath) {
  return ensureAlbumAuth().then((ok) => {
    if (!ok) return Promise.reject(new Error('no-auth'));
    return new Promise((resolve, reject) => {
      wx.saveImageToPhotosAlbum({
        filePath,
        success: () => resolve(true),
        fail: reject
      });
    });
  });
}

function saveBatch(paths, onProgress) {
  const list = paths || [];
  let count = 0;
  const step = (i) => {
    if (i >= list.length) return Promise.resolve(count);
    return persistFile(list[i])
      .then((saved) => saveToAlbum(saved))
      .then(() => {
        count += 1;
        if (onProgress) onProgress(count, list.length);
        return step(i + 1);
      })
      .catch((err) => {
        if (err && err.message === 'no-auth') return Promise.reject(err);
        return step(i + 1);
      });
  };
  return step(0);
}

function drawCover(ctx, img, dx, dy, dw, dh) {
  const iw = img.width;
  const ih = img.height;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

module.exports = {
  getWindowWidth,
  chooseImages,
  compressImage,
  getFileSize,
  formatSize,
  loadImage,
  getCanvas,
  setupCanvas,
  exportCanvas,
  ensureAlbumAuth,
  openAlbumSetting,
  persistFile,
  saveToAlbum,
  saveBatch,
  drawCover,
  promptAuth
};
