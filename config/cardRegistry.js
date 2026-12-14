const categoryList = [
  { key: 'calc', name: '计算' },
  { key: 'image', name: '修图' },
  { key: 'life', name: '生活' },
  { key: 'other', name: '其他' }
];

const cards = [
  {
    id: 'holiday',
    title: '下一个假期',
    size: 1,
    theme: '#667eea',
    needNet: false,
    subpackage: 'packageLife',
    category: 'life',
    defaultVisible: true,
    pageUrl: '/packageLife/pages/holidays/holidays',
    desc: '2027 年假期倒计时一览'
  },
  {
    id: 'food',
    title: '今天吃什么',
    size: 1,
    theme: '#ff6b6b',
    needNet: false,
    subpackage: 'packageLife',
    category: 'life',
    defaultVisible: true,
    desc: '随机推荐一道菜，告别选择困难'
  },
  {
    id: 'mortgage',
    title: '房贷计算器',
    size: 1,
    theme: '#3b82f6',
    needNet: false,
    subpackage: 'packageLife',
    category: 'calc',
    defaultVisible: true,
    icon: '🏠',
    pageUrl: '/packageLife/pages/mortgage/mortgage',
    desc: '等额本息/本金月供与提前还款测算'
  },
  {
    id: 'tax',
    title: '个税计算器',
    size: 1,
    theme: '#14b8a6',
    needNet: false,
    subpackage: 'packageLife',
    category: 'calc',
    defaultVisible: true,
    icon: '🧾',
    pageUrl: '/packageLife/pages/tax/tax',
    desc: '2026 税率表，算出实发工资'
  },
  {
    id: 'date-diff',
    title: '日期间隔',
    size: 1,
    theme: '#06b6d4',
    needNet: false,
    subpackage: 'packageLife',
    category: 'calc',
    defaultVisible: true,
    icon: '📅',
    pageUrl: '/packageLife/pages/date-diff/date-diff',
    desc: '相差多少天，距离某天还有多久'
  },
  {
    id: 'unit-converter',
    title: '单位换算',
    size: 1,
    theme: '#6366f1',
    needNet: false,
    subpackage: 'packageLife',
    category: 'calc',
    defaultVisible: true,
    icon: '📐',
    pageUrl: '/packageLife/pages/unit-converter/unit-converter',
    desc: '长度重量面积体积温度速度数据'
  },
  {
    id: 'bmi',
    title: 'BMI/BMR',
    size: 1,
    theme: '#22c55e',
    needNet: false,
    subpackage: 'packageLife',
    category: 'calc',
    defaultVisible: true,
    icon: '⚖️',
    pageUrl: '/packageLife/pages/bmi/bmi',
    desc: 'BMI 分级 + BMR 基础代谢与建议摄入'
  },
  {
    id: 'relative',
    title: '亲戚称呼',
    size: 1,
    theme: '#f59e0b',
    needNet: false,
    subpackage: 'packageLife',
    category: 'life',
    defaultVisible: true,
    icon: '👨‍👩‍👧‍👦',
    pageUrl: '/packageLife/pages/relative/relative',
    desc: '关系链查称呼，支持反向查询'
  },
  {
    id: 'quote',
    title: '每日一言',
    size: 1,
    theme: '#8b5cf6',
    needNet: false,
    subpackage: 'packageLife',
    category: 'life',
    defaultVisible: true,
    icon: '📖',
    pageUrl: '/packageLife/pages/quote/quote',
    desc: '每日一句，可换一条、可收藏'
  },
  {
    id: 'id-photo',
    title: '证件照排版',
    size: 1,
    theme: '#3b82f6',
    needNet: false,
    subpackage: 'packageMedia',
    category: 'image',
    defaultVisible: true,
    icon: '🪪',
    pageUrl: '/packageMedia/pages/id-photo/id-photo',
    desc: '一寸/二寸排版到 6 寸相纸，可加水印'
  },
  {
    id: 'compress',
    title: '图片压缩',
    size: 1,
    theme: '#f97316',
    needNet: false,
    subpackage: 'packageMedia',
    category: 'image',
    defaultVisible: true,
    icon: '🗜',
    pageUrl: '/packageMedia/pages/compress/compress',
    desc: '批量压缩图片，显示前后体积与压缩率'
  },
  {
    id: 'long-image',
    title: '长图拼接',
    size: 1,
    theme: '#0ea5e9',
    needNet: false,
    subpackage: 'packageMedia',
    category: 'image',
    defaultVisible: true,
    icon: '🧵',
    pageUrl: '/packageMedia/pages/long-image/long-image',
    desc: '纵向/横向拼接长图，可调间距与背景色'
  },
  {
    id: 'resize',
    title: '图片改尺寸',
    size: 1,
    theme: '#10b981',
    needNet: false,
    subpackage: 'packageMedia',
    category: 'image',
    defaultVisible: true,
    icon: '📏',
    pageUrl: '/packageMedia/pages/resize/resize',
    desc: '比例/自定义宽高，裁剪或拉伸批量处理'
  },
  {
    id: 'grid-split',
    title: '九宫格切图',
    size: 1,
    theme: '#ec4899',
    needNet: false,
    subpackage: 'packageMedia',
    category: 'image',
    defaultVisible: true,
    icon: '🔲',
    pageUrl: '/packageMedia/pages/grid-split/grid-split',
    desc: '3×3/2×2/自定义行列切图并批量保存'
  },
  {
    id: 'watermark',
    title: '图片水印',
    size: 1,
    theme: '#8b5cf6',
    needNet: false,
    subpackage: 'packageMedia',
    category: 'image',
    defaultVisible: true,
    icon: '💧',
    pageUrl: '/packageMedia/pages/watermark/watermark',
    desc: '文字/图片水印，九宫格定位、旋转、平铺'
  },
  {
    id: 'qrcode',
    title: '二维码工具',
    size: 1,
    theme: '#0f172a',
    needNet: false,
    subpackage: '',
    category: 'other',
    defaultVisible: true,
    icon: '🔳',
    pageUrl: '/pages/qrcode/qrcode',
    desc: '生成二维码，支持扫码/相册识别'
  },
  {
    id: 'video-compress',
    title: '视频压缩',
    size: 1,
    theme: '#0d9488',
    needNet: false,
    subpackage: 'packageMedia',
    category: 'other',
    defaultVisible: true,
    hidden: true,
    icon: '🎬',
    pageUrl: '/packageMedia/pages/video-compress/video-compress',
    desc: '本机压缩视频，显示体积与压缩率'
  },
  {
    id: 'watermark-remover',
    title: '去水印',
    size: 1,
    theme: '#7c3aed',
    needNet: false,
    subpackage: 'packageMedia',
    category: 'image',
    defaultVisible: true,
    icon: '🧽',
    pageUrl: '/packageMedia/pages/watermark-remover/watermark-remover',
    desc: '裁剪/模糊/贴纸覆盖本人图片水印'
  },
  {
    id: 'avatar',
    title: '头像生成',
    size: 1,
    theme: '#f472b6',
    needNet: false,
    subpackage: 'packageMedia',
    category: 'image',
    defaultVisible: true,
    icon: '🧑‍🎨',
    pageUrl: '/packageMedia/pages/avatar/avatar',
    desc: '拼发型表情配饰，一键导出头像'
  },
  {
    id: 'calorie',
    title: '卡路里计算',
    size: 1,
    theme: '#f97316',
    needNet: false,
    subpackage: '',
    category: 'life',
    defaultVisible: true,
    icon: '🔥',
    pageUrl: '/pages/calorie/index',
    desc: '查食物热量，记录今天吃了多少'
  },
  {
    id: 'bmi-meal',
    title: 'BMI食谱',
    size: 1,
    theme: '#22c55e',
    needNet: false,
    subpackage: '',
    category: 'life',
    defaultVisible: true,
    icon: '🥗',
    pageUrl: '/pages/bmi-meal/index',
    desc: '按 BMI 区间推荐一日三餐与营养占比'
  },
  {
    id: 'gi-meal',
    title: '血糖食谱',
    size: 1,
    theme: '#0ea5e9',
    needNet: false,
    subpackage: '',
    category: 'life',
    defaultVisible: true,
    icon: '🩸',
    pageUrl: '/pages/gi-meal/index',
    desc: '查食物 GI 等级，推荐低 GI 三餐'
  }
];

const map = {};
cards.forEach((c) => { map[c.id] = c; });

function getById(id) {
  const card = map[id];
  return card && !card.hidden ? card : null;
}

function getDefaultVisible() {
  return cards.filter((c) => c.defaultVisible && !c.hidden).map((c) => c.id);
}

function getAll() {
  return cards.filter((c) => !c.hidden);
}

function getAllCategories() {
  return categoryList.slice();
}

module.exports = { cards, getById, getDefaultVisible, getAll, getAllCategories };
