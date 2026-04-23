// JWT Token 工具函数

/**
 * 获取存储的token
 */
export function getToken() {
  return localStorage.getItem('token');
}

/**
 * 设置token
 */
export function setToken(token) {
  localStorage.setItem('token', token);
}

/**
 * 移除token
 */
export function removeToken() {
  localStorage.removeItem('token');
}

/**
 * 解析JWT token获取数据
 */
export function getTokenData() {
  const token = getToken();
  if (!token) {
    return null;
  }
  
  try {
    // JWT token由三部分组成，用.分隔
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    
    // 解码payload部分（第二部分）
    const payload = parts[1];
    // 添加padding
    const paddedPayload = payload + '='.repeat((4 - payload.length % 4) % 4);
    const decodedPayload = atob(paddedPayload.replace(/-/g, '+').replace(/_/g, '/'));
    
    return JSON.parse(decodedPayload);
  } catch (error) {
    console.error('解析JWT token失败:', error);
    return null;
  }
}

/**
 * 检查token是否过期
 */
export function isTokenExpired() {
  const tokenData = getTokenData();
  if (!tokenData || !tokenData.exp) {
    return true;
  }
  
  const currentTime = Math.floor(Date.now() / 1000);
  return tokenData.exp < currentTime;
}

/**
 * 获取当前用户信息
 */
export function getCurrentUser() {
  const tokenData = getTokenData();
  if (!tokenData) {
    return null;
  }
  
  return {
    username: tokenData.sub,
    role: tokenData.role,
    forcePasswordChange: tokenData.forcePasswordChange || false,
    passwordExpiryDate: tokenData.passwordExpiryDate
  };
} 