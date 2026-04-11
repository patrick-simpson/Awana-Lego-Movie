@echo off
setlocal enabledelayedexpansion
title Awana Lego Movie Countdown

REM ============================================
REM   Awana Lego Movie Countdown - Launcher
REM ============================================
echo.
echo Checking environment...

REM Ensure we are in the correct directory
cd /d "%~dp0"

REM Check for Node.js
where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed.
    echo.
    echo This application requires Node.js to run.
    echo Please download and install the LTS version from:
    echo   https://nodejs.org
    echo.
    echo After installing, please restart this launcher.
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js found.

REM Check for npm
where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm is not in your PATH.
    echo.
    echo Usually npm is installed with Node.js. 
    echo Please try reinstalling Node.js from https://nodejs.org
    echo.
    pause
    exit /b 1
)

echo [OK] npm found.

REM Check if movie.mp4 exists
if not exist "public\movie.mp4" (
    echo [WARNING] No movie.mp4 found in the public folder.
    echo The countdown will work, but no video will play at the end.
    echo.
)

REM Install dependencies if needed
if not exist "node_modules" (
    echo.
    echo Installing dependencies - this may take a minute...
    call npm install
    if errorlevel 1 (
        echo.
        echo [ERROR] npm install failed. 
        echo Please check your internet connection and try again.
        echo.
        pause
        exit /b 1
    )
    echo [OK] Dependencies installed.
)

echo.
echo Starting the countdown app...
echo Your browser should open automatically.
echo.
echo Press Ctrl+C in this window to stop the server.
echo ============================================
echo.

REM Using call npm run dev to start the server
call npm run dev

if errorlevel 1 (
    echo.
    echo [ERROR] Failed to start the server.
    echo Try running "npm install" manually first.
    echo.
    pause
    exit /b 1
)

pause
