const localStore = require('../../../utils/localStore.js');
const track = require('../../../utils/track.js');

const KEY = 'tool_bmi_v1';
const MAX = 30;

const ACTIVITY_LEVELS = [
  { name: '久坐（办公室）', factor: 1.2 },
  { name: '轻度活动（每周1-3次）', factor: 1.375 },
  { name: '中度活动（每周3-5次）', factor: 1.55 },
  { name: '高度活动（每周6-7次）', factor: 1.725 },
  { name: '极高活动（体力劳动）', factor: 1.9 }
];

function bmiGrade(bmi) {
  if (bmi < 18.5) return { label: '偏瘦', cls: 'thin', advice: '建议增加营养摄入，适度增肌' };
  if (bmi < 24) return { label: '正常', cls: 'normal', advice: '继续保持健康的生活方式' };
  if (bmi < 28) return { label: '超重', cls: 'over', advice: '建议控制饮食，增加运动' };
  return { label: '肥胖', cls: 'obese', advice: '建议咨询医生，制定减重计划' };
}

Page({
  data: {
    tab: 0,
    tabList: ['BMI', 'BMR'],
    height: '',
    weight: '',
    gender: 0,
    genderList: ['男', '女'],
    age: '',
    activityIndex: 1,
    activityNames: ACTIVITY_LEVELS.map((a) => a.name),
    bmiResult: null,
    bmrResult: null,
    history: [],
    showHistory: false
  },

  onLoad() {
    this.loadHistory();
  },

  onTab(e) {
    this.setData({ tab: Number(e.currentTarget.dataset.idx) });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  onGenderChange(e) {
    this.setData({ gender: Number(e.detail.value) });
  },

  onActivityChange(e) {
    this.setData({ activityIndex: Number(e.detail.value) });
  },

  calcBMI() {
    const h = parseFloat(this.data.height);
    const w = parseFloat(this.data.weight);
    if (!h || h <= 0 || !w || w <= 0) {
      wx.showToast({ title: '请输入身高和体重', icon: 'none' });
      return;
    }
    const bmi = w / Math.pow(h / 100, 2);
    const grade = bmiGrade(bmi);
    const result = {
      bmi: bmi.toFixed(1),
      grade: grade.label,
      cls: grade.cls,
      advice: grade.advice,
      height: h,
      weight: w
    };
    this.setData({ bmiResult: result });
    this.saveHistory({ type: 'BMI', value: result.bmi, grade: grade.label, height: h, weight: w, savedAt: Date.now() });
  },

  calcBMR() {
    const h = parseFloat(this.data.height);
    const w = parseFloat(this.data.weight);
    const age = parseInt(this.data.age);
    if (!h || h <= 0 || !w || w <= 0 || !age || age <= 0) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }
    const isMale = this.data.gender === 0;
    const bmr = 10 * w + 6.25 * h - 5 * age + (isMale ? 5 : -161);
    const factor = ACTIVITY_LEVELS[this.data.activityIndex].factor;
    const tdee = bmr * factor;
    const result = {
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      activityName: ACTIVITY_LEVELS[this.data.activityIndex].name,
      suggest: Math.round(tdee),
      height: h,
      weight: w,
      age,
      gender: isMale ? '男' : '女'
    };
    this.setData({ bmrResult: result });
    this.saveHistory({ type: 'BMR', value: result.bmr, tdee: result.tdee, savedAt: Date.now() });
  },

  saveHistory(record) {
    const list = localStore.get(KEY, []) || [];
    record.savedLabel = this.fmtDate(record.savedAt);
    list.unshift(record);
    localStore.set(KEY, list.slice(0, MAX));
    track.track('tool_save', { toolId: 'bmi' });
    this.loadHistory();
  },

  loadHistory() {
    const list = localStore.get(KEY, []) || [];
    this.setData({ history: list });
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

  fmtDate(ts) {
    const d = new Date(ts);
    return d.getMonth() + 1 + '月' + d.getDate() + '日';
  }
});
