# 步骤3: 前端组件开发

本文档介绍如何开发前端Vue组件，实现文献检索和下载功能，并集成到现有Dashboard中。

## 3.1 创建API服务

首先，创建与后端API交互的服务文件`src/api/literature.js`：

```javascript
import axios from 'axios';

// 后端API基础URL
const API_URL = 'http://localhost:8080/api';

/**
 * 开始下载任务
 * @param {Object} params - 下载参数
 * @returns {Promise} - 返回包含taskId的Promise
 */
export const startDownload = (params) => {
  return axios.post(`${API_URL}/literature/download`, params);
};

/**
 * 获取任务状态
 * @param {String} taskId - 任务ID
 * @returns {Promise} - 返回包含状态的Promise
 */
export const getTaskStatus = (taskId) => {
  return axios.get(`${API_URL}/literature/status/${taskId}`);
};
```

## 3.2 创建文献搜索组件

创建文献搜索组件`src/components/LiteratureSearch.vue`：

```vue
<template>
  <div class="literature-search">
    <el-card>
      <template #header>
        <div class="card-header">
          <h2>文献检索与下载</h2>
        </div>
      </template>
      
      <!-- 搜索表单 -->
      <el-form :model="searchForm" label-width="120px">
        <!-- 搜索方式选择 -->
        <el-form-item label="搜索方式">
          <el-radio-group v-model="searchForm.searchType">
            <el-radio label="doi">DOI</el-radio>
            <el-radio label="keyword">关键词</el-radio>
            <el-radio label="title">论文标题</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <!-- 根据搜索方式显示不同输入框 -->
        <el-form-item v-if="searchForm.searchType === 'doi'" label="DOI">
          <el-input v-model="searchForm.searchTerm" placeholder="请输入DOI，例如: 10.1021/acscatal.0c01234"></el-input>
        </el-form-item>
        
        <el-form-item v-if="searchForm.searchType === 'keyword'" label="关键词">
          <el-input v-model="searchForm.searchTerm" placeholder="请输入关键词，多个关键词用空格分隔"></el-input>
        </el-form-item>
        
        <el-form-item v-if="searchForm.searchType === 'title'" label="论文标题">
          <el-input v-model="searchForm.searchTerm" placeholder="请输入论文标题"></el-input>
        </el-form-item>
        
        <!-- 出版商选择 -->
        <el-form-item label="出版商">
          <el-select v-model="searchForm.publisher" placeholder="请选择出版商">
            <el-option label="ACS (美国化学会)" value="acs"></el-option>
            <el-option label="Wiley" value="wiley"></el-option>
            <el-option label="ScienceDirect" value="sciencedirect"></el-option>
            <el-option label="Springer" value="springer"></el-option>
          </el-select>
        </el-form-item>
      </el-form>
      
      <!-- 文件下载路径选择 -->
      <div class="download-path-section">
        <h3>下载保存位置</h3>
        <el-button @click="showFileBrowser = true">选择目录</el-button>
        <span>{{ searchForm.outputPath || '未选择目录' }}</span>
      </div>
      
      <!-- 使用模态框显示FileBrowser -->
      <el-dialog v-model="showFileBrowser" title="选择下载目录" width="80%">
        <FileBrowser 
          @path-selected="selectDownloadPath"
          browse-mode="directories-only"
        />
      </el-dialog>
      
      <!-- 下载按钮和进度 -->
      <div class="download-actions">
        <el-button type="primary" @click="startDownload" :disabled="!isFormValid" :loading="isDownloading">
          开始下载
        </el-button>
        
        <div v-if="downloadStatus" class="download-progress">
          <el-progress :percentage="downloadStatus.progress"></el-progress>
          <div class="status-text">{{ downloadStatus.message }}</div>
        </div>
      </div>
      
      <!-- 下载历史记录 -->
      <div v-if="downloadHistory.length > 0" class="download-history">
        <h3>下载历史</h3>
        <el-table :data="downloadHistory">
          <el-table-column prop="searchTerm" label="检索内容"></el-table-column>
          <el-table-column prop="publisher" label="出版商"></el-table-column>
          <el-table-column prop="downloadTime" label="下载时间"></el-table-column>
          <el-table-column prop="status" label="状态"></el-table-column>
          <el-table-column label="操作">
            <template #default="scope">
              <el-button @click="openFile(scope.row.filePath)" size="small" 
                        :disabled="scope.row.status !== 'completed'">
                打开
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>
  </div>
</template>

<script>
import { ref, computed, reactive, onMounted } from 'vue';
import FileBrowser from './FileBrowser.vue';
import { startDownload, getTaskStatus } from '../api/literature';

export default {
  name: 'LiteratureSearch',
  components: {
    FileBrowser
  },
  setup() {
    // 表单数据
    const searchForm = reactive({
      searchType: 'doi',
      searchTerm: '',
      publisher: '',
      outputPath: localStorage.getItem('literatureOutputPath') || ''
    });
    
    // 状态数据
    const showFileBrowser = ref(false);
    const isDownloading = ref(false);
    const downloadStatus = ref(null);
    const downloadHistory = ref([]);
    const currentTaskId = ref(null);
    const statusInterval = ref(null);
    
    // 表单验证
    const isFormValid = computed(() => {
      return searchForm.searchTerm && 
             searchForm.publisher && 
             searchForm.outputPath;
    });
    
    // 选择下载路径
    const selectDownloadPath = (path) => {
      searchForm.outputPath = path;
      localStorage.setItem('literatureOutputPath', path);
      showFileBrowser.value = false;
    };
    
    // 开始下载
    const startDownload = async () => {
      if (!isFormValid.value) return;
      
      try {
        isDownloading.value = true;
        
        const response = await startDownload({
          searchTerm: searchForm.searchTerm,
          searchType: searchForm.searchType,
          publisher: searchForm.publisher,
          outputPath: searchForm.outputPath
        });
        
        const { taskId } = response.data;
        currentTaskId.value = taskId;
        
        // 记录下载历史
        const historyItem = {
          id: taskId,
          searchTerm: searchForm.searchTerm,
          publisher: searchForm.publisher,
          searchType: searchForm.searchType,
          downloadTime: new Date().toLocaleString(),
          status: 'downloading'
        };
        downloadHistory.value.unshift(historyItem);
        
        // 开始轮询状态
        startStatusPolling(taskId);
        
      } catch (error) {
        console.error('下载任务启动失败', error);
        downloadStatus.value = {
          status: 'error',
          message: '下载任务启动失败',
          progress: 0
        };
      }
    };
    
    // 轮询任务状态
    const startStatusPolling = (taskId) => {
      if (statusInterval.value) {
        clearInterval(statusInterval.value);
      }
      
      statusInterval.value = setInterval(async () => {
        try {
          const response = await getTaskStatus(taskId);
          downloadStatus.value = response.data;
          
          // 更新历史记录
          const historyItem = downloadHistory.value.find(item => item.id === taskId);
          if (historyItem) {
            historyItem.status = response.data.status;
            historyItem.filePath = response.data.filePath;
          }
          
          // 如果任务完成或失败，停止轮询
          if (['completed', 'failed', 'error'].includes(response.data.status)) {
            clearInterval(statusInterval.value);
            isDownloading.value = false;
          }
        } catch (error) {
          console.error('获取任务状态失败', error);
          clearInterval(statusInterval.value);
          isDownloading.value = false;
        }
      }, 2000); // 每2秒轮询一次
    };
    
    // 打开文件
    const openFile = (filePath) => {
      // 可以调用后端API打开文件，或者提供下载链接
      window.open(`http://localhost:8080/api/filesystem/download?path=${encodeURIComponent(filePath)}`);
    };
    
    // 组件挂载时，从本地存储加载历史记录
    onMounted(() => {
      const savedHistory = localStorage.getItem('literatureDownloadHistory');
      if (savedHistory) {
        downloadHistory.value = JSON.parse(savedHistory);
      }
    });
    
    return {
      searchForm,
      showFileBrowser,
      isDownloading,
      downloadStatus,
      downloadHistory,
      isFormValid,
      selectDownloadPath,
      startDownload,
      openFile
    };
  }
}
</script>

<style scoped>
.literature-search {
  max-width: 900px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.download-path-section {
  margin: 20px 0;
  padding: 10px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
}

.download-actions {
  margin: 20px 0;
}

.download-progress {
  margin-top: 15px;
}

.status-text {
  margin-top: 5px;
  color: #606266;
}

.download-history {
  margin-top: 30px;
}
</style>
```

## 3.3 将文献搜索组件集成到Dashboard

修改`src/views/Dashboard.vue`，添加文献搜索标签页：

```vue
<template>
  <div class="dashboard">
    <el-tabs v-model="activeTab">
      <el-tab-pane label="文件浏览" name="file-browser">
        <!-- 现有的文件浏览功能 -->
      </el-tab-pane>
      
      <!-- 新增文献搜索标签页 -->
      <el-tab-pane label="文献检索" name="literature-search">
        <LiteratureSearch />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
// 导入现有组件
// ...

// 导入文献搜索组件
import LiteratureSearch from '../components/LiteratureSearch.vue';

export default {
  components: {
    // 现有组件
    // ...
    
    // 新增文献搜索组件
    LiteratureSearch
  },
  data() {
    return {
      activeTab: 'file-browser'
    }
  }
}
</script>
```

## 3.4 添加路由配置

在`src/router/index.js`中添加独立的文献页面路由（可选）：

```javascript
import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Dashboard from '../views/Dashboard.vue'
// 导入其他组件

// 可选：独立的文献页面
import Literature from '../views/Literature.vue'

const routes = [
  // 现有路由
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard
  },
  // 新增文献页面路由
  {
    path: '/literature',
    name: 'Literature',
    component: Literature
  }
  // 其他路由
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
```

## 3.5 创建独立文献页面（可选）

如果需要独立的文献页面，创建`src/views/Literature.vue`：

```vue
<template>
  <div class="literature-page">
    <h1>文献检索与下载</h1>
    <LiteratureSearch />
  </div>
</template>

<script>
import LiteratureSearch from '../components/LiteratureSearch.vue';

export default {
  name: 'Literature',
  components: {
    LiteratureSearch
  }
}
</script>

<style scoped>
.literature-page {
  padding: 20px;
}
</style>
```

## 3.6 使用注意事项

1. 确保FileBrowser组件能够支持"只浏览目录"模式，可能需要修改现有组件
2. 实现文件历史的本地存储，提高用户体验
3. 添加适当的加载状态和错误处理
4. 根据实际需求调整UI样式和布局 