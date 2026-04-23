<template>
  <div class="password-strength-meter">
    <div class="strength-bar">
      <div 
        class="strength-fill" 
        :class="strengthClass"
        :style="{ width: strengthPercentage + '%' }"
      ></div>
    </div>
    <div class="strength-text">{{ strengthText }}</div>
    <div class="requirements">
      <div class="requirement" :class="{ met: hasLength }">
        <i :class="hasLength ? 'el-icon-check' : 'el-icon-close'"></i>
        至少{{ minLength }}个字符
      </div>
      <div class="requirement" :class="{ met: hasLowercase }">
        <i :class="hasLowercase ? 'el-icon-check' : 'el-icon-close'"></i>
        包含小写字母
      </div>
      <div class="requirement" :class="{ met: hasUppercase }">
        <i :class="hasUppercase ? 'el-icon-check' : 'el-icon-close'"></i>
        包含大写字母
      </div>
      <div class="requirement" :class="{ met: hasDigit }">
        <i :class="hasDigit ? 'el-icon-check' : 'el-icon-close'"></i>
        包含数字
      </div>
      <div class="requirement" :class="{ met: hasSpecial }">
        <i :class="hasSpecial ? 'el-icon-check' : 'el-icon-close'"></i>
        包含特殊符号
      </div>
      <div class="requirement complexity" :class="{ met: meetsComplexityRequirements }">
        <i :class="meetsComplexityRequirements ? 'el-icon-check' : 'el-icon-close'"></i>
        {{ role === 'ADMIN' ? '必须包含所有4种字符类型' : '至少包含3种字符类型' }}
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'PasswordStrengthMeter',
  props: {
    password: {
      type: String,
      default: ''
    },
    role: {
      type: String,
      default: 'USER'
    }
  },
  computed: {
    minLength() {
      return this.role === 'ADMIN' ? 12 : 8;
    },
    hasLength() {
      return this.password.length >= this.minLength;
    },
    hasLowercase() {
      return /[a-z]/.test(this.password);
    },
    hasUppercase() {
      return /[A-Z]/.test(this.password);
    },
    hasDigit() {
      return /\d/.test(this.password);
    },
    hasSpecial() {
      return /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(this.password);
    },
    requiredComplexity() {
      return this.role === 'ADMIN' ? 4 : 3;
    },
    metRequirements() {
      const requirements = [this.hasLowercase, this.hasUppercase, this.hasDigit, this.hasSpecial];
      return requirements.filter(Boolean).length;
    },
    meetsComplexityRequirements() {
      return this.metRequirements >= this.requiredComplexity;
    },
    strengthPercentage() {
      if (!this.password) return 0;
      
      const requirements = [this.hasLength, this.hasLowercase, this.hasUppercase, this.hasDigit, this.hasSpecial];
      const metCount = requirements.filter(Boolean).length;
      
      // 基础分数：长度
      let score = this.hasLength ? 20 : 0;
      
      // 字符类型分数
      score += metCount * 16;
      
      // 长度奖励
      if (this.password.length >= 12) {
        score += 20;
      } else if (this.password.length >= 10) {
        score += 10;
      }
      
      return Math.min(100, score);
    },
    strengthClass() {
      if (this.strengthPercentage < 40) return 'weak';
      if (this.strengthPercentage < 70) return 'medium';
      if (this.strengthPercentage < 90) return 'strong';
      return 'very-strong';
    },
    strengthText() {
      if (!this.password) return '请输入密码';
      if (this.strengthPercentage < 40) return '弱';
      if (this.strengthPercentage < 70) return '中等';
      if (this.strengthPercentage < 90) return '强';
      return '很强';
    }
  }
}
</script>

<style scoped>
.password-strength-meter {
  margin-top: 10px;
}

.strength-bar {
  width: 100%;
  height: 6px;
  background-color: #e4e7ed;
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 8px;
}

.strength-fill {
  height: 100%;
  transition: width 0.3s ease, background-color 0.3s ease;
}

.strength-fill.weak {
  background-color: #f56c6c;
}

.strength-fill.medium {
  background-color: #e6a23c;
}

.strength-fill.strong {
  background-color: #67c23a;
}

.strength-fill.very-strong {
  background-color: #409eff;
}

.strength-text {
  font-size: 12px;
  color: #606266;
  margin-bottom: 10px;
}

.requirements {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.requirement {
  display: flex;
  align-items: center;
  font-size: 12px;
  color: #909399;
}

.requirement.met {
  color: #67c23a;
}

.requirement i {
  margin-right: 4px;
  font-size: 12px;
}

.requirement .el-icon-check {
  color: #67c23a;
}

.requirement .el-icon-close {
  color: #f56c6c;
}
</style> 