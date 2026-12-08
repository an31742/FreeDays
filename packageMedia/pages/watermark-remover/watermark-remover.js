const helper = require('../../utils/canvasHelper.js');
const secCheck = require('../../../utils/secCheck.js');

const STICKERS = ['⬛', '⬜', '🟦', '🟥', '🟨', '🟩', '🔒', '©️', '🔖', '✨'];
const COLORS = ['#111111', '#ffffff', '#9ca3af'];
const HANDLE_HIT = 26;

function normalize(sel) {
  const x = Math.min(sel.x, sel.x + sel.w);
  const y = Math.min(sel.y, sel.y + sel.h);
  return { x, y, w: Math.abs(sel.w), h: Math.abs(sel.h) };
}

function clampSel(sel, maxW, maxH) {
  const w = Math.max(10, Math.min(sel.w, maxW));
  const h = Math.max(10, Math.min(sel.h, maxH));
  const x = Math.max(0, Math.min(sel.x, maxW - w));
  const y = Math.max(0, Math.min(sel.y, maxH - h));
  return { x, y, w, h };
}

function boxBlurPixels(px, w, h, radius) {
  const r = Math.max(1, Math.round(radius));
  const div = r * 2 + 1;
  const len = w * h * 4;
  let src = px;
  let tmp = new Uint8ClampedArray(len);
  let dst = new Uint8ClampedArray(len);

  const horizontal = () => {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      for (let k = -r; k <= r; k++) {
        const x = Math.max(0, Math.min(w - 1, k));
        const i = (row + x) * 4;
        sr += src[i];
        sg += src[i + 1];
        sb += src[i + 2];
        sa += src[i + 3];
      }
      for (let x = 0; x < w; x++) {
        const o = (row + x) * 4;
        tmp[o] = sr / div;
        tmp[o + 1] = sg / div;
        tmp[o + 2] = sb / div;
        tmp[o + 3] = sa / div;
        const addX = Math.min(w - 1, x + r + 1);
        const subX = Math.max(0, x - r);
        const ai = (row + addX) * 4;
        const si = (row + subX) * 4;
        sr += src[ai] - src[si];
        sg += src[ai + 1] - src[si + 1];
        sb += src[ai + 2] - src[si + 2];
        sa += src[ai + 3] - src[si + 3];
      }
    }
  };

  const vertical = () => {
    for (let x = 0; x < w; x++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      for (let k = -r; k <= r; k++) {
        const y = Math.max(0, Math.min(h - 1, k));
        const i = (y * w + x) * 4;
        sr += tmp[i];
        sg += tmp[i + 1];
        sb += tmp[i + 2];
        sa += tmp[i + 3];
      }
      for (let y = 0; y < h; y++) {
        const o = (y * w + x) * 4;
        dst[o] = sr / div;
        dst[o + 1] = sg / div;
        dst[o + 2] = sb / div;
        dst[o + 3] = sa / div;
        const addY = Math.min(h - 1, y + r + 1);
        const subY = Math.max(0, y - r);
        const ai = (addY * w + x) * 4;
        const si = (subY * w + x) * 4;
        sr += tmp[ai] - tmp[si];
        sg += tmp[ai + 1] - tmp[si + 1];
        sb += tmp[ai + 2] - tmp[si + 2];
        sa += tmp[ai + 3] - tmp[si + 3];
      }
    }
    const swap = src;
    src = dst;
    dst = swap;
  };

  for (let pass = 0; pass < 3; pass++) {
    horizontal();
    vertical();
  }
  return src;
}

Page({
  data: {
    agreed: false,
    hasImage: false,
    canvasW: 0,
    canvasH: 0,
    mode: 0,
    modes: ['裁剪', '模糊', '贴纸覆盖'],
    blurRadius: 8,
    coverType: 'emoji',
    coverIndex: 0,
    stickers: STICKERS,
    colors: COLORS,
    processing: false,
    resultPath: ''
  },

  onLoad() {
    this.img = null;
    this.ctx = null;
    this.sel = null;
    this.previewCanvas = null;
    this.scale = 1;
  },

  onAgreeChange() {
    this.setData({ agreed: !this.data.agreed });
  },

  chooseImage() {
    helper
      .chooseImages(1)
      .then((paths) =>
        secCheck.checkImages(paths).then(({ passed, riskyCount }) => {
          if (riskyCount) wx.showToast({ title: secCheck.RISKY_MESSAGE, icon: 'none' });
          if (!passed.length) return;
          this.loadImage(passed[0]);
        })
      )
      .catch((err) => {
        if (err && err.message === 'failed') secCheck.toastError(err);
      });
  },

  loadImage(path) {
    wx.showLoading({ title: '加载中', mask: true });
    helper
      .getCanvas(this, '#editCanvas')
      .then((canvas) => {
        this.canvas = canvas;
        return helper.loadImage(canvas, path).then((img) => ({ canvas, img }));
      })
      .then(({ canvas, img }) => {
        const maxW = helper.getWindowWidth() - 32;
        let maxH = 420;
        try {
          const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
          maxH = Math.floor(info.windowHeight * 0.46);
        } catch (e) {}
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        canvas.width = w;
        canvas.height = h;
        this.previewCanvas = canvas;
        this.img = img;
        this.ctx = canvas.getContext('2d');
        this.scale = img.width / w;
        this.sel = { x: Math.round(w * 0.3), y: Math.round(h * 0.3), w: Math.round(w * 0.4), h: Math.round(h * 0.4) };
        this.setData({ hasImage: true, srcPath: path, canvasW: w, canvasH: h, resultPath: '' });
        this.drawPreview();
        wx.hideLoading();
      })
      .catch(() => {
        wx.hideLoading();
        wx.showToast({ title: '图片加载失败', icon: 'none' });
      });
  },

  drawPreview() {
    if (!this.ctx || !this.img) return;
    const ctx = this.ctx;
    const w = this.data.canvasW;
    const h = this.data.canvasH;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.img, 0, 0, w, h);

    const sel = this.sel;
    if (!sel) return;

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, w, sel.y);
    ctx.fillRect(0, sel.y + sel.h, w, h - sel.y - sel.h);
    ctx.fillRect(0, sel.y, sel.x, sel.h);
    ctx.fillRect(sel.x + sel.w, sel.y, w - sel.x - sel.w, sel.h);
    ctx.restore();

    if (this.data.mode === 2) {
      const cx = sel.x + sel.w / 2;
      const cy = sel.y + sel.h / 2;
      if (this.data.coverType === 'color') {
        ctx.fillStyle = COLORS[this.data.coverIndex];
        ctx.fillRect(sel.x, sel.y, sel.w, sel.h);
      } else {
        const size = Math.max(12, Math.min(sel.w, sel.h) * 0.82);
        ctx.font = size + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(STICKERS[this.data.coverIndex], cx, cy);
      }
    }

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.strokeRect(sel.x, sel.y, sel.w, sel.h);

    const corners = [
      [sel.x, sel.y],
      [sel.x + sel.w, sel.y],
      [sel.x, sel.y + sel.h],
      [sel.x + sel.w, sel.y + sel.h]
    ];
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#22d3ee';
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  },

  onModeTap(e) {
    this.setData({ mode: Number(e.currentTarget.dataset.mode) });
    this.drawPreview();
  },

  onBlurChange(e) {
    this.setData({ blurRadius: e.detail.value });
  },

  onStickerTap(e) {
    this.setData({ coverType: 'emoji', coverIndex: Number(e.currentTarget.dataset.index) });
    this.drawPreview();
  },

  onColorTap(e) {
    this.setData({ coverType: 'color', coverIndex: Number(e.currentTarget.dataset.index) });
    this.drawPreview();
  },

  resetSelection() {
    if (!this.data.hasImage) return;
    const w = this.data.canvasW;
    const h = this.data.canvasH;
    this.sel = { x: Math.round(w * 0.3), y: Math.round(h * 0.3), w: Math.round(w * 0.4), h: Math.round(h * 0.4) };
    this.drawPreview();
  },

  touchPoint(e) {
    const t = e.touches[0];
    return { x: t.x, y: t.y };
  },

  onTouchStart(e) {
    if (!this.data.hasImage || !this.sel) return;
    const p = this.touchPoint(e);
    const sel = this.sel;
    const d = (a, b) => Math.abs(a - b);
    let action = 'create';

    const near = (cx, cy) => d(p.x, cx) <= HANDLE_HIT && d(p.y, cy) <= HANDLE_HIT;
    if (near(sel.x, sel.y)) action = 'nw';
    else if (near(sel.x + sel.w, sel.y)) action = 'ne';
    else if (near(sel.x, sel.y + sel.h)) action = 'sw';
    else if (near(sel.x + sel.w, sel.y + sel.h)) action = 'se';
    else if (p.x > sel.x && p.x < sel.x + sel.w && p.y > sel.y && p.y < sel.y + sel.h) action = 'move';

    this.drag = {
      action,
      start: p,
      origin: { x: sel.x, y: sel.y, w: sel.w, h: sel.h }
    };
    if (action === 'create') {
      this.sel = { x: p.x, y: p.y, w: 0, h: 0 };
      this.drawPreview();
    }
  },

  onTouchMove(e) {
    if (!this.drag) return;
    const p = this.touchPoint(e);
    const maxW = this.data.canvasW;
    const maxH = this.data.canvasH;
    const dx = p.x - this.drag.start.x;
    const dy = p.y - this.drag.start.y;
    const o = this.drag.origin;
    let sel;

    if (this.drag.action === 'create') {
      sel = normalize({ x: o.x, y: o.y, w: p.x - o.x, h: p.y - o.y });
    } else if (this.drag.action === 'move') {
      sel = clampSel({ x: o.x + dx, y: o.y + dy, w: o.w, h: o.h }, maxW, maxH);
    } else {
      let left = o.x;
      let top = o.y;
      let right = o.x + o.w;
      let bottom = o.y + o.h;
      if (this.drag.action === 'nw' || this.drag.action === 'sw') left = Math.min(Math.max(0, o.x + dx), right - 10);
      if (this.drag.action === 'ne' || this.drag.action === 'se') right = Math.max(Math.min(maxW, o.x + o.w + dx), left + 10);
      if (this.drag.action === 'nw' || this.drag.action === 'ne') top = Math.min(Math.max(0, o.y + dy), bottom - 10);
      if (this.drag.action === 'sw' || this.drag.action === 'se') bottom = Math.max(Math.min(maxH, o.y + o.h + dy), top + 10);
      sel = { x: left, y: top, w: right - left, h: bottom - top };
    }

    this.sel = sel;
    this.drawPreview();
  },

  onTouchEnd() {
    if (!this.drag) return;
    this.drag = null;
    if (!this.sel) return;
    this.sel = clampSel(normalize(this.sel), this.data.canvasW, this.data.canvasH);
    this.drawPreview();
  },

  modeOf() {
    return this.data.mode;
  },

  process() {
    if (!this.data.agreed) {
      wx.showToast({ title: '请先确认处理权', icon: 'none' });
      return;
    }
    if (!this.data.hasImage || !this.img || !this.sel) {
      wx.showToast({ title: '请先选择图片', icon: 'none' });
      return;
    }
    if (this.sel.w < 10 || this.sel.h < 10) {
      wx.showToast({ title: '选区太小，请重新框选', icon: 'none' });
      return;
    }
    if (this.data.processing) return;

    this.setData({ processing: true });
    wx.showLoading({ title: '处理中', mask: true });

    this.runProcess()
      .then((path) => {
        wx.hideLoading();
        this.setData({ processing: false, resultPath: path });
        wx.showToast({ title: '处理完成', icon: 'success' });
      })
      .catch(() => {
        wx.hideLoading();
        this.setData({ processing: false });
        wx.showToast({ title: '处理失败，请重试', icon: 'none' });
      });
  },

  runProcess() {
    const mode = this.data.mode;
    const img = this.img;
    const sel = this.sel;
    const scale = this.scale;

    const sx = Math.max(0, Math.round(sel.x * scale));
    const sy = Math.max(0, Math.round(sel.y * scale));
    const sw = Math.max(1, Math.min(img.width - sx, Math.round(sel.w * scale)));
    const sh = Math.max(1, Math.min(img.height - sy, Math.round(sel.h * scale)));

    return helper.getCanvas(this, '#workCanvas').then((canvas) => {
      const ctx = canvas.getContext('2d');

      if (mode === 0) {
        canvas.width = sw;
        canvas.height = sh;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        return helper.exportCanvas(this, canvas, sw, sh, 0.95);
      }

      const maxDim = 1800;
      const k = Math.min(1, maxDim / Math.max(img.width, img.height));
      const outW = Math.max(1, Math.round(img.width * k));
      const outH = Math.max(1, Math.round(img.height * k));
      canvas.width = outW;
      canvas.height = outH;
      ctx.drawImage(img, 0, 0, outW, outH);

      if (mode === 1) {
        const bx = Math.round(sx * k);
        const by = Math.round(sy * k);
        const bw = Math.max(2, Math.min(outW - bx, Math.round(sw * k)));
        const bh = Math.max(2, Math.min(outH - by, Math.round(sh * k)));
        const imageData = ctx.getImageData(bx, by, bw, bh);
        const blurred = boxBlurPixels(imageData.data, bw, bh, this.data.blurRadius);
        imageData.data.set(blurred);
        ctx.putImageData(imageData, bx, by);
        return helper.exportCanvas(this, canvas, outW, outH, 0.95);
      }

      const bx = Math.round(sx * k);
      const by = Math.round(sy * k);
      const bw = Math.max(1, Math.round(sw * k));
      const bh = Math.max(1, Math.round(sh * k));

      if (this.data.coverType === 'color') {
        ctx.fillStyle = COLORS[this.data.coverIndex];
        ctx.fillRect(bx, by, bw, bh);
      } else {
        const size = Math.max(12, Math.min(bw, bh) * 0.82);
        ctx.font = size + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(STICKERS[this.data.coverIndex], bx + bw / 2, by + bh / 2);
      }
      return helper.exportCanvas(this, canvas, outW, outH, 0.95);
    });
  },

  previewResult() {
    if (!this.data.resultPath) return;
    wx.previewImage({ urls: [this.data.resultPath] });
  },

  saveResult() {
    if (!this.data.resultPath) return;
    wx.showLoading({ title: '保存中', mask: true });
    helper
      .persistFile(this.data.resultPath)
      .then((path) => helper.saveToAlbum(path))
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
    helper.releaseCanvas(this, '#editCanvas');
    helper.releaseCanvas(this, '#workCanvas');
    this.img = null;
    this.ctx = null;
    this.canvas = null;
  }
});
