@echo off
title CRYO ABACUS Launcher

cd /d "%~dp0"

echo Starting CRYO ABACUS server...

netstat -ano | findstr ":8080" | findstr "LISTENING" >nul

if %errorlevel% neq 0 (
    where py >nul 2>&1
    if %errorlevel% equ 0 (
        start "CRYO ABACUS SERVER" cmd /k "cd /d ""%~dp0"" && py -m http.server 8080"
    ) else (
        start "CRYO ABACUS SERVER" cmd /k "cd /d ""%~dp0"" && python -m http.server 8080"
    )
    timeout /t 3 /nobreak >nul
)

start "" "http://127.0.0.1:8080/index.html"

