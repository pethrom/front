<template>
  <div class="reinforce-training-config">
    <!-- 页面标题 -->
    <div class="bg-white p-6 rounded-lg shadow-md mb-3">
      <h1 class="text-2xl font-bold text-gray-800 mb-2">QSAR模型训练</h1>
      <!-- 顶部数据导出按钮组 -->
      <div class="flex gap-3 items-center">
        <el-button type="primary" :loading="exporting.all" @click="onExportAll">全部数据</el-button>
        <el-button type="success" :loading="exporting.literature" @click="onExportLiterature">仅文献数据</el-button>
        <el-button type="warning" :loading="exporting.experiment" @click="onExportExperiment">仅实验数据</el-button>
        
        <div class="border-l border-gray-300 h-8 mx-2"></div>
        
        <el-button type="info" :loading="downloading" @click="onDownloadData">
          <el-icon class="mr-1"><Download /></el-icon>
          下载data.xlsx
        </el-button>
      </div>
    </div>

    <!-- 上部分：配置区域 -->
    <div class="flex gap-4 mb-6">
      <!-- 训练内容配置 -->
      <div class="w-1/4">
        <el-card class="h-full">
          <template #header>
            <div class="card-header">
              <span class="text-lg font-semibold">训练内容</span>
            </div>
          </template>
          
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">选择训练任务</label>
              <el-radio-group v-model="trainingConfig.task" class="w-full">
                <div class="space-y-3">
                  <!-- 基于分子指纹 -->
                  <div>
                    <div class="text-sm font-medium text-blue-600 mb-2">基于分子指纹</div>
                    <div class="grid grid-cols-1 gap-2">
                      <el-radio label="fp1c8_r" size="large">
                        <span class="text-sm">[回归]1-C8选择性</span>
                      </el-radio>
                      <el-radio label="fp1c6_r" size="large">
                        <span class="text-sm">[回归]1-C6选择性</span>
                      </el-radio>
                      <el-radio label="fpsod_r" size="large">
                        <span class="text-sm">[回归]固含量</span>
                      </el-radio>
                      <el-radio label="fpact_r" size="large">
                        <span class="text-sm">[回归]活性</span>
                      </el-radio>
                      <el-radio label="fpsod_c" size="large">
                        <span class="text-sm">[分类]固含量</span>
                      </el-radio>
                      <el-radio label="fpact_c" size="large">
                        <span class="text-sm">[分类]活性</span>
                      </el-radio>
                    </div>
                  </div>
                  
                  <!-- 基于图神经网络 -->
                  <div>
                    <div class="text-sm font-medium text-green-600 mb-2">基于图神经网络</div>
                    <el-radio label="gnn1c8_r" size="large">
                      <span class="text-sm">[回归]1-C8选择性</span>
                    </el-radio>
                  </div>
                </div>
              </el-radio-group>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 模型配置 -->
      <div class="w-1/4">
        <el-card class="h-full">
          <template #header>
            <div class="card-header">
              <span class="text-lg font-semibold">模型配置</span>
            </div>
          </template>
          
          <el-form :model="trainingConfig" label-position="left" label-width="140px" size="large">
            <!-- 应用模型选择 -->
            <el-form-item label="应用模型" class="mb-6">
              <el-checkbox-group v-model="trainingConfig.mlist">
                <div class="flex flex-col gap-2">
                  <el-checkbox label="lx">Lasso/Logistic</el-checkbox>
                  <el-checkbox label="rf">Random Forest</el-checkbox>
                  <el-checkbox label="xgb">Xgboost</el-checkbox>
                  <el-checkbox label="lgb">LightGBM</el-checkbox>
                </div>
              </el-checkbox-group>
            </el-form-item>

            <!-- 取值范围 -->
            <el-form-item label="取值下界（可选）" class="mb-4">
              <el-input-number 
                v-model="trainingConfig.minl" 
                :precision="2" 
                :step="0.1"
                :min="-9999"
                :max="9999"
                placeholder="可选"
                clearable
              />
            </el-form-item>

            <el-form-item label="取值上界（可选）" class="mb-4">
              <el-input-number 
                v-model="trainingConfig.maxl" 
                :precision="2" 
                :step="0.1"
                :min="-9999"
                :max="9999"
                placeholder="可选"
                clearable
              />
            </el-form-item>

            <!-- 种子数 -->
            <el-form-item label="种子数" class="mb-4">
              <el-input-number 
                v-model="trainingConfig.seed" 
                :min="1" 
                :max="999999"
                :step="1"
              />
            </el-form-item>

            <!-- 分类介值 -->
            <el-form-item label="分类介值" class="mb-4">
              <el-input-number 
                v-model="trainingConfig.classvalue" 
                :precision="2" 
                :step="0.1"
                :min="0"
                :max="100"
              />
            </el-form-item>
          </el-form>
        </el-card>
      </div>

      <!-- 训练控制 -->
      <div class="w-1/4">
        <el-card class="h-full">
          <template #header>
            <div class="card-header">
              <span class="text-lg font-semibold">训练控制</span>
            </div>
          </template>
          
          <div class="space-y-4">
            <!-- 参数预览 -->
            <div class="bg-gray-50 p-4 rounded-lg">
              <h4 class="text-sm font-medium text-gray-700 mb-2">当前配置</h4>
              <div class="text-xs text-gray-600 space-y-1">
                <div><strong>任务:</strong> {{ getTaskDisplayName(trainingConfig.task) }}</div>
                <div><strong>模型:</strong> {{ trainingConfig.mlist.join(', ') || '未选择' }}</div>
                <div><strong>种子:</strong> {{ trainingConfig.seed }}</div>
                <div><strong>分类介值:</strong> {{ trainingConfig.classvalue }}</div>
                <div v-if="trainingConfig.minl !== null"><strong>下界:</strong> {{ trainingConfig.minl }}</div>
                <div v-if="trainingConfig.maxl !== null"><strong>上界:</strong> {{ trainingConfig.maxl }}</div>
              </div>
            </div>

            <!-- 开始训练按钮 -->
            <el-button 
              type="primary" 
              size="large" 
              class="w-full"
              :loading="training"
              :disabled="!canStartTraining"
              @click="startTraining"
            >
              {{ training ? '训练中...' : '开始训练' }}
            </el-button>

            <!-- 训练进度 -->
            <div v-if="training" class="space-y-2">
              <div class="flex justify-between text-sm">
                <span>训练进度</span>
                <span>{{ trainingProgress }}%</span>
              </div>
              <el-progress 
                :percentage="trainingProgress" 
                :status="trainingStatus"
                :stroke-width="8"
              />
              <div class="text-xs text-gray-500">
                {{ trainingMessage }}
              </div>
            </div>

            <!-- 训练结果 -->
            <div v-if="trainingComplete" class="space-y-2">
              <el-alert
                :title="trainingSuccess ? '训练完成' : '训练失败'"
                :type="trainingSuccess ? 'success' : 'error'"
                :description="trainingResult"
                show-icon
              />
            </div>
          </div>
        </el-card>
      </div>

      <!-- Result图表 -->
      <div class="w-1/4">
        <el-card class="h-full">
          <template #header>
            <div class="card-header">
              <span class="text-lg font-semibold">Result</span>
              <el-button 
                type="text"
                size="small"
                @click="refreshImages"
                :loading="refreshingImages"
              >
                <el-icon><Refresh /></el-icon>
              </el-button>
            </div>
          </template>
          <div class="h-full flex items-center justify-center p-4">
            <img 
              :src="resultImageUrl" 
              alt="Result Plot" 
              class="max-w-full max-h-full object-contain"
              @error="handleImageError('result')"
              v-if="!imageErrors.result"
            />
            <div v-else class="text-gray-400 text-center">
              <el-icon size="32" class="mb-2"><DataAnalysis /></el-icon>
              <p>暂无结果图数据</p>
            </div>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 下部分：Distribution和Log -->
    <div class="flex gap-4">
      <!-- Distribution图表 -->
      <div class="w-3/4">
        <el-card class="h-full">
          <template #header>
            <div class="card-header">
              <span class="text-lg font-semibold">Distribution</span>
              <el-button 
                type="text"
                size="small"
                @click="refreshImages"
                :loading="refreshingImages"
              >
                <el-icon><Refresh /></el-icon>
              </el-button>
            </div>
          </template>
          <div class="h-[300px] flex items-center justify-center p-4">
            <img 
              :src="distributionImageUrl" 
              alt="Distribution Plot" 
              class="max-h-full object-contain"
              style="width: 1000px; max-width: 100%;"
              @error="handleImageError('distribution')"
              v-if="!imageErrors.distribution"
            />
            <div v-else class="text-gray-400 text-center">
              <el-icon size="32" class="mb-2"><DataAnalysis /></el-icon>
              <p>暂无分布图数据</p>
            </div>
          </div>
        </el-card>
      </div>

      <!-- Log展示 -->
      <div class="w-1/4">
        <el-card class="h-full">
          <template #header>
            <div class="card-header">
              <span class="text-lg font-semibold">Log</span>
            </div>
          </template>
          <div class="h-[300px] overflow-auto p-4 text-sm whitespace-pre-line">
            {{ trainingResult || '等待训练完成...' }}
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { DataAnalysis, Refresh, Download } from '@element-plus/icons-vue'
import { startTrainingTask, getTrainingStatus, getTrainingImageUrl,getTrainingLog } from '../api/reinforceTraining'
import { exportAll, exportLiterature, exportExperiment, downloadData } from '../api/dataExport'

// 训练配置
const trainingConfig = reactive({
  task: 'fp1c8_r',
  mlist: ['xgb'],
  minl: null,
  maxl: null,
  seed: 42,
  classvalue: 3
})

// 导出状态
const exporting = reactive({ all: false, literature: false, experiment: false })

// 下载状态
const downloading = ref(false)

// 顶部导出操作（不打开新窗口，仅提示）
const handleExportResponse = (resp) => {
  const data = resp?.data || {}
  const ok = resp?.status === 200 && (data.status === 'success' || !data.error)
  const baseMsg = data.message || (ok ? '导出成功' : '导出已触发')
  const suffix = data.objectName ? `（对象：${data.objectName}）` : ''
  if (ok) {
    ElMessage.success(baseMsg + suffix)
  } else {
    ElMessage.warning(baseMsg)
  }
}

const onExportAll = async () => {
  try { exporting.all = true; const resp = await exportAll(); handleExportResponse(resp) } 
  catch (e) { ElMessage.error('导出全部数据失败：' + (e?.response?.data?.message || e.message)) } 
  finally { exporting.all = false }
}

const onExportLiterature = async () => {
  try { exporting.literature = true; const resp = await exportLiterature(); handleExportResponse(resp) } 
  catch (e) { ElMessage.error('导出文献数据失败：' + (e?.response?.data?.message || e.message)) } 
  finally { exporting.literature = false }
}

const onExportExperiment = async () => {
  try { exporting.experiment = true; const resp = await exportExperiment(); handleExportResponse(resp) } 
  catch (e) { ElMessage.error('导出实验数据失败：' + (e?.response?.data?.message || e.message)) } 
  finally { exporting.experiment = false }
}

// 下载data.xlsx文件
const onDownloadData = async () => {
  try {
    downloading.value = true
    
    // 调用下载API
    const response = await downloadData()
    
    // 创建Blob URL
    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    })
    const url = window.URL.createObjectURL(blob)
    
    // 创建临时a标签并触发下载
    const link = document.createElement('a')
    link.href = url
    link.download = 'data.xlsx'
    document.body.appendChild(link)
    link.click()
    
    // 清理
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    
    ElMessage.success('文件下载成功')
    
  } catch (e) {
    console.error('下载失败:', e)
    if (e?.response?.status === 404) {
      ElMessage.warning('文件不存在，请先导出数据')
    } else {
      ElMessage.error('下载失败：' + (e?.response?.data?.message || e.message))
    }
  } finally {
    downloading.value = false
  }
}

// 状态管理
const training = ref(false)
const trainingProgress = ref(0)
const trainingStatus = ref('')
const trainingMessage = ref('')
const trainingComplete = ref(false)
const trainingSuccess = ref(false)
const trainingResult = ref('')
const currentTaskId = ref('')

// 计算属性
const canStartTraining = computed(() => {
  return trainingConfig.mlist.length > 0 && !training.value
})

// 获取任务显示名称
const getTaskDisplayName = (task) => {
  const taskMap = {
    'fp1c8_r': '[回归]1-C8选择性',
    'fp1c6_r': '[回归]1-C6选择性',
    'fpsod_r': '[回归]固含量',
    'fpact_r': '[回归]活性',
    'fpsod_c': '[分类]固含量',
    'fpact_c': '[分类]活性',
    'gnn1c8_r': '[回归]1-C8选择性(图神经网络)'
  }
  return taskMap[task] || task
}

// 开始训练
const startTraining = async () => {
  try {
    training.value = true
    trainingComplete.value = false
    trainingProgress.value = 0
    
    // 构建参数
    const params = {
      task: trainingConfig.task,
      mlist: trainingConfig.mlist,
      seed: trainingConfig.seed,
      classvalue: trainingConfig.classvalue
    }
    
    // 可选参数
    if (trainingConfig.minl !== null) {
      params.minl = trainingConfig.minl
    }
    if (trainingConfig.maxl !== null) {
      params.maxl = trainingConfig.maxl
    }
    
    const response = await startTrainingTask(params)
    currentTaskId.value = response.data.taskId
    
    ElMessage.success('训练任务已启动')
    
    // 开始轮询状态
    startStatusPolling()
    
  } catch (error) {
    training.value = false
    ElMessage.error('启动训练失败: ' + error.message)
  }
}

// 状态轮询
// 状态轮询（注意修改）
const startStatusPolling = () => {
  const interval = setInterval(async () => {
    try {
      const response = await getTrainingStatus(currentTaskId.value)
      const status = response.data
      
      if (status.status === 'running') {
        trainingProgress.value = status.progress || 0
        trainingMessage.value = status.message || '训练中...'
      } else if (status.status === 'completed') {
        trainingProgress.value = 100
        trainingStatus.value = 'success'
        trainingComplete.value = true
        trainingSuccess.value = true
        trainingResult.value = '训练任务已完成'
        training.value = false
        clearInterval(interval)
        
        // 获取训练日志
        try {
          const logResponse = await getTrainingLog(currentTaskId.value)
          if (logResponse.data.success && logResponse.data.log) {
            trainingResult.value = logResponse.data.log
          }
        } catch (logError) {
          console.warn('获取训练日志失败:', logError)
        }
        
        ElMessage.success('训练完成')
      } else if (status.status === 'failed') {
        trainingStatus.value = 'exception'
        trainingComplete.value = true
        trainingSuccess.value = false
        trainingResult.value = status.message || '训练失败'
        training.value = false
        clearInterval(interval)
        ElMessage.error('训练失败: ' + status.message)
      }
    } catch (error) {
      console.error('获取训练状态失败:', error)
    }
  }, 2000)
}

// 图片刷新相关
const imageTimestamp = ref(Date.now())
const refreshingImages = ref(false)
const imageErrors = reactive({
  distribution: false,
  result: false
})

// 刷新图片
const refreshImages = async () => {
  refreshingImages.value = true
  imageTimestamp.value = Date.now()
  imageErrors.distribution = false
  imageErrors.result = false
  await new Promise(resolve => setTimeout(resolve, 500))
  refreshingImages.value = false
}

// 处理图片加载错误
const handleImageError = (type) => {
  imageErrors[type] = true
}

// 计算属性：图片URL
const distributionImageUrl = computed(() => {
  return `${getTrainingImageUrl('distribution')}&t=${imageTimestamp.value}`;
});

const resultImageUrl = computed(() => {
  return `${getTrainingImageUrl('result')}&t=${imageTimestamp.value}`;
});

// 初始化
onMounted(() => {
  refreshImages()
})
</script>

<style scoped>
.reinforce-training-config {
  padding: 20px;
  height: 100%;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
}

:deep(.el-radio-group) {
  width: 100%;
}

:deep(.el-checkbox-group) {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

:deep(.el-checkbox) {
  margin-right: 0;
}

:deep(.el-card) {
  display: flex;
  flex-direction: column;
}

:deep(.el-card__body) {
  flex: 1;
  overflow: auto;
  padding: 12px;
}

:deep(.el-card__header) {
  padding: 8px 12px;
}
</style>
