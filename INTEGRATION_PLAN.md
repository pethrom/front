# Literature Downloader 集成计划

本文档提供了将 literature_downloader 集成到现有前后端系统的完整步骤指南。

## 集成概述

我们将把文献检索和下载功能集成到现有的 Yixi 前后端系统中，主要包括：

1. 后端：创建新的 Java 服务接口调用 Python 脚本
2. 前端：开发新的文献搜索/下载界面，集成到现有 Dashboard
3. 数据流：实现前后端的数据交互和文件管理

## 详细实施计划

集成过程分为以下几个主要步骤，每个步骤有详细的操作指南：

1. [Python 脚本集成](./docs/integration/01_PYTHON_INTEGRATION.md)
2. [后端服务开发](./docs/integration/02_BACKEND_SERVICES.md)
3. [前端组件开发](./docs/integration/03_FRONTEND_COMPONENTS.md)
4. [前后端交互](./docs/integration/04_API_INTEGRATION.md)
5. [系统配置与部署](./docs/integration/05_DEPLOYMENT.md)
6. [Python 脚本维护](./docs/integration/06_PYTHON_MAINTENANCE.md)

## 依赖关系

- Java 17
- Spring Boot 3.4.4
- Python 3.8+
- Playwright
- Vue.js 3
- Element Plus UI

## 集成后的功能

- 通过 DOI、关键词或标题搜索文献
- 选择出版商和下载路径
- 异步执行下载任务
- 显示下载进度和状态
- 管理下载历史
- 直接打开已下载文献

## 目录结构变更

```
yixifront/                        # 前端项目
├── src/
│   ├── components/
│   │   └── LiteratureSearch.vue  # 新增：文献搜索组件
│   ├── views/
│   │   └── Literature.vue        # 新增：文献页面
│   └── api/
│       └── literature.js         # 新增：文献API接口

yixiback/                         # 后端项目
├── src/main/
│   ├── java/.../
│   │   ├── controller/
│   │   │   └── LiteratureController.java  # 新增：文献控制器
│   │   └── service/
│   │       └── LiteratureService.java     # 新增：文献服务
│   └── resources/
│       └── scripts/
│           ├── literature_downloader/     # 修改后的Python脚本
│           └── original_literature_downloader/  # 备份原始脚本
```

请按照各个文档中详细的步骤进行实施。每个文档包含了具体的代码示例和注意事项。 