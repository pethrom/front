@echo off
chcp 65001
echo 正在恢复到生产环境配置...

:: 设置环境变量
set ENV=production
echo 环境: %ENV%

:: 配置路径
set BASE_DIR=D:\opt\yixi
set BACKEND_PORT=8080
set FRONTEND_PORT=80
set API_URL=http://your-domain.com/api

:: 设置后端目录路径（考虑双层结构）
set PROJECT_DIR=%CD%
set BACKEND_BASE_DIR=%PROJECT_DIR%\..\yixiback
set BACKEND_PROJECT_DIR=%BACKEND_BASE_DIR%\yixiback

:: 检查是否要使用开发环境
if /i "%1"=="development" (
    set ENV=development
    set BASE_DIR=%USERPROFILE%\yixi
    set FRONTEND_PORT=5173
    set API_URL=http://localhost:8080/api
    echo 切换到开发环境配置
)

set SCRIPTS_DIR=%BASE_DIR%\scripts
set DOWNLOAD_DIR=%BASE_DIR%\downloads
set TEMP_DIR=%BASE_DIR%\temp
set LOG_DIR=%BASE_DIR%\logs

:: 确保后端配置目录存在
set CONFIG_DIR=%BACKEND_PROJECT_DIR%\src\main\resources
if not exist "%CONFIG_DIR%" (
    echo 创建配置目录: %CONFIG_DIR%
    mkdir "%CONFIG_DIR%"
)

:: 检查原始脚本位置
set SCRIPT_PATH=
if exist "%BACKEND_PROJECT_DIR%\src\main\resources\scripts\literature_downloader\literature_downloader.py" (
    set SCRIPT_PATH=%BACKEND_PROJECT_DIR%\src\main\resources\scripts\literature_downloader\literature_downloader.py
) else if exist "temp_literature_downloader.py" (
    set SCRIPT_PATH=temp_literature_downloader.py
) else (
    echo 警告: 未找到原始下载脚本，将使用默认路径配置
    set SCRIPT_PATH=%SCRIPTS_DIR%\literature_downloader\literature_downloader.py
)

:: 创建标准配置文件（根据环境）
echo 创建标准配置文件...
(
    echo # %ENV%环境配置
    echo spring.application.name=yixiback
    echo server.port=%BACKEND_PORT%
    echo.
    echo # 文献下载相关配置
    if not "%SCRIPT_PATH%"=="" (
        echo literature.download.script-path=%SCRIPT_PATH:\=\\%
    ) else (
        echo literature.download.script-path=%SCRIPTS_DIR%\\literature_downloader\\literature_downloader.py
    )
    echo literature.download.temp-dir=%TEMP_DIR:\=\\%
    echo literature.download.default-output-path=%DOWNLOAD_DIR:\=\\%
    echo.
    echo # 日志配置
    echo logging.level.root=INFO
    echo logging.level.com.example.yixiback=DEBUG
    echo.
    echo # CORS配置
    echo spring.web.cors.allowed-origins=http://localhost:%FRONTEND_PORT%
    if "%ENV%"=="production" (
        echo spring.web.cors.allowed-origins=http://your-domain.com
    )
    echo spring.web.cors.allowed-methods=GET,POST,PUT,DELETE
    echo spring.web.cors.allowed-headers=*
) > "%CONFIG_DIR%\application-%ENV%.properties"
echo 配置文件已创建: %CONFIG_DIR%\application-%ENV%.properties

:: 创建默认配置文件（引用环境特定配置）
(
    echo # 默认使用%ENV%环境配置
    echo spring.profiles.active=%ENV%
) > "%CONFIG_DIR%\application.properties"
echo 默认配置已设置为: %ENV%

:: 创建启动批处理文件
echo 创建标准启动脚本...
(
    echo @echo off
    echo chcp 65001
    echo echo 启动文献下载系统 ^(%ENV%模式^)
    echo.
    echo echo 确保目录存在...
    echo if not exist "%DOWNLOAD_DIR%" mkdir "%DOWNLOAD_DIR%"
    echo if not exist "%TEMP_DIR%" mkdir "%TEMP_DIR%"
    echo if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"
    echo.
    echo echo 启动后端服务...
    echo cd %BACKEND_PROJECT_DIR%
    echo call mvnw spring-boot:run -Dspring-boot.run.profiles=%ENV%
) > start-backend.bat

:: 创建前端启动脚本
(
    echo @echo off
    echo chcp 65001
    echo echo 启动前端服务 ^(%ENV%模式^)
    echo.
    if "%ENV%"=="development" (
        echo echo VITE_API_BASE_URL=%API_URL% > .env.development
        echo echo VITE_DEFAULT_DOWNLOAD_PATH=%DOWNLOAD_DIR% >> .env.development
        echo call npm run dev
    ) else (
        echo echo VITE_API_BASE_URL=%API_URL% > .env.production
        echo echo VITE_DEFAULT_DOWNLOAD_PATH=%DOWNLOAD_DIR% >> .env.production
        echo call npm run build
        echo echo 前端构建完成，请部署dist目录到Web服务器
    )
) > start-frontend.bat

echo 恢复完成！系统已配置为%ENV%环境。
echo.
echo 启动系统:
echo 1. 后端: start-backend.bat
echo 2. 前端: start-frontend.bat
echo.
if "%ENV%"=="production" (
    echo 注意: 生产环境下，前端需要部署到Web服务器。
) else (
    echo 注意: 开发环境下，前端将在本地运行。
) 