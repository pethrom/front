<template>
  <div class="login-container">
    <el-card class="login-card">
      <template #header>
        <div class="card-header">
          <h2>用户登录</h2>
        </div>
      </template>
      
      <!-- 账户锁定提示 -->
      <el-alert
        v-if="accountLocked"
        title="账户已被锁定"
        :description="lockMessage"
        type="warning"
        :closable="false"
        show-icon
        class="lock-alert"
      />
      
      <!-- 密码过期提醒 -->
      <el-alert
        v-if="passwordExpiryWarning"
        title="密码即将过期"
        :description="expiryMessage"
        type="info"
        :closable="false"
        show-icon
        class="expiry-alert"
      />
      
      <el-form :model="form" :rules="rules" ref="loginForm" label-width="80px" size="large">
        <el-form-item label="用户名" prop="username">
          <el-input 
            v-model="form.username" 
            placeholder="请输入用户名"
          ></el-input>
        </el-form-item>
        
        <el-form-item label="密码" prop="password">
          <el-input 
            v-model="form.password" 
            type="password" 
            placeholder="请输入密码" 
            @keyup.enter="submitForm"
            :disabled="accountLocked"
          ></el-input>
        </el-form-item>
        
        <el-form-item>
          <el-button 
            type="primary" 
            @click="submitForm" 
            :loading="loading"
            :disabled="accountLocked"
          >
            登录
          </el-button>
          <el-button @click="resetForm">重置</el-button>
        </el-form-item>
        
        <div class="form-footer">
          <span>没有帐号？</span>
          <router-link to="/register">立即注册</router-link>
          <span class="divider">|</span>
          <router-link to="/me/change-password">忘记密码？</router-link>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { login, setAuthHeader } from '../api/auth';
import { getExpiryStatus } from '../api/password';

export default {
  name: 'Login',
  setup() {
    const router = useRouter();
    const loginForm = ref(null);
    const loading = ref(false);
    const accountLocked = ref(false);
    const lockMessage = ref('');
    const passwordExpiryWarning = ref(false);
    const expiryMessage = ref('');
    
    const form = reactive({
      username: '',
      password: ''
    });
    
    const rules = {
      username: [
        { required: true, message: '请输入用户名', trigger: 'blur' }
      ],
      password: [
        { required: true, message: '请输入密码', trigger: 'blur' }
      ]
    };
    
    // 检查账户状态（在登录失败时调用）
    const checkAccountStatus = async (username) => {
      if (!username.trim()) return;
      
      try {
        const response = await getExpiryStatus(username);
        const data = response.data;
        
        // 检查密码过期状态
        if (data.expiresInDays !== null) {
          if (data.expiresInDays <= 0) {
            passwordExpiryWarning.value = true;
            expiryMessage.value = '您的密码已过期，请立即修改密码';
          } else if (data.expiresInDays <= 7) {
            passwordExpiryWarning.value = true;
            expiryMessage.value = `您的密码将在 ${data.expiresInDays} 天后过期，建议及时修改`;
          } else {
            passwordExpiryWarning.value = false;
          }
        }
        
        // 检查账户锁定状态
        if (data.accountLocked) {
          accountLocked.value = true;
          const remainingMinutes = Math.ceil(data.lockRemainingSeconds / 60);
          lockMessage.value = `账户已被锁定，请 ${remainingMinutes} 分钟后再试`;
        } else {
          accountLocked.value = false;
        }
      } catch (error) {
        console.error('检查账户状态失败:', error);
      }
    };
    
    const submitForm = () => {
      loginForm.value.validate(async (valid) => {
        if (valid) {
          loading.value = true;
          
          try {
            const response = await login(form.username, form.password);
            
            // 检查是否需要强制修改密码
            if (response.data.forcePasswordChange) {
              ElMessage.warning('您的密码需要修改，请尽快在个人中心修改密码');
              // 保存登录信息到本地存储
              const userData = {
                username: form.username,
                token: response.data.token,
                role: response.data.role,
                forcePasswordChange: response.data.forcePasswordChange // 添加这一行
              };
              console.log('保存的用户数据:', userData); // 添加调试输出
              localStorage.setItem('user', JSON.stringify(userData));
              localStorage.setItem('passwordChangeRequired', 'true');
              localStorage.setItem('passwordChangeReason', response.data.passwordExpired ? 'PASSWORD_EXPIRED' : 'ADMIN_RESET');
              setAuthHeader();
              
              // 不再强制跳转，而是根据用户角色正常跳转
              if (response.data.role === 'ADMIN') {
                router.push('/admin').then(() => {
                  // 刷新页面以确保密码状态组件正确显示
                  window.location.reload();
                });
              } else {
                router.push('/').then(() => {
                  // 刷新页面以确保密码状态组件正确显示
                  window.location.reload();
                });
              }
              return;
            }
            
            // 保存登录信息到本地存储
            const userData = {
              username: form.username,
              token: response.data.token,
              role: response.data.role
            };
            
            localStorage.setItem('user', JSON.stringify(userData));
            
            // 设置请求头授权信息
            setAuthHeader();
            
            // 触发一个自定义事件，通知其他组件用户已登录
            window.dispatchEvent(new Event('userLoggedIn'));
            
            // 使用storage事件模拟更新其他标签页
            window.dispatchEvent(new StorageEvent('storage', {
              key: 'user',
              newValue: JSON.stringify(userData)
            }));
            
            ElMessage.success('登录成功');
            
            // 根据用户角色决定跳转路径
            if (response.data.role === 'ADMIN') {
              router.push('/admin').then(() => {
                // 刷新页面以确保密码状态组件正确显示
                window.location.reload();
              });
            } else {
              router.push('/').then(() => {
                // 刷新页面以确保密码状态组件正确显示
                window.location.reload();
              });
            }
          } catch (error) {
            let errorMsg = '登录失败';
            
            if (error.response) {
              const responseData = error.response.data;
              errorMsg = responseData.error || errorMsg;
              
              // 处理特定的错误情况
              if (responseData.accountLocked) {
                accountLocked.value = true;
                const remainingMinutes = Math.ceil(responseData.lockRemainingSeconds / 60);
                lockMessage.value = `账户已被锁定，请 ${remainingMinutes} 分钟后再试`;
                errorMsg = `账户已被锁定，剩余 ${remainingMinutes} 分钟`;
              } else if (responseData.remainingAttempts !== undefined) {
                errorMsg = `${errorMsg}，剩余尝试次数：${responseData.remainingAttempts}`;
                // 登录失败时检查账户状态
                await checkAccountStatus(form.username);
              }
            }
            
            ElMessage.error(errorMsg);
          } finally {
            loading.value = false;
          }
        } else {
          ElMessage.warning('请正确填写所有必填项');
          return false;
        }
      });
    };
    
    const resetForm = () => {
      loginForm.value.resetFields();
      form.username = '';
      form.password = '';
      accountLocked.value = false;
      passwordExpiryWarning.value = false;
    };
    
    return {
      form,
      rules,
      loading,
      loginForm,
      accountLocked,
      lockMessage,
      passwordExpiryWarning,
      expiryMessage,
      submitForm,
      resetForm,
      checkAccountStatus
    };
  }
};
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
}

.login-card {
  width: 450px;
}

.card-header {
  text-align: center;
}

.form-footer {
  text-align: center;
  margin-top: 20px;
}

.lock-alert,
.expiry-alert {
  margin-bottom: 20px;
}

.divider {
  margin: 0 10px;
  color: #909399;
}

a {
  color: #409EFF;
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}
</style> 