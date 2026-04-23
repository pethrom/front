import request from './request'

/**
 * 私有数据导入API
 */
const privateDataImportAPI = {
  /**
   * 健康检查
   */
  healthCheck() {
    return request({
      url: '/api/private-data-import/health',
      method: 'GET'
    })
  },

  /**
   * 获取支持的PDF类型
   */
  getSupportedTypes() {
    return request({
      url: '/api/private-data-import/supported-types',
      method: 'GET'
    })
  },

  /**
   * 【新增】发现待导入的任务
   */
  discoverTasks() {
    return request({
      url: '/api/private-data-import/discover-tasks',
      method: 'GET'
    })
  },

  /**
   * 启动私有数据导入 (这个方法可以保留，或者在新的UI中不再使用)
   */
  startImport() {
    return request({
      url: '/api/private-data-import/start',
      method: 'POST'
    })
  },

  /**
   * 处理单个项目 (这个方法将被新UI频繁调用)
   */
  processItem(itemName, pdfType) {
    return request({
      url: '/api/private-data-import/process-item',
      method: 'POST',
      params: {
        itemName,
        pdfType
      }
    })
  },

  /**
   * 获取导入状态 (这个方法可以保留，用于初始化时显示历史状态)
   */
  getImportStatus() {
    return request({
      url: '/api/private-data-import/status',
      method: 'GET'
    })
  }
}

export default privateDataImportAPI