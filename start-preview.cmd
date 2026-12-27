@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "NODE=C:\Users\xiao0\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%NODE%" (
  for /f "delims=" %%I in ('where node 2^>nul') do set "NODE=%%I"
)
if not exist "%NODE%" (
  echo 找不到 Node.js。请先打开本地预览地址，或安装 Node.js 后重试。
  pause
  exit /b 1
)
"%NODE%" server.mjs --open
if errorlevel 1 pause
