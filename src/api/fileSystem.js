import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const fileSystemAPI = {
  // 获取驱动器列表
  getDrives: async () => {
    try {
      const response = await axios.get(`${API_URL}/api/filesystem/drives`);
      return response.data;
    } catch (error) {
      console.error('获取驱动器列表失败:', error);
      throw error;
    }
  },

  // 检查路径是否存在
  pathExists: async (path) => {
    try {
      const response = await axios.get(`${API_URL}/api/filesystem/exists`, {
        params: { path }
      });
      return response.data;
    } catch (error) {
      console.error('检查路径失败:', error);
      throw error;
    }
  },

  // 浏览目录
  browseDirectory: async (path) => {
    try {
      const response = await axios.get(`${API_URL}/api/filesystem/browse`, {
        params: { path }
      });
      return response.data;
    } catch (error) {
      console.error('浏览目录失败:', error);
      throw error;
    }
  },

  // 创建目录
  createDirectory: async (path) => {
    try {
      const response = await axios.post(`${API_URL}/api/filesystem/create-directory`, null, {
        params: { path }
      });
      return response.data;
    } catch (error) {
      console.error('创建目录失败:', error);
      throw error;
    }
  },

  // 获取上一级目录路径
  getParentDirectory: (path) => {
    try {
      // 处理空路径
      if (!path) return '';
      
      // 处理根目录的情况
      if (path.endsWith(':/') || path.endsWith(':\\')) {
        return path;
      }
      
      // 处理Windows路径分隔符
      const normalizedPath = path.replace(/\\/g, '/');
      
      // 移除可能的结尾斜杠
      const trimmedPath = normalizedPath.endsWith('/') 
        ? normalizedPath.slice(0, -1) 
        : normalizedPath;
      
      // 找到最后一个斜杠
      const lastSlashIndex = trimmedPath.lastIndexOf('/');
      
      if (lastSlashIndex === -1) {
        return path; // 没有斜杠，返回原路径
      }
      
      // 如果是根目录级别，确保返回值包含盘符和斜杠
      if (lastSlashIndex === 2 && trimmedPath.charAt(1) === ':') {
        return trimmedPath.substring(0, 3); // 返回类似 "C:/"
      }
      
      return trimmedPath.substring(0, lastSlashIndex + 1); // 保留斜杠
    } catch (error) {
      console.error('获取父目录出错:', error, '路径:', path);
      // 出错时返回空字符串，防止整个应用崩溃
      return '';
    }
  }
};

export default fileSystemAPI; 