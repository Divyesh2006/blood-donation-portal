@echo off
echo ========================================
echo   MongoDB Installation for Blood Portal
echo ========================================
echo.

REM Check if MongoDB is already installed
where mongod >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo MongoDB is already installed!
    echo Starting MongoDB...
    goto :start_mongo
)

echo MongoDB is not installed on your system.
echo.
echo Please install MongoDB using ONE of these methods:
echo.
echo METHOD 1 - Using winget (Recommended):
echo    winget install MongoDB.Server
echo.
echo METHOD 2 - Manual Download:
echo    1. Visit: https://www.mongodb.com/try/download/community
echo    2. Download MongoDB Community Server for Windows
echo    3. Run the installer (use default settings)
echo    4. Run this script again
echo.
echo METHOD 3 - Use MongoDB Atlas (Cloud - Free):
echo    1. Visit: https://www.mongodb.com/cloud/atlas/register
echo    2. Create free account
echo    3. Create a cluster
echo    4. Get connection string
echo    5. Update .env file with connection string
echo.
pause
exit /b 1

:start_mongo
echo.
echo Creating MongoDB data directory...
if not exist "mongodb-data" mkdir mongodb-data

echo Starting MongoDB on port 27017...
echo Data will be stored in: %~dp0mongodb-data
echo.
start "MongoDB Server" mongod --dbpath "%~dp0mongodb-data" --port 27017

echo.
echo ========================================
echo   MongoDB is starting...
echo   Database: blood_donation_portal
echo   Port: 27017
echo   Data folder: mongodb-data
echo ========================================
echo.
echo MongoDB is running in a separate window.
echo Keep that window open to keep the database running.
echo.
echo Now restart your Blood Portal server (npm start)
echo.
pause
