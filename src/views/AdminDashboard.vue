<template>
  <div class="admin-dashboard">
    <el-container>
      <!-- 添加密码有效期显示 -->
      <div v-if="passwordExpiryInfo.expiresInDays !== null" class="password-expiry-bar">
        <div class="password-expiry-info">
          <el-icon><Timer /></el-icon>
          <span>密码有效期剩余: {{ passwordExpiryInfo.expiresInDays }} 天</span>
        </div>
        <el-button type="primary" size="small" @click="goToChangePassword">
          <el-icon><Key /></el-icon>
          修改密码
        </el-button>
      </div>
      
      <el-header class="admin-header">
        <div class="header-content">
          <h2>管理员控制台</h2>
          <div class="user-info">
            <span>欢迎，{{ currentUser.username }}</span>
            <el-button type="text" @click="logout">退出</el-button>
          </div>
        </div>
      </el-header>
      
      <el-container>
        <el-aside width="250px" class="admin-sidebar">
          <el-menu
            :default-active="activeMenu"
            class="admin-menu"
            @select="handleMenuSelect"
          >
            <el-menu-item index="overview">
              <el-icon><DataBoard /></el-icon>
              <span>系统概览</span>
            </el-menu-item>
            
            <el-menu-item index="users">
              <el-icon><User /></el-icon>
              <span>用户管理</span>
            </el-menu-item>
            
            <el-menu-item index="password-reset">
              <el-icon><Key /></el-icon>
              <span>密码重置</span>
            </el-menu-item>
            
            <el-menu-item index="audit-logs">
              <el-icon><Document /></el-icon>
              <span>审计日志</span>
            </el-menu-item>
            
            <el-menu-item index="security-policy">
              <el-icon><Lock /></el-icon>
              <span>安全策略</span>
            </el-menu-item>
          </el-menu>
        </el-aside>
        
        <el-main class="admin-main">
          <!-- 加载状态 -->
          <div v-if="loading" class="loading-container">
            <el-skeleton :rows="10" animated />
          </div>
          
          <!-- 系统概览 -->
          <div v-else-if="activeMenu === 'overview'" class="overview-section">
            <el-row :gutter="20">
              <el-col :span="8">
                <el-card class="stat-card">
                  <div class="stat-content">
                    <div class="stat-number">{{ stats.totalUsers }}</div>
                    <div class="stat-label">总用户数</div>
                  </div>
                </el-card>
              </el-col>
              <el-col :span="8">
                <el-card class="stat-card">
                  <div class="stat-content">
                    <div class="stat-number">{{ stats.lockedUsers }}</div>
                    <div class="stat-label">锁定用户</div>
                  </div>
                </el-card>
              </el-col>
              <el-col :span="8">
                <el-card class="stat-card">
                  <div class="stat-content">
                    <div class="stat-number">{{ stats.expiredPasswords }}</div>
                    <div class="stat-label">密码过期</div>
                  </div>
                </el-card>
              </el-col>
            </el-row>
            
            <el-row :gutter="20" style="margin-top: 20px;">
              <el-col :span="12">
                <el-card>
                  <template #header>
                    <span>最近登录失败</span>
                  </template>
                  <el-table :data="recentFailures" stripe>
                    <el-table-column prop="username" label="用户名" />
                    <el-table-column prop="attemptTime" label="时间" />
                  </el-table>
                </el-card>
              </el-col>
              
              <el-col :span="12">
                <el-card>
                  <template #header>
                    <span>最近密码重置</span>
                  </template>
                  <el-table :data="recentResets" stripe>
                    <el-table-column prop="username" label="用户名" />
                    <el-table-column prop="requestedBy" label="操作人" />
                    <el-table-column prop="requestedAt" label="时间" />
                  </el-table>
                </el-card>
              </el-col>
            </el-row>
          </div>
          
          <!-- 用户管理 -->
          <div v-else-if="activeMenu === 'users'" class="users-section">
            <el-card>
              <template #header>
                <div class="card-header">
                  <span>用户管理</span>
                  <el-input
                    v-model="userSearch"
                    placeholder="搜索用户"
                    style="width: 200px;"
                    clearable
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                </div>
              </template>
              
              <el-table :data="filteredUsers" stripe>
                <el-table-column prop="username" label="用户名" />
                <el-table-column prop="email" label="邮箱" />
                <el-table-column prop="role" label="角色">
                  <template #default="scope">
                    <el-tag :type="scope.row.role === 'ADMIN' ? 'danger' : 'primary'">
                      {{ scope.row.role }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="createdAt" label="注册时间" />
                
                <el-table-column label="状态">
                  <template #default="scope">
                    <el-tag v-if="scope.row.accountLocked" type="warning">已锁定</el-tag>
                    <el-tag v-else-if="scope.row.passwordExpired" type="danger">密码过期</el-tag>
                    <el-tag v-else type="success">正常</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="200">
                  <template #default="scope">
                    <el-button 
                      size="small" 
                      @click="resetUserPassword(scope.row)"
                      :disabled="scope.row.role === 'ADMIN'"
                    >
                      重置密码
                    </el-button>
                    <el-button 
                      v-if="scope.row.accountLocked"
                      size="small" 
                      type="warning"
                      @click="unlockUser(scope.row)"
                    >
                      解锁
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </div>
          
          <!-- 密码重置 -->
          <div v-else-if="activeMenu === 'password-reset'" class="password-reset-section">
            <el-card>
              <template #header>
                <span>密码重置</span>
              </template>
              
              <el-form :model="resetForm" :rules="resetRules" ref="resetFormRef" label-width="100px">
                <el-form-item label="目标用户" prop="targetUsername">
                  <el-select 
                    v-model="resetForm.targetUsername" 
                    placeholder="选择用户"
                    filterable
                    style="width: 100%"
                  >
                    <el-option
                      v-for="user in users"
                      :key="user.username"
                      :label="user.username"
                      :value="user.username"
                      :disabled="user.role === 'ADMIN'"
                    />
                  </el-select>
                </el-form-item>
                
                <el-form-item label="重置原因" prop="reason">
                  <el-input 
                    v-model="resetForm.reason" 
                    type="textarea" 
                    placeholder="请输入重置原因"
                    :rows="3"
                  />
                </el-form-item>
                
                <el-form-item>
                  <el-button type="primary" @click="submitReset" :loading="resetLoading">
                    重置密码
                  </el-button>
                </el-form-item>
              </el-form>
              
              <!-- 重置结果 -->
              <div v-if="resetResult" class="reset-result">
                <el-alert
                  :title="resetResult.success ? '重置成功' : '重置失败'"
                  :type="resetResult.success ? 'success' : 'error'"
                  :description="resetResult.message"
                  show-icon
                />
                <div v-if="resetResult.tempPassword" class="temp-password">
                  <p><strong>临时密码：</strong>{{ resetResult.tempPassword }}</p>
                  <p class="warning">请将此密码安全地传达给用户，用户首次登录时需要修改密码。</p>
                </div>
              </div>
            </el-card>
          </div>
          
          <!-- 审计日志 -->
          <div v-else-if="activeMenu === 'audit-logs'" class="audit-logs-section">
            <el-card>
              <template #header>
                <div class="card-header">
                  <span>审计日志</span>
                  <el-date-picker
                    v-model="logDateRange"
                    type="daterange"
                    range-separator="至"
                    start-placeholder="开始日期"
                    end-placeholder="结束日期"
                    :disabled-date="disabledDate"
                    @change="loadAuditLogs"
                  />
                </div>
              </template>
              
              <el-table :data="auditLogs" stripe>
                <el-table-column prop="operationTime" label="时间" />
                <el-table-column prop="adminUsername" label="管理员" />
                <el-table-column prop="operationType" label="操作类型" />
                <el-table-column prop="targetUsername" label="目标用户" />
                <el-table-column prop="operationDetails" label="详细信息" />
              </el-table>
            </el-card>
          </div>
          
          <!-- 安全策略 -->
          <div v-else-if="activeMenu === 'security-policy'" class="security-policy-section">
            <el-row :gutter="20">
              <el-col :span="12">
                <el-card>
                  <template #header>
                    <span>密码策略配置</span>
                  </template>
                  <div class="policy-info">
                    <h4>普通用户策略</h4>
                    <p><strong>最小长度：</strong>{{ passwordPolicy.user.minLength }} 位</p>
                    <p><strong>复杂度要求：</strong>{{ passwordPolicy.user.requiredTypes }} 种字符类型</p>
                    <p><strong>过期时间：</strong>{{ passwordPolicy.user.expiryDays }} 天</p>
                    <p><strong>历史限制：</strong>{{ passwordPolicy.user.historyCount }} 次</p>
                  </div>
                  
                  <div class="policy-info">
                    <h4>管理员策略</h4>
                    <p><strong>最小长度：</strong>{{ passwordPolicy.admin.minLength }} 位</p>
                    <p><strong>复杂度要求：</strong>{{ passwordPolicy.admin.requiredTypes }} 种字符类型</p>
                    <p><strong>过期时间：</strong>{{ passwordPolicy.admin.expiryDays }} 天</p>
                    <p><strong>历史限制：</strong>{{ passwordPolicy.admin.historyCount }} 次</p>
                  </div>
                </el-card>
              </el-col>
              
              <el-col :span="12">
                <el-card>
                  <template #header>
                    <span>账户锁定配置</span>
                  </template>
                  <div class="policy-info">
                    <p><strong>最大失败次数：</strong>{{ accountLock.maxFailAttempts }} 次</p>
                    <p><strong>锁定时间：</strong>{{ accountLock.lockDurationMinutes }} 分钟</p>
                    <p><strong>重置时间：</strong>{{ accountLock.resetAfterHours }} 小时</p>
                    <p><strong>记录保留：</strong>{{ accountLock.retentionDays }} 天</p>
                  </div>
                </el-card>
              </el-col>
            </el-row>
          </div>
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { 
  DataBoard, User, Key, Document, Lock, Search, Timer 
} from '@element-plus/icons-vue';
import { 
  getUserList, 
  resetUserPassword, 
  unlockUserAccount,
  getAuditLogs,
  getSystemStats,
  getPasswordPolicyConfig,
  getAccountLockConfig,
  getPasswordExpiryInfo
} from '../api/admin';

export default {
  name: 'AdminDashboard',
  components: {
    DataBoard, User, Key, Document, Lock, Search, Timer
  },
  setup() {
    const router = useRouter();
    const activeMenu = ref('overview'); // 默认显示系统概览
    const currentUser = ref({});
    const users = ref([]);
    const userSearch = ref('');
    const stats = ref({
      totalUsers: 0,
      lockedUsers: 0,
      expiredPasswords: 0
    });
    const recentFailures = ref([]);
    const recentResets = ref([]);
    const auditLogs = ref([]);
    const logDateRange = ref([]);
    const passwordPolicy = ref({
      user: {},
      admin: {}
    });
    const accountLock = ref({});
    const passwordExpiryInfo = ref({ expiresInDays: null });
    
    // 密码重置表单
    const resetFormRef = ref();
    const resetForm = reactive({
      targetUsername: '',
      reason: ''
    });
    const resetRules = {
      targetUsername: [
        { required: true, message: '请选择目标用户', trigger: 'change' }
      ],
      reason: [
        { required: true, message: '请输入重置原因', trigger: 'blur' }
      ]
    };
    const resetLoading = ref(false);
    const resetResult = ref(null);
    const loading = ref(true);
    
    // 计算属性
    const filteredUsers = computed(() => {
      if (!userSearch.value) return users.value;
      return users.value.filter(user => 
        user.username.toLowerCase().includes(userSearch.value.toLowerCase()) ||
        user.email.toLowerCase().includes(userSearch.value.toLowerCase())
      );
    });
    
    // 获取当前用户信息
    const getCurrentUser = () => {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        currentUser.value = JSON.parse(userStr);
      }
    };
    
    // 加载用户列表
    const loadUsers = async () => {
      try {
        const response = await getUserList();
        users.value = response.data;
      } catch (error) {
        ElMessage.error('加载用户列表失败');
      }
    };
    
    // 加载系统统计
    const loadStats = async () => {
      try {
        const response = await getSystemStats();
        stats.value = response.data;
      } catch (error) {
        ElMessage.error('加载系统统计失败');
      }
    };
    
    // 加载审计日志
    const loadAuditLogs = async () => {
      try {
        const params = {};
        if (logDateRange.value && logDateRange.value.length === 2) {
          params.startDate = logDateRange.value[0];
          params.endDate = logDateRange.value[1];
        }
        const response = await getAuditLogs(params);
        auditLogs.value = response.data;
      } catch (error) {
        ElMessage.error('加载审计日志失败');
      }
    };
    
    // 加载配置信息
    const loadConfigs = async () => {
      try {
        const [policyResponse, lockResponse, expiryResponse] = await Promise.all([
          getPasswordPolicyConfig(),
          getAccountLockConfig(),
          getPasswordExpiryInfo()
        ]);
        passwordPolicy.value = policyResponse.data;
        accountLock.value = lockResponse.data;
        passwordExpiryInfo.value = expiryResponse.data;
      } catch (error) {
        ElMessage.error('加载配置信息失败');
      }
    };

    // 加载密码有效期信息
    const loadPasswordExpiryInfo = async () => {
      try {
        const response = await getPasswordExpiryInfo();
        passwordExpiryInfo.value = response.data;
      } catch (error) {
        ElMessage.error('加载密码有效期信息失败');
      }
    };
    
    // 禁用日期函数 - 限制不能选择未来的日期
    const disabledDate = (time) => {
      return time.getTime() > Date.now();
    };
    
    // 菜单选择
    const handleMenuSelect = (index) => {
      activeMenu.value = index;
    };

    // 跳转到修改密码页面
    const goToChangePassword = () => {
      router.push('/admin/change-password');
    };
    
    // 重置用户密码
    const resetUserPasswordHandler = async (user) => {
      try {
        await ElMessageBox.confirm(
          `确定要重置用户 "${user.username}" 的密码吗？`,
          '确认重置',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );
        
        const response = await resetUserPassword({
          adminUsername: currentUser.value.username,
          targetUsername: user.username,
          reason: '管理员重置'
        });
        
        ElMessage.success('密码重置成功');
        ElMessageBox.alert(
          `临时密码：${response.data.tempPassword}`,
          '重置成功',
          {
            confirmButtonText: '确定',
            type: 'success'
          }
        );
        
        loadUsers();
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('密码重置失败');
        }
      }
    };
    
    // 解锁用户
    const unlockUser = async (user) => {
      try {
        await ElMessageBox.confirm(
          `确定要解锁用户 "${user.username}" 吗？`,
          '确认解锁',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );
        
        await unlockUserAccount(user.username, currentUser.value.username);
        ElMessage.success('用户解锁成功');
        loadUsers();
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('用户解锁失败');
        }
      }
    };
    
    // 提交密码重置
    const submitReset = async () => {
      try {
        await resetFormRef.value.validate();
        resetLoading.value = true;
        
        const response = await resetUserPassword({
          adminUsername: currentUser.value.username,
          targetUsername: resetForm.targetUsername,
          reason: resetForm.reason
        });
        
        resetResult.value = {
          success: true,
          message: '密码重置成功',
          tempPassword: response.data.tempPassword
        };
        
        resetForm.targetUsername = '';
        resetForm.reason = '';
        resetFormRef.value.resetFields();
        
        ElMessage.success('密码重置成功');
      } catch (error) {
        resetResult.value = {
          success: false,
          message: error.response?.data?.error || '密码重置失败'
        };
        ElMessage.error('密码重置失败');
      } finally {
        resetLoading.value = false;
      }
    };
    
    // 退出登录
    const logout = () => {
      localStorage.removeItem('user');
      router.push('/login');
    };
    
    // 组件挂载
    onMounted(async () => {
      loading.value = true;
      try {
        await Promise.all([
          getCurrentUser(),
          loadUsers(),
          loadStats(),
          loadConfigs(),
          loadAuditLogs(),
          loadPasswordExpiryInfo()
        ]);
      } catch (error) {
        console.error('加载数据失败:', error);
      } finally {
        loading.value = false;
      }
    });
    
    return {
      activeMenu,
      currentUser,
      users,
      userSearch,
      stats,
      recentFailures,
      recentResets,
      auditLogs,
      logDateRange,
      passwordPolicy,
      accountLock,
      passwordExpiryInfo,
      filteredUsers,
      resetFormRef,
      resetForm,
      resetRules,
      resetLoading,
      resetResult,
      loading,
      handleMenuSelect,
      resetUserPassword: resetUserPasswordHandler,
      unlockUser,
      submitReset,
      loadAuditLogs,
      disabledDate,
      logout,
      goToChangePassword
    };
  }
};
</script>

<style scoped>
.admin-dashboard {
  height: 100vh;
  background-color: #f5f7fa;
}

.password-expiry-bar {
  background-color: #fffbe6;
  padding: 10px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #ebeef5;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.password-expiry-info {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #e6a23c;
  font-size: 14px;
}

.admin-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  padding: 0 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.admin-sidebar {
  background-color: #ffffff;
  border-right: 1px solid #e4e7ed;
  box-shadow: 2px 0 4px rgba(0,0,0,0.05);
}

.admin-menu {
  border-right: none;
}

.admin-main {
  padding: 20px;
  background-color: #f5f7fa;
  overflow-y: auto;
}

.stat-card {
  text-align: center;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  border: none;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
}

.stat-content {
  padding: 20px;
}

.stat-number {
  font-size: 2.5em;
  font-weight: bold;
  margin-bottom: 10px;
}

.stat-card:nth-child(1) .stat-number {
  color: #409EFF;
}

.stat-card:nth-child(2) .stat-number {
  color: #E6A23C;
}

.stat-card:nth-child(3) .stat-number {
  color: #F56C6C;
}

.stat-card:nth-child(4) .stat-number {
  color: #67C23A;
}

.stat-label {
  color: #606266;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.policy-info {
  margin-bottom: 20px;
}

.policy-info h4 {
  margin-bottom: 10px;
  color: #409EFF;
}

.policy-info p {
  margin: 5px 0;
  color: #606266;
}

.reset-result {
  margin-top: 20px;
}

.temp-password {
  margin-top: 15px;
  padding: 15px;
  background-color: #f0f9ff;
  border: 1px solid #b3d8ff;
  border-radius: 4px;
}

.temp-password p {
  margin: 5px 0;
}

.warning {
  color: #e6a23c;
  font-size: 14px;
}

.loading-container {
  padding: 40px;
  background-color: #ffffff;
  border-radius: 8px;
  margin: 20px;
}
</style> 