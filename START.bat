@echo off
REM Starts the backend and the web portal, shows the laptop IP for the phone app.
cd /d "%~dp0"
start "Smart Waste - Backend (keep open)" cmd /k "cd backend && call venv\Scripts\activate && python manage.py runserver 0.0.0.0:8000"
start "Smart Waste - Web (keep open)" cmd /k "cd web && npm run dev"
echo.
echo ================================================================
echo  Web portal:  http://localhost:5173    (login: admin / demo1234)
echo.
echo  Phone app:   tap "Server" on the login screen and enter
echo               http://YOUR-IP:8000   using the IPv4 below.
echo ================================================================
ipconfig | findstr /i "IPv4"
echo.
timeout /t 6 >nul
start http://localhost:5173
echo Keep the two black windows open during the demo.
pause
