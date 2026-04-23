# 步骤1: Python脚本集成

本文档介绍如何将literature_downloader Python脚本集成到后端系统中。

## 1.1 Python脚本准备

将原始的literature_downloader脚本复制到后端项目的资源目录中：

```bash
# 在yixiback项目根目录下执行
mkdir -p src/main/resources/scripts
cp -r /path/to/literature_downloader src/main/resources/scripts/
```

## 1.2 脚本适配

需要对原脚本进行一些调整，以便更好地与Java后端集成：

1. 在`literature_downloader.py`中添加命令行参数支持：

```python
# literature_downloader.py 修改
import argparse

# 添加在main函数前
def parse_args():
    parser = argparse.ArgumentParser(description='Literature Downloader')
    parser.add_argument('--doi', type=str, help='DOI of the paper')
    parser.add_argument('--keyword', type=str, help='Keywords to search')
    parser.add_argument('--title', type=str, help='Title of the paper')
    parser.add_argument('--publisher', type=str, required=True, 
                        choices=['acs', 'wiley', 'sciencedirect', 'springer'],
                        help='Publisher of the paper')
    parser.add_argument('--output', type=str, required=True, 
                        help='Output directory for downloaded papers')
    parser.add_argument('--headless', action='store_true',
                        help='Run in headless mode')
    return parser.parse_args()

# 修改main函数
def main():
    args = parse_args()
    
    # 设置输出目录
    output_dir = args.output
    os.makedirs(output_dir, exist_ok=True)
    
    # 根据发布商选择相应的下载函数
    with sync_playwright() as playwright:
        if args.publisher == 'acs':
            run_acs(playwright, args)
        elif args.publisher == 'wiley':
            run_wiley(playwright, args)
        elif args.publisher == 'sciencedirect':
            run_sciencedirect(playwright, args)
        elif args.publisher == 'springer':
            run_springer(playwright, args)
```

2. 修改各下载函数，接受命令行参数：

```python
# 以ACS为例，其他类似
def run_acs(playwright: Playwright, args) -> None:
    # 使用args.doi, args.keyword, args.title进行搜索
    # 使用args.output保存文件
    # ...
```

3. 添加JSON输出，便于Java解析：

```python
# 添加进度报告函数
def report_progress(status, message, percentage=0, file_path=None):
    progress = {
        'status': status,  # 'searching', 'downloading', 'complete', 'error'
        'message': message,
        'percentage': percentage,
        'file_path': file_path
    }
    print(json.dumps(progress))
    sys.stdout.flush()  # 确保输出立即刷新
```

## 1.3 测试脚本

确保修改后的脚本能够通过命令行正常运行：

```bash
# 测试命令示例
python literature_downloader.py --doi "10.1021/acscatal.0c01234" --publisher acs --output ./downloads --headless
```

## 1.4 依赖安装

确保服务器上安装了必要的Python依赖：

```bash
# 在服务器上执行
pip install playwright python-dotenv
playwright install chromium
```

## 1.5 注意事项

- 确保脚本有适当的错误处理，避免在Java集成时出现未捕获的异常
- 使用JSON格式通信，方便Java解析
- 添加适当的日志，便于调试
- 考虑添加超时设置，避免脚本长时间运行 