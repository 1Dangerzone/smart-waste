@echo off
REM One-time setup: installs the backend and web app. Needs Python 3.11 and Node.js already installed.
cd /d "%~dp0"
echo.
echo === Smart Waste setup (one time) ===
echo.
python --version || (echo Python not found. Install Python 3.11 and tick "Add python.exe to PATH". & pause & exit /b)
node --version || (echo Node.js not found. Install Node.js LTS from nodejs.org. & pause & exit /b)

echo.
echo [1/4] Creating Python environment...
cd backend
python -m venv venv
call venv\Scripts\activate
echo [2/4] Installing backend packages...
python -m pip install --upgrade pip >nul
python -m pip install Django djangorestframework djangorestframework-simplejwt django-cors-headers django-filter python-dotenv || (echo Package install failed. Check internet and run SETUP.bat again. & pause & exit /b)
(
echo SECRET_KEY=smart-waste-demo-key-change-me-0123456789abcdef
echo DEBUG=true
echo ALLOWED_HOSTS=*
echo USE_SQLITE=true
) > .env
echo [3/4] Creating database with demo data...
python manage.py migrate
python manage.py seed_demo
cd ..

echo [4/4] Installing web app packages (takes a few minutes)...
cd web
copy /y .env.example .env >nul
call npm install || (echo npm install failed. Check internet and run SETUP.bat again. & pause & exit /b)
cd ..

echo.
echo === Setup complete. Now double-click START.bat ===
pause
