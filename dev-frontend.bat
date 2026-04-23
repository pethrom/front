 @echo off
chcp 65001
echo 启动前端服务 (开发模式-热更新)

set VITE_API_BASE_URL=http://localhost:8080/api
set VITE_DEFAULT_DOWNLOAD_PATH=%USERPROFILE%\Documents\yixi-downloads

echo 确保下载目录存在...
if not exist "%USERPROFILE%\Documents\yixi-downloads" mkdir "%USERPROFILE%\Documents\yixi-downloads"

echo 启动前端开发服务器...
call npm run dev