import axios from 'axios';
import { getCurrentUser } from './auth';

// 后端API基础URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const API_URL = `${API_BASE_URL}/api`;

/**
 * 开始文献解析任务
 * @param {Object} params - 解析参数
 * @returns {Promise} - 返回包含taskId的Promise
 */
export const startExtraction = (params) => {
  return axios.post(`${API_URL}/extract/start`, params);
};

/**
 * 获取任务状态
 * @param {String} taskId - 任务ID
 * @returns {Promise}
 */
export const getTaskStatus = (taskId) => {
  return axios.get(`${API_URL}/extract/status/${taskId}`);
};

/**
 * 公用知识库文献解析
 * @param {Object} params - 解析参数（不包含savePath）
 * @returns {Promise}
 */
export const startPublicExtraction = (params) => {
  return axios.post(`${API_URL}/extract/public/start`, params);
};

/**
 * 私有知识库文献解析
 * @param {Object} params - 解析参数（包含savePath）
 * @returns {Promise}
 */
export const startPrivateExtraction = (params) => {
  return axios.post(`${API_URL}/extract/private/start`, params);
};

/**
 * 私有知识库文献解析（自动保存到Minio）
 * @param {Object} params - 解析参数（仅包含literaturePath）
 * @returns {Promise}
 */
export const startPrivateExtractionToMinio = (params) => {
  const user = getCurrentUser();
  
  // 设置请求头，确保传递用户名
  const headers = {};
  if (user && user.username) {
    headers['X-Username'] = user.username;
  }
  
  return axios.post(`${API_URL}/extract/private/start-to-minio`, params, { headers });
};

/**
 * 上传文件并启动公用知识库解析
 * @param {FormData} formData - 包含文件和参数的FormData对象
 * @returns {Promise}
 */
export const uploadAndStartPublicExtraction = (formData) => {
  const user = getCurrentUser();
  
  // 设置请求头，确保传递用户名和正确的内容类型
  const headers = {
    'Content-Type': 'multipart/form-data'
  };
  
  if (user && user.username) {
    headers['X-Username'] = user.username;
  }
  
  return axios.post(`${API_URL}/extract/public/upload-and-start`, formData, { headers });
};

/**
 * 上传文件并启动私有知识库解析（自动保存到Minio）
 * @param {FormData} formData - 包含文件和参数的FormData对象
 * @returns {Promise}
 */
export const uploadAndStartPrivateExtraction = (formData) => {
  const user = getCurrentUser();
  
  // 设置请求头，确保传递用户名和正确的内容类型
  const headers = {
    'Content-Type': 'multipart/form-data'
  };
  
  if (user && user.username) {
    headers['X-Username'] = user.username;
  }
  
  return axios.post(`${API_URL}/extract/private/upload-and-start-to-minio`, formData, { headers });
};

/**
 * 测试API连接
 * @returns {Promise} - 返回API测试结果
 */
export const testConnection = () => {
  return axios.get(`${API_URL}/extract/test`);
}; 