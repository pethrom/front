<template>
  <div class="file-browser-modal" v-if="visible" @click="close">
    <div class="file-browser-container" @click.stop>
      <div class="file-browser-header">
        <h3>{{ title || '选择文件夹' }}</h3>
        <button class="close-button" @click="close">&times;</button>
      </div>

      <div class="file-browser-toolbar">
        <div class="breadcrumb">
          <button v-if="drives.length > 1" @click="showDrives" class="drive-button">
            <i class="fas fa-hdd"></i>
            {{ currentPath ? currentPath.substring(0, 2) : '' }}
          </button>
          <template v-else>
            <span class="breadcrumb-item">{{ currentPath ? currentPath.substring(0, 2) : '' }}</span>
          </template>
          
          <i class="fas fa-chevron-right separator" v-if="pathParts.length > 1"></i>
          
          <template v-for="(part, index) in pathParts.slice(1)" :key="index">
            <span 
              class="breadcrumb-item" 
              @click="navigateToPathPart(index)"
            >{{ part }}</span>
            <i class="fas fa-chevron-right separator" v-if="index < pathParts.length - 2"></i>
          </template>
        </div>
        
        <div class="actions">
          <button @click="navigateUp" :disabled="isRootDirectory">
            <i class="fas fa-arrow-up"></i> 上级目录
          </button>
          <button @click.stop="createNewFolder">
            <i class="fas fa-folder-plus"></i> 新建文件夹
          </button>
        </div>
      </div>

      <div class="drives-list" v-if="showingDrives">
        <div 
          v-for="drive in drives" 
          :key="drive.path"
          class="drive-item"
          @click="navigateToPath(drive.path)"
        >
          <i class="fas fa-hdd"></i>
          <span>{{ drive.name }}</span>
        </div>
      </div>

      <div class="file-browser-content" v-else>
        <div class="loading-overlay" v-if="loading">
          <div class="spinner"></div>
        </div>
        
        <div v-else-if="error" class="error-message">
          <i class="fas fa-exclamation-triangle"></i>
          <p>{{ error }}</p>
          <button @click="reload">重试</button>
        </div>
        
        <div v-else class="directory-list">
          <div 
            v-for="item in currentItems" 
            :key="item.path"
            class="directory-item"
            :class="{ 'is-directory': item.isDirectory, 'selected': selectedItem && selectedItem.path === item.path }"
            @click="handleItemClick(item)"
            @dblclick="handleItemDoubleClick(item)"
          >
            <i :class="[item.isDirectory ? 'fas fa-folder' : 'fas fa-file']"></i>
            <span class="item-name">{{ item.name }}</span>
          </div>
          
          <div v-if="currentItems.length === 0" class="empty-directory">
            <i class="fas fa-folder-open"></i>
            <p>此文件夹为空</p>
          </div>
        </div>
      </div>

      <div class="new-folder-input" v-if="creatingFolder" @click.stop>
        <input 
          type="text" 
          v-model="newFolderName" 
          placeholder="新文件夹名称"
          ref="newFolderInput"
          @keydown.enter="confirmCreateFolder"
          @keydown.esc="cancelCreateFolder"
          @click.stop
        />
        <div class="folder-actions">
          <button @click.stop="confirmCreateFolder">确认</button>
          <button @click.stop="cancelCreateFolder">取消</button>
        </div>
      </div>

      <div class="file-browser-footer">
        <div class="current-path">
          <span>当前路径: {{ currentPath }}</span>
        </div>
        <div class="actions">
          <button @click="close">取消</button>
          <button 
            class="primary-button" 
            @click="selectCurrentPath"
            :disabled="!currentPath"
          >选择此文件夹</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import fileSystemAPI from '../api/fileSystem';

export default {
  name: 'FileBrowser',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    title: {
      type: String,
      default: '选择文件夹'
    },
    initialPath: {
      type: String,
      default: ''
    }
  },
  emits: ['close', 'path-selected', 'update:visible'],
  
  setup(props, { emit }) {
    const currentPath = ref('');
    const drives = ref([]);
    const currentItems = ref([]);
    const loading = ref(false);
    const error = ref('');
    const showingDrives = ref(false);
    const creatingFolder = ref(false);
    const newFolderName = ref('');
    const newFolderInput = ref(null);
    const selectedItem = ref(null);
    
    // 计算路径部分，用于面包屑导航
    const pathParts = computed(() => {
      if (!currentPath.value) return [];
      
      // 处理Windows路径
      const normalized = currentPath.value.replace(/\\/g, '/');
      
      // 如果是根路径（如 C:/ 或 D:/）
      if (/^[A-Za-z]:\//.test(normalized) && normalized.length <= 3) {
        return [normalized];
      }
      
      return normalized.split('/').filter(part => part.length > 0);
    });
    
    // 是否在根目录
    const isRootDirectory = computed(() => {
      return currentPath.value.endsWith(':/') || currentPath.value.endsWith(':\\');
    });
    
    // 加载驱动器列表
    const loadDrives = async () => {
      try {
        loading.value = true;
        error.value = '';
        
        const drivesData = await fileSystemAPI.getDrives();
        drives.value = drivesData.map(drive => ({
          name: drive.name,
          path: drive.path,
          isDirectory: true
        }));
        
        if (drives.value.length === 1) {
          // 如果只有一个驱动器，直接进入
          navigateToPath(drives.value[0].path);
        } else {
          showingDrives.value = true;
        }
      } catch (err) {
        error.value = '无法加载驱动器列表: ' + (err.message || err);
      } finally {
        loading.value = false;
      }
    };
    
    // 浏览目录
    const browseDirectory = async (path) => {
      try {
        // 检查路径是否有效
        if (!path || path.trim() === '') {
          // 如果路径无效，回退到驱动器列表
          console.error('无效的路径:', path);
          loadDrives();
          return;
        }
        
        loading.value = true;
        error.value = '';
        showingDrives.value = false;
        
        const directoryContent = await fileSystemAPI.browseDirectory(path);
        
        // 确保路径格式一致（使用前斜杠）
        const formattedPath = path.replace(/\\/g, '/');
        currentPath.value = formattedPath.endsWith('/') ? formattedPath : formattedPath + '/';
        
        // 排序：文件夹在前，按名称字母顺序排序
        currentItems.value = directoryContent.sort((a, b) => {
          if (a.isDirectory && !b.isDirectory) return -1;
          if (!a.isDirectory && b.isDirectory) return 1;
          return a.name.localeCompare(b.name);
        });
      } catch (err) {
        console.error('浏览目录出错:', err, '路径:', path);
        error.value = '无法浏览目录: ' + (err.response?.data?.message || err.message || '未知错误');
        
        // 如果浏览目录失败，不要让整个应用崩溃，而是显示错误消息
        // 可以提供一个返回按钮
        currentItems.value = [];
      } finally {
        loading.value = false;
      }
    };
    
    // 导航到指定路径
    const navigateToPath = (path) => {
      try {
        if (!path) {
          console.error('navigateToPath收到空路径');
          loadDrives(); // 回退到驱动器列表
          return;
        }
        browseDirectory(path);
      } catch (err) {
        console.error('导航到路径出错:', err);
        error.value = '导航失败: ' + (err.message || '未知错误');
      }
    };
    
    // 显示驱动器列表
    const showDrives = () => {
      showingDrives.value = true;
    };
    
    // 导航到上级目录
    const navigateUp = () => {
      try {
        if (isRootDirectory.value) return;
        
        const parentPath = fileSystemAPI.getParentDirectory(currentPath.value);
        
        // 如果获取父路径失败，显示错误信息
        if (!parentPath) {
          error.value = '无法导航到上级目录';
          return;
        }
        
        console.log('导航到上级目录:', parentPath, '从:', currentPath.value);
        navigateToPath(parentPath);
      } catch (err) {
        console.error('导航到上级目录出错:', err);
        error.value = '导航到上级目录失败: ' + (err.message || '未知错误');
      }
    };
    
    // 根据面包屑导航
    const navigateToPathPart = (index) => {
      const parts = pathParts.value;
      let targetPath = parts[0] + ':/';
      
      // 重建到指定索引的路径
      for (let i = 1; i <= index; i++) {
        targetPath += parts[i] + '/';
      }
      
      navigateToPath(targetPath);
    };
    
    // 处理项目点击
    const handleItemClick = (item) => {
      selectedItem.value = item;
      
      // 如果是目录，直接导航（统一单击操作）
      if (item.isDirectory) {
        navigateToPath(item.path);
      }
    };
    
    // 处理项目双击，现在只对文件生效
    const handleItemDoubleClick = (item) => {
      // 文件的双击操作，如有需要可在此处理
      if (!item.isDirectory) {
        // 文件双击的处理逻辑
        console.log('File double clicked:', item.name);
      }
    };
    
    // 新建文件夹
    const createNewFolder = (event) => {
      // 确保事件不会冒泡到父元素
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      
      creatingFolder.value = true;
      newFolderName.value = '新建文件夹';
      
      // 等待DOM更新后聚焦并选中文本
      nextTick(() => {
        if (newFolderInput.value) {
          newFolderInput.value.focus();
          newFolderInput.value.select();
        }
      });
    };
    
    // 确认创建文件夹
    const confirmCreateFolder = async (event) => {
      // 阻止事件冒泡和默认行为
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      
      if (!newFolderName.value.trim()) {
        return;
      }
      
      try {
        loading.value = true;
        const newPath = currentPath.value + newFolderName.value;
        
        console.log('正在创建文件夹:', newPath);
        const result = await fileSystemAPI.createDirectory(newPath);
        console.log('文件夹创建结果:', result);
        
        // 重新加载当前目录
        await browseDirectory(currentPath.value);
        console.log('目录已重新加载');
        
        // 隐藏新建文件夹输入框
        creatingFolder.value = false;
        newFolderName.value = '';
        
        // 确保不关闭对话框
        nextTick(() => {
          // 在下一个更新周期检查组件是否还可见
          if (!props.visible) {
            console.warn('对话框意外关闭，尝试重新打开');
            emit('update:visible', true);
          }
        });
      } catch (err) {
        console.error('创建文件夹出错:', err);
        error.value = '创建文件夹失败: ' + (err.message || err);
      } finally {
        loading.value = false;
      }
    };
    
    // 取消创建文件夹
    const cancelCreateFolder = () => {
      creatingFolder.value = false;
      newFolderName.value = '';
    };
    
    // 选择当前路径
    const selectCurrentPath = () => {
      console.log('选择路径:', currentPath.value);
      // 先发送选择路径事件
      emit('path-selected', currentPath.value);
      // 然后关闭对话框并触发状态更新
      emit('close');
      emit('update:visible', false);
    };
    
    // 关闭对话框
    const close = () => {
      try {
        console.log('关闭对话框');
        // 重置状态，防止下次打开时出现问题
        error.value = '';
        loading.value = false;
        showingDrives.value = false;
        creatingFolder.value = false;
        
        emit('close');
        emit('update:visible', false);
      } catch (err) {
        console.error('关闭对话框出错:', err);
        // 强制关闭对话框
        emit('update:visible', false);
      }
    };
    
    // 重新加载当前目录
    const reload = () => {
      if (currentPath.value) {
        browseDirectory(currentPath.value);
      } else {
        loadDrives();
      }
    };
    
    // 监听可见性变化
    watch(() => props.visible, (newValue) => {
      if (newValue) {
        // 在对话框打开时加载驱动器或初始路径
        if (props.initialPath) {
          browseDirectory(props.initialPath);
        } else {
          loadDrives();
        }
      }
    });
    
    // 组件挂载时
    onMounted(() => {
      if (props.visible) {
        if (props.initialPath) {
          browseDirectory(props.initialPath);
        } else {
          loadDrives();
        }
      }
    });
    
    return {
      currentPath,
      drives,
      currentItems,
      loading,
      error,
      showingDrives,
      pathParts,
      isRootDirectory,
      creatingFolder,
      newFolderName,
      newFolderInput,
      selectedItem,
      
      loadDrives,
      browseDirectory,
      navigateToPath,
      showDrives,
      navigateUp,
      navigateToPathPart,
      handleItemClick,
      handleItemDoubleClick,
      createNewFolder,
      confirmCreateFolder,
      cancelCreateFolder,
      selectCurrentPath,
      close,
      reload
    };
  }
};
</script>

<style scoped>
.file-browser-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.file-browser-container {
  width: 80%;
  max-width: 800px;
  height: 80%;
  max-height: 600px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.file-browser-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e0e0e0;
}

.file-browser-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 500;
}

.close-button {
  background: none;
  border: none;
  font-size: 22px;
  cursor: pointer;
  color: #666;
}

.file-browser-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  border-bottom: 1px solid #e0e0e0;
  background-color: #f5f5f5;
}

.breadcrumb {
  display: flex;
  align-items: center;
  overflow-x: auto;
  white-space: nowrap;
  flex: 1;
  padding-right: 16px;
}

.breadcrumb-item {
  padding: 4px 8px;
  cursor: pointer;
  border-radius: 4px;
}

.breadcrumb-item:hover {
  background-color: #e0e0e0;
}

.separator {
  margin: 0 4px;
  color: #888;
}

.drive-button {
  background: none;
  border: 1px solid #ccc;
  border-radius: 4px;
  padding: 4px 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
}

.actions {
  display: flex;
  gap: 8px;
}

.actions button {
  padding: 6px 12px;
  background-color: #f0f0f0;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
}

.actions button:hover {
  background-color: #e0e0e0;
}

.actions button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.file-browser-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  position: relative;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;
}

.spinner {
  border: 4px solid rgba(0, 0, 0, 0.1);
  border-left-color: #1976d2;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.error-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px;
  text-align: center;
  color: #d32f2f;
}

.error-message i {
  font-size: 48px;
  margin-bottom: 16px;
}

.error-message button {
  margin-top: 16px;
  padding: 8px 16px;
  background-color: #f0f0f0;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
}

.directory-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
}

.directory-item {
  border: 1px solid transparent;
  border-radius: 4px;
  padding: 8px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.directory-item:hover {
  background-color: #f5f5f5;
  border-color: #e0e0e0;
}

.directory-item.is-directory i {
  color: #ffc107;
}

.directory-item i {
  font-size: 32px;
  margin-bottom: 8px;
  color: #607d8b;
}

.item-name {
  word-break: break-word;
  max-width: 100%;
}

.empty-directory {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px;
  color: #888;
  grid-column: 1 / -1;
}

.empty-directory i {
  font-size: 48px;
  margin-bottom: 16px;
}

.drives-list {
  padding: 16px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 16px;
}

.drive-item {
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  transition: all 0.2s;
}

.drive-item:hover {
  background-color: #f5f5f5;
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.drive-item i {
  font-size: 36px;
  margin-bottom: 12px;
  color: #1976d2;
}

.new-folder-input {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  padding: 16px;
  background-color: white;
  border-top: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 20;
}

.new-folder-input input {
  padding: 8px 12px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 16px;
}

.folder-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.folder-actions button {
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  border: 1px solid #ccc;
}

.folder-actions button:first-child {
  background-color: #1976d2;
  color: white;
  border-color: #1976d2;
}

.file-browser-footer {
  padding: 16px;
  border-top: 1px solid #e0e0e0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.current-path {
  font-size: 14px;
  color: #666;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  margin-right: 16px;
}

.primary-button {
  background-color: #1976d2;
  color: white;
  border-color: #1976d2;
}

.primary-button:hover:not(:disabled) {
  background-color: #1565c0;
}
</style> 