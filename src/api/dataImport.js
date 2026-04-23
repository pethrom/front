import request from './request'

// 数据导入相关API

/**
 * 启动智能增量导入流程
 */
export const startImport = () => {
  return request({
    url: '/api/data-import/start',
    method: 'POST'
  })
}

/**
 * 发现新导入任务
 */
export const discoverTasks = () => {
  return request({
    url: '/api/data-import/discover-tasks',
    method: 'GET'
  })
}

/**
 * 处理单个项目
 */
export const processItem = (itemName, pdfType) => {
  return request({
    url: '/api/data-import/process-item',
    method: 'POST',
    params: {
      itemName,
      pdfType
    }
  })
}

/**
 * 获取处理统计信息
 */
export const getStatistics = () => {
  return request({
    url: '/api/data-import/statistics',
    method: 'GET'
  })
}

/**
 * 获取数据库中所有文档的处理状态
 */
export const getProcessingStatus = () => {
  return request({
    url: '/api/data-import/processing-status',
    method: 'GET'
  })
}

/**
 * 健康检查接口
 */
export const healthCheck = () => {
  return request({
    url: '/api/data-import/health',
    method: 'GET'
  })
}

/**
 * 获取服务配置信息
 */
export const getConfig = () => {
  return request({
    url: '/api/data-import/config',
    method: 'GET'
  })
}

/**
 * 验证连接状态
 */
export const validateConnection = () => {
  return request({
    url: '/api/data-import/validate-connection',
    method: 'GET'
  })
}

// 未解析文件相关API

/**
 * 获取所有未解析的PDF文件列表
 */
export const getUnextractedFiles = () => {
  return request({
    url: '/api/unextracted-files/list',
    method: 'GET'
  })
}

/**
 * 获取详细的扫描报告
 */
export const getScanReport = () => {
  return request({
    url: '/api/unextracted-files/scan-report',
    method: 'GET'
  })
}

/**
 * 检查指定文件是否已解析
 */
export const checkFileExtracted = (fileName) => {
  return request({
    url: `/api/unextracted-files/check/${fileName}`,
    method: 'GET'
  })
}

/**
 * 获取未解析文件统计信息
 */
export const getUnextractedStatistics = () => {
  return request({
    url: '/api/unextracted-files/statistics',
    method: 'GET'
  })
}

/**
 * 验证MinIO文件结构
 */
export const validateStructure = () => {
  return request({
    url: '/api/unextracted-files/validate-structure',
    method: 'GET'
  })
} 