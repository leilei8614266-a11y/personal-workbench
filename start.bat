@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 个人工作台本机服务启动中，仅监听 127.0.0.1:8765 ...
echo 启动后请在本机浏览器打开 http://127.0.0.1:8765
python -c "import fastapi, uvicorn, openpyxl" 2>nul
if errorlevel 1 (
  echo 缺少依赖，正在安装 fastapi uvicorn openpyxl ...
  python -m pip install fastapi uvicorn openpyxl
)
python -m server.main
pause
