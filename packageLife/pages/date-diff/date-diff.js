function pad(n) {
  return n < 10 ? '0' + n : '' + n;
}

function fmtDate(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function diffYMD(start, end) {
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();
  if (days < 0) {
    months--;
    const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  return { years, months, days };
}

Page({
  data: {
    mode: 0,
    modeList: ['日期区间', '距离某天'],
    startDate: fmtDate(new Date()),
    endDate: fmtDate(new Date(Date.now() + 86400000 * 30)),
    targetDate: fmtDate(new Date(Date.now() + 86400000 * 100)),
    result: null
  },

  onModeChange(e) {
    this.setData({ mode: Number(e.detail.value), result: null });
  },

  onStartChange(e) {
    this.setData({ startDate: e.detail.value });
  },

  onEndChange(e) {
    this.setData({ endDate: e.detail.value });
  },

  onTargetChange(e) {
    this.setData({ targetDate: e.detail.value });
  },

  calculate() {
    let start, end;
    if (this.data.mode === 0) {
      start = new Date(this.data.startDate + 'T00:00:00');
      end = new Date(this.data.endDate + 'T00:00:00');
    } else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      start = today;
      end = new Date(this.data.targetDate + 'T00:00:00');
    }

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      wx.showToast({ title: '日期无效', icon: 'none' });
      return;
    }

    const ms = end.getTime() - start.getTime();
    const days = Math.round(ms / 86400000);
    const ymd = diffYMD(start, end);
    const totalMonths = ymd.years * 12 + ymd.months;

    this.setData({
      result: {
        days,
        totalMonths,
        remainDays: ymd.days,
        years: ymd.years,
        months: ymd.months,
        isFuture: days > 0
      }
    });
  }
});
