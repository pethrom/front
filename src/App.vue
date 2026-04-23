<template>
  <div class="app">
    <!-- 密码修改提示 -->
    <PasswordChangeNotification />
    
    <!-- 管理员页面不显示通用头部 -->
    <AppHeader v-if="!isAdminPage" />
    <main class="main-content" :class="{ 'admin-main': isAdminPage }">
      <router-view />
    </main>
  </div>
</template>

<script>
import AppHeader from './components/AppHeader.vue';
import PasswordChangeNotification from './components/PasswordChangeNotification.vue';
import { computed } from 'vue';
import { useRoute } from 'vue-router';

export default {
  name: 'App',
  components: {
    AppHeader,
    PasswordChangeNotification
  },
  setup() {
    const route = useRoute();
    
    const isAdminPage = computed(() => {
      return route.path === '/admin';
    });
    
    return {
      isAdminPage
    };
  }
}
</script>

<style>
body {
  margin: 0;
  padding: 0;
}

.app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #2c3e50;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  padding: 20px;
}

.admin-main {
  padding: 0;
}
</style> 