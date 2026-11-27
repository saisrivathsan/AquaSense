@echo off
title Stop AquaSense
color 0c
echo Stopping AquaSense servers on ports 3000 and 8000...

for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING"') do taskkill /f /pid %%a 2>nul
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000" ^| findstr "LISTENING"') do taskkill /f /pid %%a 2>nul

echo AquaSense servers have been stopped.
timeout /t 2 /nobreak >nul
exit