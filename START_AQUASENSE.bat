@echo off
title AquaSense - SIH1291 Launcher
color 0b
echo =================================================================
echo        AQUASENSE - Crowdsourced Water Issue Mapping Platform
echo =================================================================
echo.
echo [1/3] Setting environment paths...
set "PATH=C:\Program Files\nodejs;%APPDATA%\npm;C:\Users\%USERNAME%\AppData\Local\Programs\Python\Python311;C:\Users\%USERNAME%\AppData\Local\Programs\Python\Python311\Scripts;%PATH%"

cd /d "%~dp0"

echo [2/3] Starting FastAPI Backend on http://localhost:8000 ...
start "AquaSense Backend (FastAPI)" /min cmd /c "cd /d ""%~dp0backend"" && ""%~dp0backend\venv\Scripts\python.exe"" -m uvicorn demo_main:app --host 0.0.0.0 --port 8000 --reload"

echo [3/3] Starting Next.js Frontend on http://localhost:3000 ...
start "AquaSense Frontend (Next.js)" /min cmd /c "cd /d ""%~dp0frontend"" && npm start"

echo.
echo =================================================================
echo  AquaSense is now starting up!
echo.
echo  - Dashboard: http://localhost:3000/dashboard
echo  - Report:    http://localhost:3000/report
echo  - Admin:     http://localhost:3000/admin
echo  - API Docs:  http://localhost:8000/api/docs
echo =================================================================
echo.
echo Opening AquaSense in your default browser in 3 seconds...
timeout /t 3 /nobreak >nul
start http://localhost:3000/dashboard
exit