<template>
  <div class="reinforce-generation">
    <!-- 页面标题 -->
    <div class="bg-white p-6 rounded-lg shadow-md mb-6">
      <h1 class="text-2xl font-bold text-gray-800 mb-2">强化学习分子生成</h1>
      <div class="w-full h-0.5 bg-gray-200"></div>
    </div>

    <div class="flex gap-12 justify-center">
      <!-- 分子结构编辑区域 -->
      <el-card class="molecule-display w-[600px]">
        <!-- 分子结构编辑器区域 -->
        <div class="molecule-editor" ref="moleculeEditor">
          <div class="molecule-container w-[560px] mx-auto">
            <!-- 分子编辑器头部 -->
            <div class="molecule-header bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-t-xl">
              <h3 class="text-lg font-semibold text-gray-800 mb-2">分子结构编辑器</h3>
              <div class="text-sm text-gray-600 font-mono bg-white/80 p-2 rounded">
                <span class="font-medium">当前SMILES: </span>{{ currentMoleculeSmiles || '尚未绘制分子' }}
              </div>
            </div>
            
            <!-- JSME 编辑器容器 -->
            <div class="jsme-editor-container w-full h-[320px] rounded-b-xl bg-white shadow-sm">
              <div v-if="!jsmeLoaded" class="h-full flex items-center justify-center text-gray-500">
                <el-icon class="animate-spin mr-2"><Loading /></el-icon>
                <span>分子编辑器加载中...</span>
              </div>
              <div v-else-if="jsmeError" class="h-full flex items-center justify-center text-red-500">
                <el-icon class="text-2xl mb-2"><Warning /></el-icon>
                <div>{{ jsmeError }}</div>
              </div>
              <!-- JSME容器div -->
              <div id="jsme_container" class="w-full h-full"></div>
            </div>
            
            <div class="mt-4 p-3 bg-gray-50 rounded-lg">
              <!-- 操作按钮组 -->
              <div class="flex justify-center mb-3">
                <el-button @click="predictCurrentMolecule" :loading="predicting" class="professional-btn">
                  <el-icon><Search /></el-icon>
                  预测
                </el-button>                
                <el-button @click="clearEditor" class="professional-btn">
                  <el-icon><Refresh /></el-icon>
                  清空
                </el-button>
              </div>
              
              <!-- 预测结果显示区域 -->
              <div class="mt-4">
                <div class="text-sm text-gray-600 mb-2 font-medium">预测结果输出：</div>

                <!-- 添加固定的注释说明 -->
                <div class="mb-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div class="text-xs text-blue-700 font-medium mb-2">预测指标说明：</div>
                  <div class="text-xs text-blue-600 space-y-1">
                    <div>• 1-C8选择性(分子指纹)</div>
                    <div>• 1-C8选择性(图神经网络)</div>
                    <div>• 1-C6选择性(分子指纹)</div>
                    <div>• 固含量(分子指纹)</div>
                    <div>• 活性(分子指纹,1e6)</div>
                    <div>• 可合成系数</div>
                  </div>
                </div>

                <el-input
                  :value="predictionResult || '预测结果'"
                  type="textarea"
                  :rows="6"
                  :readonly="true"
                  placeholder="预测结果将显示在这里..."
                  class="font-mono text-sm"
                  :class="{ 'text-gray-400': !predictionResult }"
                />
              </div>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 空白窄容器 - 新增 -->
      <div class="w-[50px] bg-transparent h-full">
        <!-- 这是一个等高的空白窄容器 -->
      </div>
      
      <!-- 右侧功能区容器 -->
      <div class="w-[420px] flex flex-col gap-4 h-full">
        <!-- 配体生成功能区 -->
        <div class="generation-section p-4 bg-blue-50/30 rounded-lg flex-1">
          <!-- 生成参数配置 -->
          <el-card class="config-panel mb-4">
            <div class="config-content" style="background: #e2e8f0; color: #374151; padding: 12px; border-radius: 8px; min-height: 140px;">
              <div class="mb-3 text-center">
                <span style="color: #374151; font-weight: 600; font-size: 16px;">生成参数</span>
              </div>
              <!-- 编辑配置 -->
              <el-form :model="editConfig" label-width="160px" size="small" style="width: 100%;" class="compact-form centered-form">
                <el-form-item label="seed">
                  <el-input-number v-model="editConfig.seed" :min="1" :max="999999" style="width: 120px;" />
                </el-form-item>
                <el-form-item label="lr">
                  <el-input-number v-model="editConfig.lr" :min="0.00001" :max="1" :step="0.00001" :precision="5" style="width: 120px;" />
                </el-form-item>
                <el-form-item label="sigma">
                  <el-input-number v-model="editConfig.sigma" :min="1" :max="1000" style="width: 120px;" />
                </el-form-item>
                <el-form-item label="num_envs">
                  <el-input-number v-model="editConfig.num_envs" :min="1" :max="32" style="width: 120px;" />
                </el-form-item>
                <el-form-item label="total_smiles">
                  <el-input-number v-model="editConfig.total_smiles" :min="100" :max="10000" style="width: 120px;" />
                </el-form-item>
              </el-form>
            </div>
          </el-card>
          <!-- 第一行按钮 -->
          <div class="flex justify-center gap-4 px-8 py-4 mb-8">
            <el-button 
              @click="startMoleculeGeneration" 
              :loading="generating"
              :disabled="generating"
              class="professional-btn"
            >
              {{ generating ? '生成中...' : '配体生成' }}
            </el-button>
            <el-button 
              @click="showGenerationResults"
              class="professional-btn"
            >
              生成结果
            </el-button>
          </div>
          
          <!-- 进度条区域 -->
          <div class="bg-gray-50 p-4 rounded-lg mt-4">
            <div class="flex justify-between items-center mb-2">
              <span class="text-sm font-medium text-gray-700">配体生成进度</span>
              <span class="text-sm text-gray-600">{{ generationProgress || 0 }}%</span>
            </div>
            <el-progress 
              :percentage="generationProgress || 0" 
              :status="generationStatus || 'normal'"
              :stroke-width="8"
              :show-text="false"
            />
          </div>
        </div>
        
        <!-- 性能预测功能区 -->
        <div class="analysis-section p-4 bg-amber-50/30 rounded-lg flex-1">
          <!-- 分析参数配置 -->
          <el-card class="config-panel mb-4">
            <div class="config-content" style="background: #e2e8f0; color: #374151; padding: 12px; border-radius: 8px; min-height: 200px;">
              <div class="mb-3 text-center">
                <span style="color: #374151; font-weight: 600; font-size: 16px;">分析参数</span>
              </div>
              <!-- 分析配置 -->
              <el-form label-width="160px" size="small" style="width: 100%;" class="compact-form centered-form">
                <el-form-item label="1-C8选择性(分子指纹)[范围：0-100]">
                  <el-input-number v-model="c8SelectivityFp" :min="0" :max="100" :step="1" style="width: 120px;" />
                </el-form-item>
                <el-form-item label="1-C8选择性(图神经网络)[范围：0-100]">
                  <el-input-number v-model="c8SelectivityGnn" :min="0" :max="100" :step="1" style="width: 120px;" />
                </el-form-item>
                <el-form-item label="固含量(分子指纹)[范围：0-100]">
                  <el-input-number v-model="solidContent" :min="0" :max="100" :step="0.1" :precision="1" style="width: 120px;" />
                </el-form-item>
                <el-form-item label="活性(分子指纹,1e6)[范围：0-2]">
                  <el-input-number v-model="activity" :min="0" :max="2" :step="0.1" :precision="1" style="width: 120px;" />
                </el-form-item>
                <el-form-item label="可合成系数[范围：0-10]">
                  <el-input-number v-model="synthesisCoeff" :min="0" :max="10" :step="0.1" :precision="1" style="width: 120px;" />
                </el-form-item>
                <el-form-item label="分子相似性[范围：0-1]">
                  <el-input-number v-model="similarity" :min="0" :max="1" :step="0.1" :precision="1" style="width: 120px;" />
                </el-form-item>
              </el-form>
            </div>
          </el-card>
          <div class="flex justify-center gap-4 px-8 mb-6">
            <el-button 
              @click="performAnalysis"
              :loading="analyzing"
              class="professional-btn"
            >
              性能预测
            </el-button>
            <el-button 
              @click="showAnalysisResults"
              class="professional-btn"
            >
              预测结果
            </el-button>
            <el-button 
              @click="showTop100"
              class="professional-btn"
            >
              Top100
            </el-button>
          </div>
          
          <!-- 分析进度条区域 -->
          <div class="bg-gray-50 p-4 rounded-lg">
            <div class="flex justify-between items-center mb-2">
              <span class="text-sm font-medium text-gray-700">性能分析进度</span>
              <span class="text-sm text-gray-600">{{ analysisProgress || 0 }}%</span>
            </div>
            <el-progress 
              :percentage="analysisProgress || 0" 
              :status="analysisStatus || 'normal'"
              :stroke-width="8"
              :show-text="false"
            />

          </div>
        </div>
      </div>
    </div>
    </div>

    <!-- 结果展示对话框 -->
    <el-dialog v-model="resultsDialogVisible" title="生成结果" width="80%" :before-close="handleCloseResults">
      <div v-if="generationResults.length > 0">
        <el-table :data="generationResults" style="width: 100%" max-height="400">
          <el-table-column prop="smiles" label="SMILES" min-width="200" />
          <el-table-column prop="score" label="评分" width="100" />
          <el-table-column label="操作" width="120">
            <template #default="scope">
              <el-button size="small" @click="displayMolecule(scope.row.smiles)">
                显示
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div v-else class="text-center py-8 text-gray-500">
        暂无生成结果
      </div>
    </el-dialog>

    <!-- Top100结果对话框 -->
    <el-dialog v-model="top100DialogVisible" title="Top100 分子" width="70%" :before-close="handleCloseTop100">
      <div v-if="top100Results.length > 0">
        <el-table 
          :data="top100Results" 
          style="width: 100%" 
          max-height="600"
          stripe
          border
        >
          <el-table-column label="分子结构" width="120" align="center">
            <template #default="scope">
              <SmilesDrawerComponent 
                :smiles="scope.row.smiles" 
                :width="100" 
                :height="100"
              />
            </template>
          </el-table-column>
          
          <el-table-column prop="smiles" label="SMILES" width="120" show-overflow-tooltip>
            <template #default="scope">
              <span style="font-family: monospace; font-size: 12px;">{{ scope.row.smiles }}</span>
            </template>
          </el-table-column>
          
          <el-table-column prop="FP_1c8" label="FP_1c8" width="80" align="center" sortable>
            <template #default="scope">
              <span>{{ Number(scope.row.FP_1c8).toFixed(1) }}</span>
            </template>
          </el-table-column>
          
          <el-table-column prop="GNN_1c8" label="GNN_1c8" width="80" align="center" sortable>
            <template #default="scope">
              <span>{{ Number(scope.row.GNN_1c8).toFixed(1) }}</span>
            </template>
          </el-table-column>
          
          <el-table-column prop="FP_1c6" label="FP_1c6" width="80" align="center" sortable>
            <template #default="scope">
              <span>{{ Number(scope.row.FP_1c6).toFixed(1) }}</span>
            </template>
          </el-table-column>
          
          <el-table-column prop="FP_Sod" label="FP_Sod" width="80" align="center" sortable>
            <template #default="scope">
              <span>{{ Number(scope.row.FP_Sod).toFixed(1) }}</span>
            </template>
          </el-table-column>
          
          <el-table-column prop="FP_Act" label="FP_Act" width="80" align="center" sortable>
            <template #default="scope">
              <span>{{ Number(scope.row.FP_Act).toFixed(2) }}</span>
            </template>
          </el-table-column>
          
          <el-table-column prop="SA" label="SA" width="80" align="center" sortable>
            <template #default="scope">
              <span>{{ Number(scope.row.SA).toFixed(2) }}</span>
            </template>
          </el-table-column>
          
          <el-table-column prop="SimTop5" label="SimTop5" width="80" align="center" sortable>
            <template #default="scope">
              <span>{{ Number(scope.row.SimTop5).toFixed(3) }}</span>
            </template>
          </el-table-column>
          
          
        </el-table>
      </div>
      <div v-else class="text-center py-8 text-gray-500">
        暂无Top100结果，请先执行性能预测
      </div>
    </el-dialog>
</template>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { DataAnalysis, Search, Tools, Refresh, Loading, Warning, Setting } from '@element-plus/icons-vue'
import { 
  startGeneration, 
  getTaskStatus, 
  predictSingle, 
  analyzeResults, 
  getAnalysisResults, 
  getTop100Results, 
  saveConfig, 
  getConfig,
  stopTask,
  testConnection,
  getLatestResults,
  downloadResults
} from '../api/reinforce'
import SmilesDrawerComponent from './SmilesDrawerComponent.vue'

// 响应式数据
const config = reactive({
  seed: 101,
  lr: 0.00013,
  sigma: 120,
  num_envs: 8,
  total_smiles: 5000
})

const editConfig = reactive({ ...config })

// 状态管理
const generating = ref(false)
const analyzing = ref(false)
const predicting = ref(false)
const generationProgress = ref(0)
const analysisProgress = ref(0)
const generationStatus = ref('')
const analysisStatus = ref('')

// 分析参数
const c8SelectivityFp = ref(65)  // --fp1c8
const c8SelectivityGnn = ref(60) // --gnn1c8
const solidContent = ref(2)      // --sod
const activity = ref(0.5)        // --act
const synthesisCoeff = ref(5)    // --sa
const similarity = ref(0.4)      // --sim

// 详细状态信息
const currentStatus = ref({
  stage: '',
  message: '',
  current: 0,
  total: 0
})

// 结果数据
const generationResults = ref([])
const analysisResults = ref([])
const top100Results = ref([])
const hasResults = ref(false)
const hasAnalysisResults = ref(false)
const hasTop100Results = ref(false)

// JSME分子编辑器
const currentMoleculeSmiles = ref('')
const jsmeLoaded = ref(false)
const jsmeError = ref('')
const predictionResult = ref('')
const jsmeApplet = ref(null)

// 对话框控制
const resultsDialogVisible = ref(false)
const top100DialogVisible = ref(false)

// 任务管理
const currentTaskId = ref('')
const statusInterval = ref(null)

// 示例分子
const exampleMolecules = [
  { name: '乙醇', smiles: 'CCO' },
  { name: '苯环', smiles: 'c1ccccc1' },
  { name: '甲烷', smiles: 'C' },
  { name: '简单催化剂', smiles: 'CCCC(C)P(c1ccccc1)c1ccccc1' }
]

// 组件挂载时的初始化
onMounted(async () => {
  try {
    console.log('组件挂载，开始初始化...')
    await loadConfig()
    await testConnection()
    
    // 等待DOM完全渲染
    await nextTick()
    console.log('DOM渲染完成，等待JSME库加载...')
    
    // 检查JSME是否已经加载
    if (typeof JSApplet !== 'undefined' && typeof JSApplet.JSME === 'function') {
      console.log('JSME库已加载，直接初始化')
      initJSME()
    } else {
      console.log('JSME库未加载，等待jsmeReady事件...')
      // 监听JSME就绪事件
      window.addEventListener('jsmeReady', () => {
        console.log('收到JSME就绪事件，开始初始化')
        initJSME()
      })
      
      // 设置超时检查，防止事件丢失
      setTimeout(() => {
        if (!jsmeLoaded.value && typeof JSApplet !== 'undefined' && typeof JSApplet.JSME === 'function') {
          console.log('超时检查：JSME库已可用，开始初始化')
          initJSME()
        }
      }, 3000)
    }
  } catch (error) {
    console.error('初始化失败:', error)
    ElMessage.error('服务连接失败，请检查后端服务状态')
  }
})

// 组件卸载时清理
onBeforeUnmount(() => {
  if (statusInterval.value) {
    clearInterval(statusInterval.value)
  }
  
  // 清理JSME事件监听器
  window.removeEventListener('jsmeReady', initJSME)
})

// 方法定义
const getConfigLabel = (key) => {
  const labels = {
    seed: 'seed',
    lr: 'lr',
    sigma: 'sigma',
    num_envs: 'num_envs',
    total_smiles: 'total_smiles'
  }
  return labels[key] || key
}

const loadConfig = async () => {
  try {
    const response = await getConfig()
    if (response.data) {
      Object.assign(config, response.data)
      Object.assign(editConfig, response.data)
    }
  } catch (error) {
    console.error('加载配置失败:', error)
    ElMessage.warning('使用默认配置')
  }
}

const saveCurrentConfig = async () => {
  try {
    Object.assign(config, editConfig)
    await saveConfig(config)
    ElMessage.success('配置保存成功')
  } catch (error) {
    console.error('保存配置失败:', error)
    ElMessage.error('保存配置失败: ' + error.message)
  }
}

const startMoleculeGeneration = async () => {
  try {
    generating.value = true
    generationProgress.value = 0
    generationStatus.value = ''
    
    // 重置状态信息
    currentStatus.value = {
      stage: 'initialization',
      message: '正在启动分子生成任务...',
      current: 0,
      total: editConfig.total_smiles
    }
    
    // 使用用户编辑的配置参数
    const response = await startGeneration(editConfig)
    currentTaskId.value = response.data.taskId
    
    ElMessage.success('分子生成任务已启动')
    
    // 开始状态轮询
    startStatusPolling()
  } catch (error) {
    generating.value = false
    console.error('启动生成任务失败:', error)
    ElMessage.error('启动生成任务失败: ' + error.message)
  }
}

const startStatusPolling = () => {
  statusInterval.value = setInterval(async () => {
    try {
      const response = await getTaskStatus(currentTaskId.value)
      const status = response.data
      
      console.log('收到任务状态更新:', status)
      
      // 更新详细状态信息
      currentStatus.value = {
        stage: status.stage || '',
        message: status.message || '',
        current: status.current || 0,
        total: status.total || 0
      }
      
      if (status.status === 'running') {
        // 确保进度值是数字类型
        const progress = parseFloat(status.progress) || 0
        generationProgress.value = Math.min(progress, 100) // 确保不超过100%
        generationStatus.value = ''
        
        console.log('更新进度:', progress, '%')
      } else if (status.status === 'completed') {
        generating.value = false
        generationProgress.value = 100
        generationStatus.value = 'success'
        hasResults.value = true
        clearInterval(statusInterval.value)
        ElMessage.success('分子生成任务完成')
      } else if (status.status === 'failed') {
        generating.value = false
        generationStatus.value = 'exception'
        clearInterval(statusInterval.value)
        ElMessage.error('分子生成任务失败: ' + status.message)
      } else if (status.status === 'not_found') {
        generating.value = false
        generationStatus.value = 'exception'
        clearInterval(statusInterval.value)
        ElMessage.error('任务不存在: ' + status.message)
        console.error('任务状态查询失败，taskId:', currentTaskId.value)
      }
    } catch (error) {
      console.error('获取任务状态失败:', error)
    }
  }, 2000)
}

const showGenerationResults = async () => {
  try {
    const response = await getLatestResults()
    
    // 创建下载链接
    const blob = new Blob([response.data], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'compounds.csv'
    document.body.appendChild(a)
    a.click()
    window.URL.revokeObjectURL(url)
    document.body.removeChild(a)
    
    ElMessage.success('最新结果文件下载成功')
  } catch (error) {
    console.error('下载结果文件失败:', error)
    
    // 处理不同的错误情况
    if (error.response && error.response.status === 404) {
      // 文件不存在的情况
      ElMessage.warning(error.response.data?.message || '暂无生成结果，请先执行分子生成任务')
    } else {
      // 其他错误
      ElMessage.error('下载结果文件失败: ' + (error.response?.data?.message || error.message))
    }
  }
}

// 在 ReinforceGeneration.vue 的 <script setup> 中

const performAnalysis = async () => {
  try {
    analyzing.value = true;
    analysisProgress.value = 0;
    analysisStatus.value = '';
    
    const params = {
      fp1c8: c8SelectivityFp.value,
      gnn1c8: c8SelectivityGnn.value,
      sod: solidContent.value,
      act: activity.value,
      sa: synthesisCoeff.value,
      sim: similarity.value
    };
    
    // 1. 启动分析任务 (这会返回taskId)
    const response = await analyzeResults(params);
    
    if (response.data && response.data.taskId) {
      const analysisTaskId = response.data.taskId;
      currentTaskId.value = analysisTaskId; // 保存任务ID，以便其他按钮使用
      console.log('分析任务已启动，任务ID:', analysisTaskId);
      
      if (statusInterval.value) {
        clearInterval(statusInterval.value);
      }
      
      // 2. 使用正确的 getTaskStatus 进行轮询
      statusInterval.value = setInterval(async () => {
        try {
          const statusResponse = await getTaskStatus(analysisTaskId); // 正确的轮询函数
          
          if (statusResponse.data) {
            const status = statusResponse.data;
            analysisProgress.value = status.progress || 0;
            
            // 3. 只处理状态，不关心 scoresData
            if (status.status === 'completed') {
              clearInterval(statusInterval.value);
              statusInterval.value = null;
              analyzing.value = false;
              analysisProgress.value = 100;
              analysisStatus.value = 'success';
              hasAnalysisResults.value = true;
              ElMessage.success('性能预测完成！请点击"预测结果"或"Top100"查看。');
            } else if (status.status === 'failed') {
              clearInterval(statusInterval.value);
              statusInterval.value = null;
              analyzing.value = false;
              analysisStatus.value = 'exception';
              ElMessage.error('性能预测失败: ' + (status.message || '未知错误'));
            }
          }
        } catch (error) {
          clearInterval(statusInterval.value);
          analyzing.value = false;
          analysisStatus.value = 'exception';
          console.error('获取分析任务状态失败:', error);
          ElMessage.error('获取分析任务状态失败');
        }
      }, 2000);
      
    } else {
      analyzing.value = false;
      ElMessage.error('启动分析任务失败: 未返回任务ID');
    }
  } catch (error) {
    analyzing.value = false;
    console.error('性能预测失败:', error);
    ElMessage.error('性能预测失败: ' + error.message);
  }
};

const showAnalysisResults = () => {
  // 下载预测结果文件
  downloadResultsFile()
}

const downloadResultsFile = async () => {
  try {
    const response = await downloadResults()
    
    if (response.data) {
      const blob = new Blob([response.data], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'fscores.csv'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      ElMessage.success('文件下载成功')
    } else {
      ElMessage.error('文件不存在或下载失败')
    }
  } catch (error) {
    console.error('下载失败:', error)
    ElMessage.error('下载失败: ' + error.message)
  }
}

const showTop100 = async () => {
  try {
    console.log('🔍 开始加载Top100数据...');
    
    // 使用现有的API服务获取Top100数据
    const response = await getTop100Results();
    console.log('📡 API响应:', response);
    
    if (response.data) {
      console.log('📊 后端返回数据:', response.data);
      
      // 检查是否有top100Data字段
      let top100Data = [];
      if (response.data.top100Data) {
        top100Data = response.data.top100Data;
      } else if (response.data.data) {
        top100Data = response.data.data;
      } else if (Array.isArray(response.data)) {
        top100Data = response.data;
      }
      
      console.log('✅ 成功获取数据，数量:', top100Data.length);
      
      if (top100Data && top100Data.length > 0) {
        // 检查每个分子的SVG数据
        top100Data.forEach((item, index) => {
          console.log(`🔍 第${index}个分子:`, {
            id: item.id,
            smiles: item.smiles ? item.smiles.substring(0, 20) + '...' : '无SMILES',
            hasSvg: !!item.svg,
            svgLength: item.svg ? item.svg.length : 0
          });
          
          if (item.svg) {
            console.log(`   📐 SVG内容长度:`, item.svg.length);
          }
        });
        
        top100Results.value = top100Data;
        top100DialogVisible.value = true;
        
        // 统计有SVG的分子数量
        const withSvg = top100Data.filter(item => item.svg).length;
        console.log(`📈 有SVG的分子: ${withSvg}/${top100Data.length}`);
        
      } else {
        console.warn('⚠️ 数据为空');
        ElMessage.warning('暂无Top100数据');
      }
    } else {
      console.error('❌ API响应数据为空');
      ElMessage.error('无法加载Top100数据');
    }
  } catch (error) {
    console.error('❌ 加载Top100数据失败:', error);
    console.error('❌ 错误详情:', error.message);
    ElMessage.error('加载Top100数据失败: ' + error.message);
  }
}

const predictCurrentMolecule = async () => {
  // 从JSME编辑器获取当前分子的SMILES
  updateCurrentSmiles()
  
  if (!currentMoleculeSmiles.value.trim()) {
    ElMessage.warning('请先绘制分子结构')
    return
  }
  
  try {
    predicting.value = true
    const response = await predictSingle(currentMoleculeSmiles.value)
    
    // 检查响应是否成功
    if (response.data.success) {
      predictionResult.value = response.data.result
      ElMessage.success('预测完成')
    } else {
      ElMessage.error('预测失败: ' + (response.data.message || '未知错误'))
    }
  } catch (error) {
    console.error('预测失败:', error)
    ElMessage.error('预测失败: ' + error.message)
  } finally {
    predicting.value = false
  }
}

const displayMolecule = (smiles) => {
  if (jsmeApplet.value && smiles) {
    try {
      // 尝试不同的方法加载分子
      if (jsmeApplet.value.readMolecule) {
        jsmeApplet.value.readMolecule(smiles)
      } else if (jsmeApplet.value.setMolfile) {
        jsmeApplet.value.setMolfile(smiles)
      } else if (jsmeApplet.value.setSmiles) {
        jsmeApplet.value.setSmiles(smiles)
      }
      
      currentMoleculeSmiles.value = smiles
      ElMessage.success('分子已加载到编辑器')
    } catch (error) {
      console.error('加载分子失败:', error)
      ElMessage.error('加载分子失败: ' + error.message)
    }
  }
}

const loadExampleMolecule = () => {
  // 随机选择一个示例分子
  const randomExample = exampleMolecules[Math.floor(Math.random() * exampleMolecules.length)]
  displayMolecule(randomExample.smiles)
  ElMessage.info(`加载示例分子: ${randomExample.name}`)
}

// JSME初始化方法
const initJSME = () => {
  console.log('开始初始化JSME编辑器...')
  
  // 检查JSME是否可用
  if (typeof JSApplet === 'undefined' || typeof JSApplet.JSME !== 'function') {
    console.error('JSME库未正确加载')
    jsmeError.value = 'JSME库未正确加载，请刷新页面重试'
    return
  }
  
  try {
    // 等待一小段时间确保DOM元素已经渲染
    setTimeout(() => {
      const container = document.getElementById('jsme_container')
      if (!container) {
        console.error('JSME容器元素未找到')
        jsmeError.value = 'JSME容器元素未找到'
        return
      }
      
      // 创建JSME实例 - 使用正确的API
      const options = {
        "options": "newlook,hydrogens"
      }
      
      jsmeApplet.value = new JSApplet.JSME('jsme_container', '560px', '320px', options)
      
      if (jsmeApplet.value) {
        jsmeLoaded.value = true
        console.log('JSME编辑器初始化成功')
        ElMessage.success('分子编辑器已就绪')
        
        // 设置分子结构变化回调
        setupJSMECallbacks()
      } else {
        jsmeError.value = '创建JSME实例失败'
      }
    }, 500)
  } catch (error) {
    console.error('JSME初始化失败:', error)
    jsmeError.value = 'JSME初始化失败: ' + error.message
  }
}

// 设置JSME回调
const setupJSMECallbacks = () => {
  if (jsmeApplet.value && jsmeApplet.value.setCallBack) {
    // 监听分子结构变化
    jsmeApplet.value.setCallBack("AfterStructureModified", (jsmeEvent) => {
      console.log('分子结构已变化')
      updateCurrentSmiles()
    })
  } else if (jsmeApplet.value && jsmeApplet.value.setNotifyStructuralChangeJSFunction) {
    // 使用替代的回调方法
    jsmeApplet.value.setNotifyStructuralChangeJSFunction(() => {
      console.log('分子结构已变化')
      updateCurrentSmiles()
    })
  }
}

// 更新当前SMILES
const updateCurrentSmiles = () => {
  if (jsmeApplet.value) {
    try {
      let smiles = ''
      // 尝试不同的方法获取SMILES
      if (jsmeApplet.value.smiles) {
        smiles = jsmeApplet.value.smiles()
      } else if (jsmeApplet.value.getSmiles) {
        smiles = jsmeApplet.value.getSmiles()
      } else if (jsmeApplet.value.getMolecularFormula) {
        // 如果没有SMILES方法，尝试获取分子式
        smiles = jsmeApplet.value.getMolecularFormula()
      }
      
      currentMoleculeSmiles.value = smiles || ''
      console.log('当前SMILES:', smiles)
    } catch (error) {
      console.error('获取SMILES失败:', error)
    }
  }
}

// 清空编辑器
const clearEditor = () => {
  if (jsmeApplet.value) {
    try {
      // 尝试不同的方法清空编辑器
      if (jsmeApplet.value.clear) {
        jsmeApplet.value.clear()
      } else if (jsmeApplet.value.reset) {
        jsmeApplet.value.reset()
      } else if (jsmeApplet.value.setMolfile) {
        jsmeApplet.value.setMolfile('')
      }
      
      currentMoleculeSmiles.value = ''
      ElMessage.info('编辑器已清空')
    } catch (error) {
      console.error('清空编辑器失败:', error)
      ElMessage.error('清空编辑器失败: ' + error.message)
    }
  }
}

const handleCloseResults = () => {
  resultsDialogVisible.value = false
}

const handleCloseTop100 = () => {
  top100DialogVisible.value = false
}

// 状态栏相关方法
const getStatusStage = () => {
  if (!generating.value) return '等待开始'
  
  const stageMap = {
    'initialization': '初始化阶段',
    'running': '配体生成中',
    'training': '训练阶段',
    'completed': '完成'
  }
  
  return stageMap[currentStatus.value.stage] || currentStatus.value.stage || '配体生成中'
}

const getStatusMessage = () => {
  if (!generating.value) return '点击"配体生成"按钮开始任务'
  return currentStatus.value.message || '正在处理...'
}

const getProgressDetails = () => {
  if (!generating.value) return '等待开始生成'
  
  const { current, total } = currentStatus.value
  if (current && total) {
    return `已生成 ${current}/${total} 个分子`
  }
  
  return generating.value ? '正在生成分子结构，请稍候...' : '等待开始生成'
}
</script>

<style scoped>
.reinforce-generation {
  padding: 20px;
}

.molecule-display {
  min-height: 400px;
}

.jsme-editor-container {
  position: relative;
  overflow: hidden;
  transition: all 0.3s ease;
  background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
  border: 1px solid #e5e7eb;
}

.jsme-editor-container:hover {
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.12);
  transform: translateY(-1px);
}

.molecule-header {
  position: relative;
  overflow: hidden;
}

.molecule-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(99, 102, 241, 0.05) 100%);
  z-index: 0;
}

.molecule-header > * {
  position: relative;
  z-index: 1;
}

#jsme_container {
  border-radius: 0 0 8px 8px;
  overflow: hidden;
}

/* JSME编辑器内部样式调整 */
#jsme_container div {
  border-radius: 0 !important;
}

.config-panel .el-card__header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-bottom: none;
}

.config-item {
  font-size: 14px;
  margin-bottom: 8px;
}

.config-label {
  font-weight: 500;
}

.config-value {
  font-family: 'Courier New', monospace;
  background: rgba(255, 255, 255, 0.2);
  padding: 2px 8px;
  border-radius: 4px;
}

.action-buttons .el-button,
.analysis-buttons .el-button {
  height: 48px;
  font-size: 16px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.action-buttons .el-button:hover,
.analysis-buttons .el-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.molecule-card {
  transition: transform 0.2s;
}

.molecule-card:hover {
  transform: translateY(-2px);
}

.top100-grid {
  max-height: 70vh;
  overflow-y: auto;
}

/* 自定义Element Plus组件样式 */
:deep(.el-form-item__label) {
  color: rgb(60, 18, 196) !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1) !important;
}

:deep(.el-input-number .el-input__inner) {
  color: #000000;
}

/* 美化SMILES输入区域 */
:deep(.molecule-display .el-card__body) {
  padding: 24px;
}

/* 优化按钮组间距 */
.flex.flex-wrap.gap-2 .el-button {
  margin: 0;
}

/* 改善响应式设计 */
@media (max-width: 768px) {
  .example-molecules .flex.flex-wrap {
    justify-content: center;
  }
  
  .example-molecules .el-button {
    min-width: 70px;
  }
}

/* 紧凑配置表单样式 */
.compact-form :deep(.el-form-item) {
  margin-bottom: 8px !important;
}

.compact-form :deep(.el-form-item:last-child) {
  margin-bottom: 0 !important;
}

.compact-form :deep(.el-form-item__label) {
  line-height: 24px !important;
  margin-bottom: 2px !important;
}

.compact-form :deep(.el-input-number) {
  line-height: 24px !important;
}

/* 居中表单样式 */
.centered-form :deep(.el-form-item__label) {
  justify-content: center !important;
  text-align: center !important;
}

.centered-form :deep(.el-form-item__content) {
  justify-content: center !important;
}

/* 专业按钮样式 */
.professional-btn {
  background: linear-gradient(135deg, #4A5568 0%, #2D3748 100%);
  border: 1px solid #4A5568;
  color: white;
  font-weight: 500;
  font-size: 14px;
  padding: 8px 20px;
  border-radius: 6px;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  min-width: 90px;
  height: 36px;
  margin: 0 4px;
}

.professional-btn:hover {
  background: linear-gradient(135deg, #2D3748 0%, #1A202C 100%);
  border-color: #2D3748;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

.professional-btn:active {
  background: linear-gradient(135deg, #1A202C 0%, #0F1419 100%);
  transform: translateY(0);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.professional-btn:disabled {
  background: #0a0d10;
  border-color: #CBD5E0;
  color: #A0AEC0;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.professional-btn.accent {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-color: #667eea;
}

.professional-btn.accent:hover {
  background: linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%);
  border-color: #5a6fd8;
}

.professional-btn.accent:disabled {
  background: #E2E8F0;
  border-color: #CBD5E0;
  color: #A0AEC0;
}
</style>
