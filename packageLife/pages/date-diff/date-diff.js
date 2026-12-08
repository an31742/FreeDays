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

function parseDate(str) {
  const parts = (str || '').split('-');
  if (parts.length !== 3) return new Date(NaN);
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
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
    let start;
    let end;
    if (this.data.mode === 0) {
      start = parseDate(this.data.startDate);
      end = parseDate(this.data.endDate);
    } else {
      start = new Date();
      start.setHours(0, 0, 0, 0);
      end = parseDate(this.data.targetDate);
    }

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      wx.showToast({ title: '日期无效', icon: 'none' });
      return;
    }

    const ms = end.getTime() - start.getTime();
    const days = Math.round(ms / 86400000);
    const absDays = Math.abs(days);
    const ymd = diffYMD(start, end);
    const totalMonths = ymd.years * 12 + ymd.months;

    let daysText;
    if (days === 0) daysText = '就是今天';
    else daysText = (days > 0 ? '还有 ' : '已过 ') + absDays + ' 天';

    this.setData({
      result: {
        days,
        absDays,
        daysText,
        totalMonths,
        remainDays: Math.abs(ymd.days),
        years: Math.abs(ymd.years),
        months: Math.abs(ymd.months)
      }
    });
  }
});
