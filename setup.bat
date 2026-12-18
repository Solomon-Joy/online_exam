@echo off
echo ================================
echo Master's Exam Portal - Setup
echo ================================
echo.

echo Installing Node.js dependencies...
call npm install
if errorlevel 1 (
    echo Failed to install npm dependencies
    pause
    exit /b 1
)

echo.
echo ✓ Node.js dependencies installed
echo.
echo ================================
echo Setup Complete!
echo ================================
echo.
echo To start the application:
echo.
echo 1. Start Flask backend (in one terminal):
echo    python app.py
echo.
echo 2. Start React frontend (in another terminal):
echo    npm run dev
echo.
echo Then open http://localhost:3000 in your browser
echo.
pause
