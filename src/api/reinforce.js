import axios from 'axios';
import { getCurrentUser } from './auth';

// 后端API基础URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const API_URL = `${API_BASE_URL}/api`;

// 创建axios实例
const axiosInstance = axios.create({
  baseURL: API_URL
});

// 请求拦截器
axiosInstance.interceptors.request.use(
  (config) => {
    const user = getCurrentUser();
    if (user && user.token) {
      config.headers['Authorization'] = `Bearer ${user.token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // 可以在这里处理登录过期的情况
      console.error('身份验证失败，请重新登录');
      // 可以选择重定向到登录页
      // window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/**
 * 开始强化学习分子生成任务
 * @param {Object} params - 生成参数
 * @returns {Promise}
 */
export const startGeneration = (params) => {
  return axiosInstance.post(`/reinforce/generate`, params);
};

/**
 * 获取任务状态
 * @param {String} taskId - 任务ID
 * @returns {Promise}
 */
export const getTaskStatus = (taskId) => {
  return axiosInstance.get(`/reinforce/status/${taskId}`);
};

/**
 * 单分子SMILES预测
 * @param {String} smiles - SMILES字符串
 * @returns {Promise}
 */
export const predictSingle = (smiles) => {
  return axiosInstance.post(`/reinforce/predict-single`, { smiles });
};

/**
 * 打分2函数
 * @param {Object} params - 分析参数
 * @returns {Promise}
 */
export const analyzeResults = (params = {}) => {
  return axiosInstance.post(`/reinforce/analyze-results`, params);
};

/**
 * 获取Top100分子结果
 * @returns {Promise}
 */
export const getTop100Results = () => {
  return axiosInstance.get(`/reinforce/top100`);
};

/**
 * 保存配置参数
 * @param {Object} config - 配置参数
 * @returns {Promise}
 */
export const saveConfig = (config) => {
  return axiosInstance.post(`/reinforce/save-config`, config);
};

/**
 * 获取配置参数
 * @returns {Promise}
 */
export const getConfig = () => {
  return axiosInstance.get(`/reinforce/config`);
};

/**
 * 停止任务
 * @param {String} taskId - 任务ID
 * @returns {Promise}
 */
export const stopTask = (taskId) => {
  return axiosInstance.post(`/reinforce/stop/${taskId}`);
};

/**
 * 测试API连接
 * @returns {Promise}
 */
export const testConnection = () => {
  return axiosInstance.get(`/reinforce/test`);
};

/**
 * 获取最新结果文件(compounds.csv)
 * @returns {Promise}
 */
export const getLatestResults = () => {
  return axiosInstance.get(`/reinforce/latest-results`, {
    responseType: 'blob'
  });
};

/**
 * 下载预测结果文件(fscores.csv)
 * @returns {Promise}
 */
export const downloadResults = () => {
  return axiosInstance.get(`/reinforce/download-results`, {
    responseType: 'blob'
  });
};

/**
 * 获取分析结果
 * @param {String} taskId - 任务ID
 * @returns {Promise}
 */
export const getAnalysisResults = (taskId) => {
  return axiosInstance.get(`/reinforce/analysis-results/${taskId}`);
};
