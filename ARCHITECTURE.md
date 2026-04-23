# Yixi Frontend 项目架构

## 技术栈

- **Vue.js 3** - 前端框架
- **Vue Router 4** - 路由管理
- **Element Plus** - UI组件库
- **Axios** - HTTP客户端
- **Vite** - 构建工具
- **TailwindCSS** - CSS工具库

## 项目结构

```
yixifront/
├── public/              # 静态资源目录
├── src/                 # 源代码
│   ├── api/             # API请求
│   ├── assets/          # 静态资源（图片，样式等）
│   ├── components/      # 可复用组件
│   │   ├── FileBrowser.vue         # 文件浏览器组件
│   │   ├── FileDownloadSelector.vue # 文件下载选择器组件
│   │   └── HelloWorld.vue          # 示例组件
│   ├── router/          # 路由配置
│   ├── views/           # 页面视图
│   │   ├── Dashboard.vue          # 主控制台视图
│   │   ├── FileDownloadDemo.vue   # 文件下载演示视图
│   │   ├── About.vue              # 关于页面
│   │   └── Home.vue               # 首页
│   ├── App.vue          # 根组件
│   └── main.js          # 入口文件
├── index.html           # HTML入口
├── package.json         # 项目依赖
├── vite.config.js       # Vite配置
└── tailwind.config.js   # TailwindCSS配置
```

## 主要功能模块

### 文件系统浏览

- **FileBrowser.vue** - 提供文件系统浏览功能，包括浏览目录、查看文件信息等
- **FileDownloadSelector.vue** - 提供文件下载选择功能

### 视图页面

- **Dashboard.vue** - 主控制台界面，集成文件浏览等功能
- **FileDownloadDemo.vue** - 文件下载功能演示
- **Home.vue** - 应用首页
- **About.vue** - 关于页面

## 通信交互

- 使用Axios进行HTTP请求，与后端API进行通信
- 主要与后端的文件系统相关API交互，如浏览目录、获取文件信息等

## 样式与主题

- 使用Element Plus提供基础UI组件和样式
- 结合TailwindCSS进行自定义样式开发 