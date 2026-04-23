# PDF Extractor 脚本修改指南

本文档详细说明如何修改 pdf_extractor 脚本以支持与 yixiback 后端进行集成。

## 主要修改目标

1. 添加命令行参数支持
2. 实现进度报告功能
3. 完善错误处理
4. 优化输出格式

## 详细修改步骤

### 1. 修改 auto_process.py

#### 1.1 添加命令行参数支持

在文件顶部添加以下导入和函数：

```python
import argparse

# 添加命令行参数解析
def parse_arguments():
    parser = argparse.ArgumentParser(description='PDF表格解析工具')
    parser.add_argument('--input', required=True, help='输入文献文件夹路径')
    parser.add_argument('--output', required=True, help='解析结果保存路径')
    return parser.parse_args()
```

#### 1.2 修改 main 函数

将 main 函数更新为接受命令行参数：

```python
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
```

### 2. 修改 process_pdf_file 函数

为了提供更详细的进度信息，需要修改 process_pdf_file 函数：

```python
def process_pdf_file(pdf_path, output_base_dir):
    """处理单个PDF文件"""
    filename = os.path.basename(pdf_path)
    base_name = os.path.splitext(filename)[0]
    
    # 创建输出目录结构
    pdf_output_dir = os.path.join(output_base_dir, base_name)
    images_dir = os.path.join(pdf_output_dir, "images")
    text_dir = os.path.join(pdf_output_dir, "text")
    csv_dir = os.path.join(pdf_output_dir, "csv_output")
    
    os.makedirs(images_dir, exist_ok=True)
    os.makedirs(text_dir, exist_ok=True)
    os.makedirs(csv_dir, exist_ok=True)
    
    print(f"\n处理文件: {filename}")
    
    # 查找表格页面
    table_pages = find_table_pages(pdf_path)
    if not table_pages:
        print(f"未在 {filename} 中找到表格")
        return
    
    print(f"找到表格页面: {[p+1 for p in table_pages]}")
    
    # 处理每个表格页面
    doc = fitz.open(pdf_path)
    results = {}
    
    total_pages = len(table_pages)
    for idx, page_number in enumerate(table_pages):
        # 报告页面处理进度
        page_progress = int((idx + 1) / total_pages * 100)
        print(f"页面处理进度: {page_progress}%")
        print(f"处理第 {page_number + 1} 页的表格")
        
        # ... 原有代码 ...
        
        # 处理完成当前页后报告
        print(f"完成页面 {page_number + 1} 处理")
    
    doc.close()
    
    # ... 原有代码 ...
```

### 3. 增强错误处理

在主函数中添加全局异常捕获：

```python
if __name__ == "__main__":
    print("开始批量处理PDF文件中的表格...")
    try:
        main()
        # 确保成功退出
        sys.exit(0)
    except Exception as e:
        print(f"发生全局错误: {str(e)}")
        # 确保错误退出
        sys.exit(1)
```

### 4. 添加API客户端初始化错误处理

增强OpenAI客户端的初始化代码，添加错误处理：

```python
# 配置OpenAI客户端 - PDF处理用
try:
    pdf_client = OpenAI(api_key="123", base_url="http://localhost:8000/v1")
    # 测试连接
    pdf_client.chat.completions.create(
        model="reducto/RolmOCR",
        messages=[{"role": "user", "content": "Hello"}],
        max_tokens=5
    )
    print("PDF处理API连接成功")
except Exception as e:
    print(f"PDF处理API连接失败: {str(e)}")
    sys.exit(1)

# 配置OpenAI客户端 - 表格信息提取用
try:
    table_client = OpenAI(
        api_key="sk-291335ef5412413092cd9acbcce5bc4d",
        base_url="https://dashscope.aliyuncs.com/compatible-mode/v1"
    )
    # 测试连接
    table_client.chat.completions.create(
        model="qwq-32b",
        messages=[{"role": "user", "content": "Hello"}],
        max_tokens=5
    )
    print("表格处理API连接成功")
except Exception as e:
    print(f"表格处理API连接失败: {str(e)}")
    sys.exit(1)
```

## 测试命令

修改脚本后，可以使用以下命令进行测试：

```bash
# 激活conda环境
conda activate rolmocr

# 运行脚本
python auto_process.py --input D:/path/to/pdf/folder --output D:/path/to/output/folder
```

## 注意事项

1. **环境依赖**：确保所有依赖都在conda环境中正确安装
2. **路径格式**：确保路径格式正确，特别是Windows系统上的反斜杠处理
3. **API密钥**：确保API密钥和基础URL配置正确
4. **进度报告**：确保进度报告格式与后端解析期望一致

## 可能的问题及解决方案

| 问题 | 解决方案 |
|------|----------|
| 找不到指定目录 | 确保路径存在且有权限访问 |
| API连接失败 | 检查API密钥和服务器连接状态 |
| 内存不足 | 调整批处理大小，避免一次处理过多文件 |
| Unicode错误 | 确保所有文件路径和输出使用UTF-8编码 |

## 与后端集成测试

修改脚本后，应进行以下测试：

1. 直接通过命令行调用脚本，确保参数正常工作
2. 从Java程序调用脚本，确保进程通信正常
3. 验证进度报告格式能被后端正确解析
4. 测试错误处理和异常情况

这些修改将使pdf_extractor脚本能够与后端服务无缝集成，提供可靠的文献解析功能。 