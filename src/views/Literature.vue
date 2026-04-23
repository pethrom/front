<template>
  <div class="literature-page">
    <div class="header">
      <h1>文献检索与下载</h1>
      <p>通过多种方式检索并下载文献</p>
      <div class="header-actions">
        <el-tooltip content="测试API连接" placement="top">
          <el-button 
            @click="testApiConnection"
            :loading="testingConnection"
            icon="Refresh" 
            circle 
            size="small"
          ></el-button>
        </el-tooltip>
      </div>
    </div>
    <LiteratureSearch ref="literatureSearch" />
  </div>
</template>

<script>
import { ref } from 'vue';
import LiteratureSearch from '../components/LiteratureSearch.vue';
import { testConnection } from '../api/literature';
import { ElMessage } from 'element-plus';

export default {
  name: 'Literature',
  components: {
    LiteratureSearch
  },
  setup() {
    const literatureSearch = ref(null);
    const testingConnection = ref(false);
    
    // 测试API连接
    const testApiConnection = async () => {
      testingConnection.value = true;
      
      try {
        const response = await testConnection();
        ElMessage.success({
          message: '文献下载服务连接正常: ' + response.data.message,
          duration: 2000
        });
        
        // 刷新文献搜索组件中的状态
        if (literatureSearch.value && typeof literatureSearch.value.testApiConnection === 'function') {
          await literatureSearch.value.testApiConnection();
        }
      } catch (error) {
        console.error('API连接测试失败:', error);
        
        let errorMessage = '无法连接到文献下载服务';
        if (error.response) {
          errorMessage += ` (${error.response.status})`;
        } else if (error.request) {
          errorMessage += '，请检查网络连接';
        } else {
          errorMessage += `: ${error.message}`;
        }
        
        ElMessage.error({
          message: errorMessage,
          duration: 5000
        });
      } finally {
        testingConnection.value = false;
      }
    };
    
    return {
      literatureSearch,
      testingConnection,
      testApiConnection
    };
  }
}
</script>

<style scoped>
.literature-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.header {
  margin-bottom: 30px;
  text-align: center;
  position: relative;
}

.header h1 {
  font-size: 2rem;
  color: #409EFF;
  margin-bottom: 10px;
}

.header p {
  color: #606266;
  font-size: 1.1rem;
}

.header-actions {
  position: absolute;
  right: 0;
  top: 0;
}
</style> 