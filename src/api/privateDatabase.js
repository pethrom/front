import request from './request' // 你项目已有的axios封装

// 获取所有文档摘要
export function getAllDocuments() {
  return request.get('/api/private-database/documents')
}

// 获取某个文档的详细数据
export function getDocumentDetail(id) {
  return request.get(`/api/private-database/document/${id}`)
}

// 更新csv
export function updateCsv(id, csvData) {
  return request.post(`/api/private-database/document/${id}/csv`, csvData)
}

// 获取表结构
export function getTableSchema(pdfType) {
  return request.get(`/api/private-database/schema/${pdfType}`)
}

// 创建空数据结构
export function createEmptyDataStructure(id) {
  return request.post(`/api/private-database/document/${id}/empty-structure`)
}

// 下载PDF文件
export function downloadPdf(id) {
  return request.get(`/api/private-database/document/${id}/download`, {
    responseType: 'blob' // 重要：设置响应类型为blob用于文件下载
  })
}

// 获取文件下载链接
export function getDownloadUrl(id) {
  return request.get(`/api/private-database/document/${id}/download-url`)
}

// 获取统计信息
export function getStatistics() {
  return request.get('/api/private-database/statistics')
}

// 获取配置信息
export function getConfig() {
  return request.get('/api/private-database/config')
} 