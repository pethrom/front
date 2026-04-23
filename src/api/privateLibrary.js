import axios from 'axios';
import request from './request';
import { getCurrentUser } from './auth';

// 后端API基础URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const API_URL = `${API_BASE_URL}/api`;

// 设置默认用户ID头（临时解决方案）
axios.defaults.headers.common['X-User-Id'] = '1';

// 辅助函数：获取认证头
const getAuthHeaders = () => {
  const user = getCurrentUser();
  const headers = {};
  
  if (user && user.token) {
    headers['Authorization'] = `Bearer ${user.token}`;
    headers['X-Username'] = user.username;
  }
  
  return headers;
};

/**
 * 上传文献文件
 * @param {FormData} formData - 包含文件和元数据的表单数据
 * @returns {Promise}
 */
export const uploadLiterature = (formData) => {
  // 使用统一的request实例，自动处理认证
  return request({
    url: '/api/private-library/upload',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

/**
 * 获取用户文献列表
 * @returns {Promise}
 */
export const getLiteratureList = () => {
  return axios.get(`${API_URL}/private-library/list`, {
    headers: getAuthHeaders()
  });
};

/**
 * 下载文献文件
 * @param {String} fileName - 文件名
 * @returns {Promise}
 */
export const downloadLiterature = (fileName) => {
  return axios.get(`${API_URL}/private-library/download/${fileName}`, {
    headers: getAuthHeaders(),
    responseType: 'blob'
  });
};

/**
 * 删除文献文件
 * @param {String} fileName - 文件名
 * @returns {Promise}
 */
export const deleteLiterature = (fileName) => {
  return axios.delete(`${API_URL}/private-library/${fileName}`, {
    headers: getAuthHeaders()
  });
};

/**
 * 测试API连接
 * @returns {Promise}
 */
export const testPrivateLibraryConnection = () => {
  return axios.get(`${API_URL}/private-library/test`);
};