const cards = [
  {
    id: 'holiday',
    title: '下一个假期',
    size: 1,
    theme: '#667eea',
    needNet: false,
    subpackage: '',
    defaultVisible: true,
    desc: '距离下一个法定节假日还有几天'
  },
  {
    id: 'food',
    title: '今天吃什么',
    size: 1,
    theme: '#ff6b6b',
    needNet: false,
    subpackage: 'packageLife',
    defaultVisible: true,
    desc: '随机推荐一道菜，告别选择困难'
  }
];

const map = {};
cards.forEach((c) => { map[c.id] = c; });

function getById(id) {
  return map[id] || null;
}

function getDefaultVisible() {
  return cards.filter((c) => c.defaultVisible).map((c) => c.id);
}

function getAll() {
  return cards.slice();
}

module.exports = { cards, getById, getDefaultVisible, getAll };
