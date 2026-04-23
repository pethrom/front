<template>
  <div class="smiles-drawer-container">
    <canvas 
      ref="canvasRef" 
      :width="width" 
      :height="height"
      class="smiles-canvas"
    ></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import SmilesDrawer from 'smiles-drawer'

const props = defineProps({
  smiles: {
    type: String,
    required: true
  },
  width: {
    type: Number,
    default: 100
  },
  height: {
    type: Number,
    default: 100
  }
})

const canvasRef = ref(null)
const drawer = ref(null)

const initDrawer = () => {
  drawer.value = new SmilesDrawer.Drawer({
    width: props.width,
    height: props.height,
    bondThickness: 1.5,
    atomVisualization: 'default',
    compactDrawing: true,
    showTerminalCarbons: false,
    showImplicitHydrogens: false
  })
}

const drawMolecule = () => {
  if (!canvasRef.value || !props.smiles) return
  
  try {
    SmilesDrawer.parse(props.smiles, (tree) => {
      if (drawer.value && canvasRef.value) {
        drawer.value.draw(tree, canvasRef.value, 'light', false)
      }
    }, (error) => {
      console.error('SMILES解析错误:', error)
    })
  } catch (error) {
    console.error('绘制失败:', error)
  }
}

onMounted(() => {
  initDrawer()
  drawMolecule()
})

watch(() => props.smiles, () => {
  drawMolecule()
})
</script>

<style scoped>
.smiles-drawer-container {
  display: flex;
  justify-content: center;
  align-items: center;
}

.smiles-canvas {
  max-width: 100%;
  max-height: 100%;
}
</style>
