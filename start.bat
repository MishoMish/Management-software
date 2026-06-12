@echo off
chcp 65001 >nul
title ТПК "ЩАСТИЕ" — Фактуриране
echo.
echo  ============================================
echo   ТПК "ЩАСТИЕ" — стартиране на програмата
echo  ============================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo  ГРЕШКА: Node.js не е инсталиран!
  echo  Изтеглете го от https://nodejs.org и изберете версия LTS.
  echo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo  Първо стартиране — инсталиране на компоненти...
  echo  Изчакайте, може да отнеме 1-2 минути...
  echo.
  npm install
  echo.
)

echo  Програмата се стартира...
echo  Браузърът ще се отвори автоматично.
echo.
echo  За да спрете програмата — затворете това прозорче.
echo.

start "" http://localhost:3000
node server.js
