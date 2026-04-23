# 从测试环境恢复到正式环境指南

本文档提供了如何从测试环境恢复到正式生产环境的详细步骤。

## 1. 恢复流程概述

测试完成后，您需要执行以下步骤来恢复到正式环境：

1. 清理测试环境（删除测试文件和配置）
2. 恢复正式环境配置
3. 验证配置正确性
4. 启动正式环境系统

## 2. 详细步骤

### 2.1 清理测试环境

运行清理脚本以删除测试文件和配置：

```
cleanup-test-env.bat
```

这个脚本会：
- 删除测试过程中生成的文件
- 删除测试配置文件
- 删除测试启动脚本
- 询问是否保留模拟脚本和测试配置脚本

### 2.2 恢复正式环境配置

根据需要选择恢复到生产环境或开发环境：

**恢复到生产环境：**
```
restore-production.bat
```

**恢复到开发环境：**
```
restore-production.bat development
```

这个脚本会：
- 创建相应环境的配置文件
- 设置默认配置为选择的环境
- 创建启动脚本
- 配置前端环境变量

### 2.3 配置文件说明

恢复过程会创建以下文件：

1. **配置文件**：
   - `yixiback/src/main/resources/application-[development/production].properties`
   - `yixiback/src/main/resources/application.properties`

2. **启动脚本**：
   - `start-backend.bat` - 启动后端服务
   - `start-frontend.bat` - 启动或构建前端

### 2.4 配置路径

**生产环境路径**：
- 脚本目录：`D:\opt\yixi\scripts`
- 下载目录：`D:\opt\yixi\downloads`
- 临时目录：`D:\opt\yixi\temp`
- 日志目录：`D:\opt\yixi\logs`

**开发环境路径**：
- 脚本目录：`%USERPROFILE%\yixi\scripts`
- 下载目录：`%USERPROFILE%\yixi\downloads`
- 临时目录：`%USERPROFILE%\yixi\temp`
- 日志目录：`%USERPROFILE%\yixi\logs`

## 3. 启动正式环境

### 3.1 开发环境

1. 启动后端：
   ```
   start-backend.bat
   ```

2. 启动前端：
   ```
   start-frontend.bat
   ```

3. 访问前端：
   ```
   http://localhost:5173
   ```

### 3.2 生产环境

1. 启动后端：
   ```
   start-backend.bat
   ```

2. 构建前端：
   ```
   start-frontend.bat
   ```

3. 将前端构建结果（`dist`目录）部署到Web服务器

## 4. 环境配置自定义

如需自定义配置，您可以直接编辑以下文件：

- 后端配置：`yixiback/src/main/resources/application-[environment].properties`
- 前端配置：`.env.[environment]`

## 5. 注意事项

1. **确保原始脚本可用**：
   - 恢复前请确认原始文献下载脚本可访问
   - 如果未找到原始脚本，将使用默认路径配置

2. **内网和账户要求**：
   - 正式环境需要能够访问内网
   - 需要有效的用户账户用于登录文献数据库

3. **路径配置**：
   - 确保配置的路径存在或有权限创建
   - 确保下载路径有足够的磁盘空间

4. **前端部署**：
   - 开发环境下前端通过npm run dev启动
   - 生产环境下需要将构建结果部署到Web服务器

## 6. 故障排除

如果您在恢复过程中遇到问题：

1. **脚本路径错误**：
   - 检查原始脚本位置是否正确
   - 可以手动修改配置文件中的脚本路径

2. **服务启动失败**：
   - 检查Java环境和依赖是否正确
   - 检查后端配置文件是否有语法错误

3. **前端构建错误**：
   - 确保Node.js和npm正确安装
   - 检查前端依赖是否完整 