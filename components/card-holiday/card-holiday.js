const apiService = require('../../utils/api.js');

Component({
  data: {
    days: 0,
    name: '',
    loading: true
  },
  lifetimes: {
    attached() {
      this.load();
    }
  },
  methods: {
    async load() {
      try {
        const res = await apiService.get('/festivals');
        if (res.code === 200 && Array.isArray(res.data) && res.data.length) {
          this.calcNext(res.data);
          return;
        }
        throw new Error('no data');
      } catch (e) {
        this.calcNext(this.getFallback());
      }
    },
    getFallback() {
      return [
        { name: '春节', date: '2026-02-15' },
        { name: '清明节', date: '2026-04-04' },
        { name: '劳动节', date: '2026-05-01' },
        { name: '端午节', date: '2026-06-19' },
        { name: '中秋节', date: '2026-09-25' },
        { name: '国庆节', date: '2026-10-01' }
      ];
    },
    calcNext(festivals) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let next = null;
      festivals.forEach((f) => {
        const d = new Date(f.date);
        d.setHours(0, 0, 0, 0);
        if (d.getTime() >= today.getTime()) {
          if (!next || d.getTime() < next.date.getTime()) {
            next = { name: f.name, date: d };
          }
        }
      });
      if (!next) {
        this.setData({ loading: false, days: 0, name: '暂无假期' });
        return;
      }
      const diff = Math.ceil((next.date.getTime() - today.getTime()) / 86400000);
      this.setData({ loading: false, days: diff, name: next.name });
    }
  }
});
