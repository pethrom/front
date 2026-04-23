import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const API_URL = `${API_BASE_URL}/api/auth`;

/**
 * 用户注册
 * @param {String} username - 用户名
 * @param {String} password - 密码
 * @param {String} email - 电子邮箱
 * @returns {Promise} - 返回注册结果
 */
export const register = (username, password, email) => {
  return axios.post(`${API_URL}/register`, {
    username,
    password,
    email
  });
};

/**
 * 用户登录
 * @param {String} username - 用户名
 * @param {String} password - 密码
 * @returns {Promise} - 返回包含token的Promise
 */
export const login = (username, password) => {
  return axios.post(`${API_URL}/login`, {
    username,
    password
  });
};

/**
 * 获取当前登录用户信息
 * @returns {Object|null} - 返回当前用户信息，未登录则返回null
 */
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  
  const user = JSON.parse(userStr);
  // 确保返回 forcePasswordChange 字段
  return {
    ...user,
    forcePasswordChange: user.forcePasswordChange || false
  };
};

/**
 * 设置Authorization请求头
 */
export const setAuthHeader = () => {
  const user = getCurrentUser();
  if (user && user.token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${user.token}`;
  } else {
    delete axios.defaults.headers.common['Authorization'];
  }
};

/**
 * 退出登录
 */
export const logout = () => {
  // 调用后端登出API
  return axios.post(`${API_URL}/logout`)
    .then(() => {
      // 清除本地存储
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      setAuthHeader();
    })
    .catch(error => {
      console.error('登出API调用失败:', error);
      // 即使API调用失败，也要清除本地存储
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      setAuthHeader();
    });
};

/**
 * 检查用户名是否已存在
 * @param {String} username - 要检查的用户名
 * @returns {Promise<Boolean>} - 返回用户名是否存在
 */
export const checkUsername = (username) => {
  return axios.get(`${API_URL}/check-username/${username}`);
};

/**
 * 检查邮箱是否已注册
 * @param {String} email - 要检查的邮箱
 * @returns {Promise<Boolean>} - 返回邮箱是否已注册
 */
export const checkEmail = (email) => {
  return axios.get(`${API_URL}/check-email/${email}`);
};

// 首次加载设置Authorization头
setAuthHeader(); 