# 步骤2: 后端服务开发

本文档介绍如何在Spring Boot后端开发新的服务和控制器，以支持文献下载功能。

## 2.1 创建文献下载服务

创建`LiteratureService.java`处理文献下载相关逻辑：

```java
package com.example.yixiback.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.*;
import java.util.*;
import java.util.concurrent.*;

@Service
public class LiteratureService {

    private static final Logger log = LoggerFactory.getLogger(LiteratureService.class);
    
    // 维护下载任务状态
    private final Map<String, Map<String, Object>> taskStatus = new ConcurrentHashMap<>();
    
    @Autowired
    private FileSystemService fileSystemService;
    
    /**
     * 开始文献下载任务
     */
    public Map<String, Object> startDownload(String searchTerm, String searchType, 
                                           String publisher, String outputPath) {
        // 生成任务ID
        String taskId = UUID.randomUUID().toString();
        
        // 初始化任务状态
        Map<String, Object> status = new HashMap<>();
        status.put("id", taskId);
        status.put("status", "initializing");
        status.put("progress", 0);
        status.put("message", "正在初始化下载任务...");
        taskStatus.put(taskId, status);
        
        // 确保输出目录存在
        ensureOutputDirectoryExists(outputPath);
        
        // 异步执行下载任务
        CompletableFuture.runAsync(() -> {
            executeDownloadTask(taskId, searchTerm, searchType, publisher, outputPath);
        });
        
        return Map.of(
            "taskId", taskId,
            "status", "started"
        );
    }
    
    /**
     * 获取任务状态
     */
    public Map<String, Object> getTaskStatus(String taskId) {
        return taskStatus.getOrDefault(taskId, Map.of(
            "status", "not_found",
            "message", "任务不存在"
        ));
    }
    
    /**
     * 确保输出目录存在
     */
    private void ensureOutputDirectoryExists(String path) {
        if (!fileSystemService.pathExists(path)) {
            fileSystemService.createDirectory(path);
            log.info("Created output directory: {}", path);
        }
    }
    
    /**
     * 执行下载任务
     */
    private void executeDownloadTask(String taskId, String searchTerm, String searchType, 
                                   String publisher, String outputPath) {
        ProcessBuilder processBuilder = new ProcessBuilder();
        Map<String, Object> status = taskStatus.get(taskId);
        
        try {
            // 准备Python脚本路径
            String scriptPath = getScriptPath();
            
            // 构建命令
            List<String> command = buildCommand(scriptPath, searchTerm, searchType, publisher, outputPath);
            processBuilder.command(command);
            
            // 更新任务状态
            status.put("status", "running");
            status.put("message", "正在执行下载任务...");
            
            // 启动进程
            Process process = processBuilder.start();
            
            // 读取输出流
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream()))) {
                
                String line;
                while ((line = reader.readLine()) != null) {
                    // 解析JSON输出更新状态
                    updateTaskStatus(taskId, line);
                }
            }
            
            // 等待进程完成
            int exitCode = process.waitFor();
            
            if (exitCode == 0) {
                status.put("status", "completed");
                status.put("message", "下载完成");
                status.put("progress", 100);
            } else {
                status.put("status", "failed");
                status.put("message", "下载失败，错误代码: " + exitCode);
            }
            
        } catch (Exception e) {
            log.error("Error executing download task", e);
            status.put("status", "error");
            status.put("message", "执行下载任务时出错: " + e.getMessage());
        }
    }
    
    /**
     * 获取脚本路径
     */
    private String getScriptPath() {
        // 根据实际部署情况调整
        return "src/main/resources/scripts/literature_downloader/literature_downloader.py";
    }
    
    /**
     * 构建命令行
     */
    private List<String> buildCommand(String scriptPath, String searchTerm, String searchType, 
                                    String publisher, String outputPath) {
        List<String> command = new ArrayList<>();
        command.add("python");
        command.add(scriptPath);
        
        // 根据搜索类型添加不同参数
        if ("doi".equals(searchType)) {
            command.add("--doi");
        } else if ("keyword".equals(searchType)) {
            command.add("--keyword");
        } else if ("title".equals(searchType)) {
            command.add("--title");
        }
        command.add(searchTerm);
        
        command.add("--publisher");
        command.add(publisher);
        
        command.add("--output");
        command.add(outputPath);
        
        command.add("--headless");
        
        return command;
    }
    
    /**
     * 更新任务状态
     */
    private void updateTaskStatus(String taskId, String jsonLine) {
        try {
            // 解析JSON输出
            // 此处需要引入JSON解析库，如Jackson
            // ObjectMapper mapper = new ObjectMapper();
            // Map<String, Object> progress = mapper.readValue(jsonLine, Map.class);
            
            // 更新任务状态
            // Map<String, Object> status = taskStatus.get(taskId);
            // status.put("status", progress.get("status"));
            // status.put("message", progress.get("message"));
            // status.put("progress", progress.get("percentage"));
            // if (progress.containsKey("file_path")) {
            //     status.put("filePath", progress.get("file_path"));
            // }
        } catch (Exception e) {
            log.warn("Error parsing JSON output: {}", jsonLine, e);
        }
    }
}
```

## 2.2 创建文献下载控制器

创建`LiteratureController.java`提供API接口：

```java
package com.example.yixiback.controller;

import com.example.yixiback.service.LiteratureService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/literature")
@CrossOrigin(origins = "http://localhost:3000", allowedHeaders = "*", 
             methods = {RequestMethod.GET, RequestMethod.POST})
public class LiteratureController {

    @Autowired
    private LiteratureService literatureService;
    
    /**
     * 开始下载任务
     */
    @PostMapping("/download")
    public ResponseEntity<Map<String, Object>> startDownload(@RequestBody Map<String, String> request) {
        String searchTerm = request.get("searchTerm");
        String searchType = request.get("searchType");
        String publisher = request.get("publisher");
        String outputPath = request.get("outputPath");
        
        Map<String, Object> result = literatureService.startDownload(
            searchTerm, searchType, publisher, outputPath);
        
        return ResponseEntity.ok(result);
    }
    
    /**
     * 获取任务状态
     */
    @GetMapping("/status/{taskId}")
    public ResponseEntity<Map<String, Object>> getTaskStatus(@PathVariable String taskId) {
        Map<String, Object> status = literatureService.getTaskStatus(taskId);
        return ResponseEntity.ok(status);
    }
}
```

## 2.3 添加依赖

在`pom.xml`中添加必要的依赖：

```xml
<!-- 添加JSON处理依赖 -->
<dependency>
    <groupId>com.fasterxml.jackson.core</groupId>
    <artifactId>jackson-databind</artifactId>
</dependency>
```

## 2.4 配置文件

添加配置文件`application.properties`中的相关配置：

```properties
# 文献下载相关配置
literature.download.script-path=src/main/resources/scripts/literature_downloader/literature_downloader.py
literature.download.python-path=python
literature.download.default-output-path=D:/downloads/literature
```

## 2.5 测试API

使用Postman或其他工具测试API:

1. 开始下载任务:
   ```
   POST http://localhost:8080/api/literature/download
   Content-Type: application/json
   
   {
     "searchTerm": "10.1021/acscatal.0c01234",
     "searchType": "doi",
     "publisher": "acs",
     "outputPath": "D:/downloads"
   }
   ```

2. 检查任务状态:
   ```
   GET http://localhost:8080/api/literature/status/{taskId}
   ``` 