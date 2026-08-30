// utils/status.js
// 轻量事件存储：在线状态（'unknown' | true | false）+ 订阅通知。
// 解决启动竞态 —— 页面 onShow 订阅，登录/同步完成后收到通知再刷新，首屏不被异步登录阻塞。
let online = 'unknown';
const listeners = new Set();

function setOnline(value) {
  online = value;
  listeners.forEach((fn) => {
    try {
      fn(value);
    } catch (e) {
      // 单个订阅者异常不影响其他订阅者
    }
  });
}

function subscribe(fn) {
  if (typeof fn === 'function') {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }
  return () => {};
}

module.exports = {
  get online() {
    return online;
  },
  setOnline,
  subscribe
};
