@echo off
title Revalora PHP Backend Server
echo =======================================================
echo   Revalora PHP 8.0 + MySQL REST API Backend
echo   Listening on: http://127.0.0.1:8000
echo =======================================================
php -S 127.0.0.1:8000 -t backend backend/index.php
pause
