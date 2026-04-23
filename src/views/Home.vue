<template>
  <div class="home">
    <img alt="Vue logo" src="https://vuejs.org/images/logo.png" width="200">
    <h1>欢迎使用 Vue 3</h1>
    <HelloWorld msg="这是一个基本的 Vue 3 项目" />
  </div>
</template>

<script>
import HelloWorld from '../components/HelloWorld.vue'

export default {
  name: 'Home',
  components: {
    HelloWorld
  }
}
</script>

<style scoped>
.home {
  margin-top: 20px;
}
</style> 