@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONUTF8=1
python server.py --open
if errorlevel 1 (
  echo.
  echo 启动失败。请检查 Python 依赖与 8765 端口，或直接使用离线演示文件。
  pause
)
