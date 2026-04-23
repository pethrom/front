import request from './request'

/**
 * 私有未解析文件API
 */
const privateUnextractedFilesAPI = {
  /**
   * 获取当前用户的未解析PDF文件列表
   */
  getUnextractedFiles() {
    return request({
      url: '/api/private-unextracted-files/list',
      method: 'GET'
    })
  },

  /**
   * 获取当前用户的详细扫描报告
   */
  getScanReport() {
    return request({
      url: '/api/private-unextracted-files/scan-report',
      method: 'GET'
    })
  },

  /**
   * 验证当前用户的MinIO结构
   */
  validateStructure() {
    return request({
      url: '/api/private-unextracted-files/validate-structure',
      method: 'GET'
    })
  }
}

export default privateUnextractedFilesAPI 