<template>
  <div class="register-container">
    <el-card class="register-card">
      <template #header>
        <div class="card-header">
          <h2>用户注册</h2>
        </div>
      </template>
      
      <el-form :model="form" :rules="rules" ref="registerForm" label-width="100px" size="large">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名"></el-input>
        </el-form-item>
        
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入邮箱"></el-input>
        </el-form-item>
        
        <el-form-item label="密码" prop="password">
          <el-input 
            v-model="form.password" 
            type="password" 
            placeholder="请输入密码"
            @input="validatePasswordComplexity"
          ></el-input>
          <!-- 密码复杂度提示 -->
          <div v-if="passwordComplexity" class="password-complexity">
            <div class="complexity-title">密码复杂度要求：</div>
            <div class="complexity-rules">
              <div class="rule-item" :class="{ 'met': complexityChecks.length }">
                <i :class="complexityChecks.length ? 'el-icon-check' : 'el-icon-close'"></i>
                长度至少 {{ passwordPolicy.minLength }} 位
              </div>
              <div class="rule-item" :class="{ 'met': complexityChecks.uppercase }">
                <i :class="complexityChecks.uppercase ? 'el-icon-check' : 'el-icon-close'"></i>
                包含大写字母
              </div>
              <div class="rule-item" :class="{ 'met': complexityChecks.lowercase }">
                <i :class="complexityChecks.lowercase ? 'el-icon-check' : 'el-icon-close'"></i>
                包含小写字母
              </div>
              <div class="rule-item" :class="{ 'met': complexityChecks.digit }">
                <i :class="complexityChecks.digit ? 'el-icon-check' : 'el-icon-close'"></i>
                包含数字
              </div>
              <div class="rule-item" :class="{ 'met': complexityChecks.special }">
                <i :class="complexityChecks.special ? 'el-icon-check' : 'el-icon-close'"></i>
                包含特殊符号
              </div>
            </div>
            <div class="complexity-summary">
              需要满足以上 {{ passwordPolicy.requiredTypes }} 项要求
            </div>
          </div>
        </el-form-item>
        
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="form.confirmPassword" type="password" placeholder="请再次输入密码"></el-input>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="submitForm" :loading="loading">注册</el-button>
          <el-button @click="resetForm">重置</el-button>
        </el-form-item>
        
        <div class="form-footer">
          <span>已有帐号？</span>
          <router-link to="/login">立即登录</router-link>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script>
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { register, checkUsername, checkEmail } from '../api/auth';
import { getPasswordPolicy, validatePassword } from '../api/password';

export default {
  name: 'Register',
  setup() {
    const router = useRouter();
    const registerForm = ref(null);
    const loading = ref(false);
    const passwordComplexity = ref(false);
    const passwordPolicy = ref({
      minLength: 8,
      requiredTypes: 3
    });
    const complexityChecks = ref({
      length: false,
      uppercase: false,
      lowercase: false,
      digit: false,
      special: false
    });
    
    const form = reactive({
      username: '',
      email: '',
      password: '',
      confirmPassword: ''
    });
    
    // 校验用户名是否存在
    const validateUsername = async (rule, value, callback) => {
      if (value === '') {
        callback(new Error('请输入用户名'));
      } else if (value.length < 3 || value.length > 20) {
        callback(new Error('用户名长度应该在3到20个字符之间'));
      } else {
        // 检查用户名是否存在
        try {
          const response = await checkUsername(value);
          if (response.data.exists) {
            callback(new Error('该用户名已被使用'));
          } else {
            callback();
          }
        } catch (error) {
          console.error('检查用户名时出错:', error);
          callback();
        }
      }
    };
    
    // 校验邮箱是否存在
    const validateEmail = async (rule, value, callback) => {
      if (value === '') {
        callback(new Error('请输入邮箱'));
      } else {
        const emailPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
        if (!emailPattern.test(value)) {
          callback(new Error('请输入有效的邮箱地址'));
          return;
        }
        
        // 检查邮箱是否存在
        try {
          const response = await checkEmail(value);
          if (response.data.exists) {
            callback(new Error('该邮箱已被注册'));
          } else {
            callback();
          }
        } catch (error) {
          console.error('检查邮箱时出错:', error);
          callback();
        }
      }
    };
    
    // 获取密码策略
    const loadPasswordPolicy = async () => {
      try {
        const response = await getPasswordPolicy('USER');
        passwordPolicy.value = response.data;
      } catch (error) {
        console.error('获取密码策略失败:', error);
      }
    };
    
    // 验证密码复杂度
    const validatePasswordComplexity = () => {
      if (!form.password) {
        passwordComplexity.value = false;
        return;
      }
      
      passwordComplexity.value = true;
      
      // 检查长度
      complexityChecks.value.length = form.password.length >= passwordPolicy.value.minLength;
      
      // 检查字符类型
      complexityChecks.value.uppercase = /[A-Z]/.test(form.password);
      complexityChecks.value.lowercase = /[a-z]/.test(form.password);
      complexityChecks.value.digit = /\d/.test(form.password);
      complexityChecks.value.special = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(form.password);
      
      // 验证确认密码
      if (form.confirmPassword) {
        registerForm.value.validateField('confirmPassword');
      }
    };
    
    // 校验密码一致性
    const validatePass = async (rule, value, callback) => {
      if (value === '') {
        callback(new Error('请输入密码'));
        return;
      }
      
      // 检查长度
      if (value.length < passwordPolicy.value.minLength) {
        callback(new Error(`密码不能少于${passwordPolicy.value.minLength}个字符`));
        return;
      }
      
      // 检查复杂度
      const checks = {
        uppercase: /[A-Z]/.test(value),
        lowercase: /[a-z]/.test(value),
        digit: /\d/.test(value),
        special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)
      };
      
      const metTypes = Object.values(checks).filter(Boolean).length;
      if (metTypes < passwordPolicy.value.requiredTypes) {
        callback(new Error(`密码需要包含至少${passwordPolicy.value.requiredTypes}种字符类型（大写字母、小写字母、数字、特殊符号）`));
        return;
      }
      
      // 调用后端API进行最终验证
      try {
        await validatePassword({
          password: value,
          userRole: 'USER'
        });
        
        if (form.confirmPassword !== '') {
          registerForm.value.validateField('confirmPassword');
        }
        callback();
      } catch (error) {
        if (error.response && error.response.data && error.response.data.error) {
          callback(new Error(error.response.data.error));
        } else {
          callback(new Error('密码验证失败'));
        }
      }
    };
    
    const validatePass2 = (rule, value, callback) => {
      if (value === '') {
        callback(new Error('请再次输入密码'));
      } else if (value !== form.password) {
        callback(new Error('两次输入密码不一致'));
      } else {
        callback();
      }
    };
    
    const rules = {
      username: [
        { required: true, validator: validateUsername, trigger: 'blur' }
      ],
      email: [
        { required: true, validator: validateEmail, trigger: 'blur' }
      ],
      password: [
        { required: true, validator: validatePass, trigger: 'blur' }
      ],
      confirmPassword: [
        { required: true, validator: validatePass2, trigger: 'blur' }
      ]
    };
    
    const submitForm = () => {
      registerForm.value.validate(async (valid) => {
        if (valid) {
          loading.value = true;
          
          try {
            await register(form.username, form.password, form.email);
            ElMessage.success('注册成功，请登录');
            router.push('/login');
          } catch (error) {
            let errorMsg = '注册失败';
            
            if (error.response) {
              errorMsg = error.response.data.error || errorMsg;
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
      registerForm.value.resetFields();
      // 确保字段清空
      form.username = '';
      form.email = '';
      form.password = '';
      form.confirmPassword = '';
      passwordComplexity.value = false;
    };
    
    // 组件挂载时加载密码策略
    onMounted(() => {
      loadPasswordPolicy();
    });
    
    return {
      form,
      rules,
      loading,
      registerForm,
      passwordComplexity,
      passwordPolicy,
      complexityChecks,
      submitForm,
      resetForm,
      validatePasswordComplexity
    };
  }
};
</script>

<style scoped>
.register-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
}

.register-card {
  width: 500px;
}

.card-header {
  text-align: center;
}

.form-footer {
  text-align: center;
  margin-top: 20px;
}

a {
  color: #409EFF;
  text-decoration: none;
}

.password-complexity {
  margin-top: 10px;
  padding: 10px;
  background-color: #f8f9fa;
  border-radius: 4px;
  border-left: 3px solid #409EFF;
}

.complexity-title {
  font-weight: bold;
  margin-bottom: 8px;
  color: #606266;
}

.complexity-rules {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.rule-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #909399;
}

.rule-item.met {
  color: #67c23a;
}

.rule-item i {
  font-size: 14px;
}

.rule-item.met i {
  color: #67c23a;
}

.rule-item:not(.met) i {
  color: #f56c6c;
}

.complexity-summary {
  margin-top: 8px;
  font-size: 12px;
  color: #606266;
  font-style: italic;
}
</style> 