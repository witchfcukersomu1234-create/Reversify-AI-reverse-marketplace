@echo off
title Reversify Frontend Server
echo.
echo ========================================
echo    Reversify Frontend Server
echo ========================================
echo.

REM Check if Python is available
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Python not found, trying to open in default browser...
    start index.html
    echo.
    echo Frontend opened in browser.
    echo Make sure backend server is running on http://localhost:5000
    echo.
    pause
    exit /b 0
)

echo Python detected, starting HTTP server...
echo Frontend will be available at: http://localhost:5500
echo Press Ctrl+C to stop the server
echo.

REM Start Python HTTP server
python -m http.server 5500

pause
