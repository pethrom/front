# 步骤6: Python脚本维护指南

本文档提供了关于如何维护由外部团队开发的Python脚本的指导，以便在集成过程中和未来更新时能够顺利处理。

## 6.1 涉及的主要Python脚本

集成中使用的外部团队开发的Python脚本包括：

1. **literature_downloader.py** - 主脚本，协调各个出版商的下载功能
2. **playwright_ACS.py** - 处理ACS出版社网站
3. **playwright_WILLEY.py** - 处理Wiley出版社网站
4. **playwright_ScienceDirect.py** - 处理ScienceDirect网站
5. **playwright_SPRINGER.py** - 处理Springer出版社网站

## 6.2 最小化修改原则

为确保维护的便捷性，我们采取"最小化修改"原则：

1. **仅修改必要部分**：
   - 只修改主脚本(literature_downloader.py)的入口部分
   - 不改变任何核心下载逻辑
   - 保留所有原始功能，仅添加新接口

2. **模块化修改**：
   - 添加的命令行解析和JSON报告功能作为独立模块
   - 确保原始GUI功能和新的命令行模式并存不冲突

## 6.3 版本控制策略

为处理脚本的未来更新，建议采用以下版本控制策略：

```
project-root/
├── src/main/resources/
│   └── scripts/
│       ├── literature_downloader/         # 修改后的脚本
│       │   ├── literature_downloader.py   # 添加了命令行支持
│       │   └── ...
│       └── original_literature_downloader/ # 备份原始脚本
           ├── literature_downloader.py
           └── ...
```

## 6.4 脚本更新流程

当外部团队更新Python脚本时，遵循以下流程：

1. **获取新版本**：
   - 获取外部团队提供的新版本脚本
   - 将其保存在临时目录中

2. **分析变更**：
   - 使用如下命令对比新旧版本的差异：
     ```bash
     diff -r original_literature_downloader/ new_version/ > changes.diff
     ```
   - 特别关注API更改和功能变更

3. **更新脚本**：
   - 更新original_literature_downloader/目录中的备份
   - 重新应用我们的修改到新版本中，生成新的literature_downloader/

4. **测试修改**：
   - 先单独测试Python脚本功能
   - 然后测试与Java后端的集成
   - 最后进行端到端测试

## 6.5 我们添加的修改记录

为便于未来更新，记录我们对原始脚本所做的所有修改：

1. **literature_downloader.py**:
   - 添加了parse_args()函数处理命令行参数
   - 修改了main()函数以支持命令行调用
   - 添加了report_progress()函数输出JSON格式的进度信息
   - 修改各下载函数的接口，使其接受args参数

2. **其他脚本**:
   - 基本保持不变，只调整了必要的接口适配

## 6.6 维护责任划分

为确保维护工作的顺利进行，建议明确责任划分：

1. **外部团队负责**：
   - 核心爬取逻辑的开发和更新
   - 浏览器自动化脚本的改进
   - 各出版商网站适配的更新

2. **我们团队负责**：
   - 命令行接口的维护
   - 进度报告机制的维护
   - 与Java后端的集成
   - 将外部团队的更新应用到我们的系统

## 6.7 常见问题处理

1. **外部团队更改了函数签名**：
   - 检查所有调用点
   - 更新我们的命令行参数到新的函数签名

2. **外部团队添加了新的出版商支持**：
   - 在命令行参数中添加新的出版商选项
   - 更新前端选择界面

3. **外部团队移除了某些功能**：
   - 评估对我们系统的影响
   - 必要时提供替代实现

4. **脚本运行时出现新错误**：
   - 检查环境依赖是否需要更新
   - 验证Python版本兼容性
   - 检查Playwright及浏览器驱动版本 