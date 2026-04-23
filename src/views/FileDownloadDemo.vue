<template>
  <div class="file-download-demo">
    <h1>文件下载路径选择器</h1>
    
    <div class="demo-section">
      <h2>基本使用</h2>
      <div class="demo-container">
        <FileDownloadSelector v-model="downloadPath" @path-selected="onPathSelected" />
        
        <div class="selected-path" v-if="downloadPath">
          <div class="label">已选择的路径:</div>
          <div class="path">{{ downloadPath }}</div>
        </div>
        
        <div class="actions">
          <button class="download-button" @click="startDownload" :disabled="!downloadPath">
            <i class="fas fa-download"></i>
            开始下载
          </button>
        </div>
      </div>
    </div>
    
    <div class="status-messages">
      <div v-if="statusMessage" class="status" :class="statusType">
        {{ statusMessage }}
      </div>
    </div>
  </div>
</template>

<script>
import { ref, defineComponent } from 'vue';
import FileDownloadSelector from '../components/FileDownloadSelector.vue';

export default defineComponent({
  name: 'FileDownloadDemo',
  components: {
    FileDownloadSelector
  },
  setup() {
    const downloadPath = ref('');
    const statusMessage = ref('');
    const statusType = ref('');
    
    const onPathSelected = (path) => {
      console.log('Selected path:', path);
      showStatus(`已选择保存路径: ${path}`, 'info');
    };
    
    const startDownload = () => {
      if (!downloadPath.value) {
        showStatus('请先选择下载路径', 'error');
        return;
      }
      
      // 模拟下载流程
      showStatus('准备下载...', 'info');
      
      setTimeout(() => {
        showStatus('下载中...', 'info');
        
        // 模拟下载完成
        setTimeout(() => {
          showStatus(`文件已成功下载到: ${downloadPath.value}`, 'success');
        }, 2000);
      }, 1000);
    };
    
    const showStatus = (message, type = 'info') => {
      statusMessage.value = message;
      statusType.value = type;
      
      // 自动清除成功或信息消息
      if (type === 'info' || type === 'success') {
        setTimeout(() => {
          if (statusMessage.value === message) {
            statusMessage.value = '';
          }
        }, 5000);
      }
    };
    
    return {
      downloadPath,
      statusMessage,
      statusType,
      onPathSelected,
      startDownload
    };
  }
});
</script>

<style scoped>
.file-download-demo {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

h1 {
  font-size: 24px;
  margin-bottom: 30px;
  color: #333;
  text-align: center;
}

h2 {
  font-size: 18px;
  margin-bottom: 16px;
  color: #333;
}

.demo-section {
  margin-bottom: 40px;
  padding: 20px;
  border-radius: 8px;
  background-color: #f8f9fa;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.demo-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.selected-path {
  margin-top: 10px;
  padding: 12px;
  background-color: #fff;
  border-radius: 4px;
  border: 1px solid #e4e7ed;
}

.label {
  font-weight: bold;
  margin-bottom: 6px;
  color: #606266;
}

.path {
  font-family: monospace;
  padding: 8px;
  background-color: #f5f7fa;
  border-radius: 3px;
  word-break: break-all;
  color: #409eff;
}

.actions {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.download-button {
  background-color: #409eff;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 12px 24px;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
}

.download-button:hover {
  background-color: #66b1ff;
}

.download-button:disabled {
  background-color: #a0cfff;
  cursor: not-allowed;
}

.download-button i {
  font-size: 18px;
}

.status-messages {
  margin-top: 20px;
  min-height: 50px;
}

.status {
  padding: 10px 15px;
  border-radius: 4px;
  margin-bottom: 10px;
}

.status.info {
  background-color: #e1f3ff;
  color: #0078d4;
}

.status.success {
  background-color: #e3f8e2;
  color: #33a933;
}

.status.error {
  background-color: #feecef;
  color: #e53e3e;
}
</style> 