// components/bar-chart/bar-chart.js
// 参数化柱状图：收入/支出双柱，按数据最大值归一化高度（maxHeight rpx），
// 取代页面里写死 150rpx 的重复计算。
Component({
  properties: {
    data: { type: Array, value: [] }, // [{ label, income, expense }]
    maxHeight: { type: Number, value: 150 }
  },
  data: {
    items: []
  },
  observers: {
    data(list) {
      if (!Array.isArray(list) || !list.length) {
        this.setData({ items: [] });
        return;
      }
      const max = Math.max(1, ...list.map((m) => Math.max(m.income || 0, m.expense || 0)));
      const h = this.data.maxHeight;
      this.setData({
        items: list.map((m) => ({
          label: m.label,
          incomeHeight: ((m.income || 0) / max) * h,
          expenseHeight: ((m.expense || 0) / max) * h
        }))
      });
    }
  }
});
