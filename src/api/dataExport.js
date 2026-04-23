import axios from 'axios'
import { getCurrentUser } from './auth'

// 后端API基础URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'
const API_URL = `${API_BASE_URL}/api`

// 创建axios实例并附带认证头
const axiosInstance = axios.create({ baseURL: API_URL })
axiosInstance.interceptors.request.use((config) => {
  const user = getCurrentUser()
  if (user && user.token) {
    config.headers['Authorization'] = `Bearer ${user.token}`
  }
  return config
})

// 文献数据导出
export const exportLiterature = () => {
  return axiosInstance.post('/export/literature')
}

// 实验数据导出
export const exportExperiment = () => {
  return axiosInstance.post('/export/experiment')
}

// 全部数据导出
export const exportAll = () => {
  return axiosInstance.post('/export/all')
}

// 下载data.xlsx文件
export const downloadData = () => {
  return axiosInstance.get('/export/download/data', {
    responseType: 'blob'
  })
}

// ==================== 数据总表导出 ====================

/**
 * 下载公有数据总表
 * @returns {Promise<{success: boolean, message: string}>}
 */
export const downloadPublicDataTable = async () => {
  try {
    const response = await axiosInstance.get('/data-export/public-table', {
      responseType: 'blob'
    })
    
    // 触发浏览器下载
    triggerDownload(response.data, 'publicdata.xlsx')
    
    return { success: true, message: '公有数据总表下载成功' }
  } catch (error) {
    console.error('下载公有数据总表失败:', error)
    return { success: false, message: error.message || '下载失败' }
  }
}

/**
 * 下载私有数据总表
 * @param {string} username - 用户名
 * @returns {Promise<{success: boolean, message: string}>}
 */
export const downloadPrivateDataTable = async (username) => {
  try {
    const response = await axiosInstance.get('/data-export/private-table', {
      headers: {
        'username': username
      },
      responseType: 'blob'
    })
    
    // 触发浏览器下载
    triggerDownload(response.data, `private_${username}.xlsx`)
    
    return { success: true, message: '私有数据总表下载成功' }
  } catch (error) {
    console.error('下载私有数据总表失败:', error)
    return { success: false, message: error.message || '下载失败' }
  }
}

// ==================== 辅助函数 ====================

/**
 * 触发浏览器下载文件
 * @param {Blob} blob - 文件数据
 * @param {string} filename - 文件名
 */
const triggerDownload = (blob, filename) => {
  const url = window.URL.createObjectURL(new Blob([blob]))
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
} 