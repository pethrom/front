import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from '../views/Dashboard.vue'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import AdminDashboard from '../views/AdminDashboard.vue'
import AdminChangePassword from '../views/AdminChangePassword.vue'
import { getCurrentUser } from '../api/auth'
import { getTokenData } from '../utils/auth'

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: Dashboard,
    meta: { requiresAuth: true },
    children: [
      // 公用知识库
      {
        path: 'public/literature-search',
        name: 'PublicLiteratureSearch',
        component: () => import('../components/LiteratureSearch.vue'),
        meta: { title: '文献检索下载' }
      },
      {
        path: 'public/extract',
        name: 'PublicExtract',
        component: () => import('../components/PublicExtract.vue'),
        meta: { title: '公有文献解析' }
      },
      
      // 公共解析知识库
      {
        path: 'data-import-monitor',
        name: 'DataImportMonitor',
        component: () => import('../views/DataImportMonitor.vue'),
        meta: { title: '数据导入与监控中心' }
      },
      {
        path: 'public-parsed/database',
        name: 'PublicParsedDatabase',
        component: () => import('../views/PublicDatabase.vue'),
        meta: { title: '解析数据浏览' }
      },
      {
        path: 'public-parsed/database/detail/:id',
        name: 'PublicParsedDatabaseDetail',
        component: () => import('../views/PublicDatabaseDetail.vue'),
        meta: { title: '解析数据详情' }
      },
      
      // 自有文献库
      {
        path: 'private/upload',
        name: 'PrivateUpload',
        component: () => import('../components/PrivateUpload.vue'),
        meta: { title: '文献上传管理' }
      },
      {
        path: 'private/list',
        name: 'PrivateList',
        component: () => import('../components/PrivateList.vue'),
        meta: { title: '文献列表浏览' }
      },
      {
        path: 'private/extract',
        name: 'PrivateExtract',
        component: () => import('../components/PrivateExtract.vue'),
        meta: { title: '自有文献解析' }
      },
      {
        path: 'private/data-import-monitor',
        name: 'PrivateDataImportMonitor',
        component: () => import('../views/PrivateDataImportMonitor.vue'),
        meta: { title: '私有数据导入监控' }
      },
      {
        path: 'private/csv',
        name: 'PrivateCsvUpload',
        component: () => import('../views/PrivateCsvData/PrivateCsvUpload.vue'),
        meta: { title: '私人CSV数据上传' }
      },
      {
        path: 'private/csv/:id',
        name: 'PrivateCsvDetail',
        component: () => import('../views/PrivateCsvData/PrivateCsvDetail.vue'),
        meta: { title: 'CSV数据详情' }
      },
      
      // 私有解析知识库
      {
        path: 'private/database',
        name: 'PrivateDatabase',
        component: () => import('../views/PrivateDatabase.vue'),
        meta: { title: '私有解析数据浏览' }
      },
      {
        path: 'private/database/detail/:id',
        name: 'PrivateDatabaseDetail',
        component: () => import('../views/PrivateDatabaseDetail.vue'),
        meta: { title: '私有解析数据详情' }
      },
      
      // 原有功能
      {
        path: 'catalyst-design',
        name: 'CatalystDesign',
        component: () => import('../components/CatalystDesign.vue'),
        meta: { title: '催化剂设计' }
      },
      {
        path: 'smiles-test',
        name: 'SmilesTest',
        component: () => import('../components/SmilesTest.vue'),
        meta: { title: 'SMILES测试' }
      },
      
      // 强化学习功能
      {
        path: 'reinforce-generation',
        name: 'ReinforceGeneration',
        component: () => import('../components/ReinforceGeneration.vue'),
        meta: { title: '强化学习分子生成' }
      },
      {
        path: 'reinforce-training',
        name: 'ReinforceTraining',
        component: () => import('../components/ReinforceTrainingConfig.vue'),
        meta: { title: 'QSAR模型训练' }
      }
    ]
  },
  {
    path: '/about',
    name: 'About',
    component: () => import('../views/About.vue')
  },
  {
    path: '/login',
    name: 'Login',
    component: Login
  },
  {
    path: '/register',
    name: 'Register',
    component: Register
  },
  {
    path: '/me/change-password',
    name: 'ChangePassword',
    component: () => import('../views/ChangePassword.vue'),
    meta: { requiresAuth: true }
  },

  {
    path: '/admin',
    name: 'AdminDashboard',
    component: AdminDashboard,
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/admin/change-password',
    name: 'AdminChangePassword',
    component: AdminChangePassword,
    meta: { requiresAuth: true, requiresAdmin: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 全局前置守卫
router.beforeEach(async (to, from, next) => {
  if (to.matched.some(record => record.meta.requiresAuth)) {
    const currentUser = getCurrentUser();
    
    if (!currentUser) {
      next({
        path: '/login',
        query: { redirect: to.fullPath }
      });
    } else {
      // 检查是否需要强制修改密码
      const tokenData = getTokenData();
      console.log('tokenData:', tokenData);
      if (tokenData && tokenData.forcePasswordChange) {
        console.log('检测到forcePasswordChange，但允许用户继续访问');
        // 将状态存储在localStorage中，以便在全局组件中显示提示
        localStorage.setItem('passwordChangeRequired', 'true');
        if (tokenData.passwordExpired) {
          localStorage.setItem('passwordChangeReason', 'PASSWORD_EXPIRED');
        } else {
          localStorage.setItem('passwordChangeReason', 'ADMIN_RESET');
        }
        
        // 不再强制跳转，允许用户继续访问
      }
      
      if (to.matched.some(record => record.meta.requiresAdmin)) {
        // 检查管理员权限
        if (currentUser.role !== 'ADMIN') {
          next({ path: '/' }); // 重定向到首页
        } else {
          next();
        }
      } else {
        // 如果是管理员访问普通页面，重定向到管理员控制台
        if (currentUser.role === 'ADMIN' && to.path === '/') {
          next({ path: '/admin' });
        } else {
          next();
        }
      }
    }
  } else {
    next();
  }
});

export default router