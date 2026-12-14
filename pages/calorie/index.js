const foodDB = require('../../data/foodDB.js');
const localStore = require('../../utils/localStore.js');

const STORAGE_KEY = 'calorie_today_v1';
const MIN_GRAMS = 10;
const MAX_GRAMS = 500;

function todayStr() {
  const d = new Date();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
}

function clampGrams(value) {
  const n = parseFloat(value);
  if (!n || n <= 0) return null;
  return Math.min(MAX_GRAMS, Math.max(MIN_GRAMS, Math.round(n)));
}

Page({
  data: {
    query: '',
    matches: [],
    selected: null,
    grams: 100,
    gramsText: '100',
    nutrition: { calories: 0, protein: 0, fat: 0, carb: 0 },
    records: [],
    totalCalories: 0,
    swipedIndex: -1
  },

  onLoad() {
    this.touch = null;
    this.loadRecords();
  },

  loadRecords() {
    const saved = localStore.get(STORAGE_KEY, null);
    let records = [];
    if (saved && saved.date === todayStr() && Array.isArray(saved.items)) {
      records = saved.items;
    }
    this.setData({ records, totalCalories: this.sumCalories(records) });
  },

  persist(records) {
    localStore.set(STORAGE_KEY, { date: todayStr(), items: records });
  },

  sumCalories(records) {
    let total = 0;
    (records || []).forEach((r) => {
      total += Number(r.calories) || 0;
    });
    return Math.round(total);
  },

  onQueryInput(e) {
    const query = e.detail.value;
    const list = foodDB.searchByName(query, 8).map((f) => ({
      id: f.id,
      name: f.name,
      categoryName: foodDB.getCategoryName(f.category),
      calories: f.calories
    }));
    this.setData({ query, matches: list, swipedIndex: -1 });
  },

  onClear() {
    this.setData({ query: '', matches: [], selected: null });
  },

  onPick(e) {
    const index = Number(e.currentTarget.dataset.index);
    const match = this.data.matches[index];
    if (!match) return;
    const food = foodDB.getById(match.id);
    if (!food) return;
    const grams = 100;
    this.setData(
      {
        query: food.name,
        matches: [],
        selected: {
          id: food.id,
          name: food.name,
          categoryName: foodDB.getCategoryName(food.category),
          calories: food.calories,
          protein: food.protein,
          fat: food.fat,
          carb: food.carb
        },
        grams,
        gramsText: String(grams)
      },
      () => this.updateNutrition()
    );
  },

  updateNutrition() {
    const food = this.data.selected;
    if (!food) return;
    const nutrition = foodDB.nutritionOf(food, this.data.grams);
    this.setData({ nutrition });
  },

  onSlide(e) {
    const grams = e.detail.value;
    this.setData({ grams, gramsText: String(grams) }, () => this.updateNutrition());
  },

  onGramsInput(e) {
    const text = e.detail.value;
    const num = parseFloat(text);
    if (num >= MIN_GRAMS && num <= MAX_GRAMS) {
      this.setData({ gramsText: text, grams: num }, () => this.updateNutrition());
    } else {
      this.setData({ gramsText: text });
    }
  },

  onGramsBlur() {
    const clamped = clampGrams(this.data.gramsText);
    const grams = clamped || this.data.grams || 100;
    this.setData({ grams, gramsText: String(grams) }, () => this.updateNutrition());
  },

  addRecord() {
    const food = this.data.selected;
    if (!food) {
      wx.showToast({ title: '请先选择食物', icon: 'none' });
      return;
    }
    const grams = clampGrams(this.data.gramsText);
    if (!grams) {
      wx.showToast({ title: '请输入 10-500g 的重量', icon: 'none' });
      return;
    }
    const nutrition = foodDB.nutritionOf(food, grams);
    const record = {
      uid: Date.now() + '_' + Math.floor(Math.random() * 1000),
      foodId: food.id,
      name: food.name,
      grams,
      calories: nutrition.calories,
      protein: nutrition.protein,
      fat: nutrition.fat,
      carb: nutrition.carb
    };
    const records = [record].concat(this.data.records);
    this.persist(records);
    this.setData({
      records,
      totalCalories: this.sumCalories(records),
      swipedIndex: -1
    });
    wx.showToast({ title: '已加入今日记录', icon: 'success' });
  },

  onRecordTouchStart(e) {
    const t = e.touches[0];
    this.touch = {
      index: Number(e.currentTarget.dataset.index),
      startX: t.clientX,
      startY: t.clientY,
      lastDx: 0,
      moved: false
    };
  },

  onRecordTouchMove(e) {
    if (!this.touch) return;
    const t = e.touches[0];
    const dx = t.clientX - this.touch.startX;
    const dy = t.clientY - this.touch.startY;
    if (Math.abs(dy) > Math.abs(dx)) return;
    this.touch.lastDx = dx;
    if (Math.abs(dx) > 8) this.touch.moved = true;
  },

  onRecordTouchEnd() {
    if (!this.touch) return;
    const { index, lastDx, moved } = this.touch;
    this.touch = null;
    if (!moved) return;
    if (lastDx < -40) {
      this.setData({ swipedIndex: index });
    } else if (lastDx > 20) {
      this.setData({ swipedIndex: -1 });
    }
  },

  onRecordTap(e) {
    if (this.data.swipedIndex >= 0) {
      this.setData({ swipedIndex: -1 });
    }
  },

  onDeleteRecord(e) {
    const index = Number(e.currentTarget.dataset.index);
    const records = this.data.records.slice();
    records.splice(index, 1);
    this.persist(records);
    this.setData({
      records,
      totalCalories: this.sumCalories(records),
      swipedIndex: -1
    });
  },

  onShareAppMessage() {
    return {
      title: '卡路里计算：查食物热量，记录今天吃了什么',
      path: '/pages/calorie/index'
    };
  }
});
