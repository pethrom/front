import request from './request';

// 密码策略信息
export function getPasswordPolicy(userRole = 'USER') {
  return request({
    url: `/api/password-policy/info/${userRole}`,
    method: 'get'
  });
}

// 密码复杂度验证
export function validatePassword(data) {
  // data: { password: string, userRole: 'USER'|'ADMIN' }
  return request({
    url: '/api/password/validate',
    method: 'post',
    data
  });
}

// 修改密码
export function changePassword(data) {
  // data: { username, oldPassword, newPassword, changeReason? }
  return request({
    url: '/api/password/change',
    method: 'post',
    data
  });
}

// 查询密码过期状态
export function getExpiryStatus(username) {
  return request({
    url: `/api/password/expiry-status/${encodeURIComponent(username)}`,
    method: 'get'
  });
}

// 查询当前用户密码过期状态
export function getCurrentUserExpiryStatus() {
  return request({
    url: '/api/password/current-expiry-status',
    method: 'get'
  }).then(response => {
    console.log('API原始响应:', response); // 添加调试日志
    // 确保返回response.data而不是整个response对象
    return response.data;
  }).catch(error => {
    console.error('获取密码状态API错误:', error);
    throw error;
  });
} 