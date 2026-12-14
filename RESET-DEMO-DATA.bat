@echo off
REM Wipes all data and loads fresh demo data. Use before a presentation.
cd /d "%~dp0backend"
call venv\Scripts\activate
python manage.py seed_demo
pause
