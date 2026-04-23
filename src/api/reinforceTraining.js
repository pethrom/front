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
 * 获取训练结果图片URL
 * @param {String} type - 图片类型 ('distribution' 或 'result')
 * @returns {String} 图片URL
 */
export const getTrainingImageUrl = (type) => {
  const user = getCurrentUser();
  let url = `${API_URL}/reinforce-training/image?type=${type}`;
  
  // 为图片URL添加token参数，因为图片请求不能通过拦截器添加头部
  if (user && user.token) {
    url += `&token=${user.token}`;
  }
  
  return url;
};

/**
 * 开始强化学习模型训练任务
 * @param {Object} params - 训练参数
 * @returns {Promise}
 */
export const startTrainingTask = (params) => {
  return axiosInstance.post(`/reinforce-training/start`, params);
};

/**
 * 获取训练任务状态
 * @param {String} taskId - 任务ID
 * @returns {Promise}
 */
export const getTrainingStatus = (taskId) => {
  return axiosInstance.get(`/reinforce-training/status/${taskId}`);
};

/**
 * 获取训练结果
 * @param {String} taskId - 任务ID
 * @returns {Promise}
 */
export const getTrainingResults = (taskId) => {
  return axiosInstance.get(`/reinforce-training/results/${taskId}`);
};

/**
 * 停止训练任务
 * @param {String} taskId - 任务ID
 * @returns {Promise}
 */
export const stopTrainingTask = (taskId) => {
  return axiosInstance.post(`/reinforce-training/stop/${taskId}`);
};


/**
 * 获取训练日志(注意修改)
 * @param {String} taskId - 任务ID
 * @returns {Promise}
 */
export const getTrainingLog = (taskId) => {
  return axiosInstance.get(`/reinforce-training/log/${taskId}`);
};


/**
 * 测试训练服务连接
 * @returns {Promise}
 */
export const testTrainingConnection = () => {
  return axiosInstance.get(`/reinforce-training/test`);
};
