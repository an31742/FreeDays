const holidays = require('../../data/holidays.js');

Component({
  data: {
    days: 0,
    name: '',
    hasNext: true
  },
  lifetimes: {
    attached() {
      const next = holidays.getNextHoliday();
      if (!next) {
        this.setData({ hasNext: false, name: '暂无假期' });
        return;
      }
      this.setData({ hasNext: true, days: next.daysLeft, name: next.name });
    }
  }
});
