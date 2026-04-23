<template>
  <header class="app-header">
    <div class="logo">
      <router-link to="/">乙烯齐聚研究平台</router-link>
    </div>
    
    <div class="right-section">
      <UserNav />
    </div>
  </header>
</template>

<script>
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import UserNav from './UserNav.vue';

export default {
  name: 'AppHeader',
  components: {
    UserNav
  },
  setup() {
    const route = useRoute();
    return {};
  }
}
</script>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  height: 60px;
  background-color: #409EFF;
  padding: 0 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.logo {
  font-weight: bold;
  font-size: 18px;
}

.logo a {
  color: white;
  text-decoration: none;
}

.right-section {
  margin-left: auto;
}
</style> 