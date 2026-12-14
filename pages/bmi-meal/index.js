const foodDB = require('../../data/foodDB.js');
const mealPlan = require('../../data/mealPlan.js');

const MEAL_TABS = [
  { key: 'breakfast', name: '早餐' },
  { key: 'lunch', name: '午餐' },
  { key: 'dinner', name: '晚餐' },
  { key: 'snack', name: '加餐' }
];

const PIE_COLORS = {
  protein: '#4A90D9',
  carb: '#52C41A',
  fat: '#FAAD14'
};

function round1(n) {
  return Math.round(n * 10) / 10;
}

function classify(bmi) {
  if (bmi < 18.5) return { key: 'underweight', name: '偏瘦', cls: 'thin', range: '< 18.5' };
  if (bmi < 24) return { key: 'normal', name: '正常', cls: 'normal', range: '18.5 - 24' };
  if (bmi < 28) return { key: 'overweight', name: '超重', cls: 'over', range: '24 - 28' };
  return { key: 'obese', name: '肥胖', cls: 'obese', range: '≥ 28' };
}

function buildMeal(items) {
  let total = 0;
  const list = [];
  (items || []).forEach((item) => {
    const food = foodDB.getById(item.foodId);
    if (!food) return;
    const nut = foodDB.nutritionOf(food, item.grams);
    total += nut.calories;
    list.push({
      foodId: food.id,
      name: food.name,
      grams: item.grams,
      calories: nut.calories
    });
  });
  return { items: list, total: Math.round(total) };
}

function buildPlan(planKey) {
  const plan = mealPlan.bmiPlans[planKey];
  if (!plan) return null;

  const meals = {};
  let dayCalories = 0;
  let protein = 0;
  let carb = 0;
  let fat = 0;

  MEAL_TABS.forEach((tab) => {
    const meal = buildMeal(plan.meals[tab.key]);
    meals[tab.key] = meal;
    dayCalories += meal.total;
    (plan.meals[tab.key] || []).forEach((item) => {
      const food = foodDB.getById(item.foodId);
      if (!food) return;
      const k = item.grams / 100;
      protein += food.protein * k;
      carb += food.carb * k;
      fat += food.fat * k;
    });
  });

  protein = round1(protein);
  carb = round1(carb);
  fat = round1(fat);

  const pEnergy = protein * 4;
  const cEnergy = carb * 4;
  const fEnergy = fat * 9;
  const totalEnergy = pEnergy + cEnergy + fEnergy || 1;
  const pPct = Math.round((pEnergy / totalEnergy) * 100);
  const cPct = Math.round((cEnergy / totalEnergy) * 100);
  const fPct = Math.max(0, 100 - pPct - cPct);

  const pie = [
    { key: 'protein', name: '蛋白质', value: pEnergy, pct: pPct, grams: protein, color: PIE_COLORS.protein },
    { key: 'carb', name: '碳水', value: cEnergy, pct: cPct, grams: carb, color: PIE_COLORS.carb },
    { key: 'fat', name: '脂肪', value: fEnergy, pct: fPct, grams: fat, color: PIE_COLORS.fat }
  ];

  return {
    targetText: plan.targetCalories[0] + ' - ' + plan.targetCalories[1],
    macroText:
      '蛋白 ' +
      Math.round(plan.macroRatio.protein * 100) +
      '% · 碳水 ' +
      Math.round(plan.macroRatio.carb * 100) +
      '% · 脂肪 ' +
      Math.round(plan.macroRatio.fat * 100) +
      '%',
    meals,
    dayTotal: Math.round(dayCalories),
    pie,
    tips: plan.tips || []
  };
}

Page({
  data: {
    height: '',
    weight: '',
    result: null,
    mealTabs: MEAL_TABS,
    activeMeal: 'breakfast',
    currentMeal: { items: [], total: 0 },
    pieSize: 132
  },

  onLoad() {
    this.pieCanvas = null;
    this.pieCtx = null;
    this.pieDpr = 2;
    this.pieRetry = 3;
    let size = 132;
    try {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      size = Math.min(148, Math.round(info.windowWidth * 0.34));
    } catch (e) {}
    this.setData({ pieSize: size });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  calcBMI() {
    const h = parseFloat(this.data.height);
    const w = parseFloat(this.data.weight);
    if (!h || h <= 0 || !w || w <= 0) {
      wx.showToast({ title: '请输入身高和体重', icon: 'none' });
      return;
    }
    const bmi = w / Math.pow(h / 100, 2);
    const level = classify(bmi);
    const plan = buildPlan(level.key);
    if (!plan) {
      wx.showToast({ title: '暂无对应方案', icon: 'none' });
      return;
    }
    this.setData(
      {
        result: {
          bmi: bmi.toFixed(1),
          levelName: level.name,
          cls: level.cls,
          rangeText: level.range,
          targetText: plan.targetText,
          macroText: plan.macroText,
          meals: plan.meals,
          dayTotal: plan.dayTotal,
          pie: plan.pie,
          tips: plan.tips
        },
        activeMeal: 'breakfast',
        currentMeal: plan.meals.breakfast
      },
      () => {
        this.pieRetry = 3;
        wx.nextTick(() => this.initPie());
      }
    );
  },

  onMealTap(e) {
    const key = e.currentTarget.dataset.key;
    const result = this.data.result;
    if (!result || !result.meals[key]) return;
    this.setData({ activeMeal: key, currentMeal: result.meals[key] });
  },

  initPie() {
    const query = wx.createSelectorQuery();
    query
      .select('#macroPie')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          if (this.pieRetry > 0) {
            this.pieRetry -= 1;
            setTimeout(() => this.initPie(), 80);
          }
          return;
        }
        const canvas = res[0].node;
        let dpr = 2;
        try {
          const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
          dpr = info.pixelRatio || 2;
        } catch (e) {}
        const size = this.data.pieSize;
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
        this.pieCanvas = canvas;
        this.pieCtx = canvas.getContext('2d');
        this.pieDpr = dpr;
        this.drawPie();
      });
  },

  drawPie() {
    if (!this.pieCtx || !this.data.result) return;
    const ctx = this.pieCtx;
    const size = this.data.pieSize;
    const dpr = this.pieDpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const pie = this.data.result.pie || [];
    const total = pie.reduce((sum, item) => sum + item.value, 0);
    if (!total) return;

    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 2;
    let start = -Math.PI / 2;
    pie.forEach((item) => {
      const angle = (item.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + angle);
      ctx.closePath();
      ctx.fillStyle = item.color;
      ctx.fill();
      start += angle;
    });

    // 切片间白色细分隔线
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    let sep = -Math.PI / 2;
    pie.forEach((item) => {
      const angle = (item.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sep) * r, cy + Math.sin(sep) * r);
      ctx.stroke();
      sep += angle;
    });
  },

  onShareAppMessage() {
    return {
      title: 'BMI 食谱推荐：按身材给出一日三餐',
      path: '/pages/bmi-meal/index'
    };
  },

  onUnload() {
    if (this.pieCanvas) {
      this.pieCanvas.width = 0;
      this.pieCanvas.height = 0;
    }
    this.pieCanvas = null;
    this.pieCtx = null;
  }
});
