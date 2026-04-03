@echo off
echo ========================================
echo   工厂点检上报系统 - 启动脚本
echo ========================================
echo.

REM 启动后端
echo [1/2] 启动后端服务器...
cd /d "%~dp0"
start "工厂点检后端" cmd /k "node server/index.js"
timeout /t 2 /nobreak >nul

REM 启动前端
echo [2/2] 启动前端开发服务器...
cd client
start "工厂点检前端" cmd /k "npm run dev"

echo.
echo ========================================
echo   系统启动完成！
echo   前端：http://localhost:5175
echo   后端：http://localhost:3001
echo ========================================
echo.
echo 默认账户:
echo   管理员：admin / admin123
echo   检验员：user001 / user123
echo.
pause
