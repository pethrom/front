# PDF文献解析器集成计划

## 概述

本文档详细说明如何将yixifront前端的"文献解析"功能与pdf_extractor Python脚本集成到yixiback后端服务中。集成后，用户可以通过前端界面选择文件夹，触发后端调用pdf_extractor脚本进行文献解析，并将结果保存到指定位置。

## 系统组件

1. **前端组件**：
   - `Dashboard.vue` 中的文献解析选项卡
   - `FileDownloadSelector.vue` 提供文件夹选择功能

2. **后端组件**：
   - 待创建的 `ExtractController.java` 处理API请求
   - 待创建的 `ExtractService.java` 实现业务逻辑
   - 已有的 `FileSystemService.java` 提供文件系统操作

3. **外部脚本**：
   - `pdf_extractor/auto_process.py` 主处理脚本
   - 其他相关配置和依赖文件

## 实施步骤

### 1. 后端API开发

#### 1.1 创建ExtractController

在 `com.example.yixiback.controller` 包中创建 `ExtractController.java`：

```java
package com.example.yixiback.controller;

import com.example.yixiback.service.ExtractService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Map;

@RestController
@RequestMapping("/api/extract")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173", "http://localhost:8080"}, 
             allowedHeaders = "*", 
             methods = {RequestMethod.GET, RequestMethod.POST})
public class ExtractController {

    private static final Logger log = LoggerFactory.getLogger(ExtractController.class);

    @Autowired
    private ExtractService extractService;
    
    /**
     * 开始文献解析任务
     */
    @PostMapping("/start")
    public ResponseEntity<Map<String, Object>> startExtraction(@RequestBody Map<String, String> request) {
        log.info("收到文献解析请求: {}", request);
        
        try {
            // 参数验证
            if (request.get("literaturePath") == null || request.get("literaturePath").trim().isEmpty()) {
                log.warn("文献路径为空");
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "文献路径不能为空",
                    "message", "文献路径不能为空"
                ));
            }
            
            if (request.get("savePath") == null || request.get("savePath").trim().isEmpty()) {
                log.warn("保存路径为空");
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "保存路径不能为空",
                    "message", "保存路径不能为空"
                ));
            }
            
            // 开始解析任务
            Map<String, Object> result = extractService.startExtraction(
                request.get("literaturePath"), 
                request.get("savePath")
            );
            
            log.info("解析任务已开始: {}", result);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("启动解析任务时出错", e);
            return ResponseEntity.status(500).body(Map.of(
                "error", "服务器内部错误",
                "message", "服务器内部错误: " + e.getMessage()
            ));
        }
    }
    
    /**
     * 获取任务状态
     */
    @GetMapping("/status/{taskId}")
    public ResponseEntity<Map<String, Object>> getTaskStatus(@PathVariable String taskId) {
        log.info("查询解析任务状态: {}", taskId);
        
        try {
            if (taskId == null || taskId.trim().isEmpty()) {
                log.warn("任务ID为空");
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "任务ID不能为空",
                    "message", "任务ID不能为空"
                ));
            }
            
            Map<String, Object> status = extractService.getTaskStatus(taskId);
            log.info("解析任务状态: {}", status);
            
            if ("not_found".equals(status.get("status"))) {
                return ResponseEntity.notFound().build();
            }
            
            return ResponseEntity.ok(status);
        } catch (Exception e) {
            log.error("获取解析任务状态时出错", e);
            return ResponseEntity.status(500).body(Map.of(
                "error", "服务器内部错误",
                "message", "服务器内部错误: " + e.getMessage()
            ));
        }
    }
    
    /**
     * 测试接口
     */
    @GetMapping("/test")
    public ResponseEntity<Map<String, Object>> test() {
        log.info("收到文献解析测试请求");
        return ResponseEntity.ok(Map.of(
            "status", "ok",
            "message", "文献解析服务正常运行"
        ));
    }
}
```

#### 1.2 创建ExtractService

在 `com.example.yixiback.service` 包中创建 `ExtractService.java`：

```java
package com.example.yixiback.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.*;
import java.util.*;
import java.util.concurrent.*;

@Service
public class ExtractService {

    private static final Logger log = LoggerFactory.getLogger(ExtractService.class);
    
    // 维护解析任务状态
    private final Map<String, Map<String, Object>> taskStatus = new ConcurrentHashMap<>();
    
    @Autowired
    private FileSystemService fileSystemService;
    
    @Autowired
    private ObjectMapper objectMapper;
    
    @Value("${extract.script-path}")
    private String scriptPath;
    
    @Value("${extract.python-path}")
    private String pythonPath;
    
    @Value("${extract.conda-env}")
    private String condaEnv;
    
    @Value("${extract.base-dir}")
    private String extractorBaseDir;
    
    /**
     * 开始文献解析任务
     */
    public Map<String, Object> startExtraction(String literaturePath, String savePath) {
        // 生成任务ID
        String taskId = UUID.randomUUID().toString();
        
        log.info("=== 开始文献解析任务 ===");
        log.info("任务ID: {}", taskId);
        log.info("文献路径: {}", literaturePath);
        log.info("保存路径: {}", savePath);
        
        // 初始化任务状态
        Map<String, Object> status = new HashMap<>();
        status.put("id", taskId);
        status.put("status", "initializing");
        status.put("progress", 0);
        status.put("message", "正在初始化解析任务...");
        taskStatus.put(taskId, status);
        
        // 确保输入和输出目录存在
        ensureDirectoryExists(literaturePath, "文献路径不存在");
        ensureDirectoryExists(savePath, "保存路径不存在");
        
        // 异步执行解析任务
        CompletableFuture.runAsync(() -> {
            executeExtractionTask(taskId, literaturePath, savePath);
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
        log.info("获取解析任务状态: {}", taskId);
        return taskStatus.getOrDefault(taskId, Map.of(
            "status", "not_found",
            "message", "任务不存在"
        ));
    }
    
    /**
     * 确保目录存在
     */
    private void ensureDirectoryExists(String path, String errorMessage) {
        if (!fileSystemService.pathExists(path)) {
            throw new IllegalArgumentException(errorMessage + ": " + path);
        } else if (!fileSystemService.isDirectory(path)) {
            throw new IllegalArgumentException(path + " 不是一个目录");
        }
    }
    
    /**
     * 执行解析任务
     */
    private void executeExtractionTask(String taskId, String literaturePath, String savePath) {
        ProcessBuilder processBuilder = new ProcessBuilder();
        Map<String, Object> status = taskStatus.get(taskId);
        
        try {
            // 准备脚本路径
            String resolvedScriptPath = getScriptPath();
            log.info("脚本路径: {}", resolvedScriptPath);
            
            // 构建命令
            List<String> command = buildCommand(resolvedScriptPath, literaturePath, savePath);
            log.info("执行命令: {}", String.join(" ", command));
            
            // 设置工作目录
            processBuilder.directory(new File(extractorBaseDir));
            processBuilder.command(command);
            
            // 更新任务状态
            status.put("status", "running");
            status.put("message", "正在执行解析任务...");
            
            // 启动进程
            Process process = processBuilder.start();
            
            // 读取输出流
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream()))) {
                
                String line;
                while ((line = reader.readLine()) != null) {
                    log.info("脚本输出: {}", line);
                    // 更新任务状态
                    updateTaskStatus(taskId, line);
                }
            }
            
            // 读取错误流
            try (BufferedReader errorReader = new BufferedReader(
                    new InputStreamReader(process.getErrorStream()))) {
                
                String line;
                while ((line = errorReader.readLine()) != null) {
                    log.error("脚本错误: {}", line);
                }
            }
            
            // 等待进程完成
            int exitCode = process.waitFor();
            log.info("进程完成，退出代码: {}", exitCode);
            
            if (exitCode == 0) {
                status.put("status", "completed");
                status.put("message", "解析完成");
                status.put("progress", 100);
            } else {
                status.put("status", "failed");
                status.put("message", "解析失败，错误代码: " + exitCode);
            }
            
        } catch (Exception e) {
            log.error("执行解析任务时出错", e);
            status.put("status", "error");
            status.put("message", "执行解析任务时出错: " + e.getMessage());
        }
    }
    
    /**
     * 获取脚本路径
     */
    private String getScriptPath() {
        return scriptPath;
    }
    
    /**
     * 构建命令行
     */
    private List<String> buildCommand(String scriptPath, String literaturePath, String savePath) {
        List<String> command = new ArrayList<>();
        
        // 使用conda环境运行Python脚本
        // Windows环境
        if (System.getProperty("os.name").toLowerCase().contains("win")) {
            command.add("cmd.exe");
            command.add("/c");
            command.add("conda");
            command.add("run");
            command.add("-n");
            command.add(condaEnv);
            command.add("python");
        } else {
            // Linux/Mac环境
            command.add("bash");
            command.add("-c");
            command.add("conda activate " + condaEnv + " && python");
        }
        
        command.add(scriptPath);
        
        // 添加参数
        command.add("--input");
        command.add(literaturePath);
        command.add("--output");
        command.add(savePath);
        
        return command;
    }
    
    /**
     * 更新任务状态
     */
    private void updateTaskStatus(String taskId, String line) {
        Map<String, Object> status = taskStatus.get(taskId);
        
        // 解析进度信息
        if (line.contains("处理进度:")) {
            try {
                String progressStr = line.substring(line.indexOf("处理进度:") + 5).trim();
                if (progressStr.endsWith("%")) {
                    progressStr = progressStr.substring(0, progressStr.length() - 1);
                }
                int progress = Integer.parseInt(progressStr);
                status.put("progress", progress);
                status.put("message", "正在解析文献，完成: " + progress + "%");
            } catch (Exception e) {
                log.warn("解析进度信息失败: {}", line, e);
            }
        } 
        // 解析文件处理信息
        else if (line.contains("处理文件:")) {
            status.put("currentFile", line.substring(line.indexOf("处理文件:") + 5).trim());
        }
        // 解析处理完成信息
        else if (line.contains("处理完成")) {
            status.put("message", "解析完成");
            status.put("progress", 100);
        }
    }
}
```

#### 1.3 更新配置文件

在 `src/main/resources/application.properties` 或 `application.yml` 中添加必要的配置：

```properties
# PDF解析器配置
extract.script-path=D:/myproject/yixifront/pdf_extractor/auto_process.py
extract.python-path=python
extract.conda-env=rolmocr
extract.base-dir=D:/myproject/yixifront/pdf_extractor
```

### 2. 修改pdf_extractor脚本

需要对 `auto_process.py` 进行一些修改，使其能够接受命令行参数并报告进度：

```python
import os
import fitz  # PyMuPDF
from PIL import Image
import base64
from openai import OpenAI
import time
import json
import argparse
from datetime import datetime

# 添加命令行参数解析
def parse_arguments():
    parser = argparse.ArgumentParser(description='PDF表格解析工具')
    parser.add_argument('--input', required=True, help='输入文献文件夹路径')
    parser.add_argument('--output', required=True, help='解析结果保存路径')
    return parser.parse_args()

# 修改main函数接受命令行参数
def main():
    # 解析命令行参数
    args = parse_arguments()
    
    # 设置输入输出目录
    pdf_folder = args.input  # PDF文件目录
    output_base_dir = args.output  # 输出目录
    os.makedirs(output_base_dir, exist_ok=True)
    
    # 处理所有PDF文件
    total_pdfs = 0
    successful_pdfs = 0
    
    # 获取所有PDF文件
    pdf_files = [f for f in os.listdir(pdf_folder) if f.endswith(".pdf")]
    total_pdfs = len(pdf_files)
    
    # 处理每个PDF文件
    for i, filename in enumerate(pdf_files):
        try:
            pdf_path = os.path.join(pdf_folder, filename)
            process_pdf_file(pdf_path, output_base_dir)
            successful_pdfs += 1
            
            # 报告进度 (用于后端解析进度)
            progress = int((i + 1) / total_pdfs * 100)
            print(f"处理进度: {progress}%")
            print(f"处理文件: {filename}")
            
        except Exception as e:
            print(f"处理文件 {filename} 时发生错误: {str(e)}")
    
    # 打印总体处理结果
    print("\n" + "="*50)
    print("处理完成！")
    print(f"总PDF文件数: {total_pdfs}")
    print(f"成功处理: {successful_pdfs}")
    print(f"失败: {total_pdfs - successful_pdfs}")

if __name__ == "__main__":
    print("开始批量处理PDF文件中的表格...")
    main()
```

### 3. 前端修改

需要修改 `Dashboard.vue` 中的 `handleExtractInfo` 函数来调用后端API：

#### 3.1 创建前端API服务

在 `src/api` 目录中创建 `extract.js`：

```javascript
import axios from 'axios';

// 后端API基础URL
const API_URL = 'http://localhost:8080/api';

/**
 * 开始文献解析任务
 * @param {Object} params - 解析参数
 * @returns {Promise} - 返回包含taskId的Promise
 */
export const startExtraction = (params) => {
  return axios.post(`${API_URL}/extract/start`, params);
};

/**
 * 获取任务状态
 * @param {String} taskId - 任务ID
 * @returns {Promise} - 返回包含状态的Promise
 */
export const getTaskStatus = (taskId) => {
  return axios.get(`${API_URL}/extract/status/${taskId}`);
};

/**
 * 测试API连接
 * @returns {Promise} - 返回API测试结果
 */
export const testConnection = () => {
  return axios.get(`${API_URL}/extract/test`);
};
```

#### 3.2 修改Dashboard.vue

更新 `handleExtractInfo` 函数：

```javascript
import { startExtraction, getTaskStatus } from '../api/extract';

// 文献解析处理函数
const handleExtractInfo = async () => {
  if (!extractForm.literaturePath) {
    ElMessage.warning('请选择文献文件夹');
    return;
  }
  if (!extractForm.savePath) {
    ElMessage.warning('请选择保存路径');
    return;
  }

  loading.value = true;
  try {
    // 调用后端API开始解析
    const response = await startExtraction({
      literaturePath: extractForm.literaturePath,
      savePath: extractForm.savePath
    });
    
    const { taskId } = response.data;
    
    // 创建状态轮询
    const statusInterval = setInterval(async () => {
      try {
        const statusResponse = await getTaskStatus(taskId);
        const statusData = statusResponse.data;
        
        // 更新UI显示进度
        extractStatus.value = {
          progress: statusData.progress || 0,
          status: statusData.status,
          message: statusData.message || '处理中...',
          currentFile: statusData.currentFile
        };
        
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
};
```

#### 3.3 添加进度显示组件

在Dashboard.vue的文献解析界面中添加进度显示组件：

```html
<el-form-item>
  <el-button type="primary" size="large" @click="handleExtractInfo" :loading="loading">文献解析</el-button>
</el-form-item>

<!-- 进度显示 -->
<div v-if="extractStatus.status && extractStatus.status !== 'completed'" class="progress-container mt-4">
  <el-progress :percentage="extractStatus.progress || 0" :status="extractStatus.status === 'error' ? 'exception' : null"></el-progress>
  <p class="mt-2">{{ extractStatus.message }}</p>
  <p v-if="extractStatus.currentFile" class="text-sm text-gray-500">当前处理: {{ extractStatus.currentFile }}</p>
</div>

<!-- 解析完成显示 -->
<div v-else-if="extractStatus.status === 'completed'" class="success-container mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
  <p class="text-green-600"><i class="el-icon-check mr-2"></i> 文献解析完成</p>
  <p class="mt-2 text-sm">结果已保存至: {{ extractForm.savePath }}</p>
  <el-button class="mt-3" type="success" size="small" @click="openOutputFolder">
    打开结果文件夹
  </el-button>
</div>
```

添加相关的状态变量：

```javascript
// 文献解析状态
const extractStatus = reactive({
  status: '',
  progress: 0,
  message: '',
  currentFile: ''
});

// 添加打开结果文件夹的方法
const openOutputFolder = () => {
  if (extractForm.savePath) {
    // 使用系统默认文件浏览器打开文件夹
    window.open('file:///' + extractForm.savePath.replace(/\\/g, '/'), '_blank');
  }
};
```

## 部署与配置

### 1. 确保依赖环境

#### 1.1 Python环境

确保服务器上安装了必要的Python环境：

1. 安装Conda环境管理器（如Miniconda或Anaconda）
2. 创建名为rolmocr的conda环境：`conda create -n rolmocr python=3.9`
3. 激活环境并安装依赖：
   ```bash
   conda activate rolmocr
   pip install -r D:/myproject/yixifront/pdf_extractor/requirements.txt
   ```

#### 1.2 后端配置

确保配置文件（application.properties或application.yml）中设置了正确的路径和环境参数。

### 2. 测试流程

1. 启动后端服务：`./mvnw spring-boot:run`
2. 启动前端应用：`cd yixifront && npm run dev`
3. 打开浏览器访问前端应用
4. 选择文献解析选项卡，测试功能

## 注意事项

1. **路径处理**：确保Windows路径的反斜杠在传递给Python脚本时正确处理
2. **环境兼容性**：服务器需要安装与开发环境相同版本的依赖
3. **文件权限**：确保应用服务有足够的权限读写相关目录
4. **错误处理**：完善的异常捕获和用户友好的错误提示
5. **维护考虑**：
   - 脚本路径配置化，便于后续更新
   - 日志记录详细，便于排错
   - 进度反馈清晰，提升用户体验

## 后续优化

1. 添加文献解析历史记录功能
2. 增加解析参数配置选项
3. 提供解析结果预览功能
4. 实现解析任务的暂停/取消功能
5. 添加多任务并行处理能力
6. 优化UI交互体验 