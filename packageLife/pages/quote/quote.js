const localStore = require('../../../utils/localStore.js');
const track = require('../../../utils/track.js');
const { QUOTES } = require('../../data/quotes.js');

const KEY_DATE = 'quote_date_v1';
const KEY_FAV = 'quote_fav_v1';
const MAX_FAV = 50;

function todayStr() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

function dateSeed(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) % 2147483647;
  }
  return h;
}

function formatTime(ts) {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return m + '-' + day + ' ' + hh + ':' + mm;
}

Page({
  data: {
    quote: null,
    dateLabel: '',
    isFav: false,
    favList: [],
    showFav: false,
    total: QUOTES.length
  },

  onLoad() {
    this.initDaily();
    this.loadFav();
  },

  onShow() {
    const saved = localStore.get(KEY_DATE, null);
    if (saved && saved.date !== todayStr()) {
      this.initDaily();
    }
  },

  initDaily() {
    const today = todayStr();
    const saved = localStore.get(KEY_DATE, null);
    let index;
    if (saved && saved.date === today && typeof saved.index === 'number') {
      index = saved.index;
    } else {
      index = dateSeed(today) % QUOTES.length;
      localStore.set(KEY_DATE, { date: today, index });
    }
    this.applyQuote(index);
    this.setData({ dateLabel: today });
  },

  applyQuote(index) {
    const quote = QUOTES[index];
    const favList = this.data.favList;
    const isFav = favList.some((f) => f.text === quote.text);
    this.setData({
      quote: Object.assign({}, quote, { index }),
      isFav
    });
  },

  changeOne() {
    const cur = this.data.quote ? this.data.quote.index : -1;
    let next = cur;
    if (QUOTES.length > 1) {
      while (next === cur) {
        next = Math.floor(Math.random() * QUOTES.length);
      }
    } else {
      next = 0;
    }
    localStore.set(KEY_DATE, { date: todayStr(), index: next });
    this.applyQuote(next);
  },

  toggleFav() {
    const quote = this.data.quote;
    if (!quote) return;
    let favList = this.data.favList.slice();
    const exists = favList.findIndex((f) => f.text === quote.text);
    if (exists > -1) {
      favList.splice(exists, 1);
    } else {
      if (favList.length >= MAX_FAV) {
        wx.showToast({ title: '最多收藏 ' + MAX_FAV + ' 条', icon: 'none' });
        return;
      }
      favList.unshift({
        text: quote.text,
        author: quote.author,
        type: quote.type,
        savedAt: Date.now(),
        savedLabel: formatTime(Date.now())
      });
    }
    localStore.set(KEY_FAV, favList);
    if (exists === -1) track.track('tool_save', { toolId: 'quote' });
    this.setData({
      favList,
      isFav: exists === -1
    });
    wx.showToast({
      title: exists > -1 ? '已取消收藏' : '已收藏',
      icon: 'none'
    });
  },

  loadFav() {
    const favList = localStore.get(KEY_FAV, []);
    this.setData({ favList });
    if (this.data.quote) {
      this.setData({
        isFav: favList.some((f) => f.text === this.data.quote.text)
      });
    }
  },

  toggleFavPanel() {
    this.setData({ showFav: !this.data.showFav });
  },

  removeFav(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const favList = this.data.favList.slice();
    favList.splice(idx, 1);
    localStore.set(KEY_FAV, favList);
    this.setData({
      favList,
      isFav: this.data.quote ? favList.some((f) => f.text === this.data.quote.text) : false
    });
  }
});
