#!/bin/bash
# 文献下载系统部署脚本
# 使用方法: ./deploy.sh [production|development]

set -e  # 出错时立即退出

# 默认环境为开发环境
ENV=${1:-development}
echo "开始部署文献下载系统 (环境: $ENV)"

# 配置路径
if [ "$ENV" == "production" ]; then
    BASE_DIR="/opt/yixi"
    BACKEND_PORT=8080
    FRONTEND_PORT=80
    API_URL="http://your-domain.com/api"
else
    BASE_DIR="$HOME/yixi"
    BACKEND_PORT=8080
    FRONTEND_PORT=5173
    API_URL="http://localhost:8080/api"
fi

SCRIPTS_DIR="$BASE_DIR/scripts"
DOWNLOAD_DIR="$BASE_DIR/downloads"
TEMP_DIR="$BASE_DIR/temp"
LOG_DIR="$BASE_DIR/logs"

# 创建必要的目录
echo "创建必要的目录..."
mkdir -p "$SCRIPTS_DIR"
mkdir -p "$DOWNLOAD_DIR"
mkdir -p "$TEMP_DIR"
mkdir -p "$LOG_DIR"

# 设置Python环境
setup_python() {
    echo "设置Python环境..."
    
    # 检查Python版本
    python --version
    
    # 安装或升级pip
    python -m pip install --upgrade pip
    
    # 安装必要的Python依赖
    echo "安装Python依赖..."
    pip install playwright
    
    # 安装Playwright浏览器
    echo "安装Playwright浏览器..."
    python -m playwright install chromium
    
    echo "Python环境设置完成"
}

# 部署Python脚本
deploy_python_scripts() {
    echo "部署Python脚本..."
    
    # 复制Python脚本
    if [ -d "src/main/resources/scripts/literature_downloader" ]; then
        cp -r src/main/resources/scripts/literature_downloader "$SCRIPTS_DIR/"
        # 备份原始脚本
        if [ -d "src/main/resources/scripts/original_literature_downloader" ]; then
            cp -r src/main/resources/scripts/original_literature_downloader "$SCRIPTS_DIR/"
        fi
    elif [ -d "temp_literature_downloader.py" ]; then
        # 如果脚本在项目根目录下
        mkdir -p "$SCRIPTS_DIR/literature_downloader"
        cp temp_literature_downloader.py "$SCRIPTS_DIR/literature_downloader/literature_downloader.py"
    else
        echo "错误: 找不到Python脚本!"
        exit 1
    fi
    
    # 设置执行权限
    chmod +x "$SCRIPTS_DIR/literature_downloader/literature_downloader.py"
    
    echo "Python脚本部署完成"
}

# 部署前端
deploy_frontend() {
    echo "部署前端..."
    
    # 安装npm依赖
    npm install
    
    # 创建环境变量文件
    if [ "$ENV" == "production" ]; then
        cat > .env.production <<EOL
VITE_API_BASE_URL=$API_URL
VITE_DEFAULT_DOWNLOAD_PATH=$DOWNLOAD_DIR
EOL
    else
        cat > .env.development <<EOL
VITE_API_BASE_URL=$API_URL
VITE_DEFAULT_DOWNLOAD_PATH=$DOWNLOAD_DIR
EOL
    fi
    
    # 构建前端
    if [ "$ENV" == "production" ]; then
        npm run build
        echo "前端构建完成，请将dist目录部署到Web服务器"
    else
        echo "开发环境: 使用 'npm run dev' 启动开发服务器"
    fi
    
    echo "前端配置完成"
}

# 创建配置文件
create_config() {
    echo "创建配置文件..."
    
    # 创建后端配置文件
    mkdir -p yixiback/src/main/resources
    cat > yixiback/src/main/resources/application.properties <<EOL
# 应用基本配置
spring.application.name=yixiback
server.port=$BACKEND_PORT

# 文献下载相关配置
literature.download.script-path=$SCRIPTS_DIR/literature_downloader/literature_downloader.py
literature.download.temp-dir=$TEMP_DIR
literature.download.default-output-path=$DOWNLOAD_DIR

# 日志配置
logging.file.name=$LOG_DIR/application.log
logging.level.root=INFO
logging.level.com.example.yixiback=DEBUG

# CORS配置
spring.web.cors.allowed-origins=http://localhost:$FRONTEND_PORT
spring.web.cors.allowed-methods=GET,POST,PUT,DELETE
spring.web.cors.allowed-headers=*
EOL
    
    echo "配置文件创建完成"
}

# 创建启动脚本
create_startup_scripts() {
    echo "创建启动脚本..."
    
    # 创建后端启动脚本
    cat > start-backend.sh <<EOL
#!/bin/bash
cd yixiback
./mvnw spring-boot:run -Dspring-boot.run.profiles=$ENV
EOL
    chmod +x start-backend.sh
    
    # 创建前端启动脚本
    cat > start-frontend.sh <<EOL
#!/bin/bash
npm run dev
EOL
    chmod +x start-frontend.sh
    
    # Windows批处理文件
    cat > start-backend.bat <<EOL
@echo off
chcp 65001
cd yixiback
call mvnw spring-boot:run -Dspring-boot.run.profiles=$ENV
EOL
    
    cat > start-frontend.bat <<EOL
@echo off
chcp 65001
call npm run dev
EOL
    
    echo "启动脚本创建完成"
}

# 运行各个部署步骤
setup_python
deploy_python_scripts
deploy_frontend
create_config
create_startup_scripts

echo ""
echo "===================================================="
echo "文献下载系统部署完成!"
echo "启动方式:"
echo "1. 后端: ./start-backend.sh"
echo "2. 前端: ./start-frontend.sh"
echo ""
echo "Windows系统:"
echo "1. 后端: start-backend.bat"
echo "2. 前端: start-frontend.bat"
echo "====================================================" 