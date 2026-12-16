@echo off
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul && (py -3 "اجرای_چت_آفلاین.py" & exit /b)
where python >nul 2>nul && (python "اجرای_چت_آفلاین.py" & exit /b)
echo Python 3 is required for the local offline launcher.
pause
