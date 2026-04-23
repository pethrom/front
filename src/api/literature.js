import axios from 'axios';

// 后端API基础URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const API_URL = `${API_BASE_URL}/api`;

/**
 * 开始下载任务
 * @param {Object} params - 下载参数
 * @returns {Promise} - 返回包含taskId的Promise
 */
export const startDownload = (params) => {
  return axios.post(`${API_URL}/literature/download`, params);
};

/**
 * 获取任务状态
 * @param {String} taskId - 任务ID
 * @returns {Promise} - 返回包含状态的Promise
 */
export const getTaskStatus = (taskId) => {
  return axios.get(`${API_URL}/literature/status/${taskId}`);
};

/**
 * 停止下载任务
 * @param {String} taskId - 任务ID
 * @returns {Promise} - 返回停止操作结果的Promise
 */
export const stopDownload = (taskId) => {
  return axios.post(`${API_URL}/literature/stop/${taskId}`);
};

/**
 * 删除下载任务记录
 * @param {String} taskId - 任务ID
 * @returns {Promise} - 返回删除操作结果的Promise
 */
export const deleteTaskRecord = (taskId) => {
  return axios.delete(`${API_URL}/literature/${taskId}`);
};

/**
 * 公用知识库文献下载
 * @param {Object} params - 下载参数（不包含outputPath）
 * @returns {Promise} 
 */
export const startPublicDownload = (params) => {
  return axios.post(`${API_URL}/literature/public/download`, params);
};

/**
 * 私有知识库文献下载（保留原接口兼容性）
 * @param {Object} params - 下载参数（包含outputPath）
 * @returns {Promise} 
 */
export const startPrivateDownload = (params) => {
  return axios.post(`${API_URL}/literature/download`, params);
};

/**
 * 测试API连接
 * @returns {Promise} - 返回API测试结果
 */
export const testConnection = () => {
  return axios.get(`${API_URL}/literature/test`);
}; 