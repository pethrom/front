# 步骤5: 系统配置与部署

本文档提供了将文献下载系统部署到生产环境的详细指南。

## 5.1 部署前准备

### 5.1.1 系统要求

**服务器要求:**
- Java 17 或更高版本
- Python 3.8 或更高版本
- Node.js 16+ (前端部署)
- 至少 2GB RAM
- 至少 10GB 磁盘空间

**Python 依赖:**
- Playwright
- 其他脚本所需依赖

**浏览器要求:**
- Chromium (由Playwright管理)

### 5.1.2 检查清单

部署前确认以下内容:

- [ ] 已完成所有功能测试
- [ ] Python脚本已通过命令行参数测试
- [ ] 前后端API交互已测试
- [ ] CORS配置已正确设置
- [ ] 文件路径配置正确

## 5.2 后端部署

### 5.2.1 配置文件准备

更新`application.properties`文件:

```properties
# 应用基本配置
spring.application.name=yixiback
server.port=8080

# 文献下载相关配置
literature.download.script-path=/path/to/scripts/literature_downloader/literature_downloader.py
literature.download.temp-dir=/path/to/temp
literature.download.default-output-path=/path/to/downloads

# CORS配置
spring.web.cors.allowed-origins=http://your-frontend-domain.com
spring.web.cors.allowed-methods=GET,POST,PUT,DELETE
spring.web.cors.allowed-headers=*
```

### 5.2.2 构建与部署Spring Boot应用

**构建JAR文件:**

```bash
cd yixiback
./mvnw clean package -DskipTests
```

**部署JAR文件:**

创建启动脚本`start-yixiback.sh`:

```bash
#!/bin/bash
java -jar yixiback.jar \
  --spring.profiles.active=prod \
  --literature.download.script-path=/opt/yixi/scripts/literature_downloader/literature_downloader.py \
  --literature.download.temp-dir=/opt/yixi/temp \
  --literature.download.default-output-path=/opt/yixi/downloads
```

赋予执行权限:

```bash
chmod +x start-yixiback.sh
```

### 5.2.3 Python环境配置

**安装Python依赖:**

```bash
# 创建虚拟环境(可选但推荐)
python -m venv /opt/yixi/venv
source /opt/yixi/venv/bin/activate

# 安装依赖
pip install playwright
python -m playwright install chromium

# 安装其他必要依赖
pip install -r requirements.txt
```

**配置Python脚本:**

确保脚本正确放置且有执行权限:

```bash
mkdir -p /opt/yixi/scripts
cp -r resources/scripts/literature_downloader /opt/yixi/scripts/
cp -r resources/scripts/original_literature_downloader /opt/yixi/scripts/
chmod +x /opt/yixi/scripts/literature_downloader/literature_downloader.py
```

### 5.2.4 文件夹权限配置

创建并设置必要文件夹权限:

```bash
# 创建下载和临时文件夹
mkdir -p /opt/yixi/downloads
mkdir -p /opt/yixi/temp

# 设置适当权限
chown -R appuser:appgroup /opt/yixi/downloads
chown -R appuser:appgroup /opt/yixi/temp
chmod -R 755 /opt/yixi/downloads
chmod -R 755 /opt/yixi/temp
```

## 5.3 前端部署

### 5.3.1 环境配置

创建`.env.production`文件配置生产环境变量:

```
VITE_API_BASE_URL=http://your-backend-domain.com/api
VITE_DEFAULT_DOWNLOAD_PATH=/path/to/downloads
```

### 5.3.2 构建前端应用

```bash
# 安装依赖
npm install

# 构建生产版本
npm run build
```

构建结果将在`dist`目录中。

### 5.3.3 部署到Web服务器

**Nginx配置示例:**

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/yixifront/dist;
    index index.html;

    # 处理前端路由
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API请求代理
    location /api/ {
        proxy_pass http://localhost:8080/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## 5.4 系统集成配置

### 5.4.1 编码处理

如果在Windows环境下运行批处理脚本出现乱码问题，添加以下配置:

```bash
# 在批处理文件开头添加
chcp 65001
```

### 5.4.2 测试API连接

部署完成后，通过以下端点验证API连接:

```
GET http://your-backend-domain.com/api/literature/test
```

应返回成功状态和消息。

## 5.5 监控与日志

### 5.5.1 配置日志

在`application.properties`中添加日志配置:

```properties
# 日志配置
logging.file.name=/var/log/yixiback/application.log
logging.level.root=INFO
logging.level.com.example.yixiback=DEBUG
logging.pattern.file=%d{yyyy-MM-dd HH:mm:ss} [%thread] %-5level %logger{36} - %msg%n
```

### 5.5.2 监控设置

可选：设置简单的健康检查端点:

```java
@RestController
@RequestMapping("/api/health")
public class HealthController {
    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("status", "UP");
        status.put("timestamp", System.currentTimeMillis());
        // 添加其他健康信息
        return ResponseEntity.ok(status);
    }
}
```

## 5.6 故障排除

### 5.6.1 常见问题

**Python脚本执行失败:**
1. 检查Python版本兼容性
2. 验证Playwright是否正确安装 (`python -m playwright install chromium`)
3. 确认脚本路径配置正确
4. 检查脚本执行权限

**API连接问题:**
1. 验证CORS配置
2. 检查防火墙设置
3. 确认前端环境变量中的API URL正确

**文件下载权限问题:**
1. 确认应用用户对输出目录有写权限
2. 验证临时目录权限

### 5.6.2 日志查看

检查以下日志以诊断问题:

```bash
# 后端日志
tail -f /var/log/yixiback/application.log

# 系统日志(可能包含Python错误)
tail -f /var/log/syslog
```

## 5.7 备份与恢复

### 5.7.1 备份策略

定期备份以下内容:

1. 数据库(如果使用)
2. 应用配置文件
3. 下载的文献文件
4. Python脚本

### 5.7.2 恢复过程

1. 恢复最新的配置文件备份
2. 部署应用程序
3. 恢复文件数据

## 5.8 更新流程

### 5.8.1 应用更新

```bash
# 1. 停止服务
systemctl stop yixiback

# 2. 备份当前版本
cp -r /opt/yixi/current /opt/yixi/backup/$(date +%Y%m%d)

# 3. 部署新版本
cp new-version.jar /opt/yixi/current/

# 4. 启动服务
systemctl start yixiback
```

### 5.8.2 Python脚本更新

按照`06_PYTHON_MAINTENANCE.md`中的流程更新Python脚本。

### 5.8.3 前端更新

```bash
# 1. 构建新版本
npm run build

# 2. 备份当前版本
cp -r /var/www/yixifront/current /var/www/yixifront/backup/$(date +%Y%m%d)

# 3. 部署新版本
cp -r dist/* /var/www/yixifront/current/
```

## 5.9 安全性考虑

### 5.9.1 脚本安全

1. 不要在脚本中硬编码敏感信息
2. 限制脚本的文件系统访问范围
3. 定期更新Python和依赖库

### 5.9.2 应用安全

1. 使用HTTPS
2. 实施适当的CORS策略
3. 考虑添加适当的请求限制和验证

## 5.10 性能优化

### 5.10.1 Python脚本优化

1. 考虑使用`multiprocessing`处理多个下载任务
2. 优化临时文件管理
3. 实现超时机制避免脚本长时间运行

### 5.10.2 应用性能

1. 配置适当的JVM内存设置
2. 优化静态资源缓存
3. 考虑使用连接池优化数据库连接(如果适用) 