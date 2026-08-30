// services/storage.js
// 本地优先存储层：所有记账数据先落小程序本地 storage，联网后由 services/sync.js 后台增量同步。
//
// 记录 schema：
//   { id, type:'income'|'expense', amount, categoryId, note, date:'YYYY-MM-DD',
//     createdAt, updatedAt, deletedAt|null, syncStatus:'pending'|'synced' }
//   - updatedAt 为 ISO 字符串，是 LWW（最后写入者胜）的比较基准
//   - syncStatus='pending' 表示本地有尚未推送的变更（含删除 tombstone）
//
// 旧数据迁移：读取 legacy key 'transactions'，为无 id/updatedAt 的记录补 id 并标记 pending，
//   保证旧数据不丢失、能随首次推送上行；迁移幂等（新 key 已存在则跳过）。

const TXN_KEY = 'acct_txns_v1';
const META_KEY = 'acct_meta_v1';
const CAT_KEY = 'acct_categories_v1';
const LEGACY_TXN_KEY = 'transactions';

// 默认分类：与后端 DEFAULT_CATEGORIES 对齐（id 一致，保证离线可记、同步不冲突）
const DEFAULT_CATEGORIES = [
  { id: 'salary', type: 'income', name: '工资', icon: '💰', color: '#52C41A', sort: 1, isSystem: true },
  { id: 'bonus', type: 'income', name: '奖金', icon: '🎁', color: '#52C41A', sort: 2, isSystem: true },
  { id: 'investment', type: 'income', name: '投资收益', icon: '📈', color: '#52C41A', sort: 3, isSystem: true },
  { id: 'other_income', type: 'income', name: '其他收入', icon: '💵', color: '#52C41A', sort: 99, isSystem: true },
  { id: 'food', type: 'expense', name: '餐饮', icon: '🍽️', color: '#FF6B6B', sort: 1, isSystem: true },
  { id: 'transport', type: 'expense', name: '交通', icon: '🚗', color: '#FF6B6B', sort: 2, isSystem: true },
  { id: 'shopping', type: 'expense', name: '购物', icon: '🛒', color: '#FF6B6B', sort: 3, isSystem: true },
  { id: 'entertainment', type: 'expense', name: '娱乐', icon: '🎬', color: '#FF6B6B', sort: 4, isSystem: true },
  { id: 'healthcare', type: 'expense', name: '医疗', icon: '🏥', color: '#FF6B6B', sort: 5, isSystem: true },
  { id: 'education', type: 'expense', name: '教育', icon: '📚', color: '#FF6B6B', sort: 6, isSystem: true },
  { id: 'housing', type: 'expense', name: '住房', icon: '🏠', color: '#FF6B6B', sort: 7, isSystem: true },
  { id: 'utilities', type: 'expense', name: '水电费', icon: '💡', color: '#FF6B6B', sort: 8, isSystem: true },
  { id: 'other_expense', type: 'expense', name: '其他支出', icon: '💸', color: '#FF6B6B', sort: 99, isSystem: true }
];

function nowISO() {
  return new Date().toISOString();
}

function toISO(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'number') return new Date(value).toISOString();
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function generateId() {
  return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function _load() {
  const val = wx.getStorageSync(TXN_KEY);
  return Array.isArray(val) ? val : [];
}

function _save(list) {
  wx.setStorageSync(TXN_KEY, list);
}

// ---------- 初始化 / 旧数据迁移 ----------

function normalizeLegacy(item) {
  if (!item || typeof item !== 'object') return null;
  const id = item.id || item.localId || generateId();
  const updatedAt = toISO(item.updatedAt) || toISO(item.updateTime) || toISO(item.createTime) || nowISO();
  return {
    id,
    type: item.type === 'income' ? 'income' : 'expense',
    amount: typeof item.amount === 'number' ? item.amount : (parseFloat(item.amount) || 0),
    categoryId: item.categoryId || '',
    note: item.note || '',
    date: item.date || '',
    createdAt: toISO(item.createdAt) || updatedAt,
    updatedAt,
    deletedAt: item.deletedAt ? toISO(item.deletedAt) : null,
    syncStatus: 'pending'
  };
}

// 幂等初始化：新 key 已存在则跳过；首次则迁移 legacy key 并写入默认分类（离线立即可用）
function init() {
  const existing = wx.getStorageSync(TXN_KEY);
  if (Array.isArray(existing)) return existing.length;

  const legacy = wx.getStorageSync(LEGACY_TXN_KEY);
  let list = [];
  if (Array.isArray(legacy) && legacy.length) {
    list = legacy.map(normalizeLegacy).filter(Boolean);
    console.log('[storage] 迁移旧本地数据:', list.length, '条');
  }
  wx.setStorageSync(TXN_KEY, list);

  const cats = wx.getStorageSync(CAT_KEY);
  if (!Array.isArray(cats) || cats.length === 0) {
    wx.setStorageSync(CAT_KEY, DEFAULT_CATEGORIES);
  }
  return list.length;
}

// ---------- 查询 ----------

function listAll() {
  return _load();
}

// 未删除的记录，按日期倒序（同日按更新时间倒序）
function list() {
  return _load()
    .filter((t) => !t.deletedAt)
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return a.updatedAt < b.updatedAt ? 1 : -1;
    });
}

function getById(id) {
  return _load().find((t) => t.id === id) || null;
}

function getByDateRange(startDate, endDate) {
  return list().filter((t) => {
    if (startDate && t.date < startDate) return false;
    if (endDate && t.date > endDate) return false;
    return true;
  });
}

function getByMonth(year, month) {
  const prefix = year + '-' + String(month).padStart(2, '0');
  return list().filter((t) => t.date.indexOf(prefix) === 0);
}

function getByYear(year) {
  const prefix = year + '-';
  return list().filter((t) => t.date.indexOf(prefix) === 0);
}

// ---------- 写入（本地优先，始终标 pending 等待推送） ----------

// LWW 写入：若本地已有一条同步过且更新时间更新的记录，则忽略本次旧写入，避免本地时钟回拨覆盖服务端数据
function upsert(record) {
  if (!record || typeof record !== 'object') return null;
  const list = _load();
  const now = nowISO();
  const id = record.id || record.localId || generateId();
  const idx = list.findIndex((t) => t.id === id);

  const normalized = {
    id,
    type: record.type === 'income' ? 'income' : 'expense',
    amount: typeof record.amount === 'number' ? record.amount : (parseFloat(record.amount) || 0),
    categoryId: record.categoryId || '',
    note: record.note || '',
    date: record.date || '',
    createdAt: toISO(record.createdAt) || now,
    updatedAt: toISO(record.updatedAt) || now,
    deletedAt: record.deletedAt ? toISO(record.deletedAt) : null,
    syncStatus: 'pending'
  };

  if (idx === -1) {
    list.push(normalized);
    _save(list);
    return normalized;
  }

  const existing = list[idx];
  if (existing.updatedAt && existing.syncStatus === 'synced' && normalized.updatedAt < existing.updatedAt) {
    return existing; // 服务端更新过的记录不允许本地旧写覆盖
  }
  const merged = Object.assign({}, existing, normalized, { syncStatus: 'pending' });
  list[idx] = merged;
  _save(list);
  return merged;
}

// 软删除：置 deletedAt 并标 pending，由 push 以 tombstone 形式同步到服务端
function remove(id) {
  const list = _load();
  const idx = list.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  if (list[idx].deletedAt) return false;
  list[idx].deletedAt = nowISO();
  list[idx].updatedAt = nowISO();
  list[idx].syncStatus = 'pending';
  _save(list);
  return true;
}

// ---------- 同步辅助 ----------

function getDirty(limit) {
  const dirty = _load()
    .filter((t) => t.syncStatus === 'pending')
    .sort((a, b) => (a.updatedAt < b.updatedAt ? -1 : 1));
  return limit && limit > 0 ? dirty.slice(0, limit) : dirty;
}

// push 成功后：标 synced，并把本地 updatedAt 对齐服务端返回的时间，保证后续 pull 不会再“撞”回来
function confirmSynced(id, serverUpdatedAt) {
  const list = _load();
  const idx = list.findIndex((t) => t.id === id);
  if (idx === -1) return;
  list[idx].syncStatus = 'synced';
  const iso = toISO(serverUpdatedAt);
  if (iso) list[idx].updatedAt = iso;
  _save(list);
}

// pull 后应用服务端记录（LWW：服务端 updatedAt >= 本地才应用；否则保留本地 pending 等待推送覆盖）
function applyServerTxn(txn) {
  if (!txn || !txn.id) return;
  const list = _load();
  const serverAt = toISO(txn.updatedAt);
  const idx = list.findIndex((t) => t.id === txn.id);

  if (idx === -1) {
    if (txn.deletedAt) return; // 未知记录的 tombstone 忽略
    list.push({
      id: txn.id,
      type: txn.type === 'income' ? 'income' : 'expense',
      amount: typeof txn.amount === 'number' ? txn.amount : (parseFloat(txn.amount) || 0),
      categoryId: txn.categoryId || '',
      note: txn.note || '',
      date: txn.date || '',
      createdAt: toISO(txn.createdAt) || serverAt || nowISO(),
      updatedAt: serverAt || nowISO(),
      deletedAt: null,
      syncStatus: 'synced'
    });
  } else {
    const local = list[idx];
    const localAt = local.updatedAt || '';
    if (!localAt || !serverAt || serverAt >= localAt) {
      if (txn.deletedAt) {
        local.deletedAt = toISO(txn.deletedAt) || nowISO();
        local.updatedAt = serverAt || local.updatedAt;
        local.syncStatus = 'synced';
      } else {
        list[idx] = Object.assign({}, local, {
          id: txn.id,
          type: txn.type === 'income' ? 'income' : 'expense',
          amount: typeof txn.amount === 'number' ? txn.amount : (parseFloat(txn.amount) || 0),
          categoryId: txn.categoryId || local.categoryId,
          note: txn.note !== undefined && txn.note !== null ? txn.note : local.note,
          date: txn.date || local.date,
          createdAt: toISO(txn.createdAt) || local.createdAt,
          updatedAt: serverAt || local.updatedAt,
          deletedAt: null,
          syncStatus: 'synced'
        });
      }
    }
  }
  _save(list);
}

// ---------- 统计（本地计算，供页面首屏/离线展示） ----------

function getStats(options) {
  const { startDate, endDate, type } = options || {};
  let income = 0;
  let expense = 0;
  let count = 0;
  _load().forEach((t) => {
    if (t.deletedAt) return;
    if (startDate && t.date < startDate) return;
    if (endDate && t.date > endDate) return;
    if (type && t.type !== type) return;
    const amt = typeof t.amount === 'number' ? t.amount : (parseFloat(t.amount) || 0);
    if (t.type === 'income') income += amt;
    else expense += amt;
    count++;
  });
  return { income, expense, balance: income - expense, count };
}

// 按分类聚合金额（供图表），返回 [{ categoryId, amount, count, percentage }]
function getCategoryStats(type, startDate, endDate) {
  const map = {};
  let total = 0;
  _load().forEach((t) => {
    if (t.deletedAt || t.type !== type) return;
    if (startDate && t.date < startDate) return;
    if (endDate && t.date > endDate) return;
    const amt = typeof t.amount === 'number' ? t.amount : (parseFloat(t.amount) || 0);
    map[t.categoryId] = map[t.categoryId] || { amount: 0, count: 0 };
    map[t.categoryId].amount += amt;
    map[t.categoryId].count++;
    total += amt;
  });
  return Object.keys(map)
    .map((categoryId) => ({
      categoryId,
      amount: map[categoryId].amount,
      count: map[categoryId].count,
      percentage: total > 0 ? map[categoryId].amount / total : 0
    }))
    .sort((a, b) => b.amount - a.amount);
}

// 年度 12 个月收支趋势
function getMonthlyTrend(year) {
  const months = [];
  const prefix = String(year) + '-';
  const yearList = _load().filter((t) => !t.deletedAt && t.date.indexOf(prefix) === 0);
  for (let m = 1; m <= 12; m++) {
    const monthPrefix = prefix + String(m).padStart(2, '0');
    let income = 0;
    let expense = 0;
    let count = 0;
    yearList.forEach((t) => {
      if (t.date.indexOf(monthPrefix) !== 0) return;
      const amt = typeof t.amount === 'number' ? t.amount : (parseFloat(t.amount) || 0);
      if (t.type === 'income') income += amt;
      else expense += amt;
      count++;
    });
    months.push({ month: m, income, expense, balance: income - expense, transactionCount: count });
  }
  return months;
}

// ---------- 分类缓存 ----------

function getCategories() {
  const list = wx.getStorageSync(CAT_KEY);
  return Array.isArray(list) && list.length ? list : DEFAULT_CATEGORIES;
}

function getCategoryMap() {
  const map = {};
  getCategories().forEach((c) => {
    map[c.id] = c;
  });
  return map;
}

function getCategoryInfo(type, categoryId) {
  const cat = getCategoryMap()[categoryId];
  return cat || { name: '其他', icon: '📝', color: '#C0C0C0' };
}

function saveCategories(list) {
  if (Array.isArray(list) && list.length) {
    wx.setStorageSync(CAT_KEY, list);
  }
}

// ---------- 同步元信息（lastPullTime 游标等） ----------

function getMeta() {
  return wx.getStorageSync(META_KEY) || {};
}

function setMeta(partial) {
  wx.setStorageSync(META_KEY, Object.assign(getMeta(), partial || {}));
}

module.exports = {
  init,
  list,
  listAll,
  getById,
  getByDateRange,
  getByMonth,
  getByYear,
  upsert,
  remove,
  getDirty,
  confirmSynced,
  applyServerTxn,
  getStats,
  getCategoryStats,
  getMonthlyTrend,
  getCategories,
  getCategoryMap,
  getCategoryInfo,
  saveCategories,
  getMeta,
  setMeta
};
