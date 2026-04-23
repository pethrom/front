# PDF文献解析集成技术规范

## 系统架构

```
[前端]                     [后端]                        [外部脚本]
+-----------------+       +--------------------+       +------------------+
| yixifront        +------>+  yixiback         +------>+ pdf_extractor    |
| (Vue.js)         |       |  (Spring Boot)    |       | (Python)         |
+-----------------+       +--------------------+       +------------------+
```

## 核心组件

### 前端 (yixifront)
- **UI组件**: Dashboard.vue (文献解析选项卡)
- **API服务**: src/api/extract.js
- **通信协议**: REST API (HTTP/JSON)

### 后端 (yixiback)
- **API控制器**: ExtractController.java
- **服务层**: ExtractService.java
- **配置**: application.properties/yml

### 外部脚本 (pdf_extractor)
- **主处理脚本**: auto_process.py (需修改支持命令行参数)
- **配置文件**: system_message.txt, user_examples.txt, assistant_examples.txt
- **环境依赖**: conda env (rolmocr)

## 接口定义

### 前端到后端

#### 开始解析任务
- **URL**: /api/extract/start
- **Method**: POST
- **请求体**:
  ```json
  {
    "literaturePath": "D:/path/to/literature/folder",
    "savePath": "D:/path/to/save/folder"
  }
  ```
- **响应体**:
  ```json
  {
    "taskId": "uuid-string",
    "status": "started"
  }
  ```

#### 获取任务状态
- **URL**: /api/extract/status/{taskId}
- **Method**: GET
- **响应体**:
  ```json
  {
    "id": "uuid-string",
    "status": "running|completed|failed|error",
    "progress": 75,
    "message": "正在解析文献，完成: 75%",
    "currentFile": "example.pdf"
  }
  ```

### 后端到外部脚本

#### 命令行接口
```
python auto_process.py --input <文献文件夹路径> --output <保存路径>
```

#### 外部脚本输出格式
脚本输出特定格式的日志，后端通过解析控制台输出来更新任务状态:
- 进度信息: `处理进度: 75%`
- 文件信息: `处理文件: example.pdf`
- 完成信息: `处理完成！`

## 技术约束

1. **兼容性要求**
   - Python 3.9+
   - Spring Boot 3.x
   - Vue.js 3.x
   - Windows/Linux 跨平台支持

2. **依赖管理**
   - Python: conda环境 (rolmocr)
   - Java: Maven
   - JavaScript: npm

3. **文件系统访问**
   - 需要对指定目录的读写权限
   - 支持网络路径和本地路径

4. **安全性考虑**
   - 路径格式验证防止路径遍历攻击
   - API权限控制 (未来可添加)

## 部署要求

1. **环境准备**
   - JDK 17+
   - Python 3.9+
   - Conda (Miniconda或Anaconda)
   - Node.js 16+

2. **配置要求**
   - 脚本路径配置
   - Python环境配置
   - 端口配置

3. **资源需求**
   - 内存: 至少4GB (推荐8GB+)
   - 存储: 根据处理文献量估算 (推荐5GB+)
   - CPU: 至少2核心 (推荐4核心+)

## 维护考虑

1. **日志记录**
   - 任务启动、进度和完成记录
   - 错误捕获和详细异常信息
   - 脚本输出完整记录

2. **升级策略**
   - 脚本路径配置化，便于替换新版本
   - 接口设计保持兼容性
   - 版本控制和回滚机制 