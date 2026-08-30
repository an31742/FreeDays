// pages/query-result/query-result.js
// 历史查询结果：本地优先。按日/月/年读本地数据（storage.getByDateRange），
// 统计 + 分类占比 + 年度趋势均本地计算。
// 修复旧版调用不存在的 TransactionAPI.getByDateRange、离线直接抛错等问题。
const storage = require('../../services/storage.js');

Page({
  data: {
    // 查询模式：day-日，month-月，year-年
    queryMode: 'month',
    // 查询日期参数
    queryDate: '',
    // 是否显示图表
    showChart: false,
    // 查询结果标题
    queryTitle: '',
    // 统计数据
    stats: { income: '0.00', expense: '0.00', balance: '0.00', transactionCount: 0 },
    // 交易记录（已装饰，供 transaction-item）
    transactions: [],
    // 月度：支出分类占比 [{ name, color, icon, amount, percentage }]
    categoryStats: [],
    // 年度：12 月趋势 [{ label, income, expense }] 供 bar-chart
    monthlyTrend: []
  },

  onLoad(options) {
    const mode = (options && options.mode) || 'month';
    const date = (options && options.date) || '';
    const chart = (options && options.chart) || '';

    this.setData({
      queryMode: mode,
      queryDate: date,
      showChart: chart === 'month' || chart === 'year'
    });

    this.generateQueryTitle();
    this.loadQueryData();
  },

  // 生成查询标题
  generateQueryTitle() {
    const { queryMode, queryDate } = this.data;
    let title = '';
    if (queryMode === 'day') {
      title = `${queryDate} 日账单`;
    } else if (queryMode === 'month') {
      const parts = queryDate.split('-');
      title = `${parts[0]}年${parts[1]}月账单`;
    } else if (queryMode === 'year') {
      title = `${queryDate}年账单`;
    }
    this.setData({ queryTitle: title });
    wx.setNavigationBarTitle({ title });
  },

  // 加载查询数据：本地计算，离线可用
  loadQueryData() {
    const { queryMode, queryDate } = this.data;
    const catMap = storage.getCategoryMap();

    let startDate = '';
    let endDate = '';
    if (queryMode === 'day') {
      startDate = queryDate;
      endDate = queryDate;
    } else if (queryMode === 'month') {
      const parts = queryDate.split('-');
      startDate = `${parts[0]}-${parts[1]}-01`;
      endDate = `${parts[0]}-${parts[1]}-31`;
    } else if (queryMode === 'year') {
      startDate = `${queryDate}-01-01`;
      endDate = `${queryDate}-12-31`;
    }

    const transactions = storage.getByDateRange(startDate, endDate);
    const stats = storage.getStats({ startDate, endDate });

    // 交易记录装饰：补 category 对象 + 展示字段
    const decorated = transactions.map((t) => {
      const cat = catMap[t.categoryId] || { name: '其他', icon: '📝', color: '#C0C0C0' };
      return Object.assign({}, t, {
        amount: t.amount.toFixed(2),
        category: cat,
        displayTitle: t.note || cat.name,
        displayDate: this.formatDate(t.date)
      });
    });

    // 月度：支出分类占比（横向条）
    let categoryStats = [];
    // 年度：12 月收支趋势（柱状图）
    let monthlyTrend = [];
    if (queryMode === 'month') {
      categoryStats = storage.getCategoryStats('expense', startDate, endDate)
        .filter((s) => s.amount > 0)
        .map((s) => {
          const cat = catMap[s.categoryId] || { name: '其他', color: '#667eea', icon: '📝' };
          return {
            name: cat.name,
            color: cat.color,
            icon: cat.icon,
            amount: s.amount.toFixed(2),
            percentage: Math.round((s.percentage || 0) * 100)
          };
        });
    } else if (queryMode === 'year') {
      monthlyTrend = storage.getMonthlyTrend(Number(queryDate)).map((m) => ({
        label: `${m.month}月`,
        income: m.income,
        expense: m.expense
      }));
    }

    this.setData({
      stats: {
        income: stats.income.toFixed(2),
        expense: stats.expense.toFixed(2),
        balance: stats.balance.toFixed(2),
        transactionCount: stats.count
      },
      transactions: decorated,
      categoryStats,
      monthlyTrend
    });
  },

  // 格式化日期显示
  formatDate(dateString) {
    if (!dateString) return '未知日期';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '无效日期';
      return `${date.getMonth() + 1}月${date.getDate()}日`;
    } catch (e) {
      return '日期错误';
    }
  },

  // 查看交易详情（transaction-item 上抛）
  viewTransaction(e) {
    const id = e.detail && e.detail.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/accounting-detail/accounting-detail?id=${id}&mode=view` });
  },

  // 分享功能
  onShareAppMessage() {
    return {
      title: `我的${this.data.queryTitle}`,
      path: `/pages/query-result/query-result?mode=${this.data.queryMode}&date=${this.data.queryDate}`
    };
  }
});
