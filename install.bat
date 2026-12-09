@echo off
setlocal

REM Windows launcher for the PowerShell installer. Works from any current directory.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" %*
exit /b %ERRORLEVEL%
