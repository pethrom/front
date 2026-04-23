<template>
  <div class="data-import-monitor">
    <!-- 顶部状态栏 -->
    <div class="status-bar">
      <div class="status-item">
        <span class="status-text">数据导入服务：</span>
        <span class="status-indicator" :class="healthStatus.dotColor"></span>
        <span class="status-value" :class="healthStatus.textColor">{{ healthStatus.status }}</span>
      </div>
      <div class="status-divider">|</div>
      <div class="status-item">
        <span class="status-text">MinIO存储：</span>
        <span class="status-indicator" :class="connectionStatus.minio.dotColor"></span>
        <span class="status-value" :class="connectionStatus.minio.textColor">{{ connectionStatus.minio.status }}</span>
      </div>
      <div class="status-divider">|</div>
      <div class="status-item">
        <span class="status-text">SQL Server：</span>
        <span class="status-indicator" :class="connectionStatus.sqlServer.dotColor"></span>
        <span class="status-value" :class="connectionStatus.sqlServer.textColor">{{ connectionStatus.sqlServer.status }}</span>
      </div>
      <div class="status-divider">|</div>
      <div class="status-item">
        <span class="status-text">MongoDB：</span>
        <span class="status-indicator" :class="connectionStatus.mongodb.dotColor"></span>
        <span class="status-value" :class="connectionStatus.mongodb.textColor">{{ connectionStatus.mongodb.status }}</span>
      </div>
    </div>

    <!-- 主内容区域 - 左右分栏 -->
    <div class="main-content">
      <!-- 左侧：未解析文件 -->
      <div class="left-panel">
        <div class="panel-header">
          <el-button 
            type="primary" 
            :loading="scanLoading"
            @click="handleScanUnextracted"
            class="scan-button"
          >
            扫描未解析文件
          </el-button>
        </div>
        
        <div class="panel-content" v-if="unextractedFiles.length > 0">
          <div class="section-title">
            未解析文件列表
            <span class="count-badge">{{ unextractedFiles.length }}</span>
          </div>
          
          <div class="file-list">
            <div class="list-header">
              <span class="col-index">序号</span>
              <span class="col-filename">文件名</span>
            </div>
            <div 
              v-for="(file, index) in unextractedFiles" 
              :key="index"
              class="list-item"
            >
              <span class="col-index">{{ index + 1 }}</span>
              <span class="col-filename">{{ file.fileName }}</span>
            </div>
          </div>
        </div>
        
        <div class="panel-content empty-state" v-else-if="!scanLoading">
          <div class="empty-text">点击上方按钮扫描未解析文件</div>
        </div>
      </div>

      <!-- 右侧：待导入任务 -->
      <div class="right-panel">
        <div class="panel-header">
          <el-button 
            type="warning" 
            :loading="discoverLoading"
            @click="handleDiscoverTasks"
            class="scan-button"
          >
            扫描未导入文件
          </el-button>
        </div>
        
        <div class="panel-content" v-if="importTasks.length > 0">
          <div class="section-title">
            待导入任务列表
            <span class="count-badge">{{ importTasks.length }}</span>
            <el-button 
              type="success" 
              size="small"
              :loading="batchImportLoading"
              @click="handleBatchImport"
              class="batch-button"
            >
              全部导入
            </el-button>
          </div>

          <!-- 批量导入进度条 -->
          <div v-if="batchImportLoading" class="progress-section">
            <el-progress 
              :percentage="batchProgress" 
              :status="batchStatus"
              :show-text="true"
            ></el-progress>
            <div class="progress-text">
              正在处理: {{ currentProcessingTask }}
            </div>
          </div>
          
          <div class="task-list">
            <div class="list-header">
              <span class="col-index">序号</span>
              <span class="col-taskname">任务名称</span>
              <span class="col-type">PDF类型</span>
              <span class="col-status">状态</span>
              <span class="col-action">操作</span>
            </div>
            <div 
              v-for="(task, index) in importTasks" 
              :key="index"
              class="list-item"
              :class="{ 'item-processed': task.processed, 'item-failed': task.failed }"
            >
              <span class="col-index">{{ index + 1 }}</span>
              <span class="col-taskname">{{ task.itemName }}</span>
              <span class="col-type">
                <span class="type-tag" :class="getTaskTypeClass(task.pdfType)">
                  {{ getTaskTypeDisplayName(task.pdfType) }}
                </span>
              </span>
              <span class="col-status">
                <span class="status-tag" :class="getTaskStatusClass(task)">
                  {{ getTaskStatusText(task) }}
                </span>
              </span>
              <span class="col-action">
                <el-button 
                  size="small" 
                  type="primary" 
                  :loading="task.processing"
                  :disabled="task.processed"
                  @click="handleProcessSingleItem(task)"
                  class="action-button"
                >
                  {{ task.processed ? '已完成' : '单独导入' }}
                </el-button>
              </span>
            </div>
          </div>
        </div>
        
        <div class="panel-content empty-state" v-else-if="!discoverLoading">
          <div class="empty-text">点击上方按钮扫描未导入文件</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, ElNotification } from 'element-plus'
import { 
  healthCheck, 
  validateConnection, 
  discoverTasks, 
  processItem,
  getUnextractedFiles 
} from '../api/dataImport'

// 状态数据
const healthStatus = reactive({
  status: '运行中',
  dotColor: 'status-dot-green',
  textColor: 'status-text-green'
})

const connectionStatus = reactive({
  minio: {
    status: '已连接',
    dotColor: 'status-dot-green',
    textColor: 'status-text-green'
  },
  sqlServer: {
    status: '已连接',
    dotColor: 'status-dot-green',
    textColor: 'status-text-green'
  },
  mongodb: {
    status: '连接失败',
    dotColor: 'status-dot-red',
    textColor: 'status-text-red'
  }
})

// 操作状态
const scanLoading = ref(false)
const discoverLoading = ref(false)
const batchImportLoading = ref(false)

// 列表数据
const unextractedFiles = ref([])
const importTasks = ref([])

// 批量导入进度
const batchProgress = ref(0)
const batchStatus = ref('')
const currentProcessingTask = ref('')

// 工具函数
const getTaskTypeDisplayName = (type) => {
  const displayNames = {
    'Ethylene': '乙烯齐聚',
    'Copolymers': '共聚物',
    'CyclicOlefinPolymer': '环烯聚合物',
    'PolyolefinElastomer': '聚烯烃弹性体',
    'DFT_Calculation': 'DFT计算'
  }
  return displayNames[type] || type
}

const getTaskTypeClass = (type) => {
  const classes = {
    'Ethylene': 'type-ethylene',
    'Copolymers': 'type-copolymers',
    'CyclicOlefinPolymer': 'type-cop',
    'PolyolefinElastomer': 'type-poe',
    'DFT_Calculation': 'type-dft'
  }
  return classes[type] || 'type-default'
}

const getTaskStatusText = (task) => {
  if (task.processed) return '已处理'
  if (task.failed) return '处理失败'
  if (task.processing) return '处理中'
  return '待处理'
}

const getTaskStatusClass = (task) => {
  if (task.processed) return 'status-success'
  if (task.failed) return 'status-error'
  if (task.processing) return 'status-processing'
  return 'status-pending'
}

// 事件处理函数
const handleScanUnextracted = async () => {
  scanLoading.value = true
  try {
    const response = await getUnextractedFiles()
    
    if (response.data.success) {
      // 转换API响应格式为组件需要的格式
      const files = response.data.files.map(fileName => ({ fileName }))
      unextractedFiles.value = files
      ElMessage.success(`扫描完成，发现 ${files.length} 个未解析文件`)
    } else {
      throw new Error(response.data.message || '扫描失败')
    }
  } catch (error) {
    console.error('扫描未解析文件失败:', error)
    ElMessage.error('扫描失败: ' + (error.response?.data?.message || error.message))
  } finally {
    scanLoading.value = false
  }
}

const handleDiscoverTasks = async () => {
  discoverLoading.value = true
  try {
    const response = await discoverTasks()
    
    if (response.data.success) {
      // 转换API响应格式为组件需要的格式
      const tasks = Object.entries(response.data.tasks).map(([itemName, pdfType]) => ({
        itemName,
        pdfType,
        processing: false,
        processed: false,
        failed: false
      }))
      
      importTasks.value = tasks
      ElMessage.success(`任务发现完成，找到 ${tasks.length} 个新任务`)
    } else {
      throw new Error(response.data.message || '发现任务失败')
    }
  } catch (error) {
    console.error('发现导入任务失败:', error)
    ElMessage.error('发现任务失败: ' + (error.response?.data?.message || error.message))
  } finally {
    discoverLoading.value = false
  }
}

const handleProcessSingleItem = async (task) => {
  task.processing = true
  try {
    const response = await processItem(task.itemName, task.pdfType)
    
    if (response.data.success) {
      task.processed = true
      ElMessage.success(`任务 ${task.itemName} 处理完成`)
    } else {
      throw new Error(response.data.message || '处理失败')
    }
  } catch (error) {
    console.error(`处理任务 ${task.itemName} 失败:`, error)
    task.failed = true
    ElMessage.error(`任务 ${task.itemName} 处理失败: ` + (error.response?.data?.message || error.message))
  } finally {
    task.processing = false
  }
}

const handleBatchImport = async () => {
  batchImportLoading.value = true
  batchProgress.value = 0
  batchStatus.value = ''
  
  const tasksToProcess = importTasks.value.filter(task => !task.processed)
  let successCount = 0
  let failedCount = 0
  
  for (let i = 0; i < tasksToProcess.length; i++) {
    const task = tasksToProcess[i]
    currentProcessingTask.value = task.itemName
    
    try {
      const response = await processItem(task.itemName, task.pdfType)
      
      if (response.data.success) {
        task.processed = true
        successCount++
      } else {
        task.failed = true
        failedCount++
        batchStatus.value = 'exception'
      }
    } catch (error) {
      console.error(`批量处理任务 ${task.itemName} 失败:`, error)
      task.failed = true
      failedCount++
      batchStatus.value = 'exception'
    }
    
    // 更新进度
    batchProgress.value = Math.round((i + 1) / tasksToProcess.length * 100)
  }
  
  batchImportLoading.value = false
  currentProcessingTask.value = ''
  
  // 显示结果通知
  const notificationType = failedCount === 0 ? 'success' : (successCount === 0 ? 'error' : 'warning')
  const message = failedCount === 0 
    ? `成功处理 ${successCount} 个任务` 
    : `成功处理 ${successCount} 个任务，失败 ${failedCount} 个任务`
  
  ElNotification({
    title: '批量导入完成',
    message: message,
    type: notificationType,
    duration: 4000
  })
}

// 初始化状态检查
const initializeStatus = async () => {
  try {
    // 检查服务健康状态
    const healthResponse = await healthCheck()
    if (healthResponse.data.success) {
      healthStatus.status = '运行中'
      healthStatus.dotColor = 'status-dot-green'
      healthStatus.textColor = 'status-text-green'
    } else {
      healthStatus.status = '异常'
      healthStatus.dotColor = 'status-dot-red'
      healthStatus.textColor = 'status-text-red'
    }
  } catch (error) {
    console.error('健康检查失败:', error)
    healthStatus.status = '异常'
    healthStatus.dotColor = 'status-dot-red'
    healthStatus.textColor = 'status-text-red'
  }

  try {
    // 检查连接状态
    const connectionResponse = await validateConnection()
    if (connectionResponse.data.success) {
      const statusData = connectionResponse.data.connectionStatus
      
      // 更新MinIO状态
      connectionStatus.minio.status = statusData.minio === 'connected' ? '已连接' : '连接失败'
      connectionStatus.minio.dotColor = statusData.minio === 'connected' ? 'status-dot-green' : 'status-dot-red'
      connectionStatus.minio.textColor = statusData.minio === 'connected' ? 'status-text-green' : 'status-text-red'
      
      // 更新SQL Server状态
      connectionStatus.sqlServer.status = statusData.sqlServer === 'connected' ? '已连接' : '连接失败'
      connectionStatus.sqlServer.dotColor = statusData.sqlServer === 'connected' ? 'status-dot-green' : 'status-dot-red'
      connectionStatus.sqlServer.textColor = statusData.sqlServer === 'connected' ? 'status-text-green' : 'status-text-red'
      
      // 更新MongoDB状态
      connectionStatus.mongodb.status = statusData.mongodb === 'connected' ? '已连接' : '连接失败'
      connectionStatus.mongodb.dotColor = statusData.mongodb === 'connected' ? 'status-dot-green' : 'status-dot-red'
      connectionStatus.mongodb.textColor = statusData.mongodb === 'connected' ? 'status-text-green' : 'status-text-red'
    }
  } catch (error) {
    console.error('连接状态检查失败:', error)
    // 保持默认状态或设置为连接失败
  }
}

// 初始化
onMounted(() => {
  initializeStatus()
})
</script>

<style scoped>
.data-import-monitor {
  padding: 20px;
  min-height: 100vh;
  background-color: #f5f7fa;
}

/* 顶部状态栏 */
.status-bar {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  margin-bottom: 20px;
  font-size: 14px;
}

.status-item {
  display: flex;
  align-items: center;
  white-space: nowrap;
}

.status-text {
  color: #606266;
  margin-right: 4px;
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 6px;
}

.status-dot-green {
  background-color: #67c23a;
}

.status-dot-red {
  background-color: #f56c6c;
}

.status-text-green {
  color: #67c23a;
  font-weight: 500;
}

.status-text-red {
  color: #f56c6c;
  font-weight: 500;
}

.status-divider {
  margin: 0 20px;
  color: #dcdfe6;
  font-weight: 300;
}

/* 主内容区域 */
.main-content {
  display: flex;
  gap: 20px;
  height: calc(100vh - 140px);
}

.left-panel,
.right-panel {
  flex: 1;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  display: flex;
  flex-direction: column;
}

.panel-header {
  padding: 20px;
  border-bottom: 1px solid #ebeef5;
}

.scan-button {
  width: 100%;
  height: 40px;
  font-size: 14px;
}

.panel-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-text {
  color: #909399;
  font-size: 14px;
}

/* 列表样式 */
.section-title {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.count-badge {
  background: #409eff;
  color: white;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  margin-left: 10px;
  font-weight: normal;
}

.batch-button {
  margin-left: auto;
}

.progress-section {
  margin-bottom: 20px;
}

.progress-text {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
}

.file-list,
.task-list {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  overflow: hidden;
}

.list-header {
  display: flex;
  background: #f5f7fa;
  padding: 12px;
  font-weight: 600;
  color: #303133;
  border-bottom: 1px solid #ebeef5;
}

.list-item {
  display: flex;
  padding: 12px;
  border-bottom: 1px solid #ebeef5;
  transition: background-color 0.3s;
}

.list-item:hover {
  background-color: #f5f7fa;
}

.list-item:last-child {
  border-bottom: none;
}

.item-processed {
  background-color: #f0f9ff;
}

.item-failed {
  background-color: #fef0f0;
}

/* 文件列表列宽 */
.file-list .col-index {
  width: 60px;
  text-align: center;
}

.file-list .col-filename {
  flex: 1;
}

/* 任务列表列宽 */
.task-list .col-index {
  width: 60px;
  text-align: center;
}

.task-list .col-taskname {
  flex: 2;
}

.task-list .col-type {
  width: 120px;
  text-align: center;
}

.task-list .col-status {
  width: 100px;
  text-align: center;
}

.task-list .col-action {
  width: 120px;
  text-align: center;
}

/* 标签样式 */
.type-tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  color: white;
}

.type-ethylene { background-color: #409eff; }
.type-copolymers { background-color: #67c23a; }
.type-cop { background-color: #e6a23c; }
.type-poe { background-color: #909399; }
.type-dft { background-color: #f56c6c; }
.type-default { background-color: #909399; }

.status-tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  color: white;
}

.status-success { background-color: #67c23a; }
.status-error { background-color: #f56c6c; }
.status-processing { background-color: #409eff; }
.status-pending { background-color: #909399; }

.action-button {
  height: 28px;
  font-size: 12px;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .main-content {
    flex-direction: column;
    height: auto;
  }
  
  .status-bar {
    flex-wrap: wrap;
    gap: 10px;
  }
  
  .status-divider {
    margin: 0 10px;
  }
}
</style> 