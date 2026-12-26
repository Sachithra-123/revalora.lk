@echo off
title Revalora Full Stack Application
echo =======================================================
echo   Starting Revalora Full Stack Application
echo   1. PHP + MySQL Backend  (http://127.0.0.1:8000)
echo   2. React Frontend       (http://localhost:5173)
echo =======================================================
start "Revalora Backend" cmd /k "php -S 127.0.0.1:8000 -t backend backend/index.php"
cd frontend
start "Revalora Frontend" cmd /k "npm.cmd run dev"
echo Both servers launched in separate windows!
