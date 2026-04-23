@echo off
chcp 65001
echo 文献下载系统部署脚本

:: 设置默认环境
set ENV=development
if not "%1"=="" set ENV=%1
echo 开始部署文献下载系统 (环境: %ENV%)

:: 配置路径
if "%ENV%"=="production" (
    set BASE_DIR=D:\opt\yixi
    set BACKEND_PORT=8080
    set FRONTEND_PORT=80
    set API_URL=http://your-domain.com/api
) else (
    set BASE_DIR=%USERPROFILE%\yixi
    set BACKEND_PORT=8080
    set FRONTEND_PORT=5173
    set API_URL=http://localhost:8080/api
)

set SCRIPTS_DIR=%BASE_DIR%\scripts
set DOWNLOAD_DIR=%BASE_DIR%\downloads
set TEMP_DIR=%BASE_DIR%\temp
set LOG_DIR=%BASE_DIR%\logs

:: 创建必要的目录
echo 创建必要的目录...
if not exist "%SCRIPTS_DIR%" mkdir "%SCRIPTS_DIR%"
if not exist "%DOWNLOAD_DIR%" mkdir "%DOWNLOAD_DIR%"
if not exist "%TEMP_DIR%" mkdir "%TEMP_DIR%"
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

:: 设置Python环境
echo 设置Python环境...
python --version

:: 安装或升级pip
python -m pip install --upgrade pip

:: 安装必要的Python依赖
echo 安装Python依赖...
pip install playwright

:: 安装Playwright浏览器
echo 安装Playwright浏览器...
python -m playwright install chromium

echo Python环境设置完成

:: 部署Python脚本
echo 部署Python脚本...

:: 复制Python脚本
if exist "src\main\resources\scripts\literature_downloader" (
    xcopy /E /I /Y "src\main\resources\scripts\literature_downloader" "%SCRIPTS_DIR%\literature_downloader"
    :: 备份原始脚本
    if exist "src\main\resources\scripts\original_literature_downloader" (
        xcopy /E /I /Y "src\main\resources\scripts\original_literature_downloader" "%SCRIPTS_DIR%\original_literature_downloader"
    )
) else if exist "temp_literature_downloader.py" (
    :: 如果脚本在项目根目录下
    if not exist "%SCRIPTS_DIR%\literature_downloader" mkdir "%SCRIPTS_DIR%\literature_downloader"
    copy "temp_literature_downloader.py" "%SCRIPTS_DIR%\literature_downloader\literature_downloader.py"
) else (
    echo 错误: 找不到Python脚本!
    exit /b 1
)

echo Python脚本部署完成

:: 部署前端
echo 部署前端...

:: 安装npm依赖
call npm install

:: 创建环境变量文件
if "%ENV%"=="production" (
    echo VITE_API_BASE_URL=%API_URL% > .env.production
    echo VITE_DEFAULT_DOWNLOAD_PATH=%DOWNLOAD_DIR% >> .env.production
) else (
    echo VITE_API_BASE_URL=%API_URL% > .env.development
    echo VITE_DEFAULT_DOWNLOAD_PATH=%DOWNLOAD_DIR% >> .env.development
)

:: 构建前端
if "%ENV%"=="production" (
    call npm run build
    echo 前端构建完成，请将dist目录部署到Web服务器
) else (
    echo 开发环境: 使用 'npm run dev' 启动开发服务器
)

echo 前端配置完成

:: 创建配置文件
echo 创建配置文件...

:: 创建后端配置文件
if not exist "yixiback\src\main\resources" mkdir "yixiback\src\main\resources"

(
    echo # 应用基本配置
    echo spring.application.name=yixiback
    echo server.port=%BACKEND_PORT%
    echo.
    echo # 文献下载相关配置
    echo literature.download.script-path=%SCRIPTS_DIR%\literature_downloader\literature_downloader.py
    echo literature.download.temp-dir=%TEMP_DIR%
    echo literature.download.default-output-path=%DOWNLOAD_DIR%
    echo.
    echo # 日志配置
    echo logging.file.name=%LOG_DIR%\application.log
    echo logging.level.root=INFO
    echo logging.level.com.example.yixiback=DEBUG
    echo.
    echo # CORS配置
    echo spring.web.cors.allowed-origins=http://localhost:%FRONTEND_PORT%
    echo spring.web.cors.allowed-methods=GET,POST,PUT,DELETE
    echo spring.web.cors.allowed-headers=*
) > "yixiback\src\main\resources\application.properties"

echo 配置文件创建完成

:: 创建启动脚本
echo 创建启动脚本...

:: 创建后端启动脚本
(
    echo @echo off
    echo chcp 65001
    echo cd yixiback
    echo call mvnw spring-boot:run -Dspring-boot.run.profiles=%ENV%
) > start-backend.bat

:: 创建前端启动脚本
(
    echo @echo off
    echo chcp 65001
    echo call npm run dev
) > start-frontend.bat

echo 启动脚本创建完成

echo.
echo ====================================================
echo 文献下载系统部署完成!
echo 启动方式:
echo 1. 后端: start-backend.bat
echo 2. 前端: start-frontend.bat
echo ==================================================== 