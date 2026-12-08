const track = require('../../utils/track.js');

Component({
  properties: {
    adUnitId: {
      type: String,
      value: ''
    },
    size: {
      type: String,
      value: 'small'
    },
    slot: {
      type: String,
      value: 'default'
    }
  },

  data: {
    enabled: false
  },

  lifetimes: {
    attached() {
      const app = getApp();
      const switchOn = !!(app && app.globalData && app.globalData.adEnabled);
      this.setData({ enabled: switchOn && !!this.data.adUnitId });
    }
  },

  methods: {
    onAdLoad() {
      if (!this.data.enabled) return;
      track.track('ad_show', { adSlot: this.data.slot });
    },

    onAdError(e) {
      if (!this.data.enabled) return;
      const errCode = e && e.detail && e.detail.errCode ? e.detail.errCode : 0;
      track.track('ad_error', { adSlot: this.data.slot, errCode });
    },

    onAdClose() {
      if (!this.data.enabled) return;
      track.track('ad_close', { adSlot: this.data.slot });
    },

    onTap() {
      if (!this.data.enabled) return;
      track.track('ad_click', { adSlot: this.data.slot });
    }
  }
});
