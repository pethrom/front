<script setup>
import {ref, reactive, onMounted, watch} from 'vue'
import {useRouter, useRoute} from 'vue-router'
import {
  FolderOpened,
  Document,
  MagicStick,
  Reading,
  SetUp,
  Fold,
  Expand,
  Monitor,
  Folder,
  Key,
  Timer
} from '@element-plus/icons-vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import fileSystemAPI from '../api/fileSystem'
import {startExtraction, getTaskStatus} from '../api/extract'
import FileBrowser from '../components/FileBrowser.vue'
import FileDownloadSelector from '../components/FileDownloadSelector.vue'
import LiteratureSearch from '../components/LiteratureSearch.vue'
import SmilesTest from '../components/SmilesTest.vue'
import { getCurrentUserExpiryStatus } from '../api/password'

const router = useRouter()
const route = useRoute()

// 当前用户信息
const currentUser = ref(null)

const activeTab = ref('literature-search')
const isCollapse = ref(false) // 侧边栏折叠状态

// 文献解析相关数据
const extractForm = reactive({
  literaturePath: '',
  savePath: ''
})

// 文献解析状态
const extractStatus = reactive({
  status: '',
  progress: 0,
  message: '',
  currentFile: ''
})

// 催化剂设计相关数据
const catalystForm = reactive({
  knowledgeBasePath: '',
  synthesisPlanPath: ''
})

// 文件浏览相关
const drives = ref([]);
const currentPath = ref('');
const pathContent = reactive({
  directories: [],
  files: []
});

// 添加缺失的变量
const loading = ref(false);
const error = ref('');
const currentItems = ref([]);
const showingDrives = ref(false);

// 文件浏览器对话框控制
const fileBrowserVisible = ref(false);
const fileBrowserTitle = ref('选择文件夹');
const currentTargetForm = ref(null);
const currentTargetField = ref('');

// 添加备用/模拟数据
const MOCK_DRIVES = [
  {name: 'C:', path: 'C:/', isDirectory: true},
  {name: 'D:', path: 'D:/', isDirectory: true}
];

const MOCK_FOLDERS = {
  'C:/': [
    {name: 'Users', path: 'C:/Users', isDirectory: true},
    {name: 'Windows', path: 'C:/Windows', isDirectory: true},
    {name: 'Program Files', path: 'C:/Program Files', isDirectory: true}
  ],
  'D:/': [
    {name: 'Documents', path: 'D:/Documents', isDirectory: true},
    {name: 'Downloads', path: 'D:/Downloads', isDirectory: true},
    {name: 'Projects', path: 'D:/Projects', isDirectory: true}
  ]
};

// 获取驱动器列表
const loadDrives = async () => {
  try {
    loading.value = true;
    error.value = '';

    let drivesData;
    try {
      drivesData = await fileSystemAPI.getDrives();
    } catch (err) {
      console.warn('使用模拟驱动器数据:', err);
      drivesData = MOCK_DRIVES;
    }

    drives.value = drivesData.map(drive => ({
      name: typeof drive === 'string' ? drive : drive.name,
      path: typeof drive === 'string' ? drive : drive.path,
      isDirectory: true
    }));

    if (drives.value.length === 1) {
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
    loading.value = true;
    error.value = '';
    showingDrives.value = false;

    let directoryContent;
    try {
      directoryContent = await fileSystemAPI.browseDirectory(path);
    } catch (err) {
      console.warn('使用模拟目录数据:', err);
      // 使用模拟数据
      const mockKey = path.replace(/\\/g, '/');
      directoryContent = MOCK_FOLDERS[mockKey] || [];
    }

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
    error.value = '无法浏览目录: ' + (err.message || err);
  } finally {
    loading.value = false;
  }
};

// 文献解析处理函数
const handleExtractInfo = async () => {
  if (!extractForm.literaturePath) {
    ElMessage.warning('请选择文献文件夹')
    return
  }
  if (!extractForm.savePath) {
    ElMessage.warning('请选择保存路径')
    return
  }

  loading.value = true;
  try {
    // 调用后端API开始解析
    const response = await startExtraction({
      literaturePath: extractForm.literaturePath,
      savePath: extractForm.savePath
    });

    const {taskId} = response.data;

    // 创建状态轮询
    const statusInterval = setInterval(async () => {
      try {
        const statusResponse = await getTaskStatus(taskId);
        const statusData = statusResponse.data;

        // 更新UI显示进度
        extractStatus.progress = statusData.progress || 0;
        extractStatus.status = statusData.status;
        extractStatus.message = statusData.message || '处理中...';
        extractStatus.currentFile = statusData.currentFile;

        // 任务完成或失败时停止轮询
        if (['completed', 'failed', 'error'].includes(statusData.status)) {
          clearInterval(statusInterval);
          loading.value = false;

          if (statusData.status === 'completed') {
            ElMessage.success('文献解析完成');
          } else {
            ElMessage.error(`文献解析失败: ${statusData.message}`);
          }
        }
      } catch (error) {
        console.error('获取任务状态失败', error);
        clearInterval(statusInterval);
        loading.value = false;
        ElMessage.error('获取任务状态失败');
      }
    }, 2000); // 每2秒查询一次

    ElMessage.success('开始解析文献');
  } catch (error) {
    loading.value = false;
    console.error('启动解析任务失败', error);
    ElMessage.error('启动解析任务失败: ' + (error.response?.data?.message || error.message));
  }
}

// 添加打开结果文件夹的方法
const openOutputFolder = () => {
  if (extractForm.savePath) {
    // 使用系统默认文件浏览器打开文件夹
    window.open('file:///' + extractForm.savePath.replace(/\\/g, '/'), '_blank');
  }
};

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

  ElMessage.success('开始生成知识图谱')
  // 此处调用后端API生成知识图谱
}

// 处理文件选择变化 (用于系统文件选择器)
const handleFileChange = (e, formObj, pathField) => {
  try {
    const files = e.target.files
    if (files && files.length > 0) {
      // 获取文件夹名称（取第一个文件的路径的父目录）
      const firstFile = files[0]
      if (firstFile.webkitRelativePath) {
        const folderPath = firstFile.webkitRelativePath.split('/')[0]

        // 在实际场景中，这个folderPath应该传递给后端，让后端处理保存
        // 在这里模拟一个完整路径，实际使用时应由后端处理
        const mockFullPath = `C:/Users/Downloads/${folderPath}`

        // 确认选择的目录
        ElMessageBox.confirm(
            `您已选择 "${folderPath}" 作为保存路径，确认使用该目录吗？`,
            '选择保存目录',
            {
              confirmButtonText: '确认',
              cancelButtonText: '取消',
              type: 'info'
            }
        ).then(() => {
          formObj[pathField] = mockFullPath
          ElMessage.success(`已选择保存路径: ${mockFullPath}`)
        }).catch(() => {
          ElMessage.info('已取消选择')
        })
      } else {
        ElMessageBox.alert('请选择一个有效的文件夹作为保存路径', '提示', {
          confirmButtonText: '确定',
          type: 'warning'
        })
      }
    }
  } catch (error) {
    console.debug('选择文件错误:', error)
    ElMessage.error('选择文件夹时发生错误')
  }
}

// 手动输入路径
const manualInputPath = async (formObj, pathField) => {
  try {
    const {value} = await ElMessageBox.prompt('请输入文件或目录的完整路径', '手动输入路径', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPattern: /.+/,
      inputErrorMessage: '路径不能为空'
    });

    if (value) {
      formObj[pathField] = value;
    }
  } catch (err) {
    // 用户取消输入，不做处理
  }
};

// 打开文件浏览器对话框
const openFileBrowser = (formObj, pathField, type = 'directory') => {
  currentTargetForm.value = formObj;
  currentTargetField.value = pathField;

  // 直接使用内置浏览器
  let title = '选择文件夹';
  if (formObj === extractForm) {
    title = pathField === 'literaturePath' ? '选择文献文件夹' : '选择结果保存位置';
  } else {
    title = '选择文件位置';
  }

  fileBrowserTitle.value = title;
  fileBrowserVisible.value = true;
};

// 处理文件浏览器选择路径
const handlePathSelected = (path) => {
  console.log('文件浏览器选择路径:', path);
  console.log('当前表单和字段:', currentTargetForm.value, currentTargetField.value);

  if (currentTargetForm.value && currentTargetField.value) {
    currentTargetForm.value[currentTargetField.value] = path;
    ElMessage.success(`已选择路径: ${path}`);

    // 确保关闭文件浏览器对话框
    fileBrowserVisible.value = false;
  } else {
    console.error('未找到目标表单或字段');
    ElMessage.error('选择路径失败: 未找到目标表单');
  }
};

// 显示文件选择器对话框
const showFileBrowser = (formObj, pathField) => {
  // 直接使用内置浏览器
  let title = '选择文件夹';
  if (formObj === extractForm) {
    title = pathField === 'literaturePath' ? '选择文献文件夹' : '选择结果保存位置';
  } else {
    title = pathField === 'knowledgeBasePath' ? '选择知识库位置' : '选择合成路线位置';
  }

  openFileBrowser(formObj, pathField, title);
};

// 触发文件选择 (系统文件选择器)
const openFileSelector = (elementId) => {
  const fileInput = document.getElementById(elementId)
  if (fileInput) {
    fileInput.click()
  }
}

// 需要自动刷新的页面列表（可以根据需要添加或删除）
const pagesNeedRefresh = [
  'data-import-monitor',              // 数据导入与监控中心
  'private/data-import-monitor',      // 私有数据导入监控
  // 如果其他页面也需要刷新，在这里添加路径
];

// 菜单选择处理
const handleMenuSelect = (key) => {
  activeTab.value = key;
  
  // 使用路由导航
  router.push(`/${key}`).then(() => {
    // 检查是否需要自动刷新
    if (pagesNeedRefresh.includes(key)) {
      // 刷新页面以确保数据正确加载
      window.location.reload();
    }
  });
};

// 监听路由变化更新activeTab
watch(
    () => route.path,
    (newPath) => {
      // 从路径中提取activeTab
      const pathParts = newPath.split('/').filter(part => part);
      if (pathParts.length >= 2) {
        activeTab.value = `${pathParts[0]}/${pathParts[1]}`;
      } else if (pathParts.length === 1) {
        activeTab.value = pathParts[0];
      }
    },
    {immediate: true}
);

// 获取当前用户信息
const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  if (userStr) {
    currentUser.value = JSON.parse(userStr);
  }
};

// 跳转到管理员页面
const goToAdmin = () => {
  router.push('/admin');
};

// 密码过期信息
const passwordExpiryInfo = ref({
  expiresInDays: null,
  expired: false,
  loading: false
})

// 获取当前用户密码状态
const getPasswordExpiryStatus = async () => {
  try {
    passwordExpiryInfo.value.loading = true;
    const response = await getCurrentUserExpiryStatus();
    console.log('密码状态API响应:', response); // 添加详细日志
    passwordExpiryInfo.value.expiresInDays = response.expiresInDays;
    passwordExpiryInfo.value.expired = response.expired;
    console.log('设置后的passwordExpiryInfo:', JSON.stringify(passwordExpiryInfo.value)); // 添加详细日志
  } catch (error) {
    console.error('获取密码过期信息失败:', error);
  } finally {
    passwordExpiryInfo.value.loading = false;
  }
};

// 跳转到修改密码页面
const goToChangePassword = () => {
  router.push('/me/change-password');
};

// 组件挂载时初始化
onMounted(() => {
  // 获取当前用户信息
  getCurrentUser();
  // 获取驱动器列表
  loadDrives();
  // 获取密码过期信息
  getPasswordExpiryStatus();
});
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <!-- 顶部密码状态栏 -->
    <div v-if="currentUser && passwordExpiryInfo.expiresInDays !== null" class="password-expiry-bar">
      <div class="password-expiry-info">
        <el-icon><Timer /></el-icon>
        <span>密码有效期剩余: {{ passwordExpiryInfo.expiresInDays }} 天</span>
      </div>
      <el-button type="primary" size="small" @click="goToChangePassword">
        <el-icon><Key /></el-icon>
        修改密码
      </el-button>
    </div>

    <div class="flex flex-1">
      <!-- 侧边栏 -->
      <el-menu
          class="sidebar-menu"
          :default-active="activeTab"
          background-color="#1f2d3d"
          text-color="#bfcbd9"
          active-text-color="#409EFF"
          :collapse="isCollapse"
          @select="(key) => handleMenuSelect(key)"
          mode="vertical"
      >
        <div class="logo-container">
          <span class="logo-text">乙烯齐聚研究平台</span>
        </div>

        <!-- 公用知识库 -->
        <el-sub-menu index="public-knowledge" class="menu-group">
          <template #title>
            <el-icon>
              <Document/>
            </el-icon>
            <span class="menu-title">公用知识库</span>
          </template>
          <el-menu-item index="public/literature-search" class="sub-menu-item">
            <span class="sub-menu-title">文献检索下载</span>
          </el-menu-item>
          <el-menu-item index="public/extract" class="sub-menu-item">
            <span class="sub-menu-title">公有文献解析</span>
          </el-menu-item>
        </el-sub-menu>

        <!-- 公共解析知识库 -->
        <el-sub-menu index="public-parsed" class="menu-group">
          <template #title>
            <el-icon>
              <Document/>
            </el-icon>
            <span class="menu-title">公共解析知识库</span>
          </template>
          <el-menu-item index="data-import-monitor" class="sub-menu-item">
            <span class="sub-menu-title">数据导入与监控中心</span>
          </el-menu-item>
          <el-menu-item index="public-parsed/database" class="sub-menu-item">
            <span class="sub-menu-title">解析数据浏览</span>
          </el-menu-item>
        </el-sub-menu>

        <!-- 自有文献库 -->
        <el-sub-menu index="private-library" class="menu-group">
          <template #title>
            <el-icon>
              <Folder/>
            </el-icon>
            <span class="menu-title">自有文献库</span>
          </template>
          <el-menu-item index="private/upload" class="sub-menu-item">
            <span class="sub-menu-title">文献上传管理</span>
          </el-menu-item>
          <el-menu-item index="private/list" class="sub-menu-item">
            <span class="sub-menu-title">文献列表浏览</span>
          </el-menu-item>
          <el-menu-item index="private/extract" class="sub-menu-item">
            <span class="sub-menu-title">自有文献解析</span>
          </el-menu-item>
          <el-menu-item index="private/csv" class="sub-menu-item">
            <span class="sub-menu-title">私人CSV数据</span>
          </el-menu-item>
        </el-sub-menu>

        <!-- 私有解析知识库 -->
        <el-sub-menu index="private-parsed" class="menu-group">
          <template #title>
            <el-icon>
              <Document/>
            </el-icon>
            <span class="menu-title">私有解析知识库</span>
          </template>
          <el-menu-item index="private/data-import-monitor" class="sub-menu-item">
            <span class="sub-menu-title">数据导入与监控中心</span>
          </el-menu-item>
          <el-menu-item index="private/database" class="sub-menu-item">
            <span class="sub-menu-title">解析数据浏览</span>
          </el-menu-item>
        </el-sub-menu>

        <!-- 催化剂设计 -->
        <el-menu-item index="catalyst-design" class="menu-item">
          <el-icon>
            <SetUp/>
          </el-icon>
          <template #title>
            <span class="menu-title">催化剂设计</span>
          </template>
        </el-menu-item>

        <!-- SMILES测试 -->
        <el-menu-item index="smiles-test" class="menu-item">
          <el-icon>
            <Monitor/>
          </el-icon>
          <template #title>
            <span class="menu-title">SMILES测试</span>
          </template>
        </el-menu-item>

        <!-- 强化学习分子生成 -->
        <el-menu-item index="reinforce-generation" class="menu-item">
          <el-icon>
            <MagicStick/>
          </el-icon>
          <template #title>
            <span class="menu-title">强化学习分子生成</span>
          </template>
        </el-menu-item>

        <!-- QSAR模型训练 -->
        <el-menu-item index="reinforce-training" class="menu-item">
          <el-icon>
            <SetUp/>
          </el-icon>
          <template #title>
            <span class="menu-title">QSAR模型训练</span>
          </template>
        </el-menu-item>

        <!-- 管理员入口 -->
        <el-menu-item 
          v-if="currentUser && currentUser.role === 'ADMIN'"
          index="admin" 
          class="menu-item admin-menu-item"
          @click="goToAdmin"
        >
          <el-icon>
            <SetUp/>
          </el-icon>
          <template #title>
            <span class="menu-title">管理员控制台</span>
          </template>
        </el-menu-item>

        <div class="sidebar-footer">
          <el-tooltip content="折叠菜单" placement="right">
            <el-button type="text" @click="isCollapse = !isCollapse" class="collapse-btn">
              <el-icon>
                <component :is="isCollapse ? 'Expand' : 'Fold'"/>
              </el-icon>
            </el-button>
          </el-tooltip>
        </div>
      </el-menu>

      <!-- 自定义文件浏览器对话框 -->
      <FileBrowser
          v-model:visible="fileBrowserVisible"
          :title="fileBrowserTitle"
          @path-selected="handlePathSelected"
          @close="fileBrowserVisible = false"
      />

      <!-- 右侧内容区域 -->
      <main class="flex-1 bg-gray-100 min-h-screen">
        <router-view />
      </main>
    </div>
  </div>
</template>

<style>
/* ElementPlus的CSS已在main.js中全局引入 */
.input-with-select .el-input-group__append {
  background-color: #409eff;
  border-color: #409eff;
  color: #fff;
}

.path-selector {
  display: flex;
  align-items: center;
  width: 100%;
}

.path-selector .el-input {
  flex: 1;
}

/* 侧边栏样式 */
.sidebar-menu {
  height: 100vh;
  border-right: none;
  transition: width 0.3s;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
}

.sidebar-menu:not(.el-menu--collapse) {
  width: 210px;
}

.el-menu--collapse {
  width: 64px;
}

.logo-container {
  height: 60px;
  padding: 10px 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background-color: #192a3e;
  border-bottom: 1px solid #283a49;
}

.logo-text {
  font-size: 16px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  color: #eaeaea;
}

.menu-item {
  margin-top: 4px;
  margin-bottom: 4px;
  border-left: 3px solid transparent;
}

.menu-item.is-active {
  background-color: #283a49 !important;
  border-left: 3px solid #409EFF;
}

.menu-title {
  font-size: 14px;
  font-weight: 500;
  margin-left: 4px;
}

.sub-menu-item {
  margin-top: 2px;
  margin-bottom: 2px;
  border-left: 3px solid transparent;
}

.sub-menu-item.is-active {
  background-color: #283a49 !important;
  border-left: 3px solid #409EFF;
}

.sub-menu-title {
  font-size: 13px;
  font-weight: 400;
  margin-left: 4px;
}

.sidebar-footer {
  position: absolute;
  bottom: 0;
  width: 100%;
  height: 50px;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #192a3e;
  border-top: 1px solid #283a49;
}

.collapse-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: all 0.3s;
}

.collapse-btn:hover {
  background-color: #283a49;
  color: #fff;
}

.sidebar-footer .el-button {
  color: #bfcbd9;
}

.admin-menu-item {
  background-color: #2d3748 !important;
  border-left: 3px solid #e53e3e !important;
}

.admin-menu-item:hover {
  background-color: #4a5568 !important;
}

.admin-menu-item .menu-title {
  color: #e53e3e !important;
  font-weight: 600;
}

/* 密码过期提醒样式 */
.password-expiry-bar {
  background-color: #f0f9ff;
  border-bottom: 1px solid #e0e7ff;
  padding: 8px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.password-expiry-info {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #1e40af;
  font-size: 14px;
}

.password-expiry-info .el-icon {
  font-size: 16px;
}
</style> 