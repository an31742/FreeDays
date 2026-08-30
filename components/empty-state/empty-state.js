// components/empty-state/empty-state.js
// 空态 / 错误态：图标 + 文案 + 可选提示 + 可选重试按钮。
Component({
  properties: {
    icon: { type: String, value: '📊' },
    text: { type: String, value: '暂无数据' },
    hint: { type: String, value: '' },
    showRetry: { type: Boolean, value: false }
  },
  methods: {
    onRetry() {
      this.triggerEvent('retry');
    }
  }
});
