// services/sync.js
// 本地优先同步引擎：
//   push —— 把 syncStatus='pending' 的本地变更（含删除 tombstone）幂等推送到服务端
//   pull —— 拉取服务端增量（updatedAt > lastPullTime），LWW 应用并更新分类缓存
// 单例锁 + 防抖，避免并发 push/pull 与高频触发。
//
// 契约对齐后端：
//   POST /sync/push  { transactions:[{id,type,amount,categoryId,note,date,updatedAt,deletedAt}] }
//     -> { results:[{id,status:'created'|'updated'|'failed',serverUpdatedAt?,error?}], serverTime }
//   GET /sync/pull   ?since=<ISO>&limit=500
//     -> { transactions, categories, serverTime }
const storage = require('./storage.js');
const apiService = require('../utils/api.js');
const apiConfig = require('../config/api.js');
const track = require('../utils/track.js');

const PUSH_DEBOUNCE = 500;
const PUSH_BATCH = 100;
const PULL_LIMIT = 500;
const EPOCH = '1970-01-01T00:00:00.000Z';

let syncing = false;
let pushTimer = null;

function canSync() {
  return apiService.checkLoginStatus();
}

// 推送本地 pending 变更（≤100 条一批），成功后按服务端时间回写本地 updatedAt
async function pushNow() {
  if (!canSync()) return 0;
  const dirty = storage.getDirty(PUSH_BATCH);
  if (!dirty.length) return 0;

  const payload = dirty.map((t) => ({
    id: t.id,
    type: t.type,
    amount: t.amount,
    categoryId: t.categoryId,
    note: t.note || '',
    date: t.date,
    updatedAt: t.updatedAt,
    deletedAt: t.deletedAt || undefined
  }));

  try {
    const res = await apiService.post(apiConfig.endpoints.syncPush, { transactions: payload });
    if (res && res.code === 200 && res.data && Array.isArray(res.data.results)) {
      let confirmed = 0;
      res.data.results.forEach((r) => {
        if ((r.status === 'created' || r.status === 'updated') && r.id) {
          storage.confirmSynced(r.id, r.serverUpdatedAt);
          confirmed++;
        }
      });
      console.log('[sync] push 完成，确认', confirmed, '/', payload.length, '条');
      return confirmed;
    }
    return 0;
  } catch (e) {
    // 网络/未登录失败：保留 pending，稍后重试
    console.warn('[sync] push 失败，保留 pending 稍后重试:', (e && e.errMsg) || (e && e.message) || e);
    return 0;
  }
}

// 拉取服务端增量并 LWW 应用，更新 lastPullTime 游标与分类缓存
async function pullNow() {
  if (!canSync()) return false;
  const meta = storage.getMeta();
  const since = meta.lastPullTime || EPOCH;
  try {
    const res = await apiService.get(apiConfig.endpoints.syncPull, { since, limit: PULL_LIMIT });
    if (res && res.code === 200 && res.data) {
      const txns = res.data.transactions || [];
      txns.forEach((t) => storage.applyServerTxn(t));
      if (Array.isArray(res.data.categories)) storage.saveCategories(res.data.categories);
      if (res.data.serverTime) storage.setMeta({ lastPullTime: res.data.serverTime });
      if (txns.length) console.log('[sync] pull 完成，应用', txns.length, '条服务端变更');
      return true;
    }
    return false;
  } catch (e) {
    console.warn('[sync] pull 失败（离线或未登录）:', (e && e.errMsg) || (e && e.message) || e);
    return false;
  }
}

// 一次完整同步：先推后拉（单例锁内串行，避免并发）
async function syncAll() {
  if (syncing) return false;
  if (!canSync()) return false;
  syncing = true;
  try {
    await track.flush();
    await pushNow();
    await pullNow();
    return true;
  } finally {
    syncing = false;
  }
}

// 防抖入口：本地写入后 / 页面 onShow 调用
function sync() {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    syncAll();
  }, PUSH_DEBOUNCE);
}

// 立即同步：登录成功后调用
function syncNow() {
  return syncAll();
}

// 退出前台 / 页面卸载：若有 pending 立即清仓（不防抖）
function flush() {
  if (pushTimer) {
    clearTimeout(pushTimer);
    pushTimer = null;
  }
  if (canSync()) {
    syncAll();
  }
}

module.exports = { sync, syncNow, flush };
