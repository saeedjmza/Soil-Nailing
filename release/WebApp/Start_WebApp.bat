@echo off
title Soil Nail Wall Design Suite v1.0 - Web App Launcher
cd /d "%~dp0"
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="file:///%~dp0SoilNail_Design_Suite_Offline.html" --window-size=1440,900
    exit
)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="file:///%~dp0SoilNail_Design_Suite_Offline.html" --window-size=1440,900
    exit
)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="file:///%~dp0SoilNail_Design_Suite_Offline.html" --window-size=1440,900
    exit
)
start "" "SoilNail_Design_Suite_Offline.html"
