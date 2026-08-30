// components/transaction-item/transaction-item.js
// 交易列表项：分类图标 + 标题 + 时间 + 带符号金额。吸收 4 处重复的列表项渲染。
// 点击通过事件 itemtap 上抛 { id }。
Component({
  properties: {
    transaction: { type: Object, value: {} },
    category: { type: Object, value: null }
  },
  data: {
    displayTitle: '',
    displayDate: '',
    displayIcon: '📝',
    displayColor: '#C0C0C0',
    displayAmount: '0.00',
    isIncome: false
  },
  observers: {
    'transaction, category'(txn, cat) {
      if (!txn || !txn.id) return;
      const c = cat || { name: '其他', icon: '📝', color: '#C0C0C0' };
      const amount = typeof txn.amount === 'number' ? txn.amount : (parseFloat(txn.amount) || 0);
      this.setData({
        displayTitle: txn.note || c.name,
        displayDate: this.formatDate(txn.date),
        displayIcon: c.icon,
        displayColor: c.color,
        displayAmount: amount.toFixed(2),
        isIncome: txn.type === 'income'
      });
    }
  },
  methods: {
    formatDate(dateString) {
      if (!dateString) return '未知日期';
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return '无效日期';
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      if (d.toDateString() === today.toDateString()) return '今天';
      if (d.toDateString() === yesterday.toDateString()) return '昨天';
      return `${d.getMonth() + 1}月${d.getDate()}日`;
    },
    onTap() {
      this.triggerEvent('itemtap', { id: this.data.transaction.id });
    }
  }
});
