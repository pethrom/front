import request from './request'

/**
 * 私人CSV数据管理API
 */

/**
 * 上传CSV文件
 * @param {File} file CSV文件
 * @param {string} csvType CSV类型
 * @returns {Promise}
 */
export function uploadCsv(file, csvType) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('csvType', csvType)
  
  return request({
    url: '/api/private/csv/upload',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/**
 * 获取CSV上传历史
 * @returns {Promise}
 */
export function getCsvHistory() {
  return request({
    url: '/api/private/csv/sources',
    method: 'get'
  })
}

/**
 * 获取CSV详细数据
 * @param {number} privateCsvId CSV记录ID
 * @returns {Promise}
 */
export function getCsvDetail(privateCsvId) {
  return request({
    url: `/api/private/csv/sources/${privateCsvId}`,
    method: 'get'
  })
}

/**
 * 下载CSV文件
 * @param {number} privateCsvId CSV记录ID
 * @returns {Promise}
 */
export function downloadCsv(privateCsvId) {
  return request({
    url: `/api/private/csv/csv/${privateCsvId}/download`,
    method: 'get',
    responseType: 'blob' // 重要：设置响应类型为blob
  })
}

/**
 * 获取CSV文件名
 * @param {number} privateCsvId CSV记录ID
 * @returns {Promise}
 */
export function getCsvFilename(privateCsvId) {
  return request({
    url: `/api/private/csv/csv/${privateCsvId}/filename`,
    method: 'get'
  })
}

/**
 * 获取CSV下载URL
 * @param {number} privateCsvId CSV记录ID
 * @returns {Promise}
 */
export function getCsvDownloadUrl(privateCsvId) {
  return request({
    url: `/api/private/csv/csv/${privateCsvId}/download-url`,
    method: 'get'
  })
}

/**
 * 获取CSV类型表结构
 * @param {string} csvType CSV类型
 * @returns {Promise}
 */
export function getCsvSchema(csvType) {
  return request({
    url: `/api/private/csv/schema/${csvType}`,
    method: 'get'
  })
}

/**
 * 创建空数据结构
 * @param {number} privateCsvId CSV记录ID
 * @returns {Promise}
 */
export function createEmptyDataStructure(privateCsvId) {
  return request({
    url: `/api/private/csv/empty-structure/${privateCsvId}`,
    method: 'get'
  })
}

/**
 * 健康检查
 * @returns {Promise}
 */
export function checkCsvHealth() {
  return request({
    url: '/api/private/csv/health',
    method: 'get'
  })
} 