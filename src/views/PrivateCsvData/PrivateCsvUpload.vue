<template>
  <div class="csv-upload-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item>自有文献库</el-breadcrumb-item>
        <el-breadcrumb-item>私人CSV数据上传</el-breadcrumb-item>
      </el-breadcrumb>
      <h1>私人CSV/Excel数据管理</h1>
    </div>

    <!-- CSV/Excel文件上传区域 -->
    <el-card class="upload-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span class="card-title">CSV/Excel文件上传</span>
          <el-button 
            type="primary" 
            :icon="Refresh" 
            @click="refreshHistory"
            :loading="refreshLoading"
            size="small"
          >
            刷新列表
          </el-button>
        </div>
      </template>
      
      <div class="upload-section">
        <div class="upload-form">
          <!-- 文件选择 -->
          <div class="form-item">
            <label class="form-label">选择CSV/Excel文件</label>
            <el-upload
              ref="uploadRef"
              :auto-upload="false"
              :show-file-list="true"
              :limit="1"
              accept=".csv,.xls,.xlsx"
              :on-change="handleFileChange"
              :on-remove="handleFileRemove"
              :on-exceed="handleExceed"
              drag
              class="upload-dragger"
            >
              <el-icon class="el-icon--upload">
                <upload-filled />
              </el-icon>
              <div class="el-upload__text">
                拖拽CSV/Excel文件到此处，或 <em>点击上传</em>
              </div>
              <template #tip>
                <div class="el-upload__tip">
                  支持 .csv、.xls、.xlsx 文件，且不超过 50MB
                </div>
              </template>
            </el-upload>
          </div>

          <!-- CSV类型选择 -->
          <div class="form-item">
            <label class="form-label">数据类型</label>
            <el-select 
              v-model="selectedCsvType" 
              placeholder="请选择数据类型"
              class="csv-type-select"
              :disabled="!selectedFile"
            >
              <el-option
                v-for="type in csvTypeOptions"
                :key="type.value"
                :label="type.label"
                :value="type.value"
              />
            </el-select>
          </div>

          <!-- 上传按钮 -->
          <div class="form-item">
            <el-button
              type="primary"
              size="large"
              :icon="Upload"
              @click="handleUpload"
              :loading="uploadLoading"
              :disabled="!canUpload"
              class="upload-btn"
            >
              {{ uploadLoading ? '正在上传...' : '开始上传' }}
            </el-button>
          </div>
        </div>

        <!-- 上传进度 -->
        <div v-if="uploadProgress.show" class="upload-progress">
          <el-alert
            :title="uploadProgress.message"
            :type="uploadProgress.type"
            :show-icon="true"
            :closable="false"
          />
        </div>
      </div>
    </el-card>

    <!-- CSV上传历史列表 -->
    <el-card class="history-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span class="card-title">上传历史 ({{ historyList.length }})</span>
          <div class="header-actions">
            <el-input
              v-model="searchText"
              placeholder="搜索文件名..."
              :prefix-icon="Search"
              @input="handleSearch"
              style="width: 200px; margin-right: 10px;"
              clearable
            />
            <el-select
              v-model="filterStatus"
              placeholder="筛选状态"
              @change="handleFilter"
              style="width: 120px;"
              clearable
            >
              <el-option label="全部" value="" />
              <el-option label="处理中" value="处理中" />
              <el-option label="成功" value="成功" />
              <el-option label="失败" value="失败" />
            </el-select>
          </div>
        </div>
      </template>

      <div class="table-container">
        <el-table
          v-loading="tableLoading"
          :data="paginatedData"
          stripe
          style="width: 100%"
          :empty-text="getEmptyText()"
        >
          <el-table-column 
            prop="originalCsvName" 
            label="文件名" 
            min-width="200"
            show-overflow-tooltip
          >
            <template #default="{ row }">
              <div class="filename-cell">
                <el-icon class="file-icon"><Document /></el-icon>
                <span>{{ row.originalCsvName }}</span>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column 
            prop="csvType" 
            label="CSV类型" 
            width="150"
            align="center"
          >
            <template #default="{ row }">
              <el-tag :type="getCsvTypeTagType(row.csvType)">
                {{ getCsvTypeLabel(row.csvType) }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column 
            prop="uploadTimestamp" 
            label="上传时间" 
            width="180"
            align="center"
          >
            <template #default="{ row }">
              {{ formatDate(row.uploadTimestamp) }}
            </template>
          </el-table-column>
          
          <el-table-column 
            prop="status" 
            label="处理状态" 
            width="120"
            align="center"
          >
            <template #default="{ row }">
              <el-tag :type="getStatusTagType(row.status)">
                {{ getStatusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column 
            label="操作" 
            width="200"
            align="center"
            fixed="right"
          >
            <template #default="{ row }">
              <div class="action-buttons">
                <el-button
                  type="primary"
                  size="small"
                  :icon="View"
                  @click="viewCsvDetail(row)"
                  :disabled="!canView(row)"
                  title="查看数据"
                >
                  查看
                </el-button>
                <el-button
                  type="success"
                  size="small"
                  :icon="Download"
                  @click="downloadCsv(row)"
                  :disabled="!canDownload(row)"
                  :loading="row.downloadLoading"
                  title="下载原文"
                >
                  下载
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>

        <!-- 分页 -->
        <div class="pagination-container" v-if="filteredHistoryList.length > 0">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :page-sizes="[10, 20, 50, 100]"
            :total="filteredHistoryList.length"
            :small="false"
            :disabled="tableLoading"
            :background="true"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
          />
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Upload, 
  UploadFilled, 
  Document, 
  View, 
  Download, 
  Search, 
  Refresh 
} from '@element-plus/icons-vue'
import { 
  uploadCsv, 
  getCsvHistory, 
  downloadCsv as downloadCsvApi,
  getCsvFilename 
} from '../../api/privateCsv'

const router = useRouter()

// 响应式数据
const uploadRef = ref()
const selectedFile = ref(null)
const selectedCsvType = ref('')
const uploadLoading = ref(false)
const tableLoading = ref(false)
const refreshLoading = ref(false)
const historyList = ref([])
const allHistoryList = ref([]) // 新增：存储所有历史记录
const searchText = ref('')
const filterStatus = ref('')
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0) // 新增：总记录数

// 上传进度状态
const uploadProgress = reactive({
  show: false,
  message: '',
  type: 'info'
})

// CSV类型选项
const csvTypeOptions = [
  { value: 'Ethylene', label: '乙烯 (Ethylene)' },
  { value: 'Copolymers', label: '共聚物 (Copolymers)' },
  { value: 'CyclicOlefinPolymer', label: '环烯烃聚合物 (COP)' },
  { value: 'PolyolefinElastomer', label: '聚烯烃弹性体 (POE)' }
]

// 计算属性
const canUpload = computed(() => {
  return selectedFile.value && selectedCsvType.value && !uploadLoading.value
})

const filteredHistoryList = computed(() => {
  let filtered = allHistoryList.value

  // 文件名搜索
  if (searchText.value) {
    filtered = filtered.filter(item => 
      item.originalCsvName.toLowerCase().includes(searchText.value.toLowerCase())
    )
  }

  // 状态筛选
  if (filterStatus.value) {
    filtered = filtered.filter(item => 
      getStatusText(item.status).includes(filterStatus.value)
    )
  }

  return filtered
})

// 分页数据
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredHistoryList.value.slice(start, end)
})

// 组件挂载时加载数据
onMounted(async () => {
  await loadHistory()
})

// 加载上传历史
const loadHistory = async () => {
  try {
    tableLoading.value = true
    const response = await getCsvHistory()
    
    if (response.data && Array.isArray(response.data)) {
      // 按上传时间升序排序（最新的在后面）
      allHistoryList.value = response.data
        .map(item => ({
          ...item,
          downloadLoading: false
        }))
        .sort((a, b) => new Date(a.uploadTimestamp) - new Date(b.uploadTimestamp))
      
      total.value = allHistoryList.value.length
      console.log('CSV历史加载成功:', allHistoryList.value.length, '条记录')
      ElMessage.success(`成功加载 ${allHistoryList.value.length} 条记录`)
    } else {
      console.warn('意外的响应格式:', response.data)
      allHistoryList.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('加载CSV历史失败:', error)
    ElMessage.error('加载上传历史失败: ' + (error.message || error))
    allHistoryList.value = []
    total.value = 0
  } finally {
    tableLoading.value = false
  }
}

// 刷新历史列表
const refreshHistory = async () => {
  refreshLoading.value = true
  await loadHistory()
  refreshLoading.value = false
  ElMessage.success('列表已刷新')
}

// 文件选择处理
const handleFileChange = (file) => {
  console.log('文件选择:', file)
  selectedFile.value = file
  
  // 验证文件类型
  const fileName = file.name.toLowerCase()
  const validExtensions = ['.csv', '.xls', '.xlsx']
  const isValidType = validExtensions.some(ext => fileName.endsWith(ext))
  
  if (!isValidType) {
    ElMessage.error('请选择CSV或Excel文件（.csv、.xls、.xlsx）')
    selectedFile.value = null
    uploadRef.value.clearFiles()
    return
  }
  
  // 验证文件大小 (50MB)
  if (file.size > 50 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过50MB')
    selectedFile.value = null
    uploadRef.value.clearFiles()
    return
  }

  uploadProgress.show = false
}

// 文件移除处理
const handleFileRemove = () => {
  selectedFile.value = null
  selectedCsvType.value = ''
  uploadProgress.show = false
}

// 文件数量超限处理
const handleExceed = () => {
  ElMessage.warning('只能上传一个文件')
}

// 处理上传
const handleUpload = async () => {
  if (!canUpload.value) {
    ElMessage.warning('请选择文件和数据类型')
    return
  }

  try {
    uploadLoading.value = true
    uploadProgress.show = true
    uploadProgress.message = '正在上传文件...'
    uploadProgress.type = 'info'

    const response = await uploadCsv(selectedFile.value.raw, selectedCsvType.value)
    
    console.log('上传响应:', response.data)
    
    uploadProgress.message = '文件上传成功，后台正在处理中...'
    uploadProgress.type = 'success'
    
    ElMessage.success(response.data.message || '文件上传成功')
    
    // 清空表单
    uploadRef.value.clearFiles()
    selectedFile.value = null
    selectedCsvType.value = ''
    
    // 刷新列表
    setTimeout(async () => {
      await loadHistory()
      uploadProgress.show = false
    }, 2000)
    
  } catch (error) {
    console.error('上传失败:', error)
    uploadProgress.message = '文件上传失败: ' + (error.response?.data?.message || error.message)
    uploadProgress.type = 'error'
    ElMessage.error('上传失败: ' + (error.response?.data?.message || error.message))
  } finally {
    uploadLoading.value = false
  }
}

// 查看CSV详情
const viewCsvDetail = (row) => {
  console.log('查看CSV详情:', row)
  router.push(`/private/csv/${row.privateCsvId}`)
}

// 下载CSV文件
const downloadCsv = async (row) => {
  try {
    row.downloadLoading = true
    
    // 获取文件名
    const filenameResponse = await getCsvFilename(row.privateCsvId)
    const filename = filenameResponse.data.filename || `csv_${row.privateCsvId}.csv`
    
    // 下载文件
    const response = await downloadCsvApi(row.privateCsvId)
    
    // 创建下载链接
    const blob = new Blob([response.data], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    
    ElMessage.success('文件下载成功')
  } catch (error) {
    console.error('下载失败:', error)
    ElMessage.error('下载失败: ' + (error.response?.data?.error || error.message))
  } finally {
    row.downloadLoading = false
  }
}

// 搜索处理
const handleSearch = () => {
  currentPage.value = 1
}

// 筛选处理
const handleFilter = () => {
  currentPage.value = 1
}

// 分页处理
const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
}

const handleCurrentChange = (val) => {
  currentPage.value = val
}

// 工具函数
const formatDate = (timestamp) => {
  if (!timestamp) return '-'
  return new Date(timestamp).toLocaleString('zh-CN')
}

const getCsvTypeLabel = (csvType) => {
  const option = csvTypeOptions.find(opt => opt.value === csvType)
  return option ? option.label : csvType
}

const getCsvTypeTagType = (csvType) => {
  const typeMap = {
    'Ethylene': 'primary',
    'Copolymers': 'success',
    'CyclicOlefinPolymer': 'warning',
    'PolyolefinElastomer': 'info'
  }
  return typeMap[csvType] || 'default'
}

const getStatusText = (status) => {
  if (!status) return '未知'
  if (status.includes('成功') || status.includes('Success')) return '成功'
  if (status.includes('失败') || status.includes('Failed')) return '失败'
  if (status.includes('处理中') || status.includes('Progress')) return '处理中'
  if (status.includes('排队') || status.includes('Queued')) return '排队中'
  return status
}

const getStatusTagType = (status) => {
  const statusText = getStatusText(status)
  const typeMap = {
    '成功': 'success',
    '失败': 'danger',
    '处理中': 'warning',
    '排队中': 'info'
  }
  return typeMap[statusText] || 'default'
}

const canView = (row) => {
  const statusText = getStatusText(row.status)
  return statusText === '成功'
}

const canDownload = (row) => {
  return true // 所有文件都可以下载原文
}

const getEmptyText = () => {
  if (searchText.value || filterStatus.value) {
    return '没有找到匹配的记录'
  }
  return '暂无上传记录，请先上传CSV或Excel文件'
}
</script>

<style scoped>
.csv-upload-container {
  padding: 20px;
  background-color: #f5f5f5;
  min-height: calc(100vh - 60px);
}

.page-header {
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 10px 0;
  color: #333;
  font-size: 24px;
  font-weight: 600;
}

.upload-card, .history-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.upload-section {
  padding: 20px 0;
}

.upload-form {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: flex-end;
}

.form-item {
  flex: 1;
  min-width: 200px;
}

.form-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #666;
}

.upload-dragger {
  width: 100%;
}

.csv-type-select {
  width: 100%;
}

.upload-btn {
  height: 40px;
  min-width: 120px;
}

.upload-progress {
  margin-top: 20px;
}

.header-actions {
  display: flex;
  align-items: center;
}

.table-container {
  min-height: 300px;
}

.filename-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.file-icon {
  color: #409eff;
  font-size: 16px;
}

.action-buttons {
  display: flex;
  gap: 8px;
  justify-content: center;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  padding: 20px 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .upload-form {
    flex-direction: column;
  }
  
  .form-item {
    width: 100%;
  }
  
  .header-actions {
    flex-direction: column;
    gap: 10px;
    align-items: stretch;
  }
  
  .action-buttons {
    flex-direction: column;
    gap: 4px;
  }
}
</style> 