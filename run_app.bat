@echo off
cd /d "%~dp0"
echo Starting Universal Data Analyzer...
echo.
echo Make sure you have run 'npm install' at least once before running this.
echo.
call npm run dev
pause
