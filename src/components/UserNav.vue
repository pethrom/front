<template>
  <div class="user-nav">
    <template v-if="currentUser">
      <div class="user-info">
        <span class="username">
          <el-icon><UserFilled /></el-icon>
          {{ currentUser.username }}
        </span>
        <el-button 
          size="small" 
          type="danger" 
          @click="handleLogout" 
          class="logout-btn"
        >
          退出登录
        </el-button>
      </div>
    </template>
    <template v-else>
      <div class="login-register">
        <router-link to="/login">登录</router-link>
        <router-link to="/register">注册</router-link>
      </div>
    </template>
  </div>
</template>

<script>
import { ref, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { getCurrentUser, logout } from '../api/auth';
import { UserFilled } from '@element-plus/icons-vue';

export default {
  name: 'UserNav',
  components: {
    UserFilled
  },
  setup() {
    const router = useRouter();
    const route = useRoute();
    const currentUser = ref(null);
    
    // 检查和更新用户状态
    const checkUserState = () => {
      currentUser.value = getCurrentUser();
    };
    
    // 监听路由变化，每次路由切换时都重新检查用户状态
    watch(() => route.path, () => {
      checkUserState();
    });
    
    onMounted(() => {
      checkUserState();
      
      // 添加全局事件监听器，用于监听登录状态变化
      window.addEventListener('storage', (event) => {
        if (event.key === 'user') {
          checkUserState();
        }
      });
    });
    
    const handleLogout = () => {
      logout();
      currentUser.value = null;
      ElMessage.success('已退出登录');
      router.push('/login'); // 重定向到登录页面
    };
    
    return {
      currentUser,
      handleLogout,
      checkUserState
    };
  }
}
</script>

<style scoped>
.user-nav {
  display: flex;
  align-items: center;
  margin-left: auto;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.username {
  display: flex;
  align-items: center;
  color: #fff;
  font-size: 14px;
}

.username .el-icon {
  margin-right: 5px;
}

.logout-btn {
  font-size: 12px;
}

.login-register {
  display: flex;
  gap: 10px;
}

.login-register a {
  color: #fff;
  text-decoration: none;
  font-size: 14px;
  padding: 0 12px;
}

.login-register a:hover {
  color: #e6f7ff;
}
</style> 