@echo off
setlocal
title Soil Nail Design Suite 1.0 - Instant Offline Desktop App
echo ======================================================================
echo    AASHTO ^& FHWA Soil Nail Design Suite 1.0
echo    Instant Offline Desktop Launcher (100%% Offline)
echo ======================================================================
echo.
pushd "%~dp0"

if not exist "release\SoilNailDesignSuite1.0.exe" (
    if exist "build-portable-exe.bat" (
        call "build-portable-exe.bat" --nopause
    )
)

if exist "release\SoilNailDesignSuite1.0.exe" (
    echo Launching standalone executable...
    start "" "release\SoilNailDesignSuite1.0.exe"
    popd
    exit /b 0
)

set "INDEX_PATH=%~dp0dist\index.html"
if not exist "%INDEX_PATH%" (
    echo [ERROR] Neither release\SoilNailDesignSuite1.0.exe nor dist\index.html was found.
    popd
    pause
    exit /b 1
)

set "APP_URL=file:///%INDEX_PATH:\=/%"
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" --allow-file-access-from-files --window-size=1360,880
    popd
    exit /b 0
)
if exist "C:\Program Files\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" --allow-file-access-from-files --window-size=1360,880
    popd
    exit /b 0
)
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" --allow-file-access-from-files --window-size=1360,880
    popd
    exit /b 0
)
start "" "%INDEX_PATH%"
popd
exit /b 0
