@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONUTF8=1
python --version >nul 2>&1
if errorlevel 1 (
  echo 请先安装 Python 3.11 或更高版本，并将 Python 加入 PATH。
  pause
  exit /b 1
)
python -c "import fastapi, uvicorn, pymupdf, requests, pydantic, multipart, defusedxml" >nul 2>&1
if errorlevel 1 (
  echo 首次启动，正在安装 Python 依赖...
  python -m pip install -r requirements.txt
  if errorlevel 1 (
    echo 依赖安装失败，请检查网络后重试。
    pause
    exit /b 1
  )
)
python server.py --open
if errorlevel 1 (
  echo.
  echo 启动失败。请检查 Python 依赖与 8765 端口，或直接使用离线演示文件。
  pause
)
