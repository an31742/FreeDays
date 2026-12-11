// 头像生成器绘制核心
// 全部使用 canvas 矢量绘制，不依赖任何图片素材，离线可用。
// drawAvatar(ctx, size, config)：ctx 当前坐标系为 size × size 的正方形。

const BG_COLORS = [
  '#fde68a', '#bfdbfe', '#fbcfe8', '#bbf7d0',
  '#ddd6fe', '#c7d2fe', '#a5f3fc', '#e2e8f0'
];

const OUTFITS = ['#6366f1', '#0ea5e9', '#f97316', '#10b981', '#ef4444', '#8b5cf6'];

const HAIR_STYLES = [
  { id: 'buzz', name: '短寸', color: '#3f3f46' },
  { id: 'short', name: '短发', color: '#5b3a29' },
  { id: 'bowl', name: '齐刘海', color: '#1f2937' },
  { id: 'bun', name: '丸子头', color: '#4b2e1f' },
  { id: 'curly', name: '卷发', color: '#7c2d12' },
  { id: 'long', name: '长发', color: '#111827' }
];

const EYE_STYLES = [
  { id: 'round', name: '圆眼' },
  { id: 'happy', name: '笑眼' },
  { id: 'squint', name: '眯眼' },
  { id: 'star', name: '星星眼' },
  { id: 'wink', name: '眨眼' }
];

const MOUTH_STYLES = [
  { id: 'smile', name: '微笑' },
  { id: 'laugh', name: '大笑' },
  { id: 'wow', name: '惊讶' },
  { id: 'cool', name: '酷' },
  { id: 'cat', name: '猫嘴' }
];

const ACCESSORIES = [
  { id: 'none', name: '无' },
  { id: 'roundGlasses', name: '圆眼镜' },
  { id: 'squareGlasses', name: '方眼镜' },
  { id: 'sunglasses', name: '墨镜' },
  { id: 'mustache', name: '胡子' }
];

const SHAPES = [
  { id: 'circle', name: '圆形' },
  { id: 'rounded', name: '圆角' },
  { id: 'square', name: '方形' }
];

const OPTION_GROUPS = [
  { key: 'hair', name: '发型', options: HAIR_STYLES },
  { key: 'eyes', name: '眼睛', options: EYE_STYLES },
  { key: 'mouth', name: '嘴巴', options: MOUTH_STYLES },
  { key: 'acc', name: '配饰', options: ACCESSORIES }
];

const SKIN = '#f8d3b4';
const SKIN_SHADE = '#eebd97';
const DARK = '#1f2937';

function at(list, index) {
  const i = Number(index);
  if (!i || i < 0 || i >= list.length) return list[0];
  return list[i];
}

function fillEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(rx, ry);
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function clipShape(ctx, s, shape) {
  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2);
    ctx.clip();
    return;
  }
  if (shape === 'rounded') {
    roundRectPath(ctx, 0, 0, s, s, s * 0.22);
    ctx.clip();
    return;
  }
  ctx.beginPath();
  ctx.rect(0, 0, s, s);
  ctx.clip();
}

function drawBackground(ctx, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, s, s);
  // 左上角柔光，避免纯色太平
  ctx.save();
  ctx.globalAlpha = 0.35;
  const glow = ctx.createRadialGradient ? ctx.createRadialGradient(0.28 * s, 0.22 * s, 0, 0.28 * s, 0.22 * s, 0.55 * s) : null;
  if (glow) {
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, s, s);
  }
  ctx.restore();
}

function drawNeckAndBody(ctx, s, outfitColor) {
  ctx.fillStyle = SKIN_SHADE;
  ctx.fillRect(0.445 * s, 0.70 * s, 0.11 * s, 0.14 * s);

  fillEllipse(ctx, 0.5 * s, 1.12 * s, 0.365 * s, 0.34 * s, outfitColor);

  // 领口
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0.40 * s, 0.84 * s);
  ctx.quadraticCurveTo(0.5 * s, 0.95 * s, 0.60 * s, 0.84 * s);
  ctx.quadraticCurveTo(0.5 * s, 0.90 * s, 0.40 * s, 0.84 * s);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fill();
  ctx.restore();
}

function drawHairBack(ctx, s, style) {
  const color = style.color;
  if (style.id === 'long') {
    ctx.beginPath();
    ctx.moveTo(0.255 * s, 0.50 * s);
    ctx.bezierCurveTo(0.255 * s, 0.215 * s, 0.745 * s, 0.215 * s, 0.745 * s, 0.50 * s);
    ctx.lineTo(0.745 * s, 0.82 * s);
    ctx.quadraticCurveTo(0.745 * s, 0.92 * s, 0.63 * s, 0.90 * s);
    ctx.lineTo(0.37 * s, 0.90 * s);
    ctx.quadraticCurveTo(0.255 * s, 0.92 * s, 0.255 * s, 0.82 * s);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    return;
  }

  // 其余发型：比脸略大的半圆，在发际线外露出一点发色
  ctx.save();
  ctx.translate(0.5 * s, 0.53 * s);
  ctx.scale(0.245 * s, 0.285 * s);
  ctx.beginPath();
  ctx.arc(0, 0, 1, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawFace(ctx, s) {
  fillEllipse(ctx, 0.275 * s, 0.565 * s, 0.048 * s, 0.058 * s, SKIN);
  fillEllipse(ctx, 0.725 * s, 0.565 * s, 0.048 * s, 0.058 * s, SKIN);
  fillEllipse(ctx, 0.5 * s, 0.535 * s, 0.222 * s, 0.252 * s, SKIN);
}

function drawSweptBangs(ctx, s, color) {
  ctx.beginPath();
  ctx.moveTo(0.295 * s, 0.515 * s);
  ctx.bezierCurveTo(0.295 * s, 0.285 * s, 0.415 * s, 0.245 * s, 0.525 * s, 0.27 * s);
  ctx.bezierCurveTo(0.645 * s, 0.298 * s, 0.705 * s, 0.385 * s, 0.705 * s, 0.515 * s);
  ctx.bezierCurveTo(0.625 * s, 0.445 * s, 0.515 * s, 0.405 * s, 0.415 * s, 0.425 * s);
  ctx.bezierCurveTo(0.355 * s, 0.437 * s, 0.315 * s, 0.468 * s, 0.295 * s, 0.515 * s);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawStraightFringe(ctx, s, color, bottom) {
  ctx.save();
  ctx.translate(0.5 * s, bottom * s);
  ctx.scale(0.232 * s, 0.20 * s);
  ctx.beginPath();
  ctx.arc(0, 0, 1, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawHairFront(ctx, s, style) {
  const color = style.color;
  if (style.id === 'buzz') return;

  if (style.id === 'bun') {
    fillEllipse(ctx, 0.5 * s, 0.245 * s, 0.088 * s, 0.086 * s, color);
    drawStraightFringe(ctx, s, color, 0.455);
    return;
  }

  if (style.id === 'curly') {
    const curls = [
      [0.30, 0.45], [0.335, 0.335], [0.42, 0.275], [0.5, 0.258],
      [0.58, 0.275], [0.665, 0.335], [0.70, 0.45]
    ];
    curls.forEach((p) => {
      fillEllipse(ctx, p[0] * s, p[1] * s, 0.064 * s, 0.064 * s, color);
    });
    return;
  }

  if (style.id === 'bowl') {
    drawStraightFringe(ctx, s, color, 0.455);
    return;
  }

  drawSweptBangs(ctx, s, color);
}

function drawBrows(ctx, s) {
  ctx.strokeStyle = '#4b3a2f';
  ctx.lineWidth = Math.max(1.5, 0.012 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0.375 * s, 0.495 * s);
  ctx.quadraticCurveTo(0.425 * s, 0.475 * s, 0.472 * s, 0.492 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0.528 * s, 0.492 * s);
  ctx.quadraticCurveTo(0.575 * s, 0.475 * s, 0.625 * s, 0.495 * s);
  ctx.stroke();
}

function drawRoundEye(ctx, s, x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 0.030 * s, 0, Math.PI * 2);
  ctx.fillStyle = DARK;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 0.009 * s, y - 0.010 * s, 0.010 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
}

function drawStarEye(ctx, s, x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 0.032 * s, 0, Math.PI * 2);
  ctx.fillStyle = DARK;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  const r1 = 0.018 * s;
  const r2 = 0.006 * s;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const radius = i % 2 === 0 ? r1 : r2;
    const angle = (Math.PI / 4) * i - Math.PI / 2;
    const px = x - 0.004 * s + Math.cos(angle) * radius;
    const py = y - 0.004 * s + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSmileEye(ctx, s, x, y) {
  ctx.beginPath();
  ctx.arc(x, y + 0.012 * s, 0.030 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.strokeStyle = DARK;
  ctx.lineWidth = Math.max(1.5, 0.013 * s);
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawSquintEye(ctx, s, x, y) {
  ctx.beginPath();
  ctx.moveTo(x - 0.028 * s, y);
  ctx.lineTo(x + 0.028 * s, y);
  ctx.strokeStyle = DARK;
  ctx.lineWidth = Math.max(1.5, 0.014 * s);
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawEyes(ctx, s, style) {
  const lx = 0.425 * s;
  const rx = 0.575 * s;
  const y = 0.555 * s;

  if (style.id === 'round') {
    drawRoundEye(ctx, s, lx, y);
    drawRoundEye(ctx, s, rx, y);
  } else if (style.id === 'star') {
    drawStarEye(ctx, s, lx, y);
    drawStarEye(ctx, s, rx, y);
  } else if (style.id === 'happy') {
    drawSmileEye(ctx, s, lx, y);
    drawSmileEye(ctx, s, rx, y);
  } else if (style.id === 'squint') {
    drawSquintEye(ctx, s, lx, y);
    drawSquintEye(ctx, s, rx, y);
  } else {
    drawRoundEye(ctx, s, lx, y);
    drawSmileEye(ctx, s, rx, y);
  }
}

function drawNoseAndBlush(ctx, s) {
  ctx.beginPath();
  ctx.arc(0.5 * s, 0.612 * s, 0.020 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = SKIN_SHADE;
  ctx.lineWidth = Math.max(1.5, 0.010 * s);
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.globalAlpha = 0.28;
  fillEllipse(ctx, 0.352 * s, 0.632 * s, 0.042 * s, 0.030 * s, '#f97373');
  fillEllipse(ctx, 0.648 * s, 0.632 * s, 0.042 * s, 0.030 * s, '#f97373');
  ctx.globalAlpha = 1;
}

function drawMouth(ctx, s, style) {
  const cx = 0.5 * s;
  const cy = 0.662 * s;
  const lw = Math.max(1.5, 0.012 * s);

  if (style.id === 'smile') {
    ctx.beginPath();
    ctx.arc(cx, cy - 0.020 * s, 0.046 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.stroke();
    return;
  }

  if (style.id === 'laugh') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy - 0.018 * s, 0.058 * s, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = '#b91c1c';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 0.058 * s, cy - 0.02 * s, 0.116 * s, 0.016 * s);
    ctx.restore();
    return;
  }

  if (style.id === 'wow') {
    fillEllipse(ctx, cx, cy, 0.021 * s, 0.030 * s, '#b91c1c');
    return;
  }

  if (style.id === 'cool') {
    ctx.beginPath();
    ctx.moveTo(cx - 0.040 * s, cy);
    ctx.lineTo(cx + 0.040 * s, cy);
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.stroke();
    return;
  }

  // 猫嘴
  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - 0.020 * s, cy - 0.006 * s, 0.021 * s, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 0.020 * s, cy - 0.006 * s, 0.021 * s, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
}

function drawAccessory(ctx, s, style) {
  if (style.id === 'none') return;

  const lx = 0.425 * s;
  const rx = 0.575 * s;
  const y = 0.555 * s;
  const lw = Math.max(1.5, 0.009 * s);

  if (style.id === 'roundGlasses') {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(lx, y, 0.056 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, y, 0.056 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx + 0.056 * s, y);
    ctx.lineTo(rx - 0.056 * s, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx - 0.056 * s, y - 0.006 * s);
    ctx.lineTo(0.272 * s, 0.545 * s);
    ctx.moveTo(rx + 0.056 * s, y - 0.006 * s);
    ctx.lineTo(0.728 * s, 0.545 * s);
    ctx.stroke();
    return;
  }

  if (style.id === 'squareGlasses') {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = lw;
    roundRectPath(ctx, lx - 0.062 * s, y - 0.050 * s, 0.124 * s, 0.100 * s, 0.026 * s);
    ctx.stroke();
    roundRectPath(ctx, rx - 0.062 * s, y - 0.050 * s, 0.124 * s, 0.100 * s, 0.026 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx + 0.062 * s, y);
    ctx.lineTo(rx - 0.062 * s, y);
    ctx.stroke();
    return;
  }

  if (style.id === 'sunglasses') {
    ctx.fillStyle = '#111827';
    roundRectPath(ctx, lx - 0.068 * s, y - 0.048 * s, 0.132 * s, 0.092 * s, 0.034 * s);
    ctx.fill();
    roundRectPath(ctx, rx - 0.064 * s, y - 0.048 * s, 0.132 * s, 0.092 * s, 0.034 * s);
    ctx.fill();
    ctx.fillRect(lx + 0.060 * s, y - 0.014 * s, 0.036 * s, 0.016 * s);
    return;
  }

  // 胡子
  ctx.fillStyle = '#4b3a2f';
  ctx.beginPath();
  ctx.moveTo(0.5 * s, 0.626 * s);
  ctx.bezierCurveTo(0.47 * s, 0.600 * s, 0.405 * s, 0.604 * s, 0.398 * s, 0.640 * s);
  ctx.bezierCurveTo(0.420 * s, 0.664 * s, 0.470 * s, 0.652 * s, 0.5 * s, 0.636 * s);
  ctx.bezierCurveTo(0.530 * s, 0.652 * s, 0.580 * s, 0.664 * s, 0.602 * s, 0.640 * s);
  ctx.bezierCurveTo(0.595 * s, 0.604 * s, 0.530 * s, 0.600 * s, 0.5 * s, 0.626 * s);
  ctx.closePath();
  ctx.fill();
}

function drawAvatar(ctx, size, config) {
  const s = size;
  const cfg = config || {};
  const hair = at(HAIR_STYLES, cfg.hair);
  const eyes = at(EYE_STYLES, cfg.eyes);
  const mouth = at(MOUTH_STYLES, cfg.mouth);
  const acc = at(ACCESSORIES, cfg.acc);
  const shape = at(SHAPES, cfg.shape).id;
  const bgColor = BG_COLORS[Number(cfg.bg) || 0] || BG_COLORS[0];
  const outfit = OUTFITS[Number(cfg.outfit) || 0] || OUTFITS[0];

  ctx.clearRect(0, 0, s, s);
  ctx.save();
  clipShape(ctx, s, shape);
  drawBackground(ctx, s, bgColor);
  drawNeckAndBody(ctx, s, outfit);
  drawHairBack(ctx, s, hair);
  drawFace(ctx, s);
  drawHairFront(ctx, s, hair);
  drawBrows(ctx, s);
  drawEyes(ctx, s, eyes);
  drawNoseAndBlush(ctx, s);
  drawMouth(ctx, s, mouth);
  drawAccessory(ctx, s, acc);
  ctx.restore();
}

function pick(count) {
  return Math.floor(Math.random() * count);
}

function randomConfig() {
  return {
    hair: pick(HAIR_STYLES.length),
    eyes: pick(EYE_STYLES.length),
    mouth: pick(MOUTH_STYLES.length),
    acc: pick(ACCESSORIES.length),
    shape: pick(SHAPES.length),
    bg: pick(BG_COLORS.length),
    outfit: pick(OUTFITS.length)
  };
}

module.exports = {
  BG_COLORS,
  HAIR_STYLES,
  EYE_STYLES,
  MOUTH_STYLES,
  ACCESSORIES,
  SHAPES,
  OPTION_GROUPS,
  drawAvatar,
  randomConfig
};
