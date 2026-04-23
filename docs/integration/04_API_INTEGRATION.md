# 步骤4: 前后端交互集成

本文档介绍如何实现前后端交互，确保数据流和API调用的正确性。

## 4.1 后端API总览

完成集成后，后端将提供以下API端点：

| 方法 | 端点 | 描述 |
|------|------|------|
| POST | `/api/literature/download` | 开始文献下载任务 |
| GET | `/api/literature/status/{taskId}` | 获取下载任务状态 |
| GET | `/api/filesystem/download` | 下载文件（现有的文件系统API） |

## 4.2 请求响应格式

### 开始下载任务

**请求**:
```json
POST /api/literature/download
Content-Type: application/json

{
  "searchTerm": "10.1021/acscatal.0c01234",
  "searchType": "doi",
  "publisher": "acs",
  "outputPath": "D:/downloads"
}
```

**响应**:
```json
{
  "taskId": "a1b2c3d4-e5f6-g7h8-i9j0-k1l2m3n4o5p6",
  "status": "started"
}
```

### 获取任务状态

**请求**:
```
GET /api/literature/status/a1b2c3d4-e5f6-g7h8-i9j0-k1l2m3n4o5p6
```

**响应**:
```json
{
  "id": "a1b2c3d4-e5f6-g7h8-i9j0-k1l2m3n4o5p6",
  "status": "downloading",
  "progress": 35,
  "message": "正在下载文件...",
  "filePath": "D:/downloads/paper_10.1021_acscatal.0c01234.pdf"
}
```

可能的状态值：
- `initializing`: 初始化中
- `running`: 正在运行
- `downloading`: 下载中
- `completed`: 完成
- `failed`: 失败
- `error`: 错误
- `not_found`: 任务不存在

## 4.3 错误处理

### 前端错误处理

在前端处理可能出现的错误情况：

```javascript
// 调用API时的错误处理
const startDownload = async () => {
  try {
    // API调用...
  } catch (error) {
    if (error.response) {
      // 服务器返回错误
      const { status, data } = error.response;
      if (status === 400) {
        // 参数错误
        this.$message.error(`参数错误: ${data.message}`);
      } else if (status === 500) {
        // 服务器错误
        this.$message.error(`服务器错误: ${data.message}`);
      } else {
        // 其他错误
        this.$message.error(`请求失败: ${data.message}`);
      }
    } else if (error.request) {
      // 请求发送但没有收到响应
      this.$message.error('无法连接到服务器，请检查网络连接');
    } else {
      // 请求设置时出错
      this.$message.error(`请求错误: ${error.message}`);
    }
  }
};
```

### 后端错误处理

在后端处理可能出现的异常：

```java
@PostMapping("/download")
public ResponseEntity<Map<String, Object>> startDownload(@RequestBody Map<String, String> request) {
    try {
        // 验证请求参数
        if (!request.containsKey("searchTerm") || request.get("searchTerm").isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                "message", "搜索内容不能为空"
            ));
        }
        
        if (!request.containsKey("publisher") || request.get("publisher").isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                "message", "必须选择出版商"
            ));
        }
        
        if (!request.containsKey("outputPath") || request.get("outputPath").isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                "message", "下载路径不能为空"
            ));
        }
        
        // 执行下载...
        Map<String, Object> result = literatureService.startDownload(
            request.get("searchTerm"), 
            request.get("searchType"), 
            request.get("publisher"), 
            request.get("outputPath")
        );
        
        return ResponseEntity.ok(result);
    } catch (Exception e) {
        log.error("Error starting download", e);
        return ResponseEntity.status(500).body(Map.of(
            "message", "服务器内部错误: " + e.getMessage()
        ));
    }
}
```

## 4.4 跨域配置

确保后端配置了正确的跨域设置，使前端能够访问API：

```java
@RestController
@RequestMapping("/api/literature")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, 
             allowedHeaders = "*", 
             methods = {RequestMethod.GET, RequestMethod.POST})
public class LiteratureController {
    // ...
}
```

在Spring Boot配置中添加全局CORS配置（可选）：

```java
@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:3000", "http://localhost:5173")
                .allowedMethods("GET", "POST")
                .allowedHeaders("*");
    }
}
```

## 4.5 数据流示例

以下是完整的数据流示例，展示了从用户输入到文件下载的完整流程：

1. **用户输入DOI并选择出版商**
   - 前端收集信息：DOI、出版商、输出路径

2. **用户点击"开始下载"**
   - 前端发送POST请求到`/api/literature/download`
   - 后端创建下载任务，返回taskId
   - 前端开始轮询任务状态

3. **后端执行下载任务**
   - 调用Python脚本执行下载
   - 实时解析脚本输出更新状态
   - 存储下载结果

4. **前端轮询任务状态**
   - 定期发送GET请求到`/api/literature/status/{taskId}`
   - 根据状态更新UI：进度条、状态信息
   - 完成后显示下载结果，提供文件链接

5. **用户访问下载的文件**
   - 使用现有的文件系统API访问文件
   - 通过文件浏览器导航到文件位置
   - 或使用直接链接打开/下载文件 