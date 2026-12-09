# FreeDays 项目现状 AI 提示词

> 用途：在新对话中粘贴此提示词，快速同步项目进度，让 AI 立即理解代码结构与约定。

---

## 一、项目概览

- **项目名称**：闲日工具盒（内部代号 FreeDays，微信小程序）
- **AppID**：wx37031fe607647fa3
- **核心功能**：① 首页工具盒（节日倒计时 + 18 个实用工具）② 记账本（本地优先架构，离线可用）
- **技术栈**：原生微信小程序（WXML / WXSS / JS），无第三方框架
- **后端**：next-api（本地端口 9527），体验/正式版部署在 nextvite.vercel.app
- **架构风格**：本地优先（Local-First）+ 后台增量同步（LWW 最后写入者胜）

---

## 二、架构分层（餐厅比喻）

| 层 | 角色 | 文件 | 职责 |
|---|---|---|---|
| 页面（服务员） | 接收用户输入、展示数据 | `pages/*` | 调用 service 读写，订阅状态 |
| 服务层（厨师） | 业务逻辑 + 本地存储 + 同步 | `services/storage.js`、`services/sync.js` | 本地 CRUD、统计、push/pull 同步 |
| API 层（采购员） | 网络请求 | `utils/api.js`、`api/transaction.js` | JWT 鉴权、自动刷新、401 重登 |
| 配置层 | 环境与端点 | `config/api.js` | 自动检测 develop/trial/release |
| 状态层 | 在线状态广播 | `utils/status.js` | 订阅/通知，解决启动竞态 |

**数据流向**：页面 → services/storage（本地立即生效）→ services/sync（后台 push/pull）→ 服务端

---

## 三、核心模块说明

### 1. app.js — 启动流程
1. `storage.init()`：幂等初始化本地存储（迁移旧 key `transactions` → `acct_txns_v1`，写入默认分类），**不阻塞首屏**
2. `autoLogin()`：异步登录，成功后 `setOnlineStatus(true)` + `sync.syncNow()`
3. `onHide()`：退出前台时 `sync.flush()` 清仓 pending 数据

### 2. services/storage.js — 本地存储层
- **存储 key**：`acct_txns_v1`（交易）、`acct_categories_v1`（分类）、`acct_meta_v1`（同步游标 lastPullTime）
- **交易记录 schema**：
  ```js
  {
    id, type: 'income'|'expense', amount, categoryId, note,
    date: 'YYYY-MM-DD', createdAt, updatedAt,  // ISO 字符串，LWW 比较基准
    deletedAt: null,                            // 软删除 tombstone
    syncStatus: 'pending'|'synced'              // pending = 待推送
  }
  ```
- **关键 API**：
  - `init()` — 幂等初始化 + 旧数据迁移
  - `list()` — 未删除记录，按日期倒序
  - `getByDateRange / getByMonth / getByYear` — 范围查询
  - `upsert(record)` — LWW 写入，始终标 pending；若本地 synced 记录更新时间更晚则忽略旧写
  - `remove(id)` — 软删除（置 deletedAt + pending）
  - `getDirty(limit)` — 获取 pending 记录用于 push
  - `confirmSynced(id, serverUpdatedAt)` — push 成功后回写 synced + 服务端时间
  - `applyServerTxn(txn)` — pull 时 LWW 应用服务端记录
  - `getStats / getCategoryStats / getMonthlyTrend` — 本地统计计算
  - `getCategories / getCategoryMap / getCategoryInfo` — 分类缓存

### 3. services/sync.js — 同步引擎
- `pushNow()`：批量（≤100 条）推送 pending 变更到 `POST /sync/push`，成功后 `confirmSynced`
- `pullNow()`：拉取 `updatedAt > lastPullTime` 的增量到 `GET /sync/pull?since=<ISO>&limit=500`，LWW 应用 + 更新分类缓存 + 更新游标
- `syncAll()`：单例锁内串行 push → pull
- `sync()`：防抖 500ms 入口（页面 onShow / 本地写入后调用）
- `syncNow()`：立即同步（登录成功后调用）
- `flush()`：退出前台时清仓（不防抖）

### 4. utils/api.js — API 请求工具
- 单例 `ApiService`，维护 access_token（存 `access_token`）
- `checkLoginStatus()`：解码 JWT exp 判断是否真正过期
- `isTokenNearExpiry()` + `tryRefresh()`：token 临近过期（5 分钟）自动用 refresh_token 换新
- 401 处理：`scheduleRelogin()` 防抖 1s + `loginLock` 并发只触发一次 wx.login
- 响应信封契约：`{ code, message, data?, error?, details?, timestamp }`，code===200 成功
- 网络失败静默 reject（本地优先场景离线是常态）

### 5. config/api.js — 环境配置
- `detectEnv()`：通过 `wx.getAccountInfoSync().miniProgram.envVersion` 自动检测
  - develop → development（localhost:9527）
  - trial → test（nextvite.vercel.app）
  - release → production（nextvite.vercel.app）
- endpoints：`login / refresh / transactions / transaction(id) / monthlyStats / yearlyStats / rangeStats / categories / syncPush / syncPull`

### 6. utils/status.js — 在线状态
- `online` 状态：`'unknown' | true | false`
- `setOnline(value)`：设置并广播
- `subscribe(fn)`：订阅，返回取消订阅函数
- 解决启动竞态：页面 onShow 订阅，登录完成后收到通知再刷新

---

## 四、页面清单

| 页面 | 路径 | 功能 |
|---|---|---|
| 首页（工具盒） | `pages/index/index` | 节日倒计时（本地数据 `data/holidays.js`，离线可用）+ 工具卡片网格 |
| 全年假期 | `packageLife/pages/holidays/holidays` | 2027 年法定节假日倒计时一览（本地数据 `data/holidays.js`，离线可用） |
| 记账本 | `pages/accounting/accounting` | 当月收支统计卡 + 最近 10 条交易 + 快速记账入口 + 查询面板 |
| 记账详情 | `pages/accounting-detail/accounting-detail` | add/edit/view 模式，保存先写本地再 sync.sync()，删除走软删除 |
| 账单列表 | `pages/transaction-list/transaction-list` | 月/年切换，统计 + 分类排行 + 年度趋势柱状图，本地分页 |
| 查询结果 | `pages/query-result/query-result` | 日/月/年查询结果，统计 + 分类占比 + 趋势图 |

**页面通用模式**：
- `onLoad` / `onShow`：先 `refreshData()` 读本地 → 再 `sync.sync()` 后台同步
- 订阅 `statusStore.subscribe()`：登录/同步完成后刷新
- `onHide` / `onUnload`：取消订阅

---

## 五、组件清单

| 组件 | 路径 | 用途 |
|---|---|---|
| amount-input | `components/amount-input` | 金额输入，实时 sanitize（去非法字符、单小数点、两位小数、禁小数点开头），触发 input/blur 事件 |
| transaction-item | `components/transaction-item` | 交易列表项，点击触发 `itemtap` 上抛 `{ id }` |
| bar-chart | `components/bar-chart` | 收入/支出双柱，按最大值归一化高度 |
| stats-card | `components/stats-card` | 收入/支出/结余三栏，结余正负自动着色 |
| category-icon | `components/category-icon` | 分类色块 + emoji，尺寸 sm/md |
| empty-state | `components/empty-state` | 空态/错误态，可选重试按钮 |

---

## 六、默认分类（与后端对齐）

**收入**：工资(salary)、奖金(bonus)、投资收益(investment)、其他收入(other_income)
**支出**：餐饮(food)、交通(transport)、购物(shopping)、娱乐(entertainment)、医疗(healthcare)、教育(education)、住房(housing)、水电费(utilities)、其他支出(other_expense)

---

## 七、关键约定与禁忌

1. **本地优先**：所有读写先操作 `services/storage.js`，再调用 `sync.sync()`，绝不直接调用 `api/transaction.js` 做记账 CRUD
2. **离线可用**：不要在页面里写「当前为离线模式」的拦截，本地数据始终可读写
3. **首屏不阻塞**：`autoLogin` 是异步的，不要 `await` 它来阻塞渲染
4. **LWW 冲突**：`updatedAt` 是比较基准，不要随意修改本地 synced 记录的 updatedAt
5. **软删除**：删除用 `storage.remove(id)` 置 tombstone，不要物理删除
6. **同步游标**：`lastPullTime` 由 pull 成功后的 `serverTime` 更新，不要手动改
7. **401 不 toast 轰炸**：由 `scheduleRelogin` 防抖统一处理
8. **不添加注释**：除非用户明确要求
9. **不主动改测试**：测试失败优先改业务代码

---

## 八、当前状态

- 本地优先架构已完整落地（storage + sync + status 订阅）
- 5 个页面均已切换为本地优先模式
- 6 个自定义组件已抽取复用
- 默认分类与后端对齐，离线立即可用
- 旧数据迁移（legacy key `transactions`）幂等处理

---

## 九、后续可能的方向

- 分类管理（自定义分类的增删改）
- 预算设置与超支提醒
- 多账本 / 多币种
- 数据导出（CSV / Excel）
- 首页节日数据的本地缓存
