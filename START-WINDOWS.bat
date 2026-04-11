@echo off
setlocal enabledelayedexpansion
title Awana Lego Movie Countdown - Launcher

REM ============================================
REM   Awana Lego Movie Countdown - Launcher
REM ============================================
echo.
echo Checking environment...

REM Ensure we are in the correct directory
cd /d "%~dp0"

REM 1. Check/Install Node.js
where node >nul 2>nul
if errorlevel 1 (
    echo [INFO] Node.js not found. Attempting auto-install...
    where winget >nul 2>nul
    if errorlevel 1 (
        echo [ERROR] Could not find Node.js or Winget.
        echo Please install Node.js manually from https://nodejs.org
        pause
        exit /b 1
    )
    echo Installing Node.js LTS via Winget...
    winget install --id OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements
    if errorlevel 1 (
        echo [ERROR] Auto-install failed. Please install Node.js manually.
        pause
        exit /b 1
    )
    echo [OK] Node.js installed. Please RESTART this script to continue.
    pause
    exit /b 0
)
echo [OK] Node.js found.

REM 2. Check/Download movie.mp4
if not exist "public" mkdir public
if not exist "public\movie.mp4" (
    echo [INFO] movie.mp4 missing. Attempting auto-download...
    echo This is a 1.5GB file and may take a few minutes depending on your connection.
    
    set "FILE_ID=1rVn24L4qok_v2KBIp74TaSkbkIQ_sNxn"
    set "OUT_FILE=public\movie.mp4"
    
    powershell -Command "$id = '1rVn24L4qok_v2KBIp74TaSkbkIQ_sNxn'; $out = 'public\movie.mp4'; $url = 'https://docs.google.com/uc?export=download&id=' + $id; $resp = Invoke-WebRequest -Uri $url -SessionVariable sess -MaximumRedirection 0 -ErrorAction SilentlyContinue; $token = $resp.Headers.Location -replace '.*confirm=([0-9a-zA-Z_]+).*','$1'; Invoke-WebRequest -Uri ($url + '&confirm=' + $token) -WebSession $sess -OutFile $out"
    
    if not exist "public\movie.mp4" (
        echo [WARNING] Auto-download failed or was interrupted.
        echo You may need to download it manually from:
        echo https://drive.google.com/file/d/1rVn24L4qok_v2KBIp74TaSkbkIQ_sNxn/view
        echo.
    ) else (
        echo [OK] movie.mp4 downloaded.
    )
) else (
    echo [OK] movie.mp4 found.
)

REM 3. Install dependencies
if not exist "node_modules" (
    echo [INFO] Installing project dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed. Check your connection.
        pause
        exit /b 1
    )
    echo [OK] Dependencies installed.
)

echo.
echo Starting the countdown app...
echo ============================================
echo.

call npm run dev

if errorlevel 1 (
    echo.
    echo [ERROR] Failed to start. Try running 'npm install' manually.
    pause
    exit /b 1
)

pause
