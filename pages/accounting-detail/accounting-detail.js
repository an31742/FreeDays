// pages/accounting-detail/accounting-detail.js
// 本地优先记账详情页：保存永远先写本地（storage.upsert）再后台同步；删除走软删除 tombstone。
// 离线可用——不再抛「当前为离线模式」；view 模式直接读本地（含已同步下来的数据）。
const storage = require('../../services/storage.js');
const sync = require('../../services/sync.js');

Page({
  data: {
    // 页面模式：add-添加，edit-编辑，view-查看
    mode: 'add',
    // 交易类型：income-收入，expense-支出
    type: 'expense',
    // 金额（字符串，供 amount-input 组件绑定）
    amount: '',
    // 备注
    note: '',
    // 选中的分类
    selectedCategory: null,
    // 日期（YYYY-MM-DD）
    date: '',
    expenseCategories: [],
    incomeCategories: [],
    // 当前交易记录ID（编辑/查看/删除模式下使用）
    transactionId: null
  },

  onLoad(options) {
    this.setData({
      date: this.formatDateForInput(new Date())
    });

    this.loadCategories();

    if (options && options.type) {
      this.setData({ type: options.type });
    }

    if (options && options.categoryId) {
      const currentType = options.type || this.data.type;
      const categories = currentType === 'income' ? this.data.incomeCategories : this.data.expenseCategories;
      const category = categories.find((cat) => cat.id === options.categoryId);
      if (category) {
        this.setData({ selectedCategory: category });
      }
    }

    if (options && options.mode) {
      this.setData({ mode: options.mode });
    }

    if (options && options.id) {
      this.setData({ transactionId: options.id });
      this.loadTransaction(options.id);
    }

    this.updateNavigationTitle();
  },

  // 分类：读本地缓存（由同步引擎 pull 时更新），离线也有默认分类可用
  loadCategories() {
    const cats = storage.getCategories();
    this.setData({
      incomeCategories: cats.filter((c) => c.type === 'income'),
      expenseCategories: cats.filter((c) => c.type === 'expense')
    });
  },

  updateNavigationTitle() {
    let title = '';
    switch (this.data.mode) {
      case 'add':
        title = this.data.type === 'income' ? '记收入' : '记支出';
        break;
      case 'edit':
        title = '编辑记录';
        break;
      case 'view':
        title = '交易详情';
        break;
    }
    wx.setNavigationBarTitle({ title });
  },

  // 加载交易记录（编辑/查看模式）：本地优先，含同步下来的数据
  loadTransaction(id) {
    if (!id) return;
    const transaction = storage.getById(id);
    if (!transaction) {
      wx.showToast({ title: '记录不存在', icon: 'none' });
      return;
    }
    const categories = transaction.type === 'income' ? this.data.incomeCategories : this.data.expenseCategories;
    const category = categories.find((cat) => cat.id === transaction.categoryId);
    this.setData({
      type: transaction.type,
      amount: transaction.amount !== undefined && transaction.amount !== null ? transaction.amount.toString() : '',
      note: transaction.note || '',
      selectedCategory: category || null,
      date: transaction.date || this.data.date
    });
  },

  // 切换收支类型
  switchType(e) {
    const type = e.currentTarget.dataset.type;
    if (!type || (type !== 'income' && type !== 'expense')) return;
    this.setData({ type, selectedCategory: null });
    this.updateNavigationTitle();
  },

  // 选择分类
  selectCategory(e) {
    const categoryId = e.currentTarget.dataset.id;
    if (!categoryId) return;
    const categories = this.data.type === 'income' ? this.data.incomeCategories : this.data.expenseCategories;
    const category = categories.find((cat) => cat.id === categoryId);
    if (!category) return;
    this.setData({ selectedCategory: category });
  },

  // amount-input 组件上抛（组件内已实时校验+格式化）
  onAmountInput(e) {
    this.setData({ amount: e.detail.value });
  },

  onAmountBlur(e) {
    this.setData({ amount: e.detail.value });
  },

  onNoteInput(e) {
    this.setData({ note: e.detail.value });
  },

  onDateChange(e) {
    this.setData({ date: e.detail.value });
  },

  // 保存：永远先写本地，再触发后台同步（防抖）。离线/弱网下一样成功。
  saveTransaction() {
    const amountValue = this.data.amount;
    if (amountValue === '' || amountValue === null || amountValue === undefined) {
      wx.showToast({ title: '请输入金额', icon: 'none' });
      return;
    }

    const amount = parseFloat(amountValue);
    if (isNaN(amount) || amount <= 0) {
      wx.showToast({ title: '请输入有效金额', icon: 'none' });
      return;
    }

    if (!this.data.selectedCategory) {
      wx.showToast({ title: '请选择分类', icon: 'none' });
      return;
    }

    const record = {
      id: this.data.transactionId || undefined,
      type: this.data.type,
      amount,
      categoryId: this.data.selectedCategory.id,
      note: this.data.note.trim(),
      date: this.data.date
    };

    storage.upsert(record);
    sync.sync();

    wx.showToast({ title: this.data.mode === 'add' ? '记账成功' : '保存成功', icon: 'success' });
    setTimeout(() => { wx.navigateBack(); }, 600);
  },

  // 删除：软删除 tombstone，后台同步
  deleteTransaction() {
    wx.showModal({
      title: '确认删除',
      content: '删除后无法恢复，确定要删除这条记录吗？',
      success: (res) => {
        if (!res.confirm) return;
        const removed = storage.remove(this.data.transactionId);
        if (!removed) {
          wx.showToast({ title: '记录不存在', icon: 'none' });
          return;
        }
        sync.sync();
        wx.showToast({ title: '删除成功', icon: 'success' });
        setTimeout(() => { wx.navigateBack(); }, 600);
      }
    });
  },

  // 进入编辑模式
  enterEditMode() {
    this.setData({ mode: 'edit' });
    this.updateNavigationTitle();
  },

  // 格式化日期为YYYY-MM-DD格式
  formatDateForInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
});
