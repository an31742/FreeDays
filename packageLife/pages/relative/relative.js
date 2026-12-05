const { getAppellation, buildReverse } = require('../../data/relative-rules.js');

const TOKEN_MAP = {
  '爸爸': '爸', '父亲': '爸', '老爸': '爸', '爸': '爸',
  '妈妈': '妈', '母亲': '妈', '老妈': '妈', '妈': '妈',
  '哥哥': '哥', '兄长': '哥', '哥': '哥',
  '姐姐': '姐', '姐': '姐',
  '弟弟': '弟', '弟': '弟',
  '妹妹': '妹', '妹': '妹',
  '儿子': '儿', '儿子': '儿', '儿': '儿',
  '女儿': '女', '女': '女',
  '丈夫': '夫', '老公': '夫', '先生': '夫', '夫': '夫',
  '妻子': '妻', '老婆': '妻', '太太': '妻', '妻': '妻'
};

function tokenize(input) {
  const parts = input.replace(/\s+/g, '').split('的').filter(Boolean);
  const tokens = [];
  for (const p of parts) {
    if (TOKEN_MAP[p]) {
      tokens.push(TOKEN_MAP[p]);
    } else {
      const single = TOKEN_MAP[p.charAt(0)];
      if (single) tokens.push(single);
      else return null;
    }
  }
  return tokens;
}

function inferGender(tokens) {
  const last = tokens[tokens.length - 1];
  if (last === '儿') return 'm';
  if (last === '女') return 'f';
  return 'all';
}

Page({
  data: {
    mode: 0,
    input: '',
    gender: 0,
    genderList: ['未知', '男', '女'],
    result: '',
    reverseInput: '',
    reverseList: []
  },

  onMode(e) {
    this.setData({ mode: Number(e.currentTarget.dataset.idx), result: '', reverseList: [] });
  },

  onInput(e) {
    this.setData({ input: e.detail.value });
  },

  onGender(e) {
    this.setData({ gender: Number(e.detail.value) });
  },

  onReverseInput(e) {
    this.setData({ reverseInput: e.detail.value });
  },

  query() {
    const { input, gender } = this.data;
    if (!input.trim()) {
      this.setData({ result: '请输入关系链' });
      return;
    }
    const tokens = tokenize(input);
    if (!tokens || tokens.length === 0) {
      this.setData({ result: '无法识别，请用「的」连接关系，如「爸爸的哥哥的女儿」' });
      return;
    }
    let g = 'all';
    if (gender === 1) g = 'm';
    else if (gender === 2) g = 'f';
    else g = inferGender(tokens);
    const name = getAppellation(tokens, g);
    if (!name) {
      this.setData({ result: '未找到该关系的称呼，可尝试更短的关系链' });
    } else {
      this.setData({ result: name });
    }
  },

  reverseQuery() {
    const { reverseInput } = this.data;
    const key = reverseInput.trim();
    if (!key) {
      this.setData({ reverseList: [] });
      return;
    }
    const rev = buildReverse();
    const list = [];
    Object.keys(rev).forEach((label) => {
      if (label.indexOf(key) !== -1) {
        rev[label].forEach((chain) => list.push({ label, chain }));
      }
    });
    this.setData({ reverseList: list });
  }
});
