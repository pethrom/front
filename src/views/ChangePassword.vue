<template>
  <div class="max-w-xl mx-auto p-6 bg-white shadow rounded">
    <h2 class="text-xl font-semibold mb-4">
      {{ isForceChange ? '修改密码(强制)' : '修改密码(非强制)' }}
    </h2>
    
    <!-- 强制修改提示 -->
    <div v-if="isForceChange" class="mb-4 p-3 bg-yellow-100 border border-yellow-400 text-yellow-700 rounded">
      <strong>提示：</strong>{{ forceChangeReason }}
    </div>
    
    <div class="text-sm text-gray-600 mb-4">
      当前用户类型: <span class="px-2 py-1 bg-blue-100 text-blue-800 rounded">普通用户</span>
    </div>

    <div class="space-y-4">
      <div>
        <label class="block text-sm text-gray-600 mb-1">用户名</label>
        <input 
          v-model="form.username" 
          type="text" 
          class="w-full border rounded px-3 py-2" 
          placeholder="请输入用户名"
          :readonly="isForceChange"
          :class="{ 'bg-gray-100': isForceChange }"
        />
      </div>

      <!-- 旧密码输入框，强制修改时隐藏 -->
      <div v-if="!isForceChange">
        <label class="block text-sm text-gray-600 mb-1">旧密码</label>
        <input 
          v-model="form.oldPassword" 
          type="password" 
          class="w-full border rounded px-3 py-2" 
          placeholder="请输入旧密码" 
        />
      </div>

      <div>
        <label class="block text-sm text-gray-600 mb-1">新密码</label>
        <input 
          v-model="form.newPassword" 
          @input="onPasswordInput" 
          type="password" 
          class="w-full border rounded px-3 py-2" 
          placeholder="请输入新密码" 
        />
        <div class="text-xs text-gray-500 mt-1">
          已满足类别：{{ metCategories }}/4（大写/小写/数字/特殊） | 长度：{{ form.newPassword.length }}
        </div>
        <ul v-if="validationErrors.length" class="text-xs text-red-600 mt-1 list-disc pl-5">
          <li v-for="(e, idx) in validationErrors" :key="idx">{{ e }}</li>
        </ul>
      </div>

      <div>
        <label class="block text-sm text-gray-600 mb-1">确认新密码</label>
        <input 
          v-model="form.confirmPassword" 
          type="password" 
          class="w-full border rounded px-3 py-2" 
          placeholder="请再次输入新密码" 
        />
      </div>

      <div class="flex items-center gap-3 mt-2">
        <button 
          @click="handleSubmit" 
          :disabled="submitting" 
          class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {{ isForceChange ? '确认修改' : '提交' }}
        </button>
        <span v-if="message" :class="{'text-green-600': success, 'text-red-600': !success}">
          {{ message }}
        </span>
      </div>
    </div>
    
         <div class="mt-4 p-3 bg-gray-50 rounded text-sm">
      <h3 class="font-semibold mb-2">密码要求：</h3>
      <ul class="list-disc pl-5">
        <li>至少8个字符</li>
        <li>必须包含数字、小写字母、大写字母</li>
        <li>必须包含至少一个特殊符号 (!@#$%^&*等)</li>
        <li>不能与最近3次使用过的密码相同</li>
      </ul>
    </div>
  </div>
</template>

<script>
import { validatePassword, changePassword, getPasswordPolicy, getCurrentUserExpiryStatus } from '../api/password'
import { getTokenData } from '../utils/auth'

export default {
  name: 'ChangePassword',
  data() {
    return {
      form: {
        username: '',
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      },
      policy: null,
      validationErrors: [],
      metCategories: 0,
      submitting: false,
      message: '',
      success: false,
      isForceChange: false, // 是否为强制修改密码
      forceChangeReason: '' // 强制修改的原因
    }
  },
  created() {
    // 检查是否为强制修改密码
    this.checkForceChangeStatus();
    
    // 获取密码策略
    getPasswordPolicy('USER').then(response => {
      if (response && response.data) {
        this.policy = response.data;
        console.log('获取到密码策略:', this.policy);
        
        // 更新密码要求提示（如果后端返回了具体的策略）
        if (this.policy) {
          // 可以根据后端返回的策略动态更新UI提示
        }
      }
    }).catch(error => {
      console.error('获取密码策略失败:', error);
      // 获取失败时使用默认策略
    });
    
    // 如果是强制修改密码，检查当前用户的密码过期状态
    if (this.isForceChange) {
      getCurrentUserExpiryStatus().then(data => {
        if (data && data.expiresInDays !== null) {
          if (data.expiresInDays <= 0) {
            this.forceChangeReason = '您的密码已过期，请设置新密码';
          }
        }
      }).catch(error => {
        console.error('获取密码过期状态失败:', error);
      });
    }
  },
  methods: {
    computeCategories(pw) {
      let n = 0
      if (/[A-Z]/.test(pw)) n++
      if (/[a-z]/.test(pw)) n++
      if (/\d/.test(pw)) n++
      if (/[!@#$%^&*()_+\-=[\]{}|;:,./<>?]/.test(pw)) n++
      return n
    },
    onPasswordInput() {
      this.metCategories = this.computeCategories(this.form.newPassword)
      this.validationErrors = []
    },
    async checkForceChangeStatus() {
      try {
        // 从 token 中获取用户信息
        const tokenData = getTokenData();
        if (tokenData && tokenData.forcePasswordChange) {
          this.isForceChange = true;
          
          // 根据原因设置不同的提示信息
          if (tokenData.passwordChangeReason === 'PASSWORD_EXPIRED') {
            this.forceChangeReason = '您的密码已过期，请设置新密码';
          } else if (tokenData.passwordChangeReason === 'ADMIN_RESET') {
            this.forceChangeReason = '管理员已重置您的密码，请设置新密码';
          } else {
            this.forceChangeReason = '您需要修改密码才能继续使用系统';
          }
          
          // 自动填充用户名
          if (tokenData.sub) {
            this.form.username = tokenData.sub;
          }
          
          // 如果是从登录页面跳转过来的，从 localStorage 获取用户名
          const userData = JSON.parse(localStorage.getItem('user') || '{}');
          if (userData.username) {
            this.form.username = userData.username;
          }
        }
      } catch (error) {
        console.error('检查强制修改状态失败:', error);
      }
    },
    async handleSubmit() {
      this.message = ''
      this.success = false
      this.validationErrors = []

      if (!this.form.username || !this.form.newPassword || !this.form.confirmPassword) {
        this.message = '请完整填写信息';
        return;
      }
      
      // 如果不是强制修改，才检查旧密码
      if (!this.isForceChange && !this.form.oldPassword) {
        this.message = '请输入旧密码';
        return;
      }
      
      if (this.form.newPassword !== this.form.confirmPassword) {
        this.message = '两次输入的新密码不一致';
        return;
      }
      
      // 简单的前端验证
      if (this.form.newPassword.length < 8) {
        this.validationErrors.push('密码长度至少为8位');
        this.message = '新密码不符合策略';
        return;
      }
      
      // 检查是否包含数字
      if (!/[0-9]/.test(this.form.newPassword)) {
        this.validationErrors.push('密码必须包含数字');
        this.message = '新密码不符合策略';
        return;
      }
      
      // 检查是否包含小写字母
      if (!/[a-z]/.test(this.form.newPassword)) {
        this.validationErrors.push('密码必须包含小写字母');
        this.message = '新密码不符合策略';
        return;
      }
      
      // 检查是否包含大写字母
      if (!/[A-Z]/.test(this.form.newPassword)) {
        this.validationErrors.push('密码必须包含大写字母');
        this.message = '新密码不符合策略';
        return;
      }
      
      // 检查是否包含特殊字符
      if (!/[!@#$%^&*()_+\-=[\]{}|;:,./<>?]/.test(this.form.newPassword)) {
        this.validationErrors.push('密码必须包含特殊字符');
        this.message = '新密码不符合策略';
        return;
      }

      // 后端策略校验
      try {
        const validateResult = await validatePassword({ 
          password: this.form.newPassword, 
          userRole: 'USER' 
        });
        
        if (!validateResult.data.valid) {
          this.validationErrors = validateResult.data.errors || ['新密码不符合策略'];
          this.message = '新密码不符合策略';
          return;
        }
      } catch (error) {
        console.error('密码验证API调用失败:', error);
        // 如果API调用失败，继续使用前端验证结果
      }

      // 提交修改
      this.submitting = true;
      try {
        const requestData = {
          newPassword: this.form.newPassword,
          confirmPassword: this.form.confirmPassword
        };
        
        // 如果是强制修改，不发送旧密码
        if (!this.isForceChange) {
          requestData.oldPassword = this.form.oldPassword;
        }
        
        const resp = await changePassword(requestData);
        
        this.success = true;
        this.message = resp.data?.message || '修改成功';
        
        // 重置表单
        this.form.oldPassword = '';
        this.form.newPassword = '';
        this.form.confirmPassword = '';
        
        // 如果后端返回需要重新登录
        if (resp.data && resp.data.requireRelogin) {
          setTimeout(() => {
            // 清除认证信息
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            // 跳转到登录页
            this.$router.push('/login');
          }, 1500);
        }
      } catch (err) {
        this.success = false;
        this.message = err?.response?.data?.error || '修改失败';
        console.error('修改密码错误:', err);
      } finally {
        this.submitting = false;
      }
    }
  }
}
</script>

<style scoped>
</style> 