// pages/transaction-list/transaction-list.js
// 账单列表：本地优先。按月/年读本地数据 + 分类排行 + 年度趋势图；下拉刷新先同步再刷新。
// 修复旧版「按月过滤后端不认、统计只算当前页、静默吞错误」等问题。
const storage = require('../../services/storage.js');
const sync = require('../../services/sync.js');
const statusStore = require('../../utils/status.js');

const PAGE_SIZE = 20;

Page({
  data: {
    queryMode: 'month', // month or year
    selectedDate: '', // YYYY-MM or YYYY
    displayDate: '',
    summary: { income: '0.00', expense: '0.00', balance: '0.00' },
    categoryStats: { income: [], expense: [] },
    monthlyTrend: [], // [{ label, income, expense }] 供 bar-chart
    transactions: [], // 已装饰，供 transaction-item
    page: 1,
    pageSize: PAGE_SIZE,
    hasMore: true,
    loading: false,
    _all: [] // 当前筛选的完整本地列表（分页切片用，不参与渲染）
  },

  onLoad() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const initialDate = `${year}-${String(month).padStart(2, '0')}`;
    this.setData({ selectedDate: initialDate, displayDate: initialDate });
    this.refreshData();
  },

  onShow() {
    // 本地优先：每次显示先读本地，再触发后台同步
    this.refreshData();
    sync.sync();
    if (!this._unsubStatus) {
      this._unsubStatus = statusStore.subscribe(() => {
        this.refreshData();
        sync.syncNow();
      });
    }
  },

  onHide() {
    if (this._unsubStatus) {
      this._unsubStatus();
      this._unsubStatus = null;
    }
  },

  onUnload() {
    if (this._unsubStatus) {
      this._unsubStatus();
      this._unsubStatus = null;
    }
  },

  onDateChange(e) {
    this.setData({ selectedDate: e.detail.value, displayDate: e.detail.value });
    this.refreshData();
  },

  switchMode(e) {
    const mode = e.currentTarget.dataset.mode;
    if (mode === this.data.queryMode) return;
    const now = new Date();
    let newDate = '';
    if (mode === 'year') {
      newDate = `${now.getFullYear()}`;
    } else {
      newDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }
    this.setData({ queryMode: mode, selectedDate: newDate, displayDate: newDate });
    this.refreshData();
  },

  refreshData() {
    if (this.data.queryMode === 'month') {
      this.loadMonthly();
    } else {
      this.loadYearly();
    }
  },

  // 月度：统计 + 分类排行 + 明细列表（本地分页）
  loadMonthly() {
    const parts = this.data.selectedDate.split('-');
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const startDate = `${parts[0]}-${parts[1]}-01`;
    const endDate = `${parts[0]}-${parts[1]}-31`;
    const stats = storage.getStats({ startDate, endDate });
    const catMap = storage.getCategoryMap();

    this.setData({
      summary: {
        income: stats.income.toFixed(2),
        expense: stats.expense.toFixed(2),
        balance: stats.balance.toFixed(2)
      },
      categoryStats: {
        expense: this.decorateCategoryStats(storage.getCategoryStats('expense', startDate, endDate), catMap),
        income: this.decorateCategoryStats(storage.getCategoryStats('income', startDate, endDate), catMap)
      },
      monthlyTrend: []
    });

    const all = storage.getByMonth(year, month).map((t) => this.decorateTxn(t, catMap));
    this._all = all;
    this.setData({
      transactions: all.slice(0, PAGE_SIZE),
      page: 1,
      hasMore: all.length > PAGE_SIZE,
      loading: false
    });
  },

  // 年度：统计 + 12 月趋势 + 分类排行
  loadYearly() {
    const year = Number(this.data.selectedDate);
    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;
    const stats = storage.getStats({ startDate, endDate });
    const catMap = storage.getCategoryMap();

    const trend = storage.getMonthlyTrend(year).map((m) => ({
      label: `${m.month}月`,
      income: m.income,
      expense: m.expense
    }));

    this.setData({
      summary: {
        income: stats.income.toFixed(2),
        expense: stats.expense.toFixed(2),
        balance: stats.balance.toFixed(2)
      },
      categoryStats: {
        expense: this.decorateCategoryStats(storage.getCategoryStats('expense', startDate, endDate), catMap),
        income: this.decorateCategoryStats(storage.getCategoryStats('income', startDate, endDate), catMap)
      },
      monthlyTrend: trend,
      transactions: [],
      hasMore: false,
      loading: false
    });
    this._all = [];
  },

  // 分类排行装饰：补名称/颜色，percentage 0-1 → 0-100 整数
  decorateCategoryStats(list, catMap) {
    return (list || []).map((s) => {
      const cat = catMap[s.categoryId] || { name: '其他', color: '#667eea', icon: '📝' };
      return {
        categoryId: s.categoryId,
        categoryName: cat.name,
        color: cat.color,
        icon: cat.icon,
        amount: s.amount.toFixed(2),
        percentage: Math.round((s.percentage || 0) * 100)
      };
    });
  },

  // 交易列表项装饰：补 category 对象，供 transaction-item 组件
  decorateTxn(t, catMap) {
    const cat = catMap[t.categoryId] || { name: '其他', icon: '📝', color: '#C0C0C0' };
    return Object.assign({}, t, { category: cat });
  },

  onReachBottom() {
    if (this.data.queryMode !== 'month' || this.data.loading || !this.data.hasMore) return;
    this.setData({ loading: true });
    const start = this.data.page * this.data.pageSize;
    const next = this._all.slice(start, start + this.data.pageSize);
    this.setData({
      transactions: this.data.transactions.concat(next),
      page: this.data.page + 1,
      hasMore: start + next.length < this._all.length,
      loading: false
    });
  },

  // transaction-item 上抛
  viewDetail(e) {
    const id = e.detail && e.detail.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/accounting-detail/accounting-detail?id=${id}&mode=view` });
  },

  // 下拉刷新：先同步再刷新
  onPullDownRefresh() {
    sync.syncNow().then(() => {
      this.refreshData();
      wx.stopPullDownRefresh();
    });
  }
});
