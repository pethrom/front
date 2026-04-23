<template>
    <div class="bg-white p-6 rounded-lg shadow-md mb-6">
      <h1 class="text-2xl font-bold text-gray-800 mb-2">自有文献库</h1>
      <h2 class="text-lg text-gray-600 mb-4">文献上传管理</h2>
      <div class="w-full h-0.5 bg-gray-200 mb-6"></div>
      
      <!-- 文件上传区域 -->
      <div class="upload-section">
        <el-upload
          ref="uploadRef"
          class="upload-demo"
          drag
          :auto-upload="false"
          :before-upload="beforeUpload"
          :on-change="handleFileChange"
          :file-list="fileList"
          accept=".pdf,.doc,.docx"
          multiple
        >
          <el-icon class="el-icon--upload"><upload-filled /></el-icon>
          <div class="el-upload__text">
            <em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              支持 PDF、DOC、DOCX 格式，单个文件不超过 50MB
            </div>
          </template>
        </el-upload>
        
        <!-- 上传按钮 -->
        <div v-if="fileList.length > 0" class="upload-actions mt-4">
          <el-button 
            type="primary" 
            size="large"
            @click="handleUpload"
            :loading="uploading"
          >
            {{ uploading ? '上传中...' : '开始上传' }}
          </el-button>
        </div>
      </div>
  
      <!-- 文献信息表单 -->
      <div v-if="showForm" class="form-section mt-6">
        <h3 class="text-lg font-medium mb-4">文献信息</h3>
        <el-form :model="literatureForm" label-width="100px">
          <el-form-item label="标题">
            <el-input 
              v-model="literatureForm.title" 
              placeholder="请输入文献标题（可选）"
            />
          </el-form-item>
          <el-form-item label="作者">
            <el-input 
              v-model="literatureForm.authors" 
              placeholder="请输入作者信息（可选）"
            />
          </el-form-item>
          <el-form-item label="备注">
            <el-input 
              v-model="literatureForm.notes" 
              type="textarea" 
              :rows="3"
              placeholder="请输入备注信息（可选）"
            />
          </el-form-item>
        </el-form>
      </div>
  
      <!-- 上传列表 -->
      <div v-if="uploadedFiles.length > 0" class="uploaded-files mt-6">
        <div class="flex justify-between items-center mb-4">
          <h3 class="text-lg font-medium">已上传文件</h3>
          <el-button type="primary" size="small" @click="fetchUploadedFiles">
            <el-icon><Refresh /></el-icon>
            刷新列表
          </el-button>
        </div>
        
        <el-table 
          :data="uploadedFiles" 
          style="width: 100%"
          stripe
          v-loading="loading"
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
          
          <el-table-column prop="uploadTime" label="上传时间" width="180">
            <template #default="scope">
              {{ formatDateTime(scope.row.uploadTime || scope.row.lastModified) }}
            </template>
          </el-table-column>
          
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="scope">
              <div class="flex space-x-2">
                <el-button 
                  type="danger" 
                  size="small"
                  @click="removeFile(scope.$index)"
                >
                  删除
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </template>
  
  <script setup>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { UploadFilled, Refresh, Document } from '@element-plus/icons-vue'
  import { uploadLiterature, getLiteratureList, deleteLiterature } from '../api/privateLibrary'
  import { getCurrentUser } from '../api/auth'
  
  // 状态数据
  const uploadRef = ref()
  const showForm = ref(false)
  const fileList = ref([])
  const uploadedFiles = ref([])
  const loading = ref(false)
  const uploading = ref(false)
  
  // 组件挂载时加载文件列表
  onMounted(() => {
    fetchUploadedFiles()
  })
  
  // 获取用户已上传的文件列表
  const fetchUploadedFiles = async () => {
    loading.value = true
    try {
      const response = await getLiteratureList()
      if (response.data.success) {
        // 合并当前会话上传的文件和已有的文件
        const existingFiles = response.data.literatureList || []
        
        // 注意：这里可能需要进行去重处理，避免重复显示
        // 使用文件名作为唯一标识
        const fileMap = new Map()
        
        // 先添加本地已上传文件
        uploadedFiles.value.forEach(file => {
          fileMap.set(file.fileName, file)
        })
        
        // 再添加从服务器获取的文件
        existingFiles.forEach(file => {
          if (!fileMap.has(file.fileName)) {
            fileMap.set(file.fileName, file)
          }
        })
        
        // 转换回数组
        uploadedFiles.value = Array.from(fileMap.values())
        
        console.log('获取已上传文件列表成功:', uploadedFiles.value)
      }
    } catch (error) {
      console.error('获取已上传文件列表失败:', error)
      ElMessage.error('获取已上传文件列表失败')
    } finally {
      loading.value = false
    }
  }
  
  // 表单数据
  const literatureForm = reactive({
    title: '',
    authors: '',
    notes: ''
  })
  
  // 上传前检查（仅验证）
  const beforeUpload = (file) => {
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    const isAllowedType = allowedTypes.includes(file.type)
    const isLt50M = file.size / 1024 / 1024 < 50
  
    if (!isAllowedType) {
      ElMessage.error('只支持上传 PDF、DOC、DOCX 格式的文件!')
      return false
    }
    if (!isLt50M) {
      ElMessage.error('上传文件大小不能超过 50MB!')
      return false
    }
  
    return true
  }
  
  // 文件选择变化处理
  const handleFileChange = (file, fileListParam) => {
    fileList.value = fileListParam
  }
  
  // 手动上传处理
  const handleUpload = async () => {
    if (fileList.value.length === 0) return
    
    uploading.value = true
    
    try {
      for (const fileItem of fileList.value) {
        const formData = new FormData()
        formData.append('file', fileItem.raw)
        formData.append('title', literatureForm.title || '')
        formData.append('authors', literatureForm.authors || '')
        formData.append('notes', literatureForm.notes || '')
        
        await uploadLiterature(formData)
      }
      
      ElMessage.success('文件上传成功')
      uploadRef.value.clearFiles()
      fileList.value = []
      await fetchUploadedFiles()
      
    } catch (error) {
      ElMessage.error('上传失败: ' + (error.response?.data?.message || error.message))
    } finally {
      uploading.value = false
    }
  }
  
  // 删除文件
  const removeFile = async (index) => {
    const file = uploadedFiles.value[index];
    
    try {
      await ElMessageBox.confirm(
        `确定要删除文件 "${file.fileName}" 吗？此操作不可撤销。`,
        '确认删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
      
      // 调用删除API
      await deleteLiterature(file.fileName)
      
      // 从列表中移除
      uploadedFiles.value.splice(index, 1)
      ElMessage.success('文件删除成功')
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除文件失败:', error)
        ElMessage.error('删除文件失败: ' + (error.response?.data?.message || error.message))
      }
    }
  }
  
  // 格式化文件大小
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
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
  </script>
  
  <style scoped>
  .upload-section {
    margin-bottom: 2rem;
  }
  
  .upload-actions {
    margin-top: 16px;
  }
  
  .form-section {
    border-top: 1px solid #e5e5e5;
    padding-top: 1.5rem;
  }
  
  .file-item {
    background-color: #f9f9f9;
  }
  
  .file-item:hover {
    background-color: #f0f0f0;
  }
  </style>