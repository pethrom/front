import request from './request';

// 获取用户列表
export function getUserList(params = {}) {
  return request({
    url: '/api/admin/users',
    method: 'get',
    params
  });
}

// 重置用户密码
export function resetUserPassword(data) {
  return request({
    url: '/api/admin/reset-password',
    method: 'post',
    data
  });
}

// 解锁用户账户
export function unlockUserAccount(username, adminUsername) {
  return request({
    url: `/api/admin/unlock-user/${encodeURIComponent(username)}`,
    method: 'post',
    data: { adminUsername }
  });
}

// 获取审计日志
export function getAuditLogs(params = {}) {
  return request({
    url: '/api/admin/audit-logs',
    method: 'get',
    params
  });
}

// 获取登录失败记录
export function getLoginFailRecords(params = {}) {
  return request({
    url: '/api/admin/login-failures',
    method: 'get',
    params
  });
}

// 获取密码重置记录
export function getPasswordResetRecords(params = {}) {
  return request({
    url: '/api/admin/password-resets',
    method: 'get',
    params
  });
}

// 获取系统统计信息
export function getSystemStats() {
  return request({
    url: '/api/admin/system-stats',
    method: 'get'
  });
}

// 获取密码策略配置（只读）
export function getPasswordPolicyConfig() {
  return request({
    url: '/api/admin/password-policy-config',
    method: 'get'
  });
}

// 获取账户锁定配置（只读）
export function getAccountLockConfig() {
  return request({
    url: '/api/admin/account-lock-config',
    method: 'get'
  });
}

// 获取管理员密码有效期状态
export function getPasswordExpiryInfo() {
  return request({
    url: '/api/password/current-expiry-status',
    method: 'get'
  }).then(response => {
    console.log('管理员密码有效期API响应:', response);
    return response;
  }).catch(error => {
    console.error('获取管理员密码状态API错误:', error);
    throw error;
  });
} 