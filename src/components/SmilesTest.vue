<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import SmilesDrawer from 'smiles-drawer'

// SMILES测试相关数据
const smilesInput = ref('CC(=O)OC1=CC=CC=C1C(=O)O')
const canvasRef = ref(null)
const drawer = ref(null)

// 示例SMILES结构
const examples = [
  { name: '阿司匹林', smiles: 'CC(=O)OC1=CC=CC=C1C(=O)O' },
  { name: '苯', smiles: 'c1ccccc1' },
  { name: '乙醇', smiles: 'CCO' },
  { name: '乙烯', smiles: 'C=C' },
  { name: '丙烯', smiles: 'CC=C' },
  { name: '1-丁烯', smiles: 'CCC=C' },
  { name: '环己烷', smiles: 'C1CCCCC1' },
  { name: '苯酚', smiles: 'Oc1ccccc1' },
  { name: '乙酸', smiles: 'CC(=O)O' },
  { name: '甲醇', smiles: 'CO' }
]

// 初始化SmilesDrawer
const initSmilesDrawer = () => {
  drawer.value = new SmilesDrawer.Drawer({ 
    width: 500,  // 调整为更合适的尺寸
    height: 300,
    bondThickness: 1.5,
    atomVisualization: 'default'
  })
}

const drawSmiles = () => {
  if (!canvasRef.value || !smilesInput.value) {
    ElMessage.warning('请输入SMILES字符串')
    return
  }
  
  try {
    SmilesDrawer.parse(smilesInput.value, function(tree) {
      drawer.value.draw(tree, canvasRef.value, 'light', false)
    }, function(error) {
      ElMessage.error('SMILES解析错误：' + error)
    })
  } catch (error) {
    ElMessage.error('绘制失败：' + error.message)
  }
}

const useExample = (smiles) => {
  smilesInput.value = smiles
  drawSmiles()
}

// 组件挂载时初始化
onMounted(() => {
  initSmilesDrawer()
  drawSmiles()
})
</script>

<template>
  <div class="bg-white p-6 rounded-lg shadow-md mb-6">
    <h1 class="text-2xl font-bold text-gray-800 mb-2">乙烯齐聚研究平台</h1>
    <h2 class="text-lg text-gray-600 mb-4">SMILES绘制测试</h2>
    <div class="w-full h-0.5 bg-gray-200 mb-6"></div>
    
    <div class="space-y-6">
      <!-- SMILES输入区域 -->
      <div class="flex items-center space-x-4">
        <el-input 
          v-model="smilesInput"
          placeholder="请输入SMILES字符串"
          class="flex-1"
        />
        <el-button type="primary" @click="drawSmiles">绘制</el-button>
      </div>
      
      <!-- 示例按钮区域 -->
      <div class="example-buttons">
        <h3 class="text-gray-700 mb-2">示例结构：</h3>
        <div class="grid grid-cols-2 md:grid-cols-5 gap-2">
          <el-button
            v-for="example in examples"
            :key="example.smiles"
            @click="useExample(example.smiles)"
            class="example-button"
            size="small"
          >
            {{ example.name }}
          </el-button>
        </div>
      </div>
      
      <!-- 画布区域 -->
      <div class="canvas-container border rounded-lg p-4 bg-gray-50">
        <canvas ref="canvasRef" class="mx-auto"></canvas>
      </div>
    </div>
  </div>
</template>

<style scoped>
.el-input {
  max-width: 600px;
}

.example-buttons {
  background-color: #f8f9fa;
  padding: 1rem;
  border-radius: 0.5rem;
}

.example-button {
  width: 100%;
  margin-bottom: 0.5rem;
}

.canvas-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 450px;
}
</style> 