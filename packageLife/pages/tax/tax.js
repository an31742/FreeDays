const TAX_TABLE = [
  { max: 3000, rate: 0.03, deduct: 0 },
  { max: 12000, rate: 0.10, deduct: 210 },
  { max: 25000, rate: 0.20, deduct: 1410 },
  { max: 35000, rate: 0.25, deduct: 2660 },
  { max: 55000, rate: 0.30, deduct: 4410 },
  { max: 80000, rate: 0.35, deduct: 7160 },
  { max: Infinity, rate: 0.45, deduct: 15160 }
];

const DEDUCT_ITEMS = [
  { key: 'children', name: '子女教育', amount: 2000 },
  { key: 'mortgage', name: '住房贷款利息', amount: 1000 },
  { key: 'rent', name: '住房租金', amount: 1500 },
  { key: 'elderly', name: '赡养老人', amount: 3000 },
  { key: 'education', name: '继续教育', amount: 400 },
  { key: 'medical', name: '大病医疗', amount: 80000 }
];

Page({
  data: {
    salary: '',
    socialBase: '',
    fundRatio: '12',
    deductItems: DEDUCT_ITEMS.map((d) => ({ ...d, checked: false, value: d.amount })),
    result: null
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  onDeductChange(e) {
    const idx = e.currentTarget.dataset.idx;
    const checked = e.detail.value;
    const items = this.data.deductItems.slice();
    items[idx].checked = checked;
    this.setData({ deductItems: items });
  },

  onDeductAmount(e) {
    const idx = e.currentTarget.dataset.idx;
    const items = this.data.deductItems.slice();
    items[idx].value = parseFloat(e.detail.value) || 0;
    this.setData({ deductItems: items });
  },

  calculate() {
    const salary = parseFloat(this.data.salary);
    const socialBase = parseFloat(this.data.socialBase) || salary;
    const fundRatio = (parseFloat(this.data.fundRatio) || 0) / 100;

    if (!salary || salary <= 0) {
      wx.showToast({ title: '请输入月薪', icon: 'none' });
      return;
    }

    const socialPersonal = socialBase * 0.105;
    const fundPersonal = socialBase * fundRatio;

    let specialDeduct = 0;
    this.data.deductItems.forEach((d) => {
      if (d.checked) specialDeduct += Number(d.value) || 0;
    });

    const threshold = 5000;
    const taxable = Math.max(0, salary - threshold - socialPersonal - fundPersonal - specialDeduct);

    let rate = 0, deduct = 0;
    for (let i = 0; i < TAX_TABLE.length; i++) {
      if (taxable <= TAX_TABLE[i].max) {
        rate = TAX_TABLE[i].rate;
        deduct = TAX_TABLE[i].deduct;
        break;
      }
    }

    const tax = Math.max(0, taxable * rate - deduct);
    const netSalary = salary - socialPersonal - fundPersonal - tax;

    this.setData({
      result: {
        salary,
        socialPersonal,
        fundPersonal,
        specialDeduct,
        taxable,
        taxableText: taxable.toFixed(2),
        rate: rate * 100,
        deduct,
        deductText: deduct.toFixed(2),
        tax,
        taxText: tax.toFixed(2),
        socialText: socialPersonal.toFixed(2),
        fundText: fundPersonal.toFixed(2),
        netSalary,
        netText: netSalary.toFixed(2)
      }
    });
  }
});
