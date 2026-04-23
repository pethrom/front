<template>
  <div class="file-download-selector">
    <div class="selector-input" @click="openFileBrowser">
      <input 
        type="text" 
        v-model="selectedPath" 
        :placeholder="placeholder" 
        readonly
        :class="{ 'has-value': selectedPath }"
      />
      <button class="browse-button" type="button" aria-label="浏览文件">
        <i class="fas fa-folder-open"></i> 浏览...
      </button>
    </div>
    
    <FileBrowser 
      v-model:visible="fileBrowserVisible" 
      :initial-path="initialPath"
      @path-selected="handlePathSelected"
    />
  </div>
</template>

<script>
import { ref, defineComponent } from 'vue';
import FileBrowser from './FileBrowser.vue';

export default defineComponent({
  name: 'FileDownloadSelector',
  components: {
    FileBrowser
  },
  props: {
    modelValue: {
      type: String,
      default: ''
    },
    placeholder: {
      type: String,
      default: '选择保存位置...'
    }
  },
  emits: ['update:modelValue', 'path-selected'],
  
  setup(props, { emit }) {
    const selectedPath = ref(props.modelValue);
    const fileBrowserVisible = ref(false);
    const initialPath = ref('');
    
    // 打开文件浏览器对话框
    const openFileBrowser = () => {
      try {
        // 如果已有选择的路径，则从该路径开始浏览
        initialPath.value = selectedPath.value || '';
        fileBrowserVisible.value = true;
      } catch (error) {
        console.error('打开文件浏览器失败:', error);
      }
    };
    
    // 处理选中的路径
    const handlePathSelected = (path) => {
      try {
        if (!path) {
          console.warn('接收到空路径');
          return;
        }
        
        console.log('文件路径已选择:', path);
        selectedPath.value = path;
        emit('update:modelValue', path);
        emit('path-selected', path);
        fileBrowserVisible.value = false;
      } catch (error) {
        console.error('处理选中路径失败:', error);
        // 确保对话框关闭，防止UI卡死
        fileBrowserVisible.value = false;
      }
    };
    
    return {
      selectedPath,
      fileBrowserVisible,
      initialPath,
      openFileBrowser,
      handlePathSelected
    };
  }
});
</script>

<style scoped>
.file-download-selector {
  width: 100%;
}

.selector-input {
  display: flex;
  width: 100%;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
  transition: all 0.2s;
}

.selector-input:hover {
  border-color: #c0c4cc;
}

.selector-input:focus-within {
  border-color: #409eff;
}

.selector-input input {
  flex: 1;
  border: none;
  padding: 8px 12px;
  font-size: 14px;
  color: #606266;
  outline: none;
  background: transparent;
}

.selector-input input::placeholder {
  color: #c0c4cc;
}

.selector-input input.has-value {
  color: #333;
}

.browse-button {
  background-color: #f5f7fa;
  border: none;
  border-left: 1px solid #dcdfe6;
  padding: 8px 16px;
  cursor: pointer;
  color: #606266;
  font-size: 14px;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;
}

.browse-button:hover {
  background-color: #e4e7ed;
  color: #409eff;
}

.browse-button i {
  font-size: 16px;
}
</style> 