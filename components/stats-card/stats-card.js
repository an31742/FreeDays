// components/stats-card/stats-card.js
// 统计卡：收入 / 支出 / 结余三栏。结余正负自动着色。
Component({
  properties: {
    income: { type: String, value: '0.00' },
    expense: { type: String, value: '0.00' },
    balance: { type: String, value: '0.00' }
  },
  data: {
    balanceClass: 'positive'
  },
  observers: {
    balance(val) {
      const num = parseFloat(val) || 0;
      this.setData({ balanceClass: num >= 0 ? 'positive' : 'negative' });
    }
  }
});
