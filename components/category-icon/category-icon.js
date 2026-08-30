// components/category-icon/category-icon.js
// 分类图标：色块 + emoji，尺寸 sm(72rpx) / md(100rpx)。吸收 4 处重复的分类图标。
Component({
  properties: {
    category: { type: Object, value: null },
    size: { type: String, value: 'md' } // 'sm' | 'md'
  },
  data: {
    display: { icon: '📝', color: '#C0C0C0' }
  },
  observers: {
    category(cat) {
      const c = cat || {};
      this.setData({ display: { icon: c.icon || '📝', color: c.color || '#C0C0C0' } });
    }
  }
});
