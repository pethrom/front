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
          <el-input v-model="searchForm.searchTerm" placeholder="请输入DOI，例如: 10.1021/acscatal.0c01234，多个DOI请用分号(;)分隔"></el-input>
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
            <el-option label="RSC" value="rsc"></el-option>
            <el-option label="Springer" value="springer"></el-option>
          </el-select>
        </el-form-item>

        <!-- 根据搜索类型显示不同控件：DOI时显示上传按钮，其他类型显示下载数量 -->
        <el-form-item v-if="searchForm.searchType === 'doi'" label="上传DOI列表">
          <el-upload
            class="upload-demo"
            action=""
            :auto-upload="false"
            :show-file-list="false"
            accept=".csv"
            :on-change="handleDoiFileChange">
            <el-button type="primary">上传DOI列表</el-button>
          </el-upload>
          <span class="upload-hint">支持CSV格式，每行一个DOI</span>
        </el-form-item>

        <el-form-item v-else label="下载数量">
          <el-input-number
            v-model="searchForm.maxDownloads"
            :min="0"
            :max="1000"
            placeholder="请输入下载数量（0表示无限制）"
          ></el-input-number>
          <span class="download-limit-hint">0表示无限制</span>
        </el-form-item>
      </el-form>
      
      <!-- 下载按钮和进度 -->
      <div class="download-actions">
        <el-button type="primary" @click="startDownloadTask" :disabled="!isFormValid" :loading="isDownloading">
          开始下载
        </el-button>
        
        <div v-if="downloadStatus" class="download-progress">
          <el-progress :percentage="downloadStatus.progress || 0"></el-progress>
          <div class="status-text">{{ downloadStatus.message || '准备中...' }}</div>
        </div>
      </div>
      
      <!-- 下载历史记录 -->
      <div v-if="downloadHistory.length > 0" class="download-history">
        <h3>下载历史</h3>
        <div class="history-actions">
          <el-button type="primary" size="small" @click="syncTasksWithBackend" :loading="syncingTasks">
            同步记录
          </el-button>
          <el-button type="danger" size="small" @click="confirmClearHistory">
            清空历史
          </el-button>
        </div>
        <el-table :data="downloadHistory">
          <el-table-column prop="searchTerm" label="检索内容"></el-table-column>
          <el-table-column prop="publisher" label="出版商"></el-table-column>
          <el-table-column prop="downloadTime" label="下载时间"></el-table-column>
          <el-table-column prop="status" label="状态">
            <template #default="scope">
              <el-tag :type="getStatusType(scope.row.status)">
                {{ getStatusText(scope.row.status) }}
              </el-tag>
              <span v-if="scope.row.isActive && isTaskRunning(scope.row.status)" 
                    class="active-tag">
                <i class="el-icon-loading"></i> 活动
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作">
            <template #default="scope">
              <el-button @click="openFile(scope.row.filePath)" size="small" 
                        :disabled="scope.row.status !== 'completed'">
                打开
              </el-button>
              <el-button 
                v-if="isTaskRunning(scope.row.status)" 
                @click="stopTask(scope.row.id)" 
                type="warning" 
                size="small">
                停止
              </el-button>
              <el-button 
                v-if="!isTaskRunning(scope.row.status)" 
                @click="deleteTask(scope.row.id)" 
                type="danger" 
                size="small">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>
  </div>
</template>

<script>
import { ref, computed, reactive, onMounted, onBeforeUnmount } from 'vue';
import { startDownload, getTaskStatus, testConnection, stopDownload, deleteTaskRecord } from '../api/literature';
import { ElMessage, ElMessageBox } from 'element-plus';

export default {
  name: 'LiteratureSearch',
  components: {
  },
  setup() {
    // 表单数据
    const searchForm = reactive({
      searchType: 'keyword',
      searchTerm: '',
      publisher: '',
      maxDownloads: 0  // 添加下载数量限制字段
    });
    
    // 状态数据
    const isDownloading = ref(false);
    const downloadStatus = ref(null);
    const downloadHistory = ref([]);
    const currentTaskId = ref(null);
    const statusInterval = ref(null);
    const syncingTasks = ref(false);
    
    // 处理DOI文件上传
    const handleDoiFileChange = (file) => {
      if (!file) {
        return;
      }

      // 检查文件类型
      if (!file.name.endsWith('.csv')) {
        ElMessage.error('请上传CSV格式的文件');
        return;
      }

      // 读取CSV文件
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target.result;
          const lines = content.split(/\r\n|\n/);
          
          // 过滤空行并提取DOI
          const doiList = lines
            .map(line => line.trim())
            .filter(line => line && line.length > 0)
            // 如果每行有多列，只取第一列作为DOI
            .map(line => {
              const columns = line.split(',');
              return columns[0].trim();
            })
            // 过滤掉可能的非DOI行（如表头）
            .filter(doi => !doi.toLowerCase().includes('doi') && doi.length > 0);
          
          if (doiList.length === 0) {
            ElMessage.warning('未能从文件中提取到任何DOI');
            return;
          }
          
          // 用分号连接所有DOI并更新搜索词
          searchForm.searchTerm = doiList.join(';');
          
          ElMessage.success(`已成功导入${doiList.length}个DOI`);
        } catch (error) {
          console.error('解析CSV文件失败', error);
          ElMessage.error('解析文件失败: ' + error.message);
        }
      };
      
      reader.onerror = (error) => {
        console.error('读取文件失败', error);
        ElMessage.error('读取文件失败');
      };
      
      // 只读取文件内容，不修改原始文件
      reader.readAsText(file.raw);
    };
    
    // 表单验证
    const isFormValid = computed(() => {
      return searchForm.searchTerm && 
             searchForm.publisher;
    });
    
    // 开始下载
    const startDownloadTask = async () => {
      if (!isFormValid.value) {
        ElMessage.warning('请填写所有必填项');
        return;
      }
      
      try {
        isDownloading.value = true;
        downloadStatus.value = {
          status: 'initializing',
          message: '正在初始化下载任务...',
          progress: 0
        };
        
        const response = await startDownload({
          searchTerm: searchForm.searchTerm,
          searchType: searchForm.searchType,
          publisher: searchForm.publisher,
          maxDownloads: searchForm.maxDownloads  // 添加下载数量限制参数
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
          status: 'downloading',
          isActive: true  // 添加活动标记
        };
        downloadHistory.value.unshift(historyItem);
        
        // 保存历史记录到本地存储
        saveHistoryToLocalStorage();
        
        // 开始轮询状态
        startStatusPolling(taskId);
        
      } catch (error) {
        console.error('下载任务启动失败', error);
        
        let errorMessage = '下载任务启动失败';
        
        if (error.response) {
          // 服务器返回了错误响应
          const { status, data } = error.response;
          if (status === 400) {
            // 参数错误
            errorMessage = `参数错误: ${data.message || '请检查输入'}`;
          } else if (status === 500) {
            // 服务器错误
            errorMessage = `服务器错误: ${data.message || '服务器内部错误'}`;
          } else {
            // 其他错误
            errorMessage = `请求失败 (${status}): ${data.message || '未知错误'}`;
          }
        } else if (error.request) {
          // 请求已发送但没有收到响应
          errorMessage = '无法连接到服务器，请检查网络连接';
        } else {
          // 设置请求时发生错误
          errorMessage = `请求错误: ${error.message}`;
        }
        
        downloadStatus.value = {
          status: 'error',
          message: errorMessage,
          progress: 0
        };
        
        ElMessage.error(errorMessage);
        isDownloading.value = false;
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
            saveHistoryToLocalStorage();
          }
          
          // 如果任务完成或失败，停止轮询
          if (['completed', 'failed', 'error'].includes(response.data.status)) {
            clearInterval(statusInterval.value);
            isDownloading.value = false;
            
            // 清除活动标记
            const historyItem = downloadHistory.value.find(item => item.id === taskId);
            if (historyItem) {
              historyItem.isActive = false;
              saveHistoryToLocalStorage();
            }
            
            // 显示完成或失败消息
            const messageType = response.data.status === 'completed' ? 'success' : 'error';
            ElMessage({
              type: messageType,
              message: response.data.message || (response.data.status === 'completed' ? '下载完成' : '下载失败')
            });
          }
        } catch (error) {
          console.error('获取任务状态失败', error);
          
          let errorMessage = '获取任务状态失败';
          
          if (error.response) {
            // 服务器返回了错误响应
            const { status, data } = error.response;
            errorMessage = `获取状态失败 (${status}): ${data.message || '未知错误'}`;
          } else if (error.request) {
            // 请求已发送但没有收到响应
            errorMessage = '无法连接到服务器，请检查网络连接';
          } else {
            // 设置请求时发生错误
            errorMessage = `请求错误: ${error.message}`;
          }
          
          ElMessage.error(errorMessage);
          clearInterval(statusInterval.value);
          isDownloading.value = false;
        }
      }, 2000); // 每2秒轮询一次
    };
    
    // 保存历史记录到本地存储
    const saveHistoryToLocalStorage = () => {
      // 只保留最近的20条记录
      const recentHistory = downloadHistory.value.slice(0, 20);
      localStorage.setItem('literatureDownloadHistory', JSON.stringify(recentHistory));
    };
    
    // 获取状态类型（用于显示不同颜色的标签）
    const getStatusType = (status) => {
      switch (status) {
        case 'completed': return 'success';
        case 'failed':
        case 'error': return 'danger';
        case 'downloading':
        case 'searching': return 'warning';
        case 'stopped': return 'info';
        default: return 'info';
      }
    };
    
    // 获取状态文本
    const getStatusText = (status) => {
      switch (status) {
        case 'completed': return '完成';
        case 'failed': return '失败';
        case 'error': return '错误';
        case 'downloading': return '下载中';
        case 'searching': return '检索中';
        case 'initializing': return '初始化';
        case 'stopped': return '已停止';
        default: return status;
      }
    };
    
    // 判断任务是否正在运行
    const isTaskRunning = (status) => {
      return ['downloading', 'searching', 'initializing', 'running'].includes(status);
    };
    
    // 停止任务
    const stopTask = async (taskId) => {
      try {
        ElMessageBox.confirm(
          '确定要停止该下载任务吗？停止后无法恢复。',
          '确认停止',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning',
          }
        ).then(async () => {
          try {
            const response = await stopDownload(taskId);
            
            // 更新任务状态
            const historyItem = downloadHistory.value.find(item => item.id === taskId);
            if (historyItem) {
              historyItem.status = response.data.status;
              historyItem.isActive = false; // 清除活动标记
              saveHistoryToLocalStorage();
            }
            
            ElMessage.success('任务已停止');
            
            // 如果是当前任务，更新状态
            if (currentTaskId.value === taskId) {
              isDownloading.value = false;
              downloadStatus.value = {
                status: 'stopped',
                message: '任务已手动停止',
                progress: historyItem?.progress || 0
              };
              
              if (statusInterval.value) {
                clearInterval(statusInterval.value);
              }
            }
          } catch (error) {
            console.error('停止任务失败', error);
            
            // 处理404错误（任务不存在）
            if (error.response && error.response.status === 404) {
              // 从本地记录中移除不存在的任务
              const index = downloadHistory.value.findIndex(item => item.id === taskId);
              if (index !== -1) {
                downloadHistory.value.splice(index, 1);
                saveHistoryToLocalStorage();
                ElMessage.info('该任务在服务器中已不存在，已从历史记录中移除');
              }
            } else {
              ElMessage.error('停止任务失败: ' + (error.response?.data?.message || error.message));
            }
          }
        }).catch(() => {
          // 用户取消
        });
      } catch (error) {
        console.error('停止任务失败', error);
        ElMessage.error('停止任务失败: ' + (error.response?.data?.message || error.message));
      }
    };
    
    // 删除任务记录
    const deleteTask = async (taskId) => {
      try {
        ElMessageBox.confirm(
          '确定要删除该下载记录吗？此操作不可撤销。',
          '确认删除',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning',
          }
        ).then(async () => {
          try {
            await deleteTaskRecord(taskId);
            
            // 从历史记录中移除
            const index = downloadHistory.value.findIndex(item => item.id === taskId);
            if (index !== -1) {
              downloadHistory.value.splice(index, 1);
              saveHistoryToLocalStorage();
            }
            
            ElMessage.success('下载记录已删除');
          } catch (error) {
            console.error('删除任务记录失败', error);
            
            // 处理404错误（任务不存在）
            if (error.response && error.response.status === 404) {
              // 从本地记录中移除不存在的任务
              const index = downloadHistory.value.findIndex(item => item.id === taskId);
              if (index !== -1) {
                downloadHistory.value.splice(index, 1);
                saveHistoryToLocalStorage();
                ElMessage.info('该任务在服务器中已不存在，已从历史记录中移除');
              }
            } else {
              ElMessage.error('删除任务记录失败: ' + (error.response?.data?.message || error.message));
            }
          }
        }).catch(() => {
          // 用户取消
        });
      } catch (error) {
        console.error('删除任务记录失败', error);
        ElMessage.error('删除任务记录失败: ' + (error.response?.data?.message || error.message));
      }
    };
    
    // 打开文件
    const openFile = (filePath) => {
      if (!filePath) {
        ElMessage.warning('文件路径不存在');
        return;
      }
      
      // 可以调用后端API打开文件，或者提供下载链接
      window.open(`http://localhost:8080/api/filesystem/download?path=${encodeURIComponent(filePath)}`);
    };
    
    // 组件挂载时，从本地存储加载历史记录，并测试API连接
    onMounted(() => {
      const savedHistory = localStorage.getItem('literatureDownloadHistory');
      if (savedHistory) {
        try {
          downloadHistory.value = JSON.parse(savedHistory);
          
          // 同步本地历史记录与后端
          syncTasksWithBackend();
          
          // 添加：检查并清理过期任务(超过30天)
          cleanExpiredTasks();
          
          // 添加：自动恢复活动任务的轮询
          const activeTask = downloadHistory.value.find(task => 
            task.isActive && isTaskRunning(task.status)
          );
          
          if (activeTask) {
            console.log('发现活动任务，恢复状态监控：', activeTask.id);
            currentTaskId.value = activeTask.id;
            
            // 恢复下载状态显示
            downloadStatus.value = {
              status: activeTask.status,
              message: activeTask.message || '正在执行下载任务...',
              progress: activeTask.progress || 0
            };
            
            isDownloading.value = true;
            
            // 启动状态轮询
            startStatusPolling(activeTask.id);
          }
        } catch (e) {
          console.error('解析历史记录失败', e);
        }
      }
      
      // 测试与API的连接
      testApiConnection();
    });
    
    // 添加：清理过期任务(30天)
    const cleanExpiredTasks = () => {
      if (!downloadHistory.value || downloadHistory.value.length === 0) return;
      
      const now = new Date().getTime();
      const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
      const expiredTasks = [];
      
      // 筛选出超过30天的任务
      downloadHistory.value = downloadHistory.value.filter(task => {
        // 解析下载时间
        let taskTime;
        try {
          // 尝试将本地字符串解析为日期对象
          taskTime = new Date(task.downloadTime).getTime();
          
          // 如果任务时间无效，保留此任务
          if (isNaN(taskTime)) return true;
          
          // 检查是否超过30天
          if (now - taskTime > thirtyDaysInMs) {
            expiredTasks.push(task.id);
            return false;
          }
          
          return true;
        } catch (e) {
          console.error('解析任务日期失败:', e);
          return true; // 解析失败时保留该任务
        }
      });
      
      // 如果有过期任务被删除，则保存更新并提示
      if (expiredTasks.length > 0) {
        saveHistoryToLocalStorage();
        console.log(`已自动清理 ${expiredTasks.length} 个过期任务(超过30天)`);
        ElMessage.info(`已自动清理 ${expiredTasks.length} 个过期任务(超过30天)`);
      }
    };
    
    // 添加：确认清空历史记录
    const confirmClearHistory = () => {
      if (!downloadHistory.value || downloadHistory.value.length === 0) {
        ElMessage.info('没有历史记录可清理');
        return;
      }
      
      ElMessageBox.confirm(
        '确定要清空所有下载历史记录吗？此操作不可撤销。',
        '确认清空',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      ).then(() => {
        // 清空历史记录
        downloadHistory.value = [];
        saveHistoryToLocalStorage();
        ElMessage.success('已清空所有下载历史记录');
      }).catch(() => {
        // 用户取消操作
      });
    };
    
    // 添加：同步任务状态与后端 - 修改为可手动触发
    const syncTasksWithBackend = async () => {
      if (!downloadHistory.value || downloadHistory.value.length === 0) return;
      
      // 设置同步状态
      syncingTasks.value = true;
      
      console.log('开始同步任务记录与后端...');
      let existingTasks = [];
      let notFoundTasks = [];
      let hasActiveRunningTask = false;
      
      // 创建任务检查Promise数组
      const checkPromises = downloadHistory.value.map(async (task) => {
        try {
          const response = await getTaskStatus(task.id);
          
          // 检查是否有正在运行的活动任务
          if (task.isActive && isTaskRunning(response.data.status)) {
            hasActiveRunningTask = true;
          }
          
          // 如果能获取到任务状态，则保留该任务
          existingTasks.push({
            id: task.id,
            status: response.data.status,
            filePath: response.data.filePath,
            progress: response.data.progress,
            message: response.data.message,
            isActive: task.isActive
          });
        } catch (error) {
          // 处理404错误（任务不存在）
          if (error.response && (error.response.status === 404 || error.response.status === 400)) {
            notFoundTasks.push(task.id);
            console.log(`任务不存在: ${task.id}，将从本地记录中移除`);
          } else {
            // 其他错误暂时保留任务
            console.error(`检查任务 ${task.id} 时发生错误:`, error);
          }
        }
      });
      
      try {
        // 等待所有检查完成
        await Promise.all(checkPromises);
        
        // 从历史记录中删除不存在的任务
        if (notFoundTasks.length > 0) {
          downloadHistory.value = downloadHistory.value.filter(
            task => !notFoundTasks.includes(task.id)
          );
          
          // 更新现有任务的状态
          for (const task of downloadHistory.value) {
            const updatedTask = existingTasks.find(t => t.id === task.id);
            if (updatedTask) {
              task.status = updatedTask.status;
              if (updatedTask.filePath) task.filePath = updatedTask.filePath;
              if (updatedTask.progress) task.progress = updatedTask.progress;
              if (updatedTask.message) task.message = updatedTask.message;
              
              // 如果任务已完成或失败，清除活动标记
              if (['completed', 'failed', 'error', 'stopped'].includes(updatedTask.status)) {
                task.isActive = false;
              }
            }
          }
          
          // 保存更新后的历史记录
          saveHistoryToLocalStorage();
          
          console.log(`已清理 ${notFoundTasks.length} 个不存在的任务记录`);
          if (notFoundTasks.length > 0) {
            ElMessage.info(`已自动清理 ${notFoundTasks.length} 个过期任务记录`);
          }
        }
        
        console.log('任务记录同步完成，有效任务数: ' + existingTasks.length);
        
        // 检查是否有活动任务需要恢复轮询
        if (hasActiveRunningTask) {
          const activeTask = downloadHistory.value.find(task => 
            task.isActive && isTaskRunning(task.status)
          );
          
          if (activeTask && activeTask.id !== currentTaskId.value) {
            console.log('同步后发现活动任务，恢复状态监控：', activeTask.id);
            currentTaskId.value = activeTask.id;
            
            // 恢复下载状态显示
            downloadStatus.value = {
              status: activeTask.status,
              message: activeTask.message || '正在执行下载任务...',
              progress: activeTask.progress || 0
            };
            
            isDownloading.value = true;
            
            // 停止之前的轮询
            if (statusInterval.value) {
              clearInterval(statusInterval.value);
            }
            
            // 启动状态轮询
            startStatusPolling(activeTask.id);
          }
        }
      } catch (error) {
        console.error('同步任务记录失败:', error);
      } finally {
        // 无论成功失败都重置同步状态
        syncingTasks.value = false;
      }
    };
    
    // 测试与API的连接
    const testApiConnection = async () => {
      try {
        const response = await testConnection();
        console.log('API连接测试成功:', response.data);
        // 这里不显示成功消息，以避免干扰用户
      } catch (error) {
        console.error('API连接测试失败:', error);
        ElMessage.warning({
          message: '无法连接到文献下载服务，部分功能可能不可用',
          duration: 5000
        });
      }
    };
    
    // 组件卸载前清除定时器
    onBeforeUnmount(() => {
      if (statusInterval.value) {
        clearInterval(statusInterval.value);
      }
    });
    
    return {
      searchForm,
      isDownloading,
      downloadStatus,
      downloadHistory,
      isFormValid,
      syncingTasks,
      startDownloadTask,
      getStatusType,
      getStatusText,
      openFile,
      testApiConnection,
      isTaskRunning,
      stopTask,
      deleteTask,
      syncTasksWithBackend,
      confirmClearHistory,
      handleDoiFileChange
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

.history-actions {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 10px;
  gap: 10px;
}

.path-selector {
  display: flex;
  align-items: center;
  gap: 10px;
}

.active-tag {
  margin-left: 5px;
  font-size: 12px;
  color: #409EFF;
  background-color: #ecf5ff;
  border: 1px solid #d9ecff;
  padding: 2px 6px;
  border-radius: 4px;
}

.download-limit-hint {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}

.upload-hint {
  margin-left: 10px;
  color: #909399;
  font-size: 14px;
}
</style> 