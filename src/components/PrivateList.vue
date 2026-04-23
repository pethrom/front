<template>
    <div class="bg-white p-6 rounded-lg shadow-md mb-6">
      <h1 class="text-2xl font-bold text-gray-800 mb-2">自有文献库</h1>
      <h2 class="text-lg text-gray-600 mb-4">文献列表浏览</h2>
      <div class="w-full h-0.5 bg-gray-200 mb-6"></div>
      
      <!-- 操作栏 -->
      <div class="flex justify-between items-center mb-4">
        <div class="flex items-center space-x-4">
          <el-button type="primary" @click="refreshList">
            <el-icon><Refresh /></el-icon>
            刷新列表
          </el-button>
          <span class="text-gray-600">共 {{ literatureList.length }} 篇文献</span>
        </div>
        <div class="flex items-center space-x-2">
          <el-button 
            type="info" 
            size="small"
            @click="testConnection"
          >
            测试连接
          </el-button>
        </div>
      </div>
  
      <!-- 文献列表 -->
      <div v-if="loading" class="text-center py-8">
        <el-icon class="is-loading"><Loading /></el-icon>
        <p class="mt-2 text-gray-600">加载中...</p>
      </div>
  
      <div v-else-if="literatureList.length === 0" class="text-center py-8">
        <el-icon class="text-gray-400" :size="48"><DocumentRemove /></el-icon>
        <p class="mt-2 text-gray-600">暂无文献，请先上传文献文件</p>
        <el-button 
          type="primary" 
          class="mt-4"
          @click="$router.push('/private/upload')"
        >
          去上传文献
        </el-button>
      </div>
  
      <el-table 
        v-else
        :data="literatureList" 
        style="width: 100%"
        stripe
        @row-click="handleRowClick"
      >
        <el-table-column prop="fileName" label="文件名" min-width="200">
          <template #default="scope">
            <div class="flex items-center">
              <el-icon class="mr-2"><Document /></el-icon>
              <span class="font-medium">{{ scope.row.fileName }}</span>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="fileSize" label="文件大小" width="120">
          <template #default="scope">
            {{ formatFileSize(scope.row.fileSize) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="lastModified" label="上传时间" width="180">
          <template #default="scope">
            {{ formatDateTime(scope.row.lastModified) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <div class="flex space-x-2">
              <el-button 
                type="primary" 
                size="small"
                @click.stop="viewFile(scope.row)"
              >
                查看
              </el-button>
              <el-button 
                type="danger" 
                size="small"
                @click.stop="confirmDelete(scope.row)"
              >
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
  
      <!-- 文件详情对话框 -->
      <el-dialog v-model="dialogVisible" title="文件详情" width="50%">
        <div v-if="selectedFile" class="space-y-4">
          <div class="flex items-center space-x-2">
            <el-icon><Document /></el-icon>
            <span class="font-medium text-lg">{{ selectedFile.fileName }}</span>
          </div>
          
          <el-descriptions :column="1" border>
            <el-descriptions-item label="文件名">
              {{ selectedFile.fileName }}
            </el-descriptions-item>
            <el-descriptions-item label="文件大小">
              {{ formatFileSize(selectedFile.fileSize) }}
            </el-descriptions-item>
            <el-descriptions-item label="上传时间">
              {{ formatDateTime(selectedFile.lastModified) }}
            </el-descriptions-item>
          </el-descriptions>
        </div>
        
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="dialogVisible = false">关闭</el-button>
          </span>
        </template>
      </el-dialog>
    </div>
  </template>
  
  <script setup>
  import { ref, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { Refresh, Loading, DocumentRemove, Document } from '@element-plus/icons-vue'
  import { getLiteratureList, deleteLiterature, testPrivateLibraryConnection } from '../api/privateLibrary'
  
  // 状态数据
  const loading = ref(false)
  const literatureList = ref([])
  const dialogVisible = ref(false)
  const selectedFile = ref(null)
  
  // 获取文献列表
  const fetchLiteratureList = async () => {
    loading.value = true
    try {
      const response = await getLiteratureList()
      literatureList.value = response.data.literatureList || []
      console.log('获取文献列表成功:', literatureList.value)
    } catch (error) {
      console.error('获取文献列表失败:', error)
      ElMessage.error('获取文献列表失败: ' + (error.response?.data?.message || error.message))
    } finally {
      loading.value = false
    }
  }
  
  // 刷新列表
  const refreshList = () => {
    fetchLiteratureList()
  }
  
  // 测试连接
  const testConnection = async () => {
    try {
      await testPrivateLibraryConnection()
      ElMessage.success('连接正常')
    } catch (error) {
      ElMessage.error('连接失败: ' + (error.response?.data?.message || error.message))
    }
  }
  
  // 处理行点击
  const handleRowClick = (row) => {
    selectedFile.value = row
    dialogVisible.value = true
  }
  
  // 查看文件
  const viewFile = (file) => {
    selectedFile.value = file
    dialogVisible.value = true
  }
  
  // 下载文件
  const downloadFile = (file) => {
    // 创建下载链接
    const downloadUrl = `http://localhost:8080/api/private-library/download/${file.fileName}`
    
    // 创建临时链接进行下载
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = file.fileName
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    ElMessage.success('开始下载文件')
  }
  
  // 确认删除
  const confirmDelete = async (file) => {
    try {
      await ElMessageBox.confirm(
        `确定要删除文献 "${file.fileName}" 吗？此操作不可撤销。`,
        '确认删除',
        {
          confirmButtonText: '确定删除',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )
      
      await deleteFile(file)
    } catch (err) {
      if (err !== 'cancel') {
        ElMessage.error('删除失败: ' + err.message)
      }
    }
  }
  
  // 删除文件
  const deleteFile = async (file) => {
    try {
      await deleteLiterature(file.fileName)
      ElMessage.success('删除成功')
      
      // 从列表中移除
      const index = literatureList.value.findIndex(item => item.fileName === file.fileName)
      if (index > -1) {
        literatureList.value.splice(index, 1)
      }
    } catch (error) {
      console.error('删除失败:', error)
      ElMessage.error('删除失败: ' + (error.response?.data?.message || error.message))
    }
  }
  
  // 格式化文件大小
  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
  
  // 格式化日期时间
  const formatDateTime = (timeString) => {
    if (!timeString) return '-'
    try {
      const date = new Date(timeString)
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    } catch (error) {
      return timeString
    }
  }
  
  // 组件挂载时获取列表
  onMounted(() => {
    fetchLiteratureList()
  })
  </script>
  
  <style scoped>
  .el-table {
    border-radius: 8px;
    overflow: hidden;
  }
  
  .el-table .el-table__row {
    cursor: pointer;
  }
  
  .el-table .el-table__row:hover {
    background-color: #f5f7fa;
  }
  </style>