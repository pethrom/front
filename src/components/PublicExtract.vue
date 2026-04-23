<template>
    <div class="bg-white p-6 rounded-lg shadow-md mb-6">
      <h1 class="text-2xl font-bold text-gray-800 mb-2">公用知识库</h1>
      <h2 class="text-lg text-gray-600 mb-4">文献解析处理</h2>
      <div class="w-full h-0.5 bg-gray-200 mb-6"></div>
      
      <el-form :model="extractForm" label-width="120px" style="max-width: 800px;">
        <!-- 上传方式选择 -->
        <el-form-item label="上传方式" class="mb-6">
          <el-radio-group v-model="extractForm.uploadMode">
            <el-radio label="local">本地路径</el-radio>
            <el-radio label="upload">文件上传</el-radio>
          </el-radio-group>
          <div class="text-gray-500 text-sm mt-2">
            选择文献获取方式，本地路径或直接上传文件
          </div>
        </el-form-item>
        
        <!-- 本地路径选择，仅在选择本地路径模式时显示 -->
        <el-form-item v-if="extractForm.uploadMode === 'local'" label="文献文件夹" class="mb-6">
          <div class="path-selector">
            <FileDownloadSelector 
              v-model="extractForm.literaturePath"
              placeholder="请选择文献文件夹"
              @path-selected="path => ElMessage.success(`已选择文献文件夹: ${path}`)"
            />
            <el-button 
              class="ml-2" 
              type="info" 
              @click="manualInputPath(extractForm, 'literaturePath')"
            >手动输入</el-button>
          </div>
          <div class="text-gray-500 text-sm mt-2">
            选择包含多篇文献的文件夹，将批量上传处理
          </div>
        </el-form-item>
        
        <!-- 文件上传组件，仅在选择文件上传模式时显示 -->
        <el-form-item v-if="extractForm.uploadMode === 'upload'" label="上传文献" class="mb-6">
          <div class="file-uploader">
            <el-upload
              action="#"
              :auto-upload="false"
              :before-upload="handleBeforeUpload"
              :on-remove="handleFileRemove"
              :on-exceed="handleExceed"
              :limit="50"
              :multiple="true"
              accept=".pdf"
              drag
              ref="uploadRef"
            >
              <i class="el-icon-upload"></i>
              <div class="el-upload__text"><em>点击上传</em></div>
              <template #tip>
                <div class="el-upload__tip">
                  只能上传PDF文件，且不超过20MB
                </div>
              </template>
            </el-upload>
          </div>
        </el-form-item>
        
        <!-- 文献类型选择 -->
        <el-form-item label="文献类型" class="mb-6">
          <el-select v-model="extractForm.projectType" placeholder="请选择文献类型" style="width: 100%;">
            <el-option label="乙烯齐聚" value="DEFAULT"></el-option>
            <el-option label="COC" value="COC"></el-option>
            <el-option label="COP" value="COP"></el-option>
            <el-option label="POE" value="POE"></el-option>
          </el-select>
          <div class="text-gray-500 text-sm mt-2">
            选择文献类型，系统将根据类型使用相应的解析配置
          </div>
        </el-form-item>
        
        <!-- 公用知识库不显示保存路径选择 -->
        <div class="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
          <p class="text-blue-600">
            <i class="el-icon-info mr-2"></i>
            解析结果将自动保存到公用知识库
          </p>
        </div>
        
        <el-form-item>
          <el-button 
            type="primary" 
            size="large" 
            @click="handleExtractInfo" 
            :loading="loading"
          >
            开始解析
          </el-button>
        </el-form-item>
        
        <!-- 进度显示 -->
        <div v-if="extractStatus.status && extractStatus.status !== 'completed'" class="progress-container mt-4">
          <el-progress :percentage="extractStatus.progress || 0" :status="extractStatus.status === 'error' ? 'exception' : null"></el-progress>
          <p class="mt-2">{{ extractStatus.message }}</p>
          <p v-if="extractStatus.currentFile" class="text-sm text-gray-500">当前处理: {{ extractStatus.currentFile }}</p>
        </div>
  
        <!-- 解析完成显示 -->
        <div v-else-if="extractStatus.status === 'completed'" class="success-container mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
          <p class="text-green-600"><i class="el-icon-check mr-2"></i> 文献解析完成</p>
          <p class="mt-2 text-sm">结果已保存到公用知识库</p>
        </div>
      </el-form>
    </div>
  </template>
  
  <script setup>
  import { ref, reactive } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { startPublicExtraction, getTaskStatus, uploadAndStartPublicExtraction } from '../api/extract'
  import FileDownloadSelector from './FileDownloadSelector.vue'
  
  // 文献解析相关数据
  const extractForm = reactive({
    uploadMode: 'upload', // 改为文件上传模式
    literaturePath: '',
    projectType: 'DEFAULT'  // 默认选择乙烯齐聚
  })
  
  // 文件上传列表
  const fileList = ref([])
  
  // 上传组件引用
  const uploadRef = ref(null)
  
  // 文献解析状态
  const extractStatus = reactive({
    status: '',
    progress: 0,
    message: '',
    currentFile: ''
  })
  
  const loading = ref(false)
  
  // 处理文件上传前验证
  const handleBeforeUpload = (file) => {
    console.log('文件上传前验证:', file.name, file.type)
    
    // 验证文件类型 - 更宽松的检查
    const isPDF = file.type === 'application/pdf' || 
                 file.name.toLowerCase().endsWith('.pdf')
    
    if (!isPDF) {
      ElMessage.error(`文件 ${file.name} 不是PDF格式，请上传PDF文件`)
      return false
    }
    
    // 验证文件大小（20MB限制）
    const isLt20M = file.size / 1024 / 1024 < 20
    if (!isLt20M) {
      ElMessage.error(`文件 ${file.name} 超过20MB，请压缩后上传`)
      return false
    }
    
    // 文件验证通过
    console.log('文件验证通过:', file.name)
    return true
  }
  
  // 处理超出文件数量限制
  const handleExceed = (files, uploadFiles) => {
    ElMessage.warning(`最多只能上传50个文件，当前已选择${uploadFiles.length}个文件，本次选择了${files.length}个文件`)
  }
  
  // 处理文件移除
  const handleFileRemove = (file) => {
    console.log('文件移除:', file.name)
    // 不需要手动管理fileList，上传组件会自动管理
  }
  
  // 文献解析处理函数
  const handleExtractInfo = async () => {
    // 根据不同的上传模式进行不同的验证
    if (extractForm.uploadMode === 'local') {
      if (!extractForm.literaturePath) {
        ElMessage.warning('请选择文献文件夹')
        return
      }
      
      await handleLocalPathExtraction()
    } else {
      // 使用上传组件的内部文件列表
      const uploadFiles = uploadRef.value?.uploadFiles || []
      console.log('上传组件状态:', uploadRef.value)
      console.log('上传文件列表:', uploadFiles)
      
      // 检查DOM中的文件输入元素
      const fileInput = uploadRef.value?.$el?.querySelector('input[type="file"]')
      console.log('文件输入元素:', fileInput)
      console.log('已选择文件数量:', fileInput?.files?.length || 0)
      
      if (uploadFiles.length === 0) {
        if (fileInput && fileInput.files.length > 0) {
          // DOM中有文件但组件状态没有，直接使用DOM中的文件
          console.log('组件状态中没有文件，但DOM中有文件，直接处理')
          await handleFileUploadExtraction(true) // 传递标志指示使用DOM文件
          return
        } else {
          ElMessage.warning('请上传至少一个PDF文件')
          return
        }
      }
      
      await handleFileUploadExtraction()
    }
  }
  
  // 本地路径解析处理
  const handleLocalPathExtraction = async () => {
    loading.value = true
    try {
      // 调用公用知识库解析API，传递文献类型参数
      const response = await startPublicExtraction({
        literaturePath: extractForm.literaturePath,
        projectType: extractForm.projectType
      })
      
      const { taskId } = response.data
      
      // 创建状态轮询
      const statusInterval = setInterval(async () => {
        try {
          const statusResponse = await getTaskStatus(taskId)
          const statusData = statusResponse.data
          
          // 更新UI显示进度
          extractStatus.progress = statusData.progress || 0
          extractStatus.status = statusData.status
          extractStatus.message = statusData.message || '处理中...'
          extractStatus.currentFile = statusData.currentFile
          
          // 任务完成或失败时停止轮询
          if (['completed', 'failed', 'error'].includes(statusData.status)) {
            clearInterval(statusInterval)
            loading.value = false
            
            if (statusData.status === 'completed') {
              ElMessage.success('文献解析完成')
            } else {
              ElMessage.error(`文献解析失败: ${statusData.message}`)
            }
          }
        } catch (error) {
          console.error('获取任务状态失败', error)
          clearInterval(statusInterval)
          loading.value = false
          ElMessage.error('获取任务状态失败')
        }
      }, 2000)
      
      ElMessage.success('开始解析文献')
    } catch (error) {
      loading.value = false
      console.error('启动解析任务失败', error)
      ElMessage.error('启动解析任务失败: ' + (error.response?.data?.message || error.message))
    }
  }
  
  // 文件上传解析处理
  const handleFileUploadExtraction = async (useDomFiles = false) => {
    loading.value = true
    try {
      // 准备FormData对象
      const formData = new FormData()
      
      // 添加文献类型参数
      formData.append('projectType', extractForm.projectType)
      
      // 获取上传组件的内部文件列表
      const uploadFiles = uploadRef.value?.uploadFiles || []
      console.log('准备上传文件列表:', uploadFiles)
      
      // 检查是否有文件可以上传
      if (uploadFiles.length === 0 || useDomFiles) {
        // 直接从DOM获取文件
        const fileInput = uploadRef.value?.$el?.querySelector('input[type="file"]')
        if (fileInput && fileInput.files.length > 0) {
          // 从DOM中获取文件
          console.log('从DOM获取文件:', fileInput.files.length)
          Array.from(fileInput.files).forEach(file => {
            formData.append('files', file)
            console.log('从DOM添加文件到FormData:', file.name, file.type)
          })
        } else {
          throw new Error('没有可上传的文件')
        }
      } else {
        // 添加所有文件
        uploadFiles.forEach(file => {
          // 确保使用原始文件对象
          if (file.raw) {
            formData.append('files', file.raw)
            console.log('添加文件到FormData:', file.name, file.raw.type)
          }
        })
      }
      
      // 调用上传并解析API
      const response = await uploadAndStartPublicExtraction(formData)
      
      const { taskId } = response.data
      
      // 重置文件列表
      fileList.value = []
      if (uploadRef.value) {
        uploadRef.value.clearFiles()
        
        // 清除文件输入元素
        const fileInput = uploadRef.value.$el.querySelector('input[type="file"]')
        if (fileInput) {
          fileInput.value = ''
        }
      }
      
      // 创建状态轮询 - 复用相同的状态监控逻辑
      const statusInterval = setInterval(async () => {
        try {
          const statusResponse = await getTaskStatus(taskId)
          const statusData = statusResponse.data
          
          // 更新UI显示进度
          extractStatus.progress = statusData.progress || 0
          extractStatus.status = statusData.status
          extractStatus.message = statusData.message || '处理中...'
          extractStatus.currentFile = statusData.currentFile
          
          // 任务完成或失败时停止轮询
          if (['completed', 'failed', 'error'].includes(statusData.status)) {
            clearInterval(statusInterval)
            loading.value = false
            
            if (statusData.status === 'completed') {
              ElMessage.success('文献解析完成')
            } else {
              ElMessage.error(`文献解析失败: ${statusData.message}`)
            }
          }
        } catch (error) {
          console.error('获取任务状态失败', error)
          clearInterval(statusInterval)
          loading.value = false
          ElMessage.error('获取任务状态失败')
        }
      }, 2000)
      
      ElMessage.success('文件已上传，开始解析文献')
    } catch (error) {
      loading.value = false
      console.error('文件上传解析失败', error)
      ElMessage.error('文件上传解析失败: ' + (error.response?.data?.message || error.message))
    }
  }
  
  // 手动输入路径
  const manualInputPath = async (formObj, pathField) => {
    try {
      const { value } = await ElMessageBox.prompt('请输入文件或目录的完整路径', '手动输入路径', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputPattern: /.+/,
        inputErrorMessage: '路径不能为空'
      })
      
      if (value) {
        formObj[pathField] = value
      }
    } catch (err) {
      // 用户取消输入，不做处理
    }
  }
  </script>
  
  <style scoped>
  .path-selector {
    display: flex;
    align-items: center;
    width: 100%;
  }
  
  .path-selector .el-input {
    flex: 1;
  }
  
  .file-uploader {
    width: 100%;
  }
    /* 隐藏本地路径相关的UI元素 */
  .el-form-item:has(.el-radio-group) {
    display: none;
  }

  .el-form-item:has(.path-selector) {
    display: none;
  }
  </style>

