const localStore = require('../../../utils/localStore.js');
const track = require('../../../utils/track.js');

const KEY = 'tool_mortgage_v1';
const MAX = 20;

function money(n) {
  return (Number(n) || 0).toFixed(2);
}

Page({
  data: {
    principal: '',
    annualRate: '',
    years: '',
    method: 0,
    methodList: ['等额本息', '等额本金'],
    result: null,
    showPrepay: false,
    paidMonths: '',
    prepayAmount: '',
    prepayResult: null,
    history: [],
    showHistory: false
  },

  onLoad() {
    this.loadHistory();
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  onMethodChange(e) {
    this.setData({ method: Number(e.detail.value) });
  },

  calculate() {
    const wan = parseFloat(this.data.principal);
    const annualRate = parseFloat(this.data.annualRate);
    const years = parseFloat(this.data.years);

    if (!wan || wan <= 0) {
      wx.showToast({ title: '请输入贷款总额', icon: 'none' });
      return;
    }
    if (isNaN(annualRate) || annualRate < 0) {
      wx.showToast({ title: '请输入年利率', icon: 'none' });
      return;
    }
    if (!years || years <= 0) {
      wx.showToast({ title: '请输入贷款年限', icon: 'none' });
      return;
    }

    const principal = wan * 10000;
    const months = Math.round(years * 12);
    const monthlyRate = annualRate / 100 / 12;
    let result = { principal, principalWan: wan, annualRate, years, months, method: this.data.method };

    if (this.data.method === 0) {
      const r = monthlyRate;
      const n = months;
      const pow = Math.pow(1 + r, n);
      const monthlyPayment = r === 0 ? principal / n : (principal * r * pow) / (pow - 1);
      const totalPayment = monthlyPayment * n;
      const totalInterest = totalPayment - principal;
      result.monthlyPayment = monthlyPayment;
      result.totalInterest = totalInterest;
      result.totalPayment = totalPayment;
    } else {
      const monthlyPrincipal = principal / months;
      const firstPayment = monthlyPrincipal + principal * monthlyRate;
      const lastPayment = monthlyPrincipal + monthlyPrincipal * monthlyRate;
      const totalInterest = ((months + 1) * principal * monthlyRate) / 2;
      const totalPayment = principal + totalInterest;
      result.monthlyPrincipal = monthlyPrincipal;
      result.firstPayment = firstPayment;
      result.lastPayment = lastPayment;
      result.totalInterest = totalInterest;
      result.totalPayment = totalPayment;
    }

    result.monthlyText =
      this.data.method === 0
        ? money(result.monthlyPayment)
        : money(result.firstPayment) + ' ~ ' + money(result.lastPayment);
    result.monthlyDecreaseText = money(result.monthlyPrincipal * monthlyRate);
    result.totalInterestText = money(result.totalInterest);
    result.totalPaymentText = money(result.totalPayment);

    this.setData({ result, prepayResult: null, showPrepay: false });
    this.saveToHistory(result);
  },

  togglePrepay() {
    this.setData({ showPrepay: !this.data.showPrepay, prepayResult: null });
  },

  calcPrepay() {
    if (!this.data.result) {
      wx.showToast({ title: '请先计算贷款', icon: 'none' });
      return;
    }
    const paidMonths = parseInt(this.data.paidMonths);
    const prepayWan = parseFloat(this.data.prepayAmount);
    if (!paidMonths || paidMonths <= 0) {
      wx.showToast({ title: '请输入已还期数', icon: 'none' });
      return;
    }
    if (!prepayWan || prepayWan <= 0) {
      wx.showToast({ title: '请输入提前还款金额', icon: 'none' });
      return;
    }
    const prepayAmount = prepayWan * 10000;

    const { principal, annualRate, months, method } = this.data.result;
    const monthlyRate = annualRate / 100 / 12;
    let remainingPrincipal;
    let paidInterest = 0;

    if (method === 0) {
      const r = monthlyRate;
      const monthlyPayment = this.data.result.monthlyPayment;
      const pow = Math.pow(1 + r, paidMonths);
      remainingPrincipal = principal * pow - monthlyPayment * ((pow - 1) / (r === 0 ? 1 : r));
      paidInterest = monthlyPayment * paidMonths - (principal - remainingPrincipal);
    } else {
      const monthlyPrincipal = principal / months;
      remainingPrincipal = principal - monthlyPrincipal * paidMonths;
      let bal = principal;
      for (let i = 0; i < paidMonths; i++) {
        paidInterest += bal * monthlyRate;
        bal -= monthlyPrincipal;
      }
    }

    const newPrincipal = Math.max(0, remainingPrincipal - prepayAmount);
    let newMonths = 0;
    let newInterest = 0;

    if (newPrincipal > 0) {
      if (method === 0) {
        const r = monthlyRate;
        const monthlyPayment = this.data.result.monthlyPayment;
        if (r === 0) {
          newMonths = Math.ceil(newPrincipal / monthlyPayment);
        } else {
          newMonths = Math.ceil(Math.log(monthlyPayment / (monthlyPayment - newPrincipal * r)) / Math.log(1 + r));
        }
        newInterest = monthlyPayment * newMonths - newPrincipal;
      } else {
        const monthlyPrincipal = principal / months;
        newMonths = Math.ceil(newPrincipal / monthlyPrincipal);
        let bal = newPrincipal;
        for (let i = 0; i < newMonths; i++) {
          newInterest += bal * monthlyRate;
          bal -= monthlyPrincipal;
        }
      }
    }

    const origTotalInterest = this.data.result.totalInterest;
    const savedInterest = origTotalInterest - paidInterest - newInterest;

    this.setData({
      prepayResult: {
        remainingPrincipal,
        newPrincipal,
        newMonths,
        savedInterest: Math.max(0, savedInterest),
        newPrincipalText: money(newPrincipal),
        savedInterestText: money(Math.max(0, savedInterest))
      }
    });
  },

  saveToHistory(result) {
    const list = localStore.get(KEY, []) || [];
    list.unshift({
      ...result,
      savedAt: Date.now()
    });
    localStore.set(KEY, list.slice(0, MAX));
    track.track('tool_save', { toolId: 'mortgage' });
    this.loadHistory();
  },

  loadHistory() {
    const list = localStore.get(KEY, []) || [];
    const history = list.map((item) => {
      let payText = item.monthlyText;
      if (!payText) {
        payText = item.monthlyPayment ? money(item.monthlyPayment) : item.firstPayment ? money(item.firstPayment) : '0.00';
      }
      let principalWan = item.principalWan;
      if (!principalWan) principalWan = Math.round((item.principal || 0) / 10000);
      return Object.assign({}, item, { payText, principalWan });
    });
    this.setData({ history });
  },

  toggleHistory() {
    this.setData({ showHistory: !this.data.showHistory });
  },

  clearHistory() {
    wx.showModal({
      title: '确认清空',
      content: '确定清空所有历史记录吗？',
      success: (res) => {
        if (res.confirm) {
          localStore.set(KEY, []);
          this.loadHistory();
        }
      }
    });
  },

  fmt(n) {
    return (n || 0).toFixed(2);
  }
});
