Component({
  properties: {
    card: { type: Object, value: {} }
  },
  methods: {
    onTap() {
      const url = this.data.card && this.data.card.pageUrl;
      if (url) {
        wx.navigateTo({ url });
      }
    }
  }
});
