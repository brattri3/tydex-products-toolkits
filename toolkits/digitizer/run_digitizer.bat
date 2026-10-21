@echo off
title Optical Graph Digitizer
echo Starting Optical Graph Digitizer...
cd /d "%~dp0"
python graphics_digitizer.py %*
if errorlevel 1 (
    echo.
    echo Application exited with an error.
    pause
)
