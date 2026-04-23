# Python脚本接入后端架构说明

## 整体架构

我们将PDF提取脚本(`pdf_extractor`)集成到Spring Boot后端(`yixiback`)的方式如下：

1.  **文件结构**：
    *   将Python脚本放入了后端项目的resources目录：`yixiback/src/main/resources/scripts/pdf_extractor/`
    *   主脚本文件为`auto_process.py`，同时还有配置文件如`system_message.txt`等

2.  **后端接口层**：
    *   创建了`ExtractController.java`处理前端请求
    *   提供了API端点用于启动解析任务和查询任务状态

3.  **后端服务层**：
    *   实现了`ExtractService.java`处理解析业务逻辑
    *   负责调用Python脚本、监控进度、返回结果

4.  **前端交互**：
    *   前端通过`extract.js` API模块调用后端接口
    *   在`Dashboard.vue`中集成了文献解析UI界面
    *   使用`FileDownloadSelector`组件选择文件路径

## 脚本调用流程

1.  **启动解析任务**：
    *   前端调用`startExtraction(params)`发送用户选择的文献路径和保存路径
    *   后端`ExtractController`接收请求，转给`ExtractService`处理
    *   服务生成唯一的`taskId`并返回给前端

2.  **执行Python脚本**：
    *   `ExtractService`异步执行任务，通过`ProcessBuilder`启动Python脚本
    *   使用命令如：`cmd.exe /c conda run -n rolmocr python path/to/auto_process.py --input inputPath --output outputPath`
    *   脚本执行中的输出被实时捕获用于更新进度

3.  **进度监控与状态更新**：
    *   前端定期轮询后端获取任务状态
    *   Python脚本输出的"处理进度"等信息被解析用于更新任务进度
    *   任务完成或失败时更新状态并通知前端

4.  **配置管理**：
    *   脚本路径、Python环境、基础目录等配置保存在`application.properties`
    *   使用绝对路径：`D:/myproject/yixiback/yixiback/src/main/resources/scripts/pdf_extractor/`

## 关键组件详解

1.  **`ExtractService`核心方法**：
    *   `startExtraction`: 初始化任务，返回`taskId`
    *   `executeExtractionTask`: 异步执行Python脚本
    *   `buildCommand`: 构建执行脚本的命令行
    *   `updateTaskStatus`: 解析脚本输出更新任务状态

2.  **Python脚本设计**：
    *   使用`argparse`处理命令行参数(`--input`和`--output`)
    *   输出处理进度信息方便后端捕获
    *   处理错误并通过合适的退出码告知后端

3.  **环境管理**：
    *   使用conda环境(`rolmocr`)隔离依赖
    *   `requirements.txt`定义了所需Python包

## 前后端数据流

```mermaid
flowchart TD
    A[用户界面] --> B(FileDownloadSelector);
    B --> C{extractForm};
    C --> D[前端API (extract.js)];
    D --> E[后端API (ExtractController)];
    E --> F[ExtractService];
    F --> G[ProcessBuilder];
    G --> H[Python脚本];
    H --> I{Python脚本处理结果};
    I --> F;
    F --> J[任务状态API];
    J --> K[前端显示进度和结果];
```

这种架构方式使得前端、后端和Python脚本各自负责自己的职责，同时又能通过标准接口和数据格式进行有效沟通，实现了系统的解耦和可维护性。 