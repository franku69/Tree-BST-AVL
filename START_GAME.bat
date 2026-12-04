@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel%==0 (
    py -3 launch_game.py
) else (
    where python >nul 2>&1
    if errorlevel 1 (
        echo Python 3 was not found on this computer.
        echo You can open index.html directly with an internet connection.
        echo For offline setup, install Python 3 and run this file again.
        pause
        exit /b 1
    )
    python launch_game.py
)
if errorlevel 1 pause
endlocal
