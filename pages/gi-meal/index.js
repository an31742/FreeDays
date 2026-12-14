const foodDB = require('../../data/foodDB.js');
const mealPlan = require('../../data/mealPlan.js');

const QUICK_NAMES = ['米饭', '苹果', '燕麦片', '西兰花', '豆腐', '香蕉'];
const MEAL_TABS = [
  { key: 'breakfast', name: '早餐' },
  { key: 'lunch', name: '午餐' },
  { key: 'dinner', name: '晚餐' },
  { key: 'snack', name: '加餐' }
];

// 升糖等级：高GI > 70，中GI 56-69，低GI < 56；0 视为无明确 GI 数据
function giLevel(gi) {
  if (!gi || gi <= 0) return { cls: 'unknown', label: '未收录', text: '—' };
  if (gi > 70) return { cls: 'high', label: '高GI', text: String(gi) };
  if (gi >= 56) return { cls: 'medium', label: '中GI', text: String(gi) };
  return { cls: 'low', label: '低GI', text: String(gi) };
}

function buildPlan() {
  const plan = mealPlan.bloodSugarPlan.lowGI;
  const meals = MEAL_TABS.map((tab) => {
    const raw = plan.meals[tab.key] || [];
    let total = 0;
    const items = [];
    raw.forEach((item) => {
      const food = foodDB.getById(item.foodId);
      if (!food) return;
      const nut = foodDB.nutritionOf(food, item.grams);
      total += nut.calories;
      const lv = giLevel(food.gi);
      items.push({
        foodId: food.id,
        name: food.name,
        grams: item.grams,
        calories: nut.calories,
        gi: food.gi,
        giText: lv.text,
        levelCls: lv.cls,
        levelLabel: lv.label,
        warn: food.gi > 70
      });
    });
    return { key: tab.key, name: tab.name, items, total: Math.round(total) };
  });
  return {
    meals,
    tips: plan.tips || [],
    targetText: plan.targetCalories[0] + ' - ' + plan.targetCalories[1]
  };
}

Page({
  data: {
    keyword: '',
    results: [],
    quickNames: QUICK_NAMES,
    plan: { meals: [], tips: [], targetText: '' }
  },

  onLoad() {
    this.setData({ plan: buildPlan() });
  },

  onKeywordInput(e) {
    this.applyKeyword(e.detail.value);
  },

  onQuickTap(e) {
    const name = e.currentTarget.dataset.name;
    this.setData({ keyword: name });
    this.applyKeyword(name);
  },

  onClearKeyword() {
    this.applyKeyword('');
  },

  applyKeyword(keyword) {
    const q = (keyword || '').trim();
    const results = foodDB.searchByName(q, 8).map((f) => {
      const lv = giLevel(f.gi);
      return {
        id: f.id,
        name: f.name,
        categoryName: foodDB.getCategoryName(f.category),
        giText: lv.text,
        levelCls: lv.cls,
        levelLabel: lv.label
      };
    });
    this.setData({ keyword, results });
  },

  onShareAppMessage() {
    return {
      title: '血糖友好食谱：查食物 GI，吃得更稳',
      path: '/pages/gi-meal/index'
    };
  }
});
