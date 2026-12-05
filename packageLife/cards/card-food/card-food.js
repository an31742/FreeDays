const foods = require('../../data/food-dictionary.js');

Component({
  data: {
    food: '',
    index: 0
  },
  lifetimes: {
    attached() {
      this.roll();
    }
  },
  methods: {
    roll() {
      const len = foods.length;
      const idx = Math.floor(Math.random() * len);
      this.setData({ food: foods[idx], index: idx });
    }
  }
});
