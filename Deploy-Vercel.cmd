@echo off
cd /d "%~dp0"
python.exe tools\deploy_vercel.py
pause
