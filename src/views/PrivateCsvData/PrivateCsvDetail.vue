<template>
  <div class="csv-detail-container">
    <!-- 顶部导航栏 -->
    <div class="detail-header">
      <el-button 
        type="primary" 
        :icon="ArrowLeft" 
        @click="goBack"
        class="back-button"
      >
        返回列表
      </el-button>
      
      <!-- CSV文件基本信息 -->
      <div class="csv-info" v-if="csvDetail">
        <span class="info-item">
          <strong>CSV ID:</strong> {{ csvDetail.privateCsvId }}
        </span>
        <span class="info-item">
          <strong>文件名:</strong> {{ csvDetail.filename }}
        </span>
        <span class="info-item">
          <strong>CSV类型:</strong> {{ getCsvTypeLabel(csvDetail.csvType) }}
        </span>
        <span class="info-item" v-if="csvDetail.processingStatus">
          <strong>状态:</strong> 
          <el-tag :type="getStatusTagType(csvDetail.processingStatus)">
            {{ getStatusText(csvDetail.processingStatus) }}
          </el-tag>
        </span>
        <span class="info-item" v-if="csvDetail.uploadTimestamp">
          <strong>上传时间:</strong> {{ formatDate(csvDetail.uploadTimestamp) }}
        </span>
      </div>
      
      <!-- 操作按钮 -->
      <div class="header-actions">
        <el-button 
          type="success" 
          :icon="Download" 
          @click="downloadCsv"
          :loading="downloadLoading"
          title="下载原始CSV文件"
        >
          下载原文
        </el-button>
        <el-button 
          type="info" 
          :icon="CopyDocument"
          @click="copyDownloadUrl"
          title="复制下载链接"
          v-if="false"
        >
          复制链接
        </el-button>
      </div>
    </div>

    <!-- 主内容区 - CSV数据表格 -->
    <div class="content-container">
      <el-card class="data-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <div class="card-title-section">
              <h3>CSV数据内容</h3>
              <div class="data-stats" v-if="csvData && csvData.length > 0">
                <el-tag type="info" size="small">
                  {{ csvData.length }} 行数据
                </el-tag>
                <el-tag type="info" size="small" v-if="tableColumns.length > 0">
                  {{ tableColumns.length }} 列
                </el-tag>
              </div>
            </div>
            <div class="card-actions">
              <el-input
                v-model="searchText"
                placeholder="搜索数据..."
                :prefix-icon="Search"
                @input="handleSearch"
                style="width: 250px; margin-right: 10px;"
                clearable
              />
              <el-button 
                :icon="Refresh" 
                @click="loadCsvDetail"
                :loading="loading"
                title="刷新数据"
              >
                刷新
              </el-button>
            </div>
          </div>
        </template>

        <div class="table-container">
          <!-- 数据表格 -->
          <el-table
            v-loading="loading"
            :data="paginatedData"
            stripe
            border
            style="width: 100%"
            :empty-text="getEmptyText()"
            :max-height="tableMaxHeight"
            :header-cell-style="{ backgroundColor: '#f5f7fa', color: '#333' }"
          >
            <el-table-column 
              type="index" 
              label="#" 
              width="60" 
              align="center"
              fixed="left"
            >
              <template #default="{ $index }">
                {{ (currentPage - 1) * pageSize + $index + 1 }}
              </template>
            </el-table-column>
            
            <el-table-column
              v-for="column in tableColumns"
              :key="column"
              :prop="column"
              :label="getColumnDisplayName(column)"
              :min-width="getColumnWidth(column)"
              :align="getColumnAlign(column)"
              show-overflow-tooltip
            >
              <template #header>
                <div class="column-header">
                  <span>{{ getColumnDisplayName(column) }}</span>
                  <span class="column-type" v-if="getColumnType(column)">
                    [{{ getColumnType(column) }}]
                  </span>
                </div>
              </template>
              <template #default="{ row }">
                <div class="cell-content" :class="getCellClass(row[column])">
                  {{ formatCellValue(row[column]) }}
                </div>
              </template>
            </el-table-column>
          </el-table>

          <!-- 分页 -->
          <div class="pagination-container" v-if="filteredData.length > pageSize">
            <el-pagination
              v-model:current-page="currentPage"
              v-model:page-size="pageSize"
              :page-sizes="[20, 50, 100, 200]"
              :total="filteredData.length"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleSizeChange"
              @current-change="handleCurrentChange"
            />
          </div>
        </div>

        <!-- 没有数据时显示 -->
        <div v-if="!loading && (!csvData || csvData.length === 0)" class="no-data">
          <el-empty description="暂无CSV数据">
            <el-button type="primary" @click="loadCsvDetail">重新加载</el-button>
          </el-empty>
        </div>
      </el-card>
    </div>
    
    <!-- 加载状态 -->
    <div v-if="loading && !csvDetail" class="loading-overlay">
      <el-loading text="加载中..." />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElLoading } from 'element-plus'
import { 
  ArrowLeft, 
  Download, 
  CopyDocument, 
  Search, 
  Refresh 
} from '@element-plus/icons-vue'
import { 
  getCsvDetail, 
  downloadCsv as downloadCsvApi, 
  getCsvFilename,
  getCsvDownloadUrl,
  getCsvSchema
} from '../../api/privateCsv'

const router = useRouter()
const route = useRoute()

// 响应式数据
const loading = ref(true)
const downloadLoading = ref(false)
const csvDetail = ref(null)
const csvData = ref([])
const csvSchema = ref(null)
const searchText = ref('')
const currentPage = ref(1)
const pageSize = ref(50)
const tableMaxHeight = ref(600)

// CSV类型选项
const csvTypeOptions = [
  { value: 'Ethylene', label: '乙烯 (Ethylene)' },
  { value: 'Copolymers', label: '共聚物 (Copolymers)' },
  { value: 'CyclicOlefinPolymer', label: '环烯烃聚合物 (COP)' },
  { value: 'PolyolefinElastomer', label: '聚烯烃弹性体 (POE)' }
]

// 获取CSV ID
const csvId = computed(() => route.params.id)

// 组件挂载时获取数据
onMounted(async () => {
  await loadCsvDetail()
  calculateTableHeight()
  window.addEventListener('resize', calculateTableHeight)
})

// 计算表格高度
const calculateTableHeight = () => {
  nextTick(() => {
    const windowHeight = window.innerHeight
    const headerHeight = 120
    const cardHeaderHeight = 80
    const paginationHeight = 80
    const padding = 40
    tableMaxHeight.value = windowHeight - headerHeight - cardHeaderHeight - paginationHeight - padding
  })
}

// 加载CSV详情
const loadCsvDetail = async () => {
  try {
    loading.value = true
    console.log('Loading CSV detail for ID:', csvId.value)
    
    const response = await getCsvDetail(csvId.value)
    csvDetail.value = response.data
    
    console.log('CSV detail loaded:', csvDetail.value)
    
    // 提取CSV数据
    if (csvDetail.value.csvData && typeof csvDetail.value.csvData === 'object') {
      // csvData是一个对象，包含多个CSV文件的数据
      const csvFiles = Object.keys(csvDetail.value.csvData)
      if (csvFiles.length > 0) {
        // 取第一个CSV文件的数据
        csvData.value = csvDetail.value.csvData[csvFiles[0]] || []
      } else {
        csvData.value = []
      }
    } else {
      csvData.value = []
    }
    
    // 加载表结构信息
    if (csvDetail.value.csvType) {
      await loadCsvSchema(csvDetail.value.csvType)
    }
    
    console.log('CSV data extracted:', csvData.value.length, 'rows')
    ElMessage.success('CSV数据加载成功')
  } catch (error) {
    console.error('Load CSV detail error:', error)
    ElMessage.error('加载CSV数据失败: ' + (error.response?.data?.error || error.message))
  } finally {
    loading.value = false
  }
}

// 加载CSV表结构
const loadCsvSchema = async (csvType) => {
  try {
    console.log('Loading CSV schema for:', csvType)
    const response = await getCsvSchema(csvType)
    if (response.data && response.data.schema) {
      csvSchema.value = response.data.schema
      console.log('CSV schema loaded:', csvSchema.value)
    }
  } catch (error) {
    console.warn('Failed to load CSV schema:', error)
  }
}

// 返回列表
const goBack = () => {
  router.push('/private/csv')
}

// 获取表格列名
const tableColumns = computed(() => {
  if (!csvData.value || csvData.value.length === 0) return []
  
  // 如果有schema信息，使用schema中的列
  if (csvSchema.value && csvSchema.value.columns) {
    return csvSchema.value.columns.map(col => col.key)
  }
  
  // 否则从数据中提取列名
  return Object.keys(csvData.value[0] || {})
})

// 获取列的显示名称
const getColumnDisplayName = (columnKey) => {
  if (!csvSchema.value || !csvSchema.value.columns) {
    return columnKey
  }
  
  const column = csvSchema.value.columns.find(col => col.key === columnKey)
  return column ? column.label : columnKey
}

// 获取列的数据类型
const getColumnType = (columnKey) => {
  if (!csvSchema.value || !csvSchema.value.columns) {
    return ''
  }
  
  const column = csvSchema.value.columns.find(col => col.key === columnKey)
  return column ? column.type : ''
}

// 获取列宽
const getColumnWidth = (columnKey) => {
  const type = getColumnType(columnKey)
  if (type === 'number') return 120
  if (columnKey.toLowerCase().includes('doi')) return 200
  if (columnKey.toLowerCase().includes('name') || columnKey.toLowerCase().includes('filename')) return 200
  return 150
}

// 获取列对齐方式
const getColumnAlign = (columnKey) => {
  const type = getColumnType(columnKey)
  return type === 'number' ? 'center' : 'left'
}

// 格式化单元格值
const formatCellValue = (value) => {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  
  // 如果是数字类型，保留合适的小数位
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      return value.toString()
    } else {
      return value.toFixed(3).replace(/\.?0+$/, '')
    }
  }
  
  return String(value)
}

// 获取单元格样式类
const getCellClass = (value) => {
  if (value === null || value === undefined || value === '') {
    return 'empty-cell'
  }
  if (typeof value === 'number') {
    return 'number-cell'
  }
  return 'text-cell'
}

// 搜索过滤
const filteredData = computed(() => {
  if (!searchText.value || !csvData.value) {
    return csvData.value || []
  }
  
  const search = searchText.value.toLowerCase()
  return csvData.value.filter(row => {
    return Object.values(row).some(value => {
      if (value === null || value === undefined) return false
      return String(value).toLowerCase().includes(search)
    })
  })
})

// 分页数据
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredData.value.slice(start, end)
})

// 搜索处理
const handleSearch = () => {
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

// 下载CSV文件
const downloadCsv = async () => {
  try {
    downloadLoading.value = true
    
    // 获取文件名
    const filenameResponse = await getCsvFilename(csvId.value)
    const filename = filenameResponse.data.filename || `csv_${csvId.value}.csv`
    
    // 下载文件
    const response = await downloadCsvApi(csvId.value)
    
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
    console.error('Download error:', error)
    ElMessage.error('下载失败: ' + (error.response?.data?.error || error.message))
  } finally {
    downloadLoading.value = false
  }
}

// 复制下载链接
const copyDownloadUrl = async () => {
  try {
    const response = await getCsvDownloadUrl(csvId.value)
    const downloadUrl = response.data.downloadUrl
    
    if (downloadUrl) {
      // 构建完整的URL
      const fullUrl = window.location.origin + downloadUrl
      await navigator.clipboard.writeText(fullUrl)
      ElMessage.success('下载链接已复制到剪贴板')
    } else {
      ElMessage.error('无法获取下载链接')
    }
  } catch (error) {
    console.error('Copy URL error:', error)
    ElMessage.error('复制链接失败: ' + (error.response?.data?.error || error.message))
  }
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

const getEmptyText = () => {
  if (searchText.value) {
    return '没有找到匹配的数据'
  }
  return '暂无数据'
}

// 清理事件监听器
onMounted(() => {
  return () => {
    window.removeEventListener('resize', calculateTableHeight)
  }
})
</script>

<style scoped>
.csv-detail-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
}

.detail-header {
  background: white;
  padding: 16px 24px;
  border-bottom: 1px solid #e8e8e8;
  display: flex;
  align-items: center;
  gap: 24px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.csv-info {
  flex: 1;
  display: flex;
  gap: 24px;
  align-items: center;
  flex-wrap: wrap;
}

.info-item {
  font-size: 14px;
  color: #666;
  white-space: nowrap;
}

.info-item strong {
  color: #333;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.content-container {
  flex: 1;
  padding: 20px;
  overflow: hidden;
}

.data-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.card-title-section {
  display: flex;
  align-items: center;
  gap: 16px;
}

.card-title-section h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}

.data-stats {
  display: flex;
  gap: 8px;
}

.card-actions {
  display: flex;
  align-items: center;
}

.table-container {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.column-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.column-type {
  font-size: 10px;
  color: #999;
  font-weight: normal;
}

.cell-content {
  padding: 4px 0;
}

.empty-cell {
  color: #ccc;
  font-style: italic;
}

.number-cell {
  font-family: 'Courier New', monospace;
  text-align: right;
}

.text-cell {
  word-break: break-word;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 16px;
  padding: 16px 0;
  border-top: 1px solid #f0f0f0;
}

.no-data {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 300px;
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .csv-info {
    gap: 16px;
  }
  
  .card-header {
    flex-direction: column;
    align-items: stretch;
  }
  
  .card-actions {
    justify-content: center;
  }
}

@media (max-width: 768px) {
  .detail-header {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  
  .csv-info {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  
  .header-actions {
    justify-content: center;
  }
  
  .card-actions {
    flex-direction: column;
    gap: 8px;
  }
}
</style> 