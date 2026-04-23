@echo off
chcp 65001
echo 正在清理文献下载系统测试环境...

:: 设置测试相关路径
set TEST_OUTPUT_DIR=%USERPROFILE%\Documents\yixi-test-output
set TEST_DOWNLOAD_DIR=%USERPROFILE%\Documents\yixi-downloads
set TEST_TEMP_DIR=%TEMP%\yixi-test

:: 设置后端目录路径（考虑双层结构）
set PROJECT_DIR=%CD%
set BACKEND_BASE_DIR=%PROJECT_DIR%\..\yixiback
set BACKEND_PROJECT_DIR=%BACKEND_BASE_DIR%\yixiback
set CONFIG_DIR=%BACKEND_PROJECT_DIR%\src\main\resources

:: 确认操作
echo 此脚本将删除以下测试文件和目录:
echo 1. 测试输出文件: %TEST_OUTPUT_DIR%
echo 2. 测试下载目录: %TEST_DOWNLOAD_DIR%
echo 3. 测试临时文件: %TEST_TEMP_DIR%
echo 4. 测试配置文件: %CONFIG_DIR%\application-test.properties
echo 5. 测试启动脚本: start-test-backend.bat, start-test-frontend.bat
echo.

set /p CONFIRM=确定要删除这些文件吗? (Y/N): 
if /i not "%CONFIRM%"=="Y" (
    echo 操作已取消。
    exit /b 0
)

echo 开始清理...

:: 删除测试输出目录
if exist "%TEST_OUTPUT_DIR%" (
    echo 删除测试输出目录: %TEST_OUTPUT_DIR%
    rd /s /q "%TEST_OUTPUT_DIR%" 2>nul
    if errorlevel 1 (
        echo 警告: 无法删除 %TEST_OUTPUT_DIR%，可能有文件正在使用。
    ) else (
        echo 已删除 %TEST_OUTPUT_DIR%
    )
)

:: 删除测试下载目录
if exist "%TEST_DOWNLOAD_DIR%" (
    echo 删除测试下载目录: %TEST_DOWNLOAD_DIR%
    rd /s /q "%TEST_DOWNLOAD_DIR%" 2>nul
    if errorlevel 1 (
        echo 警告: 无法删除 %TEST_DOWNLOAD_DIR%，可能有文件正在使用。
    ) else (
        echo 已删除 %TEST_DOWNLOAD_DIR%
    )
)

:: 删除测试临时目录
if exist "%TEST_TEMP_DIR%" (
    echo 删除测试临时目录: %TEST_TEMP_DIR%
    rd /s /q "%TEST_TEMP_DIR%" 2>nul
    if errorlevel 1 (
        echo 警告: 无法删除 %TEST_TEMP_DIR%，可能有文件正在使用。
    ) else (
        echo 已删除 %TEST_TEMP_DIR%
    )
)

:: 删除测试配置文件
if exist "%CONFIG_DIR%\application-test.properties" (
    echo 删除测试配置文件: %CONFIG_DIR%\application-test.properties
    del /f /q "%CONFIG_DIR%\application-test.properties" 2>nul
    if errorlevel 1 (
        echo 警告: 无法删除测试配置文件，可能正在使用中。
    ) else (
        echo 已删除测试配置文件
    )
)

:: 删除测试启动脚本
if exist "start-test-backend.bat" (
    echo 删除测试后端启动脚本
    del /f /q "start-test-backend.bat" 2>nul
)

if exist "start-test-frontend.bat" (
    echo 删除测试前端启动脚本
    del /f /q "start-test-frontend.bat" 2>nul
)

:: 提示用户是否保留模拟脚本
set /p KEEP_MOCK=是否保留模拟脚本 (mock_literature_downloader.py)? (Y/N): 
if /i not "%KEEP_MOCK%"=="Y" (
    if exist "mock_literature_downloader.py" (
        echo 删除模拟脚本
        del /f /q "mock_literature_downloader.py" 2>nul
    )
    if exist "test-mock-script.bat" (
        echo 删除模拟脚本测试批处理文件
        del /f /q "test-mock-script.bat" 2>nul
    )
)

:: 提示用户是否保留测试配置脚本
set /p KEEP_CONFIG=是否保留测试配置脚本 (test-config.bat)? (Y/N): 
if /i not "%KEEP_CONFIG%"=="Y" (
    if exist "test-config.bat" (
        echo 删除测试配置脚本
        del /f /q "test-config.bat" 2>nul
    )
)

echo.
echo 清理完成！
echo 如需恢复到正式环境，请运行 restore-production.bat 