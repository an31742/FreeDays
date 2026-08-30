// api/transaction.js
// 服务端 API 客户端（薄封装）。本地优先架构下，页面读写主要走 services/storage.js + services/sync.js，
// 此模块保留服务端 CRUD 能力，并补齐此前缺失的 getByDateRange（历史查询曾因此全部报错）。
const apiService = require('../utils/api.js');
const apiConfig = require('../config/api.js');

class TransactionAPI {
  async create(transactionData) {
    const response = await apiService.post(apiConfig.endpoints.transactions, transactionData);
    return response.data;
  }

  async getList(params = {}) {
    const response = await apiService.get(apiConfig.endpoints.transactions, params);
    return response.data;
  }

  async getDetail(id) {
    const response = await apiService.get(apiConfig.endpoints.transaction(id));
    return response.data;
  }

  // 按日期范围查询（此前缺失）
  async getByDateRange(startDate, endDate, page = 1, pageSize = 100) {
    const response = await apiService.get(apiConfig.endpoints.transactions, {
      startDate,
      endDate,
      page,
      pageSize
    });
    return response.data;
  }

  async update(id, transactionData) {
    const response = await apiService.put(apiConfig.endpoints.transaction(id), transactionData);
    return response.data;
  }

  async delete(id) {
    const response = await apiService.delete(apiConfig.endpoints.transaction(id));
    return response.data;
  }
}

class StatisticsAPI {
  async getMonthly(year, month) {
    const response = await apiService.get(apiConfig.endpoints.monthlyStats, { year, month });
    return response.data;
  }

  async getYearly(year) {
    const response = await apiService.get(apiConfig.endpoints.yearlyStats, { year });
    return response.data;
  }

  async getRange(startDate, endDate, groupBy = 'day') {
    const response = await apiService.get(apiConfig.endpoints.rangeStats, { startDate, endDate, groupBy });
    return response.data;
  }
}

class CategoryAPI {
  async getList(type = null) {
    const params = type ? { type } : {};
    const response = await apiService.get(apiConfig.endpoints.categories, params);
    return response.data;
  }

  async getAll() {
    return this.getList();
  }

  async create(categoryData) {
    const response = await apiService.post(apiConfig.endpoints.categories, categoryData);
    return response.data;
  }
}

module.exports = {
  transactionAPI: new TransactionAPI(),
  statisticsAPI: new StatisticsAPI(),
  categoriesAPI: new CategoryAPI(),
  categoryAPI: new CategoryAPI()
};
