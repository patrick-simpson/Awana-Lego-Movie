@echo off
title Awana Lego Movie Countdown
echo ============================================
echo   Awana Lego Movie Countdown - Launcher
echo ============================================
echo.

REM Check for Node.js
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ERROR: Node.js is not installed!
    echo.
    echo Please download and install Node.js from:
    echo   https://nodejs.org
    echo.
    echo Click the big green LTS button, run the installer,
    echo then try double-clicking this file again.
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js found.

REM Check if movie.mp4 exists
if not exist "public\movie.mp4" (
    echo.
    echo WARNING: No movie.mp4 found in the public\ folder!
    echo The countdown will work, but no video will play at the end.
    echo To fix this, place your movie file in the public\ folder
    echo and rename it to movie.mp4
    echo.
)

REM Install dependencies if needed
if not exist "node_modules" (
    echo.
    echo Installing dependencies (first time only)...
    call npm install
    if %ERRORLEVEL% neq 0 (
        echo.
        echo ERROR: npm install failed. Please check your internet connection.
        pause
        exit /b 1
    )
    echo [OK] Dependencies installed.
)

echo.
echo Starting the countdown app...
echo Your browser will open automatically.
echo.
echo To stop the server, close this window or press Ctrl+C.
echo ============================================
echo.

npx vite --open
