@echo off
title EchoSense Launcher
echo Starting EchoSense Backend (port 5000) and Frontend (port 5173)...

start "EchoSense Backend (Port 5000)" cmd /k "cd /d %~dp0backend && set PORT=5000 && python run.py"
start "EchoSense Frontend (Port 5173)" cmd /k "cd /d %~dp0frontend && npm run dev -- --port 5173"

echo.
echo Backend running at:  http://localhost:5000
echo Frontend running at: http://localhost:5173
echo.

