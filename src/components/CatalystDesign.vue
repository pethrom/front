<template>
    <div class="bg-white p-6 rounded-lg shadow-md mb-6">
      <h1 class="text-2xl font-bold text-gray-800 mb-2">乙烯齐聚研究平台</h1>
      <h2 class="text-lg text-gray-600 mb-4">催化剂设计</h2>
      <div class="w-full h-0.5 bg-gray-200 mb-6"></div>
      
      <el-form :model="catalystForm" label-width="140px" style="max-width: 800px;">
        <el-form-item label="知识库路径" class="mb-6">
          <div class="path-selector">
            <FileDownloadSelector 
              v-model="catalystForm.knowledgeBasePath"
              placeholder="请选择知识库CSV文件所在文件夹"
              @path-selected="path => ElMessage.success(`已选择知识库路径: ${path}`)"
            />
            <el-button 
              class="ml-2" 
              type="info" 
              @click="manualInputPath(catalystForm, 'knowledgeBasePath')"
            >手动输入</el-button>
          </div>
        </el-form-item>
        
        <el-form-item label="合成路线路径" class="mb-6">
          <div class="path-selector">
            <FileDownloadSelector 
              v-model="catalystForm.synthesisPlanPath"
              placeholder="请选择合成路线JSON文件所在文件夹"
              @path-selected="path => ElMessage.success(`已选择合成路线路径: ${path}`)"
            />
            <el-button 
              class="ml-2" 
              type="info" 
              @click="manualInputPath(catalystForm, 'synthesisPlanPath')"
            >手动输入</el-button>
          </div>
        </el-form-item>
        
        <el-form-item>
          <el-button 
            type="primary" 
            size="large"
            @click="designCatalyst" 
            :disabled="!catalystForm.knowledgeBasePath || !catalystForm.synthesisPlanPath"
          >
            催化剂设计
          </el-button>
          <el-button 
            type="success" 
            size="large"
            @click="generateKnowledgeGraph" 
            class="ml-4" 
            :disabled="!catalystForm.synthesisPlanPath"
          >
            知识图谱获取
          </el-button>
          <el-button 
            type="info" 
            size="large"
            @click="openKnowledgeGraphConsole" 
            class="ml-4"
          >
            知识图谱控制台
          </el-button>
        </el-form-item>
      </el-form>
      
      <!-- 结果展示区域 -->
      <div class="mt-8 pt-4 border-t border-gray-200">
        <h3 class="text-lg font-medium text-gray-700 mb-4">结果展示</h3>
        <div class="h-64 border border-gray-200 rounded-lg p-4 flex items-center justify-center bg-gray-50">
          <p class="text-gray-500">催化剂设计方案或知识图谱将在此区域展示</p>
        </div>
      </div>
    </div>
  </template>
  
  <script setup>
  import { reactive } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import FileDownloadSelector from './FileDownloadSelector.vue'
  
  // 催化剂设计相关数据
  const catalystForm = reactive({
    knowledgeBasePath: '',
    synthesisPlanPath: ''
  })
  
  // 催化剂设计相关函数
  const designCatalyst = () => {
    if (!catalystForm.knowledgeBasePath || !catalystForm.synthesisPlanPath) {
      ElMessage.warning('请选择知识库和合成路线文件夹')
      return
    }
  
    ElMessage.success('开始设计催化剂')
    // 此处调用后端API进行催化剂设计
  }
  
  const generateKnowledgeGraph = () => {
    if (!catalystForm.synthesisPlanPath) {
      ElMessage.warning('请选择合成路线文件夹')
      return
    }
  
    // 成功后，打开新标签页访问Neo4j浏览器
    window.open('/neo4j/', '_blank')
  }
  
  // 打开知识图谱控制台
  const openKnowledgeGraphConsole = async () => {
    // 直接尝试打开Neo4j浏览器
    window.open('http://10.5.33.83:7474', '_blank')
    
    // 同时显示连接信息
    ElMessageBox.alert(
      `<div>
        <p><strong>Neo4j浏览器连接信息：</strong></p>
        <p>浏览器地址：<a href="http://10.5.33.83:7474" target="_blank">http://10.5.33.83:7474</a></p>
        <p>连接URL：<code>bolt://10.5.33.83:7687</code></p>
        <p>用户名：<code>neo4j</code></p>
        <p>密码：<code>12345678</code></p>
        <p class="text-sm text-gray-500">如果浏览器未自动打开，请复制上面的地址到浏览器地址栏访问,如果还是不可行，请询问网络管理员知识图谱部署的IP地址.</p>
      </div>`,
      '知识图谱连接信息',
      {
        dangerouslyUseHTMLString: true,
        confirmButtonText: '我知道了'
      }
    )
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
  </style>