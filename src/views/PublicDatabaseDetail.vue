<template>
  <div class="database-detail-container">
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
      
      <!-- 文档基本信息 -->
      <div class="document-info" v-if="documentDetail">
        <span class="info-item">
          <strong>文档ID:</strong> {{ documentDetail.docId }}
        </span>
        <span class="info-item">
          <strong>文件名:</strong> {{ documentDetail.filename }}
        </span>
        <span class="info-item">
          <strong>PDF类型:</strong> {{ documentDetail.pdfType }}
        </span>
        <span class="info-item" v-if="documentDetail.processingStatus">
          <strong>状态:</strong> {{ documentDetail.processingStatus }}
        </span>
      </div>
      
      <!-- 操作按钮 -->
      <div class="header-actions">
        <el-button 
          type="success" 
          :icon="Download" 
          @click="downloadPdf"
          :loading="downloadLoading"
          :disabled="!canDownload"
          :title="canDownload ? '下载原文PDF' : '该文档无可下载的PDF文件'"
        >
          {{ canDownload ? '下载原文' : '无可下载文件' }}
        </el-button>
        
        <el-button 
          type="primary" 
          :icon="Download" 
          @click="downloadCsvData"
          :loading="csvDownloadLoading"
          :disabled="!canDownloadCsv"
          :title="canDownloadCsv ? '下载CSV表格数据' : '该文档无可下载的表格数据'"
        >
          {{ canDownloadCsv ? '下载表格数据' : '无表格数据' }}
        </el-button>
      </div>
    </div>

    <!-- 主内容区 - 左右分栏 -->
    <div class="content-panels">
      <!-- 左侧面板 - 只读JSON -->
      <div class="left-panel">
        <div class="panel-header">
          <h3>原始JSON数据</h3>
          <el-button 
            size="small" 
            type="primary" 
            :icon="CopyDocument"
            @click="copyJsonToClipboard"
          >
            一键复制
          </el-button>
        </div>
        
        <div class="json-container">
          <pre class="json-display" v-if="documentDetail && documentDetail.jsonData">{{ formatJson(documentDetail.jsonData) }}</pre>
          <div v-else class="no-data">暂无JSON数据</div>
        </div>
      </div>

      <!-- 右侧面板 - 可编辑CSV表格 -->
      <div class="right-panel" v-if="supportsCsvEditing">
        <div class="panel-header">
          <h3>数据表格编辑</h3>
          <el-button 
            type="success" 
            :icon="Check"
            @click="saveAllChanges"
            :loading="saveLoading"
            :disabled="!hasChanges"
          >
            保存所有更改
          </el-button>
        </div>
        
        <div class="tables-container">
          <div 
            v-for="tableName in getTableNames" 
            :key="tableName"
            class="table-section"
          >
            <div class="table-title">
              <h4>{{ tableName }}</h4>
              <span class="row-count">
                {{ (editableCsvData[tableName] || []).length }} 行数据
                <span v-if="tableSchema" class="schema-info">
                  ({{ tableSchema.columns.length }} 列固定结构)
                </span>
              </span>
            </div>
            
            <!-- 可编辑表格 -->
            <div class="editable-table-wrapper">
              <table class="editable-table">
                <thead>
                  <tr>
                    <th v-for="column in getTableColumns(tableName)" :key="column">
                      {{ getColumnDisplayName(column) }}
                      <span class="column-type" v-if="tableSchema">
                        [{{ getColumnType(column) }}]
                      </span>
                    </th>
                    <th class="action-column">操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!editableCsvData[tableName] || editableCsvData[tableName].length === 0">
                    <td :colspan="getTableColumns(tableName).length + 1" class="empty-table-message">
                      暂无数据，点击下方"添加新行"开始编辑
                    </td>
                  </tr>
                  <tr v-for="(row, rowIndex) in (editableCsvData[tableName] || [])" :key="rowIndex">
                    <td 
                      v-for="column in getTableColumns(tableName)" 
                      :key="column"
                      class="editable-cell"
                      @click="startEdit(tableName, rowIndex, column)"
                    >
                      <input 
                        v-if="isEditing(tableName, rowIndex, column)"
                        v-model="row[column]"
                        @blur="stopEdit"
                        @keyup.enter="stopEdit"
                        @input="markAsChanged"
                        class="cell-input"
                        ref="cellInput"
                      />
                      <span v-else class="cell-content">
                        {{ row[column] || '' }}
                      </span>
                    </td>
                    <td class="action-column">
                      <el-button 
                        size="small" 
                        type="danger" 
                        :icon="Delete"
                        @click="deleteRow(tableName, rowIndex)"
                        title="删除行"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
              
              <!-- 添加新行按钮 -->
              <div class="add-row-section">
                <el-button 
                  type="primary" 
                  :icon="Plus"
                  @click="addNewRow(tableName)"
                  class="add-row-btn"
                  :disabled="!tableSchema || !tableSchema.columns"
                >
                  添加新行
                </el-button>
                <span v-if="tableSchema" class="add-row-hint">
                  ✓ 可添加/删除行 ✗ 列结构固定 ({{ tableSchema.columns.length }} 列)
                </span>
              </div>
            </div>
          </div>
          
          <div v-if="!hasEditableTables" class="no-tables">
            <el-empty description="暂无CSV数据表格">
              <el-button type="primary" @click="loadDocumentDetail">重新加载</el-button>
            </el-empty>
          </div>
        </div>
      </div>

      <!-- 右侧面板 - DFT类型或不支持CSV的类型 -->
      <div class="right-panel" v-else>
        <div class="panel-header">
          <h3>{{ documentDetail?.pdfType }} 类型数据</h3>
        </div>
        
        <div class="non-csv-content">
          <el-alert
            title="该类型文档不支持CSV表格编辑"
            :description="getNonCsvMessage()"
            type="info"
            show-icon
            :closable="false"
          />
          
          <div class="info-message">
            <p><strong>{{ documentDetail?.pdfType }}</strong> 类型的文档只包含非结构化的JSON数据，无法进行表格化的CSV编辑。</p>
            <p>您可以在左侧面板中查看和复制完整的JSON数据。</p>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-overlay">
      <el-loading text="加载中..." />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox, ElEmpty } from 'element-plus'
import { 
  ArrowLeft, 
  Download, 
  CopyDocument, 
  Check, 
  Delete, 
  Plus 
} from '@element-plus/icons-vue'
import { getDocumentDetail, updateCsv, downloadPdf as downloadPdfApi, getTableSchema, createEmptyDataStructure } from '../api/publicDatabase'

const router = useRouter()
const route = useRoute()

// 响应式数据
const loading = ref(true)
const saveLoading = ref(false)
const downloadLoading = ref(false)
const csvDownloadLoading = ref(false)
const documentDetail = ref(null)
const editableCsvData = ref({})
const hasChanges = ref(false)
const tableSchema = ref(null) // 表结构信息

// 计算是否可以下载
const canDownload = computed(() => {
  return documentDetail.value && 
         documentDetail.value.pdfPath && 
         documentDetail.value.pdfPath.trim() !== ''
})

// 计算是否可以下载CSV表格数据
const canDownloadCsv = computed(() => {
  // 检查是否支持CSV编辑（排除DFT类型）
  if (!supportsCsvEditing.value) {
    return false
  }
  
  // 检查是否有表结构信息
  if (!tableSchema.value || !tableSchema.value.columns || tableSchema.value.columns.length === 0) {
    return false
  }
  
  // 检查是否有实际数据
  if (!editableCsvData.value || Object.keys(editableCsvData.value).length === 0) {
    return false
  }
  
  // 检查是否至少有一个表格包含数据
  const hasData = Object.values(editableCsvData.value).some(tableData => {
    return Array.isArray(tableData) && tableData.length > 0
  })
  
  return hasData
})

// 编辑状态管理
const editingCell = ref({
  tableName: null,
  rowIndex: null,
  column: null
})

// 获取文档ID
const docId = computed(() => route.params.id)

// 组件挂载时获取数据
onMounted(async () => {
  await loadDocumentDetail()
})

// 加载文档详情
const loadDocumentDetail = async () => {
  try {
    loading.value = true
    const response = await getDocumentDetail(docId.value)
    documentDetail.value = response.data
    
    // 获取表结构信息
    if (documentDetail.value.pdfType) {
      await loadTableSchema(documentDetail.value.pdfType)
    }
    
    // 初始化可编辑的CSV数据
    if (documentDetail.value.csvData && Object.keys(documentDetail.value.csvData).length > 0) {
      editableCsvData.value = JSON.parse(JSON.stringify(documentDetail.value.csvData))
      console.log('Loaded existing CSV data:', editableCsvData.value)
    } else {
      // 如果没有CSV数据，创建空的数据结构供编辑
      console.log('No CSV data found, creating empty structure')
      await createEmptyStructureForEditing()
    }
    
    // 确保表格有基本的数据结构
    if (tableSchema.value && (!editableCsvData.value || Object.keys(editableCsvData.value).length === 0)) {
      await createEmptyStructureForEditing()
    }
    
    ElMessage.success('文档数据加载成功')
  } catch (error) {
    ElMessage.error('加载文档数据失败: ' + (error.message || error))
    console.error('Load document detail error:', error)
  } finally {
    loading.value = false
  }
}

// 加载表结构
const loadTableSchema = async (pdfType) => {
  try {
    console.log('Loading table schema for:', pdfType)
    const response = await getTableSchema(pdfType)
    console.log('Schema response:', response.data)
    
    if (response.data && !response.data.error) {
      tableSchema.value = response.data
      console.log('Table schema loaded:', tableSchema.value)
    } else {
      console.warn('Failed to load table schema:', response.data.error)
      ElMessage.warning(`无法加载表结构: ${response.data.error}`)
    }
  } catch (error) {
    console.warn('Failed to load table schema:', error)
    ElMessage.warning('加载表结构失败，将使用默认结构')
  }
}

// 创建空的数据结构供编辑
const createEmptyStructureForEditing = async () => {
  try {
    console.log('Creating empty structure for editing')
    
    if (!tableSchema.value) {
      console.log('No table schema available')
      return
    }
    
    // 检查是否支持CSV编辑
    if (tableSchema.value.supportsCsv === false) {
      console.log('PDF type does not support CSV editing')
      editableCsvData.value = {}
      return
    }
    
    if (!tableSchema.value.columns || tableSchema.value.columns.length === 0) {
      console.log('No columns defined in schema')
      return
    }
    
    const columns = tableSchema.value.columns
    const defaultCsvName = "default.csv"
    
    // 创建空的数据结构
    const emptyData = {}
    const emptyRows = []
    
    // 创建一行空数据
    const emptyRow = {}
    columns.forEach(column => {
      emptyRow[column.key] = '' // 使用column.key而不是column.name
    })
    emptyRows.push(emptyRow)
    
    emptyData[defaultCsvName] = emptyRows
    editableCsvData.value = emptyData
    
    console.log('Empty structure created:', editableCsvData.value)
    
  } catch (error) {
    console.error('Create empty structure error:', error)
  }
}

// 返回列表
const goBack = () => {
  router.push('/public-parsed/database')
}

// 格式化JSON显示
const formatJson = (jsonData) => {
  try {
    return JSON.stringify(jsonData, null, 2)
  } catch (error) {
    return '无法解析的JSON数据'
  }
}

// 复制JSON到剪贴板
const copyJsonToClipboard = async () => {
  try {
    const jsonText = formatJson(documentDetail.value.jsonData)
    await navigator.clipboard.writeText(jsonText)
    ElMessage.success('JSON数据已复制到剪贴板')
  } catch (error) {
    ElMessage.error('复制失败，请手动复制')
  }
}

// 获取表格列名（基于表结构）
const getTableColumns = (tableName) => {
  if (!tableSchema.value || !tableSchema.value.columns) {
    // 如果没有表结构信息，回退到原来的逻辑
    const tableData = editableCsvData.value[tableName]
    if (!tableData || tableData.length === 0) return []
    return Object.keys(tableData[0])
  }
  
  // 基于表结构返回固定列名（使用key）
  return tableSchema.value.columns.map(col => col.key)
}

// 获取列的显示名称
const getColumnDisplayName = (columnKey) => {
  if (!tableSchema.value || !tableSchema.value.columns) {
    return columnKey
  }
  
  const column = tableSchema.value.columns.find(col => col.key === columnKey)
  return column ? column.label : columnKey
}

// 判断列是否可编辑（所有列都可编辑，因为表结构是固定的）
const isColumnEditable = (columnKey) => {
  return true // 所有数据列都可编辑
}

// 获取列的数据类型
const getColumnType = (columnKey) => {
  if (!tableSchema.value || !tableSchema.value.columns) {
    return 'text'
  }
  
  const column = tableSchema.value.columns.find(col => col.key === columnKey)
  return column ? column.type : 'text'
}

// 判断是否正在编辑某个单元格
const isEditing = (tableName, rowIndex, column) => {
  return editingCell.value.tableName === tableName && 
         editingCell.value.rowIndex === rowIndex && 
         editingCell.value.column === column
}

// 开始编辑单元格
const startEdit = (tableName, rowIndex, column) => {
  editingCell.value = { tableName, rowIndex, column }
  nextTick(() => {
    // 聚焦到输入框
    const inputs = document.querySelectorAll('.cell-input')
    if (inputs.length > 0) {
      inputs[inputs.length - 1].focus()
    }
  })
}

// 停止编辑
const stopEdit = () => {
  editingCell.value = { tableName: null, rowIndex: null, column: null }
}

// 标记为已更改
const markAsChanged = () => {
  hasChanges.value = true
}

// 添加新行
const addNewRow = (tableName) => {
  if (!tableSchema.value || !tableSchema.value.columns) {
    ElMessage.error('无法添加新行：缺少表结构信息')
    return
  }
  
  // 基于表结构创建新行
  const newRow = {}
  tableSchema.value.columns.forEach(column => {
    newRow[column.key] = '' // 使用column.key而不是column.name
  })
  
  if (!editableCsvData.value[tableName]) {
    editableCsvData.value[tableName] = []
  }
  
  editableCsvData.value[tableName].push(newRow)
  markAsChanged()
  ElMessage.success('已添加新行')
}

// 删除行
const deleteRow = async (tableName, rowIndex) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这一行数据吗？',
      '删除确认',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    
    editableCsvData.value[tableName].splice(rowIndex, 1)
    markAsChanged()
    ElMessage.success('行已删除')
  } catch {
    // 用户取消删除
  }
}

// 保存所有更改
const saveAllChanges = async () => {
  try {
    saveLoading.value = true
    
    await updateCsv(docId.value, editableCsvData.value)
    
    hasChanges.value = false
    ElMessage.success('所有更改已保存')
  } catch (error) {
    ElMessage.error('保存失败: ' + (error.message || error))
    console.error('Save changes error:', error)
  } finally {
    saveLoading.value = false
  }
}

// 下载PDF文件
const downloadPdf = async () => {
  // 检查是否可以下载
  if (!canDownload.value) {
    ElMessage.warning('该文档没有可下载的PDF文件')
    return
  }
  
  try {
    downloadLoading.value = true
    
    // 方式1：直接下载文件
    const response = await downloadPdfApi(docId.value)
    
    // 创建blob对象和下载链接
    const blob = new Blob([response.data], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    
    // 创建临时链接并触发下载
    const link = document.createElement('a')
    link.href = url
    link.download = documentDetail.value.filename || `document_${docId.value}.pdf`
    document.body.appendChild(link)
    link.click()
    
    // 清理
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    
    ElMessage.success('文件下载成功')
  } catch (error) {
    console.error('Download error:', error)
    if (error.response?.status === 501) {
      ElMessage.warning('文件下载功能暂未实现')
    } else if (error.response?.status === 404) {
      ElMessage.error('文件不存在或已被删除')
    } else if (error.message && error.message.includes('文档路径不存在')) {
      ElMessage.warning('该文档没有关联的PDF文件')
    } else {
      ElMessage.error('下载失败: ' + (error.response?.data?.error || error.message || error))
    }
  } finally {
    downloadLoading.value = false
  }
}

// 确保表格有数据结构（如果为空则创建）
const ensureTableStructure = (tableName) => {
  if (!editableCsvData.value[tableName] || editableCsvData.value[tableName].length === 0) {
    if (!tableSchema.value || !tableSchema.value.columns) {
      return false
    }
    
    // 创建空行
    const emptyRow = {}
    tableSchema.value.columns.forEach(column => {
      emptyRow[column.key] = '' // 使用column.key而不是column.name
    })
    
    editableCsvData.value[tableName] = [emptyRow]
    return true
  }
  return true
}

// 检查是否有可编辑的表格
const hasEditableTables = computed(() => {
  if (tableSchema.value && tableSchema.value.columns) {
    return true // 有表结构就可以编辑
  }
  return editableCsvData.value && Object.keys(editableCsvData.value).length > 0
})

// 获取表格的所有表名
const getTableNames = computed(() => {
  if (!hasEditableTables.value) {
    return []
  }
  
  const existingTables = Object.keys(editableCsvData.value || {})
  if (existingTables.length > 0) {
    return existingTables
  }
  
  // 如果没有现有表格但有表结构，创建默认表格
  return ['default.csv']
})

// 检查是否支持CSV编辑
const supportsCsvEditing = computed(() => {
  // 如果有tableSchema，根据supportsCsv字段判断
  if (tableSchema.value) {
    return tableSchema.value.supportsCsv !== false
  }
  
  // 如果没有tableSchema，根据是否有可编辑表格判断
  return hasEditableTables.value
})

// 获取非CSV编辑的消息
const getNonCsvMessage = () => {
  if (tableSchema.value && tableSchema.value.message) {
    return tableSchema.value.message
  }
  
  const pdfType = documentDetail.value?.pdfType || ''
  switch (pdfType) {
    case 'DFT_Calculation':
      return '该类型文档只包含JSON数据，不支持CSV表格编辑'
    default:
      return '该类型文档不支持CSV表格编辑'
  }
}

// 下载CSV表格数据
const downloadCsvData = async () => {
  // 检查是否可以下载
  if (!canDownloadCsv.value) {
    ElMessage.warning('该文档没有可下载的表格数据')
    return
  }
  
  try {
    csvDownloadLoading.value = true
    
    // 步骤1：获取表头信息
    const columns = tableSchema.value.columns
    if (!columns || columns.length === 0) {
      ElMessage.error('表结构信息缺失，无法生成CSV文件')
      return
    }
    
    // 步骤2：收集所有表格的数据
    const allRows = []
    for (const tableName in editableCsvData.value) {
      const tableData = editableCsvData.value[tableName]
      if (Array.isArray(tableData) && tableData.length > 0) {
        // 合并所有表格的数据
        allRows.push(...tableData)
      }
    }
    
    if (allRows.length === 0) {
      ElMessage.warning('没有数据可以下载')
      return
    }
    
    // 步骤3：生成CSV表头行（使用label作为显示名）
    const headers = columns.map(col => col.label)
    const headerLine = headers.map(h => escapeCsvValue(h)).join(',')
    
    // 步骤4：生成CSV数据行（按照columns的顺序提取字段值）
    const dataLines = allRows.map(row => {
      const values = columns.map(col => {
        const value = row[col.key] // 使用key从数据中提取值
        return escapeCsvValue(value)
      })
      return values.join(',')
    })
    
    // 步骤5：组合完整的CSV内容
    const csvLines = [headerLine, ...dataLines]
    const csvContent = '\uFEFF' + csvLines.join('\n') // 添加UTF-8 BOM
    
    // 步骤6：创建Blob并下载
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = getCsvFileName()
    document.body.appendChild(link)
    link.click()
    
    // 清理
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    
    ElMessage.success(`CSV文件下载成功，共 ${allRows.length} 行数据`)
    
  } catch (error) {
    console.error('Download CSV error:', error)
    ElMessage.error('下载失败: ' + (error.message || error))
  } finally {
    csvDownloadLoading.value = false
  }
}

// CSV值转义函数 - 处理特殊字符
const escapeCsvValue = (value) => {
  // 处理null和undefined
  if (value == null) {
    return ''
  }
  
  // 转换为字符串
  const strValue = String(value)
  
  // 如果包含逗号、双引号、换行符，需要转义
  if (strValue.includes(',') || strValue.includes('"') || strValue.includes('\n') || strValue.includes('\r')) {
    // 将双引号替换为两个双引号，然后用双引号包裹整个值
    return '"' + strValue.replace(/"/g, '""') + '"'
  }
  
  return strValue
}

// 生成CSV文件名
const getCsvFileName = () => {
  let baseFilename = 'document'
  
  // 尝试使用原文件名
  if (documentDetail.value && documentDetail.value.filename) {
    baseFilename = documentDetail.value.filename
    // 去除.pdf后缀
    if (baseFilename.toLowerCase().endsWith('.pdf')) {
      baseFilename = baseFilename.slice(0, -4)
    }
  } else if (docId.value) {
    // 使用文档ID
    baseFilename = `document_${docId.value}`
  }
  
  return `${baseFilename}_table_data.csv`
}
</script>

<style scoped>
.database-detail-container {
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

.document-info {
  flex: 1;
  display: flex;
  gap: 24px;
  align-items: center;
}

.info-item {
  font-size: 14px;
  color: #666;
}

.info-item strong {
  color: #333;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.content-panels {
  flex: 1;
  display: flex;
  gap: 1px;
  background-color: #e8e8e8;
  overflow: hidden;
}

.left-panel, .right-panel {
  background: white;
  display: flex;
  flex-direction: column;
}

.left-panel {
  width: 40%;
  min-width: 400px;
}

.right-panel {
  flex: 1;
  min-width: 600px;
}

.panel-header {
  padding: 16px 20px;
  border-bottom: 1px solid #e8e8e8;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #fafafa;
}

.panel-header h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}

.json-container {
  flex: 1;
  overflow: auto;
  padding: 20px;
}

.json-display {
  background-color: #1e1e1e;
  color: #d4d4d4;
  padding: 20px;
  border-radius: 6px;
  font-family: 'Courier New', Monaco, monospace;
  font-size: 13px;
  line-height: 1.5;
  margin: 0;
  overflow: auto;
  white-space: pre-wrap;
  word-wrap: break-word;
}

.tables-container {
  flex: 1;
  overflow: auto;
  padding: 20px;
}

.table-section {
  margin-bottom: 32px;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  overflow: hidden;
  background: white;
}

.table-title {
  padding: 12px 16px;
  background-color: #f8f9fa;
  border-bottom: 1px solid #e8e8e8;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.table-title h4 {
  margin: 0;
  font-size: 15px;
  color: #333;
}

.row-count {
  font-size: 12px;
  color: #666;
  background-color: #e9ecef;
  padding: 2px 8px;
  border-radius: 12px;
}

.editable-table-wrapper {
  overflow: auto;
}

.editable-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.editable-table th {
  background-color: #f1f3f4;
  padding: 12px 8px;
  text-align: left;
  font-weight: 600;
  color: #333;
  border-bottom: 2px solid #e8e8e8;
  position: sticky;
  top: 0;
  z-index: 10;
}

.editable-table td {
  padding: 0;
  border-bottom: 1px solid #f0f0f0;
  position: relative;
}

.editable-cell {
  padding: 8px;
  cursor: pointer;
  min-height: 36px;
  transition: background-color 0.2s;
}

.editable-cell:hover {
  background-color: #f8f9fa;
}

.cell-content {
  display: block;
  width: 100%;
  min-height: 20px;
  padding: 4px 0;
}

.cell-input {
  width: 100%;
  padding: 4px 8px;
  border: 2px solid #409eff;
  border-radius: 4px;
  font-size: 13px;
  outline: none;
}

.action-column {
  width: 80px;
  text-align: center;
  padding: 8px 4px;
}

.add-row-section {
  padding: 16px;
  text-align: center;
  border-top: 1px solid #f0f0f0;
}

.add-row-btn {
  min-width: 120px;
}

.add-row-hint {
  margin-left: 12px;
  font-size: 12px;
  color: #999;
  font-style: italic;
}

.schema-info {
  font-size: 12px;
  color: #999;
  font-weight: normal;
}

.column-type {
  font-size: 10px;
  color: #999;
  font-weight: normal;
  margin-left: 4px;
}

.empty-table-message {
  text-align: center;
  color: #999;
  padding: 24px;
  font-style: italic;
  background-color: #fafafa;
}

.no-data, .no-tables {
  text-align: center;
  color: #999;
  padding: 40px;
  font-style: italic;
}

.non-csv-content {
  padding: 20px;
}

.info-message {
  margin-top: 20px;
  padding: 16px;
  background-color: #f8f9fa;
  border-radius: 6px;
  border-left: 4px solid #409eff;
}

.info-message p {
  margin: 8px 0;
  color: #606266;
  line-height: 1.6;
}

.info-message strong {
  color: #409eff;
  font-weight: 600;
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
  .content-panels {
    flex-direction: column;
  }
  
  .left-panel {
    width: 100%;
    height: 40vh;
  }
  
  .right-panel {
    height: 60vh;
  }
}
</style> 