@echo off
echo Starting MongoDB with persistent storage...
echo.

REM Create data directory if it doesn't exist
if not exist "mongodb-data" (
    echo Creating mongodb-data folder...
    mkdir mongodb-data
)

REM Check if mongod is available
where mongod >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ERROR: MongoDB is not installed!
    echo.
    echo Please install MongoDB first:
    echo   Option 1: winget install MongoDB.Server
    echo   Option 2: https://www.mongodb.com/try/download/community
    echo.
    pause
    exit /b 1
)

echo Starting MongoDB on port 27017...
echo Data directory: %~dp0mongodb-data
echo.
echo Keep this window open to keep the database running.
echo Close this window to stop MongoDB.
echo.

mongod --dbpath "%~dp0mongodb-data" --port 27017

pause
