<template>
  <div class="force-change-password">
    <el-card class="password-card">
      <div slot="header" class="header">
        <h2>需要修改密码</h2>
        <div class="reason">{{ reasonText }}</div>
        <div class="user-role">当前用户类型: <span class="role-badge">{{ userRole === 'ADMIN' ? '管理员' : '普通用户' }}</span></div>
      </div>
      
      <el-form :model="passwordForm" :rules="rules" ref="passwordForm" label-width="100px">
        <el-form-item label="新密码" prop="newPassword">
          <el-input type="password" v-model="passwordForm.newPassword" show-password></el-input>
          <password-strength-meter :password="passwordForm.newPassword" :role="userRole" />
        </el-form-item>
        
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input type="password" v-model="passwordForm.confirmPassword" show-password></el-input>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="submitForm" :loading="loading">确认修改</el-button>
        </el-form-item>
      </el-form>
      
      <div class="password-requirements">
        <h3>密码要求：</h3>
        <ul>
          <li v-if="userRole === 'ADMIN'">至少12个字符</li>
          <li v-else>至少8个字符</li>
          <li v-if="userRole === 'ADMIN'">必须同时包含大写字母、小写字母、数字和特殊符号</li>
          <li v-else>包含数字、小写字母、大写字母和特殊符号中的至少3种</li>
          <li>不能与最近{{ userRole === 'ADMIN' ? '5' : '3' }}次使用过的密码相同</li>
        </ul>
      </div>
    </el-card>
  </div>
</template>

<script>
import { changePassword, validatePassword, getPasswordPolicy } from '@/api/password';
import PasswordStrengthMeter from '@/components/PasswordStrengthMeter.vue';
import { getTokenData, removeToken } from '@/utils/auth';
import { logout } from '@/api/auth';

export default {
  name: 'ForceChangePassword',
  components: {
    PasswordStrengthMeter
  },
  data() {
    const validatePass = (rule, value, callback) => {
      if (!value) {
        return callback(new Error('请输入密码'));
      }
      
      // 获取当前用户角色
      const tokenData = getTokenData();
      const userRole = tokenData && tokenData.role ? tokenData.role : 'USER';
      
      validatePassword({
        password: value,
        userRole: userRole
      }).then(response => {
        if (response.data.valid) {
          callback();
        } else {
          callback(new Error(response.data.errors?.join(', ') || '密码不符合要求'));
        }
      }).catch(error => {
        callback(new Error('密码验证失败'));
      });
    };
    
    const validateConfirmPass = (rule, value, callback) => {
      if (!value) {
        return callback(new Error('请确认密码'));
      }
      if (value !== this.passwordForm.newPassword) {
        return callback(new Error('两次输入的密码不一致'));
      }
      callback();
    };
    
    return {
      passwordForm: {
        newPassword: '',
        confirmPassword: ''
      },
      rules: {
        newPassword: [
          { required: true, message: '请输入新密码', trigger: 'blur' },
          { validator: validatePass, trigger: 'blur' }
        ],
        confirmPassword: [
          { required: true, message: '请确认新密码', trigger: 'blur' },
          { validator: validateConfirmPass, trigger: 'blur' }
        ]
      },
      loading: false,
      reason: '',
      userRole: this.getUserRole(),
      policyInfo: null
    };
  },
  computed: {
    reasonText() {
      const tokenData = getTokenData();
      if (tokenData && tokenData.forcePasswordChange) {
        switch(this.reason) {
          case 'PASSWORD_EXPIRED':
            return '您的密码已过期，请设置新密码';
          case 'ADMIN_RESET':
            return '管理员已重置您的密码，请设置新密码';
          default:
            return '您需要修改密码才能继续使用系统';
        }
      }
      return '您需要修改密码才能继续使用系统';
    }
  },
  created() {
    // 从token或API获取原因
    this.checkReason();
    this.fetchPasswordPolicy();
  },
  methods: {
    getUserRole() {
      const tokenData = getTokenData();
      return tokenData && tokenData.role ? tokenData.role : 'USER';
    },
    fetchPasswordPolicy() {
      getPasswordPolicy(this.userRole).then(response => {
        if (response.data) {
          this.policyInfo = response.data;
          console.log('获取到密码策略:', this.policyInfo);
        }
      }).catch(error => {
        console.error('获取密码策略失败:', error);
      });
    },
    checkReason() {
      // 使用导入的API函数或者直接使用axios
      this.$http.get('/api/auth/check-force-password-change').then(response => {
        if (response.data && response.data.reason) {
          this.reason = response.data.reason;
        }
      }).catch(error => {
        console.error('获取密码变更原因失败:', error);
      });
    },
    submitForm() {
      this.$refs.passwordForm.validate(valid => {
        if (valid) {
          // 确保两个字段都有值
          if (!this.passwordForm.newPassword || !this.passwordForm.confirmPassword) {
            this.$message.error('新密码和确认密码不能为空');
            return;
          }
          
          if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
            this.$message.error('两次输入的密码不一致');
            return;
          }
          
          console.log('提交的表单数据:', {
            newPassword: this.passwordForm.newPassword,
            confirmPassword: this.passwordForm.confirmPassword
          });
          
          this.loading = true;
          changePassword({
            newPassword: this.passwordForm.newPassword,
            confirmPassword: this.passwordForm.confirmPassword
          }).then(response => {
            this.loading = false;
            
            // 检查是否需要重新登录
            if (response.data && response.data.requireRelogin) {
              this.$message.success(response.data.message || '密码修改成功，请重新登录');
              
              // 清除本地存储的认证信息并调用后端登出API
              removeToken();
              logout().then(() => {
                // 延迟跳转，让用户看到成功消息
                setTimeout(() => {
                  this.$router.push('/login');
                }, 1500);
              }).catch(() => {
                // 即使登出API失败，也要跳转到登录页面
                setTimeout(() => {
                  this.$router.push('/login');
                }, 1500);
              });
            } else {
              this.$message.success('密码修改成功');
              this.$router.push('/');
            }
          }).catch(error => {
            this.loading = false;
            this.$message.error(error.response?.data?.message || '密码修改失败');
          });
        }
      });
    }
  }
};
</script>

<style scoped>
.force-change-password {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background-color: #f5f7fa;
}

.password-card {
  width: 500px;
}

.header {
  text-align: center;
}

.reason {
  color: #e6a23c;
  margin-top: 10px;
}

.user-role {
  margin-top: 10px;
  font-size: 14px;
}

.role-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  background-color: #409eff;
  color: white;
  font-weight: bold;
}

.password-requirements {
  margin-top: 20px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
}

.password-requirements h3 {
  margin-top: 0;
}

.password-requirements ul {
  padding-left: 20px;
}

.password-requirements li {
  margin-bottom: 5px;
  line-height: 1.5;
}
</style> 