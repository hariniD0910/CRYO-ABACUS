
@echo off
title CRYO ABACUS - FROZEN DIMENSION

cd /d "%~dp0"

echo Starting CRYO ABACUS...
start "" http://localhost:8080

py -m http.server 8080

pause
