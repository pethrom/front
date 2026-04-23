# 文献下载系统部署指南

本文档提供了文献下载系统的完整部署和使用说明。

## 1. 系统概述

文献下载系统由三部分组成：
1. Python脚本：处理文献检索和下载
2. Spring Boot后端：提供API接口
3. Vue.js前端：提供用户界面

## 2. 系统要求

### 2.1 软件要求

- Java 17 或更高版本
- Python 3.8 或更高版本
- Node.js 16+ 
- npm 7+

### 2.2 Python依赖

- Playwright
- Chromium浏览器（由Playwright安装）

## 3. 快速部署

我们提供了自动化部署脚本，支持Windows和Linux/Mac系统。

### 3.1 Windows系统

1. 确保已安装Java、Python和Node.js
2. 打开命令提示符（以管理员身份运行）
3. 执行部署脚本：
   ```
   deploy.bat [development|production]
   ```
   默认为development模式

4. 启动系统：
   ```
   start-backend.bat
   start-frontend.bat
   ```

### 3.2 Linux/Mac系统

1. 确保已安装Java、Python和Node.js
2. 打开终端
3. 执行部署脚本：
   ```bash
   ./deploy.sh [development|production]
   ```
   默认为development模式

4. 启动系统：
   ```bash
   ./start-backend.sh
   ./start-frontend.sh
   ```

## 4. 手动部署步骤

如果自动部署脚本不适合您的环境，您也可以按照以下步骤手动部署：

### 4.1 Python环境配置

```bash
# 安装依赖
pip install playwright
python -m playwright install chromium

# 设置脚本目录
mkdir -p /path/to/scripts
cp -r literature_downloader.py /path/to/scripts/
chmod +x /path/to/scripts/literature_downloader.py
```

### 4.2 后端部署

1. 配置`application.properties`：
   ```properties
   # 文献下载相关配置
   literature.download.script-path=/path/to/scripts/literature_downloader.py
   literature.download.temp-dir=/path/to/temp
   literature.download.default-output-path=/path/to/downloads
   ```

2. 构建并启动后端：
   ```bash
   cd yixiback
   ./mvnw clean package
   java -jar target/yixiback.jar
   ```

### 4.3 前端部署

1. 配置环境变量：
   ```
   VITE_API_BASE_URL=http://localhost:8080/api
   VITE_DEFAULT_DOWNLOAD_PATH=/path/to/downloads
   ```

2. 构建并启动前端：
   ```bash
   npm install
   npm run build  # 生产模式
   # 或
   npm run dev    # 开发模式
   ```

## 5. 配置说明

### 5.1 开发与生产环境

- **开发环境**：
  - 前端启动于：http://localhost:5173
  - 后端启动于：http://localhost:8080
  - 文件保存路径：用户目录下的yixi文件夹

- **生产环境**：
  - 前端需部署到Web服务器
  - 后端启动于：http://服务器IP:8080
  - 文件保存路径：/opt/yixi（Linux）或D:\opt\yixi（Windows）

### 5.2 文件路径配置

可以在以下文件中修改关键路径配置：
- 后端：`yixiback/src/main/resources/application.properties`
- 前端：`.env.development`或`.env.production`

## 6. 使用方法

1. 启动后端和前端服务
2. 浏览器访问前端地址
3. 导航到"文献"页面
4. 选择搜索方式（DOI、关键词或标题）
5. 输入搜索内容
6. 选择出版商
7. 指定下载路径
8. 点击"开始下载"

## 7. 故障排除

### 7.1 批处理文件显示乱码

如果您在Windows环境下遇到批处理文件显示乱码问题：
- 确保批处理文件以UTF-8编码保存
- 在批处理文件开头添加`chcp 65001`命令

### 7.2 Python脚本执行失败

如果Python脚本执行失败：
1. 检查是否安装了Playwright：`pip install playwright`
2. 检查是否安装了Chromium：`python -m playwright install chromium`
3. 检查脚本路径是否正确配置

### 7.3 API连接失败

如果无法连接到API：
1. 确认后端服务是否正常运行
2. 检查CORS配置是否正确
3. 检查API基础URL是否正确配置

## 8. 维护与更新

### 8.1 Python脚本更新

当外部团队提供Python脚本更新时，请按照以下步骤操作：
1. 备份当前脚本
2. 分析新旧版本差异
3. 更新脚本，保留我们的修改
4. 测试更新后的脚本

详细说明请参考`docs/integration/06_PYTHON_MAINTENANCE.md`。

### 8.2 系统更新

系统更新流程：
1. 停止当前服务
2. 备份当前版本
3. 部署新版本
4. 启动服务并测试

详细说明请参考`docs/integration/05_DEPLOYMENT.md`的更新流程部分。

## 9. 相关文档

- [Python脚本集成](docs/integration/01_PYTHON_INTEGRATION.md)
- [后端服务开发](docs/integration/02_BACKEND_SERVICES.md)
- [前端组件开发](docs/integration/03_FRONTEND_COMPONENTS.md)
- [API集成](docs/integration/04_API_INTEGRATION.md)
- [系统配置与部署](docs/integration/05_DEPLOYMENT.md)
- [Python脚本维护](docs/integration/06_PYTHON_MAINTENANCE.md) 