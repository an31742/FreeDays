// 2027 年法定节假日，数据来源：国办发明电〔2026〕10 号
const YEAR = 2027;

const HOLIDAYS = [
  { name: '元旦', date: '2027-01-01', range: '1月1日 - 1月3日', duration: 3 },
  { name: '除夕', date: '2027-02-05', range: '2月5日', note: '春节假期首日' },
  { name: '春节', date: '2027-02-06', range: '2月5日 - 2月13日', duration: 9, note: '正月初一' },
  { name: '清明节', date: '2027-04-03', range: '4月3日 - 4月5日', duration: 3 },
  { name: '劳动节', date: '2027-05-01', range: '5月1日 - 5月5日', duration: 5 },
  { name: '端午节', date: '2027-06-09', range: '6月9日', duration: 1 },
  { name: '中秋节', date: '2027-09-15', range: '9月15日', duration: 1 },
  { name: '国庆节', date: '2027-10-01', range: '10月1日 - 10月7日', duration: 7 }
];

function parseDate(str) {
  const parts = (str || '').split('-');
  if (parts.length !== 3) return new Date(NaN);
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysLeft(dateStr, today) {
  const base = today || startOfToday();
  return Math.round((parseDate(dateStr).getTime() - base.getTime()) / 86400000);
}

function getNextHoliday(today) {
  const base = today || startOfToday();
  for (let i = 0; i < HOLIDAYS.length; i += 1) {
    const left = daysLeft(HOLIDAYS[i].date, base);
    if (left >= 0) {
      return Object.assign({}, HOLIDAYS[i], { daysLeft: left });
    }
  }
  return null;
}

module.exports = { YEAR, HOLIDAYS, parseDate, startOfToday, daysLeft, getNextHoliday };
