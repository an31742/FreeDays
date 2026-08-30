// config/api.js
//
// 环境自动检测：根据小程序当前版本自动选择后端环境，消灭硬编码 env='development'。
//   develop  -> 本地开发（微信开发者工具，默认 next-api 端口 9527）
//   trial    -> 体验版
//   release  -> 正式版
//
// 注意：真机预览在 develop 版本下无法访问 localhost，需使用体验版/正式版，
//       或勾选「不校验合法域名」并通过内网穿透访问本地服务。

function detectEnv() {
  try {
    const accountInfo = wx.getAccountInfoSync();
    const version =
      accountInfo && accountInfo.miniProgram && accountInfo.miniProgram.envVersion
        ? accountInfo.miniProgram.envVersion
        : 'develop';
    return version;
  } catch (e) {
    // 部分环境（旧基础库 / 异常场景）调用会抛错，退回开发环境
    return 'develop';
  }
}

const config = {
  // 开发环境配置
  development: {
    baseURL: 'http://localhost:9527/api', // 本地开发环境（next-api 端口）
    timeout: 10000,
    debug: true
  },

  // 测试/体验环境配置
  test: {
    baseURL: 'https://nextvite.vercel.app/api', // 体验版 API 域名
    timeout: 15000,
    debug: true
  },

  // 生产环境配置
  production: {
    baseURL: 'https://nextvite.vercel.app/api', // 正式版 API 域名
    timeout: 10000,
    debug: false
  }
};

const env = detectEnv();
const envMap = { develop: 'development', trial: 'test', release: 'production' };
const apiConfig = config[envMap[env]] || config.development;

module.exports = {
  ...apiConfig,
  env,

  // API 端点配置
  endpoints: {
    // 用户认证
    login: '/auth/login',
    refresh: '/auth/refresh',

    // 交易记录
    transactions: '/transactions',
    transaction: (id) => `/transactions/${id}`,

    // 统计分析
    monthlyStats: '/statistics/monthly',
    yearlyStats: '/statistics/yearly',
    rangeStats: '/statistics/range',

    // 分类管理
    categories: '/categories',

    // 数据同步（本地优先）
    syncPush: '/sync/push',
    syncPull: '/sync/pull',

    // 旧同步接口（已废弃，切换到本地优先后不再使用）
    syncTransactions: '/sync/transactions',
    syncIncremental: '/sync/incremental'
  }
};
