const cardRegistry = require('../../config/cardRegistry.js');
const localStore = require('../../utils/localStore.js');

const LAYOUT_KEY = 'tool_layout_v2';
const LAYOUT_VER_KEY = 'tool_layout_ver';
const REGISTRY_VER = cardRegistry.getAll().length;

Page({
  data: {
    cards: [],
    displayCards: [],
    categories: [],
    activeCategory: 'all',
    fadeOn: false,
    columns: 3,
    editMode: false,
    showAddPanel: false,
    availableCards: [],
    draggingId: null,
    dragCard: null,
    dragLeft: 0,
    dragTop: 0,
    dragWidth: 0,
    dragHeight: 0,
    dragX: 0,
    dragY: 0
  },

  onLoad() {
    if (typeof wx.preDownloadSubpackage === 'function') {
      wx.preDownloadSubpackage({ packageType: 'subPackages', name: 'packageMedia', fail: () => {} });
    } else if (typeof wx.loadSubpackage === 'function') {
      wx.loadSubpackage({ name: 'packageMedia', fail: () => {} });
    }

    const sysInfo = wx.getSystemInfoSync();
    const columns = sysInfo.windowWidth < 375 ? 2 : 3;
    const categories = [{ key: 'all', name: '全部' }].concat(cardRegistry.getAllCategories());

    this.setData({ categories, columns });
    this.loadLayout();
  },

  onPullDownRefresh() {
    this.loadLayout();
    wx.stopPullDownRefresh();
  },

  loadLayout() {
    let layout = localStore.get(LAYOUT_KEY, null);
    if (!Array.isArray(layout) || layout.length === 0) {
      layout = cardRegistry.getDefaultVisible();
      localStore.set(LAYOUT_KEY, layout);
    } else if ((localStore.get(LAYOUT_VER_KEY, 0) || 0) < REGISTRY_VER) {
      const defaults = cardRegistry.getDefaultVisible();
      const added = defaults.filter((id) => layout.indexOf(id) < 0);
      if (added.length) {
        layout = layout.concat(added);
        localStore.set(LAYOUT_KEY, layout);
      }
    }
    localStore.set(LAYOUT_VER_KEY, REGISTRY_VER);
    const existing = layout.filter((id) => cardRegistry.getById(id));
    const cards = existing.map((id) => cardRegistry.getById(id));
    this.setData({ cards });
    this.syncView();
    this.updateAvailable();
  },

  saveLayout() {
    const layout = this.data.cards.map((c) => c.id);
    localStore.set(LAYOUT_KEY, layout);
    this.updateAvailable();
  },

  syncView() {
    const list = this.data.editMode
      ? this.data.cards
      : this.data.cards.filter((c) => this.data.activeCategory === 'all' || c.category === this.data.activeCategory);
    this.setData({ displayCards: list });
  },

  playFade() {
    this.setData({ fadeOn: false });
    wx.nextTick(() => {
      this.setData({ fadeOn: true });
    });
  },

  switchCategory(e) {
    if (this.data.editMode) return;
    const key = e.currentTarget.dataset.key || 'all';
    if (key === this.data.activeCategory) return;
    this.setData({ activeCategory: key });
    this.syncView();
    this.playFade();
  },

  updateAvailable() {
    const onHome = new Set(this.data.cards.map((c) => c.id));
    const available = cardRegistry.getAll().filter((c) => !onHome.has(c.id));
    this.setData({ availableCards: available });
  },

  onCardTap(e) {
    if (this.data.editMode || this.data.draggingId) return;
    const card = cardRegistry.getById(e.currentTarget.dataset.id);
    if (card && card.pageUrl) {
      wx.navigateTo({ url: card.pageUrl });
    }
  },

  onCardLongPress() {
    if (this.data.editMode) return;
    this.setData({ editMode: true, fadeOn: false });
    this.syncView();
    if (wx.vibrateShort) {
      wx.vibrateShort({ type: 'light' });
    }
  },

  onExitEdit() {
    if (this.data.draggingId) return;
    this.setData({ editMode: false, showAddPanel: false });
    this.syncView();
    this.playFade();
  },

  onDeleteCard(e) {
    const id = e.currentTarget.dataset.id;
    const cards = this.data.cards.filter((c) => c.id !== id);
    this.setData({ cards });
    this.saveLayout();
    this.syncView();
  },

  toggleAddPanel() {
    this.setData({ showAddPanel: !this.data.showAddPanel });
  },

  onAddCard(e) {
    const id = e.currentTarget.dataset.id;
    const card = cardRegistry.getById(id);
    if (!card) return;
    const cards = this.data.cards.concat([card]);
    this.setData({ cards, showAddPanel: false });
    this.saveLayout();
    this.syncView();
  },

  onTouchStart(e) {
    if (!this.data.editMode) return;
    const id = e.currentTarget.dataset.id;
    const touch = e.touches[0];
    this._startX = touch.clientX;
    this._startY = touch.clientY;

    const query = wx.createSelectorQuery().in(this);
    query.selectAll('.card-slot').boundingClientRect();
    query.exec((res) => {
      const rects = (res && res[0]) || [];
      this._slotRects = rects;
      const idx = this.data.cards.findIndex((c) => c.id === id);
      const r = rects[idx];
      if (r) {
        this.setData({
          draggingId: id,
          dragCard: this.data.cards[idx],
          dragLeft: r.left,
          dragTop: r.top,
          dragWidth: r.width,
          dragHeight: r.height,
          dragX: 0,
          dragY: 0
        });
      }
    });
  },

  onDragMove(e) {
    if (!this.data.draggingId) return;
    const touch = e.touches[0];
    this.setData({
      dragX: touch.clientX - this._startX,
      dragY: touch.clientY - this._startY
    });
  },

  onDragEnd(e) {
    if (!this.data.draggingId) return;
    const id = this.data.draggingId;
    const touch = e.changedTouches[0];
    const dropX = touch.clientX;
    const dropY = touch.clientY;

    const rects = this._slotRects || [];
    let targetIndex = -1;
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (dropX >= r.left && dropX <= r.right && dropY >= r.top && dropY <= r.bottom) {
        targetIndex = i;
        break;
      }
    }

    const cards = this.data.cards.slice();
    const fromIndex = cards.findIndex((c) => c.id === id);

    if (targetIndex !== -1 && targetIndex !== fromIndex) {
      const moved = cards.splice(fromIndex, 1)[0];
      cards.splice(targetIndex, 0, moved);
      this.setData({ cards });
      this.saveLayout();
      this.syncView();
    }

    this._slotRects = null;
    this.setData({
      draggingId: null,
      dragCard: null,
      dragX: 0,
      dragY: 0
    });
  },

  onShareAppMessage() {
    return {
      title: '闲日工具盒 · 实用小工具',
      path: '/pages/index/index',
      imageUrl: '/pages/image/basicprofile.jpeg'
    };
  },

  onShareTimeline() {
    return {
      title: '闲日工具盒 · 实用小工具'
    };
  }
});
