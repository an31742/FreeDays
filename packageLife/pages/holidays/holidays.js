const holidays = require('../../../data/holidays.js');

const WEEK_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function dateText(str) {
  const d = holidays.parseDate(str);
  return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEK_NAMES[d.getDay()];
}

Page({
  data: {
    year: holidays.YEAR,
    next: null,
    list: []
  },

  onLoad() {
    const today = holidays.startOfToday();
    const list = holidays.HOLIDAYS.map((h) => {
      const left = holidays.daysLeft(h.date, today);
      const metaParts = [h.range];
      if (h.duration) metaParts.push(h.duration + ' 天');
      if (h.note) metaParts.push(h.note);
      return {
        name: h.name,
        date: h.date,
        daysLeft: left,
        isPast: left < 0,
        isNext: false,
        meta: metaParts.join(' · ')
      };
    });

    let next = null;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i].daysLeft >= 0) {
        list[i].isNext = true;
        next = list[i];
        break;
      }
    }

    this.setData({
      list,
      next: next
        ? { name: next.name, daysLeft: next.daysLeft, dateText: dateText(next.date) }
        : null
    });
  }
});
