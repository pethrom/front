<template>
  <div class="hello">
    <h2>{{ msg }}</h2>
    <p>
      有关更多信息，请查看
      <a href="https://v3.vuejs.org/" target="_blank">Vue 3 文档</a>
    </p>
    <h3>常用生态系统</h3>
    <ul>
      <li><a href="https://router.vuejs.org/" target="_blank">Vue Router</a></li>
      <li><a href="https://pinia.vuejs.org/" target="_blank">Pinia</a></li>
      <li><a href="https://vitejs.dev/" target="_blank">Vite</a></li>
      <li><a href="https://v3.vuejs.org/guide/testing.html" target="_blank">Vue Test Utils</a></li>
    </ul>
  </div>
</template>

<script>
export default {
  name: 'HelloWorld',
  props: {
    msg: String
  }
}
</script>

<style scoped>
.hello {
  margin: 0 auto;
  max-width: 600px;
}
h3 {
  margin: 40px 0 0;
}
ul {
  list-style-type: none;
  padding: 0;
}
li {
  display: inline-block;
  margin: 0 10px;
}
a {
  color: #42b983;
}
</style> 