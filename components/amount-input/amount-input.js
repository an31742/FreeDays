// components/amount-input/amount-input.js
// 金额输入：带 value 双向绑定 + 实时校验（去非法字符、单小数点、两位小数、禁小数点开头）。
// 修复旧版「输入事件不做处理 + blur 才 setData」导致的格式化死代码 bug。
Component({
  properties: {
    value: { type: String, value: '' },
    disabled: { type: Boolean, value: false }
  },
  data: {
    current: ''
  },
  observers: {
    value(v) {
      this.setData({ current: v || '' });
    }
  },
  methods: {
    sanitize(v) {
      let s = (v || '').toString();
      s = s.replace(/[^\d.]/g, '');
      const parts = s.split('.');
      if (parts.length > 2) s = parts[0] + '.' + parts.slice(1).join('');
      if (parts[1] && parts[1].length > 2) s = parts[0] + '.' + parts[1].substring(0, 2);
      if (s.startsWith('.')) s = '0' + s;
      return s;
    },
    onInput(e) {
      const raw = (e.detail.value || '').toString();
      const cleaned = this.sanitize(raw);
      if (cleaned !== raw) {
        this.setData({ current: cleaned });
      }
      this.triggerEvent('input', { value: cleaned });
    },
    onBlur(e) {
      let v = (e.detail.value || '').toString();
      if (v === '.') v = '';
      if (v.endsWith('.') && v.length > 1) v = v.slice(0, -1);
      if (v !== this.data.current) {
        this.setData({ current: v });
      }
      this.triggerEvent('blur', { value: v });
    }
  }
});
