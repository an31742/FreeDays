// pages/accounting/accounting.js
// 本地优先记账首页：先渲染本地数据（首屏永不空白），联网后台同步刷新；订阅在线状态。
const storage = require('../../services/storage.js');
const sync = require('../../services/sync.js');
const statusStore = require('../../utils/status.js');

Page({
  data: {
    // 当前选中的标签页：0-支出，1-收入
    activeTab: 0,
    // 当前月份
    currentMonth: new Date().getMonth() + 1,
    // 当前年份
    currentYear: new Date().getFullYear(),
    // 查询模式：day-日，month-月，year-年
    queryMode: 'month',
    // 选择的查询日期
    selectedDate: '',
    // 选择的查询月份
    selectedMonth: '',
    // 选择的查询年份
    selectedYear: '',
    // 是否显示查询面板
    showQueryPanel: false,
    // 当月收支统计
    monthlyStats: { income: '0.00', expense: '0.00', balance: '0.00' },
    // 最近交易记录（已装饰，供 transaction-item 组件）
    recentTransactions: [],
    expenseCategories: [],
    incomeCategories: []
  },

  onLoad() {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;
    const todayStr = this.formatDateForPicker(today);
    const monthStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
    const yearStr = String(currentYear);

    this.setData({
      selectedDate: todayStr,
      selectedMonth: monthStr,
      selectedYear: yearStr
    });

    this.loadCategories();
    this.refreshData();
  },

  onShow() {
    // 本地优先：每次显示先读本地，再触发后台同步
    this.refreshData();
    sync.sync();
    // 订阅在线状态：登录/同步完成后收到通知再刷新一次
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

  refreshData() {
    this.loadMonthlyStats();
    this.loadRecentTransactions();
  },

  // 分类：读本地缓存（由同步引擎在 pull 时更新）
  loadCategories() {
    const cats = storage.getCategories();
    this.setData({
      incomeCategories: cats.filter((c) => c.type === 'income'),
      expenseCategories: cats.filter((c) => c.type === 'expense')
    });
  },

  // 月度统计：本地计算
  loadMonthlyStats() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const stats = storage.getStats({
      startDate: `${prefix}-01`,
      endDate: `${prefix}-31`
    });
    this.setData({
      currentMonth: month,
      currentYear: year,
      monthlyStats: {
        income: stats.income.toFixed(2),
        expense: stats.expense.toFixed(2),
        balance: stats.balance.toFixed(2)
      }
    });
  },

  // 最近交易：本地读取，装饰分类信息
  loadRecentTransactions() {
    const catMap = storage.getCategoryMap();
    const recent = storage.list().slice(0, 10).map((t) => {
      const cat = catMap[t.categoryId] || { name: '其他', icon: '📝', color: '#C0C0C0' };
      return {
        id: t.id,
        type: t.type,
        amount: t.amount.toFixed(2),
        categoryName: cat.name,
        categoryIcon: cat.icon,
        categoryColor: cat.color,
        displayTitle: t.note || cat.name,
        displayDate: this.formatDate(t.date),
        category: cat
      };
    });
    this.setData({ recentTransactions: recent });
  },

  // 切换标签页
  switchTab(e) {
    const tabIndex = parseInt(e.currentTarget.dataset.index);
    if (isNaN(tabIndex) || tabIndex < 0 || tabIndex > 1) return;
    this.setData({ activeTab: tabIndex });
  },

  // 快速记账
  quickAdd(e) {
    const { type, categoryId } = e.currentTarget.dataset;
    if (!type || !categoryId) return;
    const categories = type === 'income' ? this.data.incomeCategories : this.data.expenseCategories;
    const category = categories.find((cat) => cat.id === categoryId);
    if (!category) {
      wx.showToast({ title: '分类不存在', icon: 'none' });
      return;
    }
    wx.navigateTo({
      url: `/pages/accounting-detail/accounting-detail?type=${type}&categoryId=${categoryId}&categoryName=${encodeURIComponent(category.name)}&categoryIcon=${encodeURIComponent(category.icon)}&categoryColor=${encodeURIComponent(category.color)}`
    });
  },

  // 添加新记录
  addTransaction() {
    wx.navigateTo({ url: '/pages/accounting-detail/accounting-detail' });
  },

  // 查看交易详情（transaction-item 组件上抛）
  viewTransaction(e) {
    const transactionId = e.detail && e.detail.id;
    if (!transactionId) return;
    wx.navigateTo({
      url: `/pages/accounting-detail/accounting-detail?id=${transactionId}&mode=view`
    });
  },

  // 格式化日期显示
  formatDate(dateString) {
    if (!dateString) return '未知日期';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '无效日期';
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      if (date.toDateString() === today.toDateString()) return '今天';
      if (date.toDateString() === yesterday.toDateString()) return '昨天';
      return `${date.getMonth() + 1}月${date.getDate()}日`;
    } catch (e) {
      return '日期错误';
    }
  },

  // 下拉刷新：先同步再刷新
  onPullDownRefresh() {
    sync.syncNow().then(() => {
      this.refreshData();
      wx.stopPullDownRefresh();
    });
  },

  // 查看所有交易
  viewAllTransactions() {
    wx.navigateTo({ url: '/pages/transaction-list/transaction-list' });
  },

  // 切换查询模式
  switchQueryMode(e) {
    const mode = e.currentTarget.dataset.mode;
    this.setData({ queryMode: mode });
  },

  // 显示/隐藏查询面板
  toggleQueryPanel() {
    this.setData({ showQueryPanel: !this.data.showQueryPanel });
  },

  // 选择日期
  onDateChange(e) {
    this.setData({ selectedDate: e.detail.value });
  },

  // 选择月份
  onMonthChange(e) {
    this.setData({ selectedMonth: e.detail.value });
  },

  // 选择年份
  onYearChange(e) {
    this.setData({ selectedYear: e.detail.value });
  },

  // 执行查询
  executeQuery() {
    const { queryMode, selectedDate, selectedMonth, selectedYear } = this.data;
    let queryParam = '';
    let chartType = '';
    switch (queryMode) {
      case 'day':
        queryParam = selectedDate;
        break;
      case 'month':
        queryParam = selectedMonth;
        chartType = 'month';
        break;
      case 'year':
        queryParam = selectedYear;
        chartType = 'year';
        break;
    }
    wx.navigateTo({
      url: `/pages/query-result/query-result?mode=${queryMode}&date=${queryParam}&chart=${chartType}`
    });
    this.setData({ showQueryPanel: false });
  },

  // 格式化日期为选择器格式
  formatDateForPicker(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
});
