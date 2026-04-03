@echo off
echo ========================================
echo   工厂点检上报系统 - 安装依赖
echo ========================================
echo.

REM 安装后端依赖
echo [1/2] 安装后端依赖...
cd /d "%~dp0"
call npm install

REM 安装前端依赖
echo [2/2] 安装前端依赖...
cd client
call npm install

echo.
echo ========================================
echo   安装完成！
echo   运行 start.bat 启动系统
echo ========================================
pause
