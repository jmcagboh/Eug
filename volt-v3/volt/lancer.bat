@echo off
cd /d "%~dp0"
where npm >nul 2>nul || (echo Installez Node.js LTS : https://nodejs.org & pause & exit /b 1)
if not exist package.json (echo Extrayez d abord tout le zip. & pause & exit /b 1)
call npm install || (pause & exit /b 1)
call npm run dev -- --open
pause
