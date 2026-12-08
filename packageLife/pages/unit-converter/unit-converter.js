const CATEGORIES = {
  length: {
    name: '长度',
    units: [
      { key: 'mm', name: '毫米', factor: 0.001 },
      { key: 'cm', name: '厘米', factor: 0.01 },
      { key: 'dm', name: '分米', factor: 0.1 },
      { key: 'm', name: '米', factor: 1 },
      { key: 'km', name: '千米', factor: 1000 },
      { key: 'inch', name: '英寸', factor: 0.0254 },
      { key: 'foot', name: '英尺', factor: 0.3048 },
      { key: 'yard', name: '码', factor: 0.9144 },
      { key: 'mile', name: '英里', factor: 1609.344 },
      { key: 'li', name: '里', factor: 500 },
      { key: 'zhang', name: '丈', factor: 3.3333 },
      { key: 'chi', name: '尺', factor: 0.33333 },
      { key: 'cun', name: '寸', factor: 0.033333 }
    ]
  },
  weight: {
    name: '重量',
    units: [
      { key: 'mg', name: '毫克', factor: 0.001 },
      { key: 'g', name: '克', factor: 1 },
      { key: 'kg', name: '千克', factor: 1000 },
      { key: 't', name: '吨', factor: 1e6 },
      { key: 'jin', name: '斤', factor: 500 },
      { key: 'liang', name: '两', factor: 50 },
      { key: 'qian', name: '钱', factor: 5 },
      { key: 'oz', name: '盎司', factor: 28.3495 },
      { key: 'lb', name: '磅', factor: 453.592 },
      { key: 'stone', name: '英石', factor: 6350.29 }
    ]
  },
  area: {
    name: '面积',
    units: [
      { key: 'mm2', name: '平方毫米', factor: 1e-6 },
      { key: 'cm2', name: '平方厘米', factor: 1e-4 },
      { key: 'dm2', name: '平方分米', factor: 0.01 },
      { key: 'm2', name: '平方米', factor: 1 },
      { key: 'km2', name: '平方千米', factor: 1e6 },
      { key: 'hectare', name: '公顷', factor: 1e4 },
      { key: 'mu', name: '亩', factor: 666.667 },
      { key: 'sqft', name: '平方英尺', factor: 0.092903 },
      { key: 'sqyd', name: '平方码', factor: 0.836127 },
      { key: 'acre', name: '英亩', factor: 4046.86 }
    ]
  },
  volume: {
    name: '体积',
    units: [
      { key: 'ml', name: '毫升', factor: 0.001 },
      { key: 'l', name: '升', factor: 1 },
      { key: 'm3', name: '立方米', factor: 1000 },
      { key: 'cm3', name: '立方厘米', factor: 0.001 },
      { key: 'cuft', name: '立方英尺', factor: 28.3168 },
      { key: 'gal_us', name: '加仑(美)', factor: 3.78541 },
      { key: 'gal_uk', name: '加仑(英)', factor: 4.54609 },
      { key: 'cup', name: '杯', factor: 0.236588 }
    ]
  },
  temperature: {
    name: '温度',
    units: [
      { key: 'c', name: '摄氏度' },
      { key: 'f', name: '华氏度' },
      { key: 'k', name: '开尔文' }
    ],
    special: true
  },
  speed: {
    name: '速度',
    units: [
      { key: 'mps', name: '米/秒', factor: 1 },
      { key: 'kmh', name: '千米/时', factor: 0.277778 },
      { key: 'mph', name: '英里/时', factor: 0.44704 },
      { key: 'kn', name: '节', factor: 0.514444 },
      { key: 'fps', name: '英尺/秒', factor: 0.3048 },
      { key: 'mach', name: '马赫', factor: 340.29 }
    ]
  },
  data: {
    name: '数据存储',
    units: [
      { key: 'bit', name: '位', factor: 0.125 },
      { key: 'B', name: '字节', factor: 1 },
      { key: 'KB', name: 'KB', factor: 1024 },
      { key: 'MB', name: 'MB', factor: 1048576 },
      { key: 'GB', name: 'GB', factor: 1073741824 },
      { key: 'TB', name: 'TB', factor: 1099511627776 },
      { key: 'PB', name: 'PB', factor: 1125899906842624 }
    ]
  }
};

function convertTemperature(value, from, to) {
  let c;
  if (from === 'c') c = value;
  else if (from === 'f') c = (value - 32) * 5 / 9;
  else c = value - 273.15;
  if (to === 'c') return c;
  if (to === 'f') return c * 9 / 5 + 32;
  return c + 273.15;
}

Page({
  data: {
    categories: Object.keys(CATEGORIES),
    categoryNames: Object.values(CATEGORIES).map((c) => c.name),
    categoryIndex: 0,
    currentUnits: [],
    unitNames: [],
    sourceIndex: 0,
    inputValue: '1',
    results: []
  },

  onLoad() {
    this.setCategory(0);
  },

  setCategory(idx) {
    const key = this.data.categories[idx];
    const units = CATEGORIES[key].units;
    this.setData({
      categoryIndex: idx,
      currentUnits: units,
      unitNames: units.map((u) => u.name),
      sourceIndex: 0
    });
    this.convert();
  },

  onCategoryChange(e) {
    this.setCategory(Number(e.detail.value));
  },

  onSourceChange(e) {
    this.setData({ sourceIndex: Number(e.detail.value) }, () => this.convert());
  },

  onInput(e) {
    const value = e.detail.value;
    this.setData({ inputValue: value });
    if (this._convertTimer) clearTimeout(this._convertTimer);
    this._convertTimer = setTimeout(() => {
      this._convertTimer = null;
      this.convert();
    }, 120);
  },

  onResultTap(e) {
    const idx = e.currentTarget.dataset.idx;
    const value = this.data.results[idx].value;
    this.setData({ sourceIndex: idx, inputValue: String(value) }, () => this.convert());
  },

  convert() {
    const value = parseFloat(this.data.inputValue);
    if (isNaN(value)) {
      this.setData({ results: [] });
      return;
    }
    const cat = CATEGORIES[this.data.categories[this.data.categoryIndex]];
    const units = this.data.currentUnits;
    const sourceUnit = units[this.data.sourceIndex];
    const results = units.map((u) => {
      let v;
      if (cat.special) {
        v = convertTemperature(value, sourceUnit.key, u.key);
      } else {
        const base = value * sourceUnit.factor;
        v = base / u.factor;
      }
      return {
        name: u.name,
        value: v,
        display: this.formatNum(v)
      };
    });
    this.setData({ results });
  },

  formatNum(n) {
    if (n === 0) return '0';
    const abs = Math.abs(n);
    if (abs >= 1e12) return n.toExponential(4);
    if (abs < 1e-6) return n.toExponential(4);
    const s = n.toPrecision(10);
    return parseFloat(s).toString();
  },

  onUnload() {
    if (this._convertTimer) {
      clearTimeout(this._convertTimer);
      this._convertTimer = null;
    }
  }
});
