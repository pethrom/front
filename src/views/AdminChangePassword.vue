<template>
  <div class="admin-change-password">
    <div class="password-card">
      <div class="card-header">
        <h2>{{ isForceChange ? '管理员密码修改(强制)' : '管理员密码修改' }}</h2>
        <!-- 强制修改提示 -->
        <div v-if="isForceChange" class="force-change-alert">
          <el-alert
            title="需要修改密码才能继续使用系统"
            :description="forceChangeReason"
            type="warning"
            show-icon
            :closable="false"
          />
        </div>
        <div class="password-policy">
          <div class="policy-tag">
            <el-icon><Lock /></el-icon>
            <span>密码要求: 至少12位，包含全部4类字符</span>
          </div>
        </div>
      </div>
      
      <el-divider />
      
      <div class="form-container">
        <el-form :model="form" label-position="top" :rules="rules" ref="formRef">
          <!-- 旧密码输入框，强制修改时隐藏 -->
          <el-form-item v-if="!isForceChange" label="旧密码" prop="oldPassword">
            <el-input 
              v-model="form.oldPassword" 
              type="password" 
              placeholder="请输入当前密码" 
              show-password
            />
          </el-form-item>
          
          <el-form-item label="新密码" prop="newPassword">
            <el-input 
              v-model="form.newPassword" 
              type="password" 
              placeholder="请输入新密码" 
              show-password
              @input="checkPasswordStrength"
            />
            <div class="password-strength">
              <div class="strength-label">密码强度:</div>
              <div class="strength-meter">
                <div 
                  class="strength-bar" 
                  :style="{width: strengthPercentage + '%'}" 
                  :class="strengthClass"
                ></div>
              </div>
              <div class="strength-text" :class="strengthClass">{{ strengthText }}</div>
            </div>
            <div class="categories-info">
              已满足类别: {{ metCategories }}/4
              <span 
                v-for="(cat, index) in categories" 
                :key="index" 
                class="category-tag" 
                :class="{ 'active': cat.met }"
              >
                {{ cat.name }}
              </span>
            </div>
          </el-form-item>
          
          <el-form-item label="确认新密码" prop="confirmPassword">
            <el-input 
              v-model="form.confirmPassword" 
              type="password" 
              placeholder="请再次输入新密码" 
              show-password
            />
          </el-form-item>
          
          <div class="form-actions">
            <el-button 
              type="primary" 
              :loading="loading" 
              @click="submitForm"
            >
              确认修改
            </el-button>
            <el-button v-if="!isForceChange" @click="goBack">返回</el-button>
          </div>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Lock } from '@element-plus/icons-vue';
import { validatePassword, changePassword } from '../api/password';
import { getTokenData } from '../utils/auth';

export default {
  name: 'AdminChangePassword',
  components: { Lock },
  setup() {
    const router = useRouter();
    const formRef = ref(null);
    const loading = ref(false);
    const metCategories = ref(0);
    const isForceChange = ref(false);
    const forceChangeReason = ref('您的密码已过期或被管理员重置，请设置新密码');
    
    // 表单数据
    const form = reactive({
      oldPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    
    // 表单验证规则
    const rules = {
      oldPassword: [
        { required: true, message: '请输入当前密码', trigger: 'blur' }
      ],
      newPassword: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 12, message: '管理员密码长度至少为12位', trigger: 'blur' }
      ],
      confirmPassword: [
        { required: true, message: '请确认新密码', trigger: 'blur' },
        { 
          validator: (rule, value, callback) => {
            if (value !== form.newPassword) {
              callback(new Error('两次输入的密码不一致'));
            } else {
              callback();
            }
          },
          trigger: 'blur'
        }
      ]
    };
    
    // 密码类别检查
    const categories = reactive([
      { name: '大写', regex: /[A-Z]/, met: false },
      { name: '小写', regex: /[a-z]/, met: false },
      { name: '数字', regex: /[0-9]/, met: false },
      { name: '特殊', regex: /[!@#$%^&*()_+\-=[\]{}|;:,./<>?]/, met: false }
    ]);
    
    // 密码强度计算
    const strengthPercentage = computed(() => {
      const length = form.newPassword.length;
      const lengthScore = Math.min(length / 16 * 40, 40); // 长度占40%
      const categoryScore = metCategories.value / 4 * 60; // 类别占60%
      return Math.min(lengthScore + categoryScore, 100);
    });
    
    const strengthClass = computed(() => {
      const strength = strengthPercentage.value;
      if (strength < 30) return 'weak';
      if (strength < 60) return 'medium';
      if (strength < 80) return 'strong';
      return 'very-strong';
    });
    
    const strengthText = computed(() => {
      const strength = strengthPercentage.value;
      if (strength < 30) return '弱';
      if (strength < 60) return '中';
      if (strength < 80) return '强';
      return '非常强';
    });
    
    // 检查密码强度
    const checkPasswordStrength = (password) => {
      if (!password) {
        metCategories.value = 0;
        categories.forEach(cat => cat.met = false);
        return;
      }
      
      let count = 0;
      categories.forEach(cat => {
        const met = cat.regex.test(password);
        cat.met = met;
        if (met) count++;
      });
      
      metCategories.value = count;
    };
    
    // 检查是否为强制修改密码
    const checkForceChangeStatus = () => {
      try {
        const tokenData = getTokenData();
        if (tokenData && tokenData.forcePasswordChange) {
          isForceChange.value = true;
          
          // 根据原因设置不同的提示信息
          if (tokenData.passwordChangeReason === 'PASSWORD_EXPIRED') {
            forceChangeReason.value = '您的密码已过期，请设置新密码';
          } else if (tokenData.passwordChangeReason === 'ADMIN_RESET') {
            forceChangeReason.value = '管理员已重置您的密码，请设置新密码';
          }
        }
      } catch (error) {
        console.error('检查强制修改状态失败:', error);
      }
    };
    
    // 提交表单
    const submitForm = async () => {
      if (!formRef.value) return;
      
      try {
        await formRef.value.validate();
        
        // 检查密码是否满足管理员要求
        if (metCategories.value < 4) {
          ElMessage.error('管理员密码必须包含全部4类字符');
          return;
        }
        
        loading.value = true;
        
        // 验证密码复杂度
        const validateResult = await validatePassword({
          password: form.newPassword,
          userRole: 'ADMIN'
        });
        
        if (!validateResult.data.valid) {
          ElMessage.error(validateResult.data.errors[0] || '密码不符合要求');
          loading.value = false;
          return;
        }
        
        // 准备请求数据
        const requestData = {
          newPassword: form.newPassword,
          confirmPassword: form.confirmPassword
        };
        
        // 如果不是强制修改，添加旧密码
        if (!isForceChange.value) {
          requestData.oldPassword = form.oldPassword;
        }
        
        // 提交密码修改
        const result = await changePassword(requestData);
        
        ElMessage.success('密码修改成功，请重新登录');
        
        // 清除登录信息，3秒后跳转到登录页
        setTimeout(() => {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          router.push('/login');
        }, 3000);
        
      } catch (error) {
        console.error('密码修改失败:', error);
        ElMessage.error(error.response?.data?.error || '密码修改失败');
      } finally {
        loading.value = false;
      }
    };
    
    // 返回上一页
    const goBack = () => {
      router.push('/admin');
    };
    
    // 组件挂载时检查是否为强制修改密码
    onMounted(() => {
      checkForceChangeStatus();
    });
    
    return {
      formRef,
      form,
      rules,
      loading,
      metCategories,
      categories,
      strengthPercentage,
      strengthClass,
      strengthText,
      isForceChange,
      forceChangeReason,
      checkPasswordStrength,
      submitForm,
      goBack
    };
  }
};
</script>

<style scoped>
.admin-change-password {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
}

.password-card {
  width: 100%;
  max-width: 500px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  padding: 30px;
}

.card-header {
  margin-bottom: 20px;
}

.card-header h2 {
  margin: 0 0 15px 0;
  color: #303133;
  font-size: 24px;
}

.force-change-alert {
  margin-bottom: 15px;
}

.password-policy {
  display: flex;
  margin-top: 10px;
}

.policy-tag {
  display: flex;
  align-items: center;
  background-color: #f0f9ff;
  color: #409eff;
  padding: 6px 10px;
  border-radius: 4px;
  font-size: 13px;
}

.policy-tag .el-icon {
  margin-right: 5px;
}

.form-container {
  margin-top: 20px;
}

.password-strength {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.strength-label {
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
}

.strength-meter {
  flex-grow: 1;
  height: 6px;
  background-color: #ebeef5;
  border-radius: 3px;
  overflow: hidden;
}

.strength-bar {
  height: 100%;
  transition: width 0.3s, background-color 0.3s;
}

.strength-bar.weak {
  background-color: #f56c6c;
}

.strength-bar.medium {
  background-color: #e6a23c;
}

.strength-bar.strong {
  background-color: #67c23a;
}

.strength-bar.very-strong {
  background-color: #409eff;
}

.strength-text {
  font-size: 13px;
  width: 60px;
  text-align: center;
}

.strength-text.weak {
  color: #f56c6c;
}

.strength-text.medium {
  color: #e6a23c;
}

.strength-text.strong {
  color: #67c23a;
}

.strength-text.very-strong {
  color: #409eff;
}

.categories-info {
  margin-top: 10px;
  font-size: 13px;
  color: #606266;
  display: flex;
  align-items: center;
  gap: 8px;
}

.category-tag {
  padding: 2px 6px;
  border-radius: 3px;
  background-color: #f5f7fa;
  color: #909399;
  transition: all 0.3s;
}

.category-tag.active {
  background-color: #ecf5ff;
  color: #409eff;
}

.form-actions {
  margin-top: 30px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style> 