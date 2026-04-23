<template>
  <div class="private-data-import-monitor">
    <div class="status-bar">
      <div class="status-item">
        <span class="status-text">私有数据导入服务：</span>
        <span class="status-indicator" :class="healthStatus.dotColor"></span>
        <span class="status-value" :class="healthStatus.textColor">{{ healthStatus.status }}</span>
      </div>
      <div class="status-divider">|</div>
      <div class="status-item">
        <span class="status-text">当前用户：</span>
        <span class="status-value status-text-blue">{{ currentUser || '未登录' }}</span>
      </div>
      <div class="status-divider">|</div>
      <div class="status-item">
        <span class="status-text">支持类型：</span>
        <span class="status-value status-text-green">{{ supportedTypes.length }} 种</span>
      </div>
    </div>

    <div class="main-content">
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
              <span class="col-filename">{{ file }}</span>
            </div>
          </div>
        </div>
        
        <div class="panel-content empty-state" v-else-if="!scanLoading">
          <div class="empty-text">点击上方按钮扫描未解析文件</div>
        </div>
      </div>

      <div class="right-panel">
        <div class="panel-header">
          <el-button 
            type="warning" 
            :loading="discoverLoading"
            @click="handleDiscoverTasks"
            class="scan-button"
          >
            扫描未导入任务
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

          <div v-if="batchImportLoading" class="progress-section">
            <el-progress 
              :percentage="batchProgress" 
              :status="batchStatus"
              :stroke-width="10"
              striped
              striped-flow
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
                <span class="type-tag" :class="getTypeClass(task.pdfType)">
                  {{ getTypeDisplayName(task.pdfType) }}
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
                  :disabled="task.processed || batchImportLoading"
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
          <div class="empty-text">点击上方按钮扫描未导入的任务</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElNotification } from 'element-plus'
import privateDataImportAPI from '../api/privateDataImport'
import privateUnextractedFilesAPI from '../api/privateUnextractedFiles'

const route = useRoute()

// --- 响应式数据定义 ---

// 顶部状态栏数据
const healthStatus = reactive({ status: '检查中', dotColor: 'status-dot-gray', textColor: 'status-text-gray' })
const currentUser = ref('')
const supportedTypes = ref([])

// 操作加载状态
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


// --- 工具函数 ---

const getTypeDisplayName = (type) => {
  const displayNames = { 'Ethylene': '乙烯齐聚', 'Copolymers': '共聚物', 'CyclicOlefinPolymer': '环烯聚合物', 'PolyolefinElastomer': '聚烯烃弹性体', 'DFT_Calculation': 'DFT计算' }
  return displayNames[type] || type
}

const getTypeClass = (type) => {
  const classes = { 'Ethylene': 'type-ethylene', 'Copolymers': 'type-copolymers', 'CyclicOlefinPolymer': 'type-cop', 'PolyolefinElastomer': 'type-poe', 'DFT_Calculation': 'type-dft' }
  return classes[type] || 'type-default'
}

const getTaskStatusText = (task) => {
  if (task.processed) return '已处理'
  if (task.failed) return '处理失败'
  if (task.processing) return '处理中...'
  return '待处理'
}

const getTaskStatusClass = (task) => {
  if (task.processed) return 'status-success'
  if (task.failed) return 'status-error'
  if (task.processing) return 'status-processing'
  return 'status-pending'
}

// --- API 调用与事件处理 ---

// 扫描未解析文件 (左侧面板)
const handleScanUnextracted = async () => {
  scanLoading.value = true
  try {
    const response = await privateUnextractedFilesAPI.getUnextractedFiles()
    if (response.data.success) {
      unextractedFiles.value = response.data.files
      ElMessage.success(`扫描完成，发现 ${response.data.files.length} 个未解析文件`)
    } else {
      throw new Error(response.data.message || '扫描失败')
    }
  } catch (error) {
    ElMessage.error('扫描失败: ' + (error.response?.data?.message || error.message))
  } finally {
    scanLoading.value = false
  }
}

// 【新增】扫描待导入任务 (右侧面板)
const handleDiscoverTasks = async () => {
  discoverLoading.value = true
  try {
    const response = await privateDataImportAPI.discoverTasks()
    if (response.data.success) {
      // 将后端返回的 { itemName: pdfType } 格式转换为包含UI状态的数组
      importTasks.value = Object.entries(response.data.tasks).map(([itemName, pdfType]) => ({
        itemName,
        pdfType,
        processing: false,
        processed: false,
        failed: false,
      }))
      ElMessage.success(`任务发现完成，找到 ${importTasks.value.length} 个新任务`)
    } else {
      throw new Error(response.data.message || '发现任务失败')
    }
  } catch (error) {
    ElMessage.error('发现任务失败: ' + (error.response?.data?.message || error.message))
  } finally {
    discoverLoading.value = false
  }
}

// 【新增】处理单个导入任务
const handleProcessSingleItem = async (task) => {
  task.processing = true
  try {
    const response = await privateDataImportAPI.processItem(task.itemName, task.pdfType)
    if (response.data.success) {
      task.processed = true
      ElMessage.success(`任务 [${task.itemName}] 处理完成`)
    } else {
      throw new Error(response.data.message || '处理失败')
    }
  } catch (error) {
    task.failed = true
    ElMessage.error(`任务 [${task.itemName}] 处理失败: ` + (error.response?.data?.message || error.message))
  } finally {
    task.processing = false
  }
}

// 【新增】批量导入所有任务
const handleBatchImport = async () => {
  batchImportLoading.value = true
  batchProgress.value = 0
  batchStatus.value = '' // 设为 normal 状态
  
  const tasksToProcess = importTasks.value.filter(task => !task.processed && !task.failed)
  if (tasksToProcess.length === 0) {
    ElMessage.info('没有需要处理的新任务。')
    batchImportLoading.value = false
    return
  }

  let successCount = 0
  let failedCount = 0
  
  for (let i = 0; i < tasksToProcess.length; i++) {
    const task = tasksToProcess[i]
    currentProcessingTask.value = task.itemName
    task.processing = true
    
    try {
      const response = await privateDataImportAPI.processItem(task.itemName, task.pdfType)
      if (response.data.success) {
        task.processed = true
        successCount++
      } else {
        throw new Error(response.data.message || '后端处理失败')
      }
    } catch (error) {
      task.failed = true
      failedCount++
      batchStatus.value = 'exception' // 进度条显示红色
    }
    
    task.processing = false
    batchProgress.value = Math.round(((i + 1) / tasksToProcess.length) * 100)
  }
  
  currentProcessingTask.value = ''
  batchImportLoading.value = false
  
  // 完成后显示通知
  const notificationType = failedCount === 0 ? 'success' : (successCount === 0 ? 'error' : 'warning')
  ElNotification({
    title: '批量导入完成',
    message: `成功处理 ${successCount} 个任务，失败 ${failedCount} 个。`,
    type: notificationType,
    duration: 5000
  })
}


// --- 页面初始化 ---
const initializeStatus = async () => {
  // 1. 健康检查
  try {
    const healthResponse = await privateDataImportAPI.healthCheck()
    if (healthResponse.data.success) {
      healthStatus.status = '运行中'; healthStatus.dotColor = 'status-dot-green'; healthStatus.textColor = 'status-text-green'
    } else {
      throw new Error()
    }
  } catch (error) {
    healthStatus.status = '异常'; healthStatus.dotColor = 'status-dot-red'; healthStatus.textColor = 'status-text-red'
  }

  // 2. 获取支持类型
  try {
    const typesResponse = await privateDataImportAPI.getSupportedTypes()
    if (typesResponse.data.success) {
      supportedTypes.value = typesResponse.data.supportedTypes
    }
  } catch (error) { console.error('获取支持类型失败:', error) }
  
  // 3. 获取当前用户信息 (通过status接口间接获取)
  try {
    const statusResponse = await privateDataImportAPI.getImportStatus()
    if (statusResponse.data.success) {
        currentUser.value = statusResponse.data.data.username
    }
  } catch (error) { console.error('获取用户信息失败:', error)}
}

// 监听路由变化，确保用户切换时重新加载数据
watch(
  () => route.path,
  (newPath) => {
    // 当路由是当前页面时，重新初始化
    if (newPath === '/private/data-import-monitor') {
      initializeStatus()
    }
  },
  { immediate: true } // 立即执行一次
)

onMounted(() => {
  initializeStatus()
})
</script>


<style scoped>
/* 样式与公有页面保持一致，仅修改一些类名和颜色以区分 */
.private-data-import-monitor {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

.status-bar {
  display: flex; align-items: center; padding: 15px 20px;
  background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  margin-bottom: 20px; font-size: 14px;
}
.status-item { display: flex; align-items: center; white-space: nowrap; }
.status-text { color: #606266; margin-right: 4px; }
.status-indicator { width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }
.status-dot-green { background-color: #67c23a; }
.status-dot-red { background-color: #f56c6c; }
.status-dot-gray { background-color: #d9d9d9; }
.status-value { font-weight: 500; }
.status-text-green { color: #67c23a; }
.status-text-red { color: #f56c6c; }
.status-text-blue { color: #409eff; }
.status-divider { margin: 0 20px; color: #dcdfe6; }

.main-content { display: flex; gap: 20px; height: calc(100vh - 140px); }
.left-panel, .right-panel {
  flex: 1; background: white; border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1); display: flex; flex-direction: column;
}
.panel-header { padding: 20px; border-bottom: 1px solid #ebeef5; }
.scan-button { width: 100%; height: 40px; font-size: 14px; }
.panel-content { flex: 1; padding: 20px; overflow-y: auto; }
.empty-state { display: flex; align-items: center; justify-content: center; }
.empty-text { color: #909399; font-size: 14px; }

.section-title {
  display: flex; align-items: center; margin-bottom: 15px;
  font-size: 16px; font-weight: 600; color: #303133;
}
.count-badge {
  background: #409eff; color: white; padding: 2px 8px;
  border-radius: 12px; font-size: 12px; margin-left: 10px; font-weight: normal;
}
.batch-button { margin-left: auto; }

.progress-section { margin-bottom: 20px; }
.progress-text { margin-top: 8px; font-size: 12px; color: #909399; }

.file-list, .task-list {
  border: 1px solid #ebeef5; border-radius: 6px; overflow: hidden;
}
.list-header {
  display: flex; background: #f5f7fa; padding: 12px;
  font-weight: 600; color: #303133; border-bottom: 1px solid #ebeef5;
}
.list-item {
  display: flex; align-items: center; padding: 12px;
  border-bottom: 1px solid #ebeef5; transition: background-color 0.3s;
}
.list-item:hover { background-color: #f5f7fa; }
.list-item:last-child { border-bottom: none; }
.item-processed { background-color: #f0f9eb; }
.item-failed { background-color: #fef0f0; }

.col-index { width: 60px; text-align: center; color: #909399; flex-shrink: 0; }
.col-filename, .col-taskname { flex: 1; min-width: 0; word-break: break-all; }
.col-type { width: 120px; text-align: center; flex-shrink: 0; }
.col-status { width: 100px; text-align: center; flex-shrink: 0; }
.col-action { width: 120px; text-align: center; flex-shrink: 0; }

.type-tag, .status-tag { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 12px; color: white; }
.type-ethylene { background-color: #409eff; }
.type-copolymers { background-color: #67c23a; }
.type-cop { background-color: #e6a23c; }
.type-poe { background-color: #722ed1; }
.type-dft { background-color: #f56c6c; }
.type-default { background-color: #909399; }

.status-success { background-color: #67c23a; }
.status-error { background-color: #f56c6c; }
.status-processing { background-color: #409eff; }
.status-pending { background-color: #909399; }

.action-button { height: 28px; font-size: 12px; }
</style>