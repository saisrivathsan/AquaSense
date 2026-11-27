@echo off
setlocal enabledelayedexpansion
title AquaSense - Publish to GitHub
cd /d "%~dp0"

echo ==========================================================
echo        AquaSense - GitHub Publishing Assistant
echo ==========================================================
echo.

:: Check if git is installed
where git >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [!] Git is not installed on your system or not in PATH.
    echo.
    echo [*] Attempting to install Git via Windows Package Manager...
    winget install --id Git.Git -e --source winget
    echo.
    echo Please re-run this script after Git finishes installing.
    pause
    exit /b
)

echo [*] Git is detected!
echo.

:: Check if .git exists
if not exist ".git" (
    echo [*] Initializing Git repository...
    git init
    git branch -M main
)

:: Stage all files
echo [*] Staging project files (using .gitignore)...
git add .

:: Commit
echo [*] Creating commit...
git commit -m "Initial commit: AquaSense Urban Water & Climate Intelligence OS"

echo.
echo ==========================================================
echo Select Publishing Method:
echo [1] Publish using GitHub CLI (automatic repo creation)
echo [2] Push to an existing GitHub Repository URL
echo ==========================================================
set /p CHOICE="Enter choice (1 or 2): "

if "%CHOICE%"=="1" (
    echo.
    echo [*] Checking GitHub CLI authentication...
    gh auth status >nul 2>nul
    if %ERRORLEVEL% neq 0 (
        echo [!] You need to authenticate with GitHub.
        echo Opening GitHub login in your browser...
        gh auth login --web -p https
    )
    echo [*] Creating and pushing to your new GitHub repository...
    set /p REPONAME="Enter repository name (default: aquasense): "
    if "!REPONAME!"=="" set REPONAME=aquasense
    gh repo create !REPONAME! --public --source=. --remote=origin --push
    echo.
    echo [V] Successfully published to GitHub!
    pause
    exit /b
)

if "%CHOICE%"=="2" (
    echo.
    set /p REPOURL="Enter your GitHub Repository URL (e.g. https://github.com/username/aquasense.git): "
    git remote remove origin 2>nul
    git remote add origin !REPOURL!
    echo [*] Pushing to !REPOURL!...
    git push -u origin main
    echo.
    echo [V] Successfully pushed to GitHub!
    pause
    exit /b
)

echo Invalid choice.
pause
