<template>
  <div class="private-database">
    <div class="page-header">
      <div class="header-left">
        <h2>私有解析数据浏览</h2>
        <p class="description">浏览和编辑您的私有解析文献数据，支持在线修改CSV表格内容</p>
      </div>
      <div class="header-right">
        <el-button 
          type="success" 
          :icon="Download"
          :loading="downloadLoading"
          @click="handleDownloadPrivateData"
          size="default"
        >
          下载私有数据总表
        </el-button>
      </div>
    </div>

    <div class="table-container">
      <el-table 
        :data="documents" 
        style="width: 100%"
        v-loading="loading"
        stripe
        border
        :default-sort="{ prop: 'docId', order: 'descending'}"
      >
        <el-table-column 
          prop="docId" 
          label="文档ID" 
          width="100"
          sortable 
        />
        <el-table-column 
          prop="filename" 
          label="文件名" 
          show-overflow-tooltip
          min-width="200"
        />
        <el-table-column 
          prop="pdfType" 
          label="PDF类型" 
          width="120"
        >
          <template #default="scope">
            <el-tag :type="getTypeTagColor(scope.row.pdfType)">
              {{ scope.row.pdfType || '未知' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column 
          prop="processingStatus" 
          label="处理状态" 
          width="120"
        >
          <template #default="scope">
            <el-tag :type="getStatusTagColor(scope.row.processingStatus)">
              {{ scope.row.processingStatus || '未知' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column 
          prop="pdfPath" 
          label="文件路径" 
          show-overflow-tooltip
          min-width="250"
        />
        <el-table-column 
          label="下载状态" 
          width="100"
          align="center"
        >
          <template #default="scope">
            <el-tag 
              :type="scope.row.pdfPath && scope.row.pdfPath.trim() ? 'success' : 'info'"
              size="small"
            >
              {{ scope.row.pdfPath && scope.row.pdfPath.trim() ? '可下载' : '无文件' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column 
          label="操作" 
          width="150"
          fixed="right"
        >
          <template #default="scope">
            <el-button 
              type="primary" 
              size="small"
              @click="viewDetail(scope.row.docId)"
              :icon="View"
            >
              详细查看
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container" v-if="documents.length > 0">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :small="false"
          :disabled="loading"
          :background="true"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <el-empty 
      v-if="!loading && documents.length === 0" 
      description="暂无私有解析数据"
      :image-size="120"
    >
      <el-button type="primary" @click="refreshData">刷新数据</el-button>
    </el-empty>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { View, Download } from '@element-plus/icons-vue'
import { getAllDocuments } from '../api/privateDatabase'
import { downloadPrivateDataTable } from '../api/dataExport'
import { getCurrentUser } from '../api/auth'

const router = useRouter()

// 响应式数据
const documents = ref([])
const allDocuments = ref([])
const loading = ref(false)
const downloadLoading = ref(false)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 组件挂载时获取数据
onMounted(() => {
  loadDocuments()
})

// 加载文档列表
const loadDocuments = async () => {
  try {
    loading.value = true
    const response = await getAllDocuments()
    
    if (response.data && Array.isArray(response.data)) {
      // 修改前：升序排序，从小到大展示
      // allDocuments.value = response.data.sort((a, b) => a.docId - b.docId)
      // 修改后：降序排序，最新数据（docId最大）在前面展示
      allDocuments.value = response.data.sort((a, b) => b.docId - a.docId)
      
      total.value = response.data.length
      updateDisplayedDocuments()
      ElMessage.success(`成功加载 ${allDocuments.value.length} 条私有文档记录`)
    } else {
      console.warn('意外的响应格式:', response.data)
      allDocuments.value = []
      documents.value = []
      total.value = 0
    }
  } catch (error) {
    ElMessage.error('加载私有文档列表失败: ' + (error.message || error))
    console.error('Load documents error:', error)
    allDocuments.value = []
    documents.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

// 更新显示的文档数据
const updateDisplayedDocuments = () => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  documents.value = allDocuments.value.slice(start, end)
}

// 查看详情 - 跳转到详细页面
const viewDetail = (docId) => {
  router.push(`/private/database/detail/${docId}`)
}

// 刷新数据
const refreshData = () => {
  loadDocuments()
}

// 分页处理
const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  updateDisplayedDocuments()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  updateDisplayedDocuments()
}

// 获取类型标签颜色
const getTypeTagColor = (type) => {
  const colorMap = {
    'Ethylene': 'success',
    'Copolymers': 'primary',
    'CyclicOlefinPolymer': 'warning',
    'PolyolefinElastomer': 'info',
    'DFT_Calculation': 'danger'
  }
  return colorMap[type] || 'default'
}

// 获取状态标签颜色
const getStatusTagColor = (status) => {
  const colorMap = {
    'Completed': 'success',
    'Processing': 'warning',
    'Failed': 'danger',
    'Pending': 'info'
  }
  return colorMap[status] || 'default'
}

// 下载私有数据总表
const handleDownloadPrivateData = async () => {
  try {
    // 获取当前用户信息
    const user = getCurrentUser()
    if (!user || !user.username) {
      ElMessage.warning('请先登录')
      return
    }
    
    downloadLoading.value = true
    const result = await downloadPrivateDataTable(user.username)
    
    if (result.success) {
      ElMessage.success('私有数据总表下载成功！')
    } else {
      ElMessage.error('下载失败: ' + result.message)
    }
  } catch (error) {
    console.error('下载私有数据总表失败:', error)
    ElMessage.error('下载失败，请稍后重试')
  } finally {
    downloadLoading.value = false
  }
}
</script>

<style scoped>
.private-database {
  padding: 24px;
  background-color: #f5f5f5;
  min-height: 100vh;
}

.page-header {
  background: white;
  padding: 24px;
  margin-bottom: 24px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
}

.header-left {
  flex: 1;
}

.header-right {
  flex-shrink: 0;
}

.page-header h2 {
  margin: 0 0 8px 0;
  color: #333;
  font-size: 24px;
  font-weight: 600;
}

.description {
  margin: 0;
  color: #666;
  font-size: 14px;
}

.table-container {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  overflow: hidden;
}

.pagination-container {
  padding: 20px;
  display: flex;
  justify-content: center;
  background-color: #fafafa;
  border-top: 1px solid #e8e8e8;
}

/* Element Plus表格样式调整 */
:deep(.el-table th) {
  background-color: #f8f9fa;
  color: #333;
  font-weight: 600;
}

:deep(.el-table .el-table__row:hover > td) {
  background-color: #f0f9ff;
}

:deep(.el-table__empty-text) {
  color: #999;
}

/* 标签样式调整 */
:deep(.el-tag) {
  font-size: 12px;
  padding: 0 8px;
  height: 24px;
  line-height: 22px;
}

/* 按钮样式调整 */
:deep(.el-button--small) {
  padding: 5px 12px;
  font-size: 12px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .private-database {
    padding: 16px;
  }
  
  .page-header {
    padding: 16px;
    flex-direction: column;
    align-items: flex-start;
  }
  
  .header-right {
    width: 100%;
  }
  
  .header-right .el-button {
    width: 100%;
  }
  
  .page-header h2 {
    font-size: 20px;
  }
}
</style>