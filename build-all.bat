@echo off
setlocal EnableExtensions
title Soil Nail Design Suite 1.0 - Build Windows EXE ^& Android ARMv8 APK
echo ======================================================================
echo    AASHTO ^& FHWA Soil Nail Design Suite 1.0
echo    Unified Release Builder: Windows (*.EXE) ^& Android ARMv8 (*.APK)
echo ======================================================================
echo.

pushd "%~dp0"
if not exist "release" mkdir "release"

echo [1/2] Building Windows Portable Executable ^(release\SoilNailDesignSuite1.0.exe^)...
call "%~dp0build-portable-exe.bat" --nopause

echo.
echo [2/2] Checking Android APK Toolchain ^(ARM64-v8a / ARMv8^)...
set "SDK_FOUND="
if not "%ANDROID_HOME%"=="" set "SDK_FOUND=%ANDROID_HOME%"
if "%SDK_FOUND%"=="" if exist "%LOCALAPPDATA%\Android\Sdk" set "SDK_FOUND=%LOCALAPPDATA%\Android\Sdk"
if "%SDK_FOUND%"=="" if exist "%USERPROFILE%\Android\Sdk" set "SDK_FOUND=%USERPROFILE%\Android\Sdk"
if "%SDK_FOUND%"=="" if exist "C:\Android\Sdk" set "SDK_FOUND=C:\Android\Sdk"

if not "%SDK_FOUND%"=="" (
    call "%~dp0build-apk.bat" --auto
) else (
    echo [INFO] Android SDK was not found locally, so *.APK was skipped in automatic offline mode.
    echo        Run build-apk.bat to auto-install lightweight Android CLI tools or get the APK from GitHub.
)

echo.
echo [3/3] Creating Unified Complete Package ZIP ^(Windows EXE + Android APK^)...
if exist "release\SoilNailDesignSuite1.0-Complete-Package.zip" del /f /q "release\SoilNailDesignSuite1.0-Complete-Package.zip" >nul 2>nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "$items = @(); if (Test-Path 'release\SoilNailDesignSuite1.0.exe') { $items += 'release\SoilNailDesignSuite1.0.exe' }; if (Test-Path 'release\SoilNailDesignSuite1.0-arm64-v8a.apk') { $items += 'release\SoilNailDesignSuite1.0-arm64-v8a.apk' }; if (Test-Path 'LICENSE') { $items += 'LICENSE' }; if (Test-Path 'README.md') { $items += 'README.md' }; if (Test-Path 'README_FA.md') { $items += 'README_FA.md' }; if ($items.Count -gt 0) { Compress-Archive -Path $items -DestinationPath 'release\SoilNailDesignSuite1.0-Complete-Package.zip' -Force }"

echo.
echo ======================================================================
echo   BUILD SUMMARY - %~dp0release\
echo ======================================================================
if exist "release\SoilNailDesignSuite1.0.exe" echo   [OK] Windows Portable EXE : release\SoilNailDesignSuite1.0.exe
if exist "release\SoilNailDesignSuite1.0-arm64-v8a.apk" echo   [OK] Android ARMv8 APK    : release\SoilNailDesignSuite1.0-arm64-v8a.apk
if exist "release\SoilNailDesignSuite1.0-Complete-Package.zip" echo   [OK] Unified Package ZIP  : release\SoilNailDesignSuite1.0-Complete-Package.zip
echo ======================================================================

if exist "release\SoilNailDesignSuite1.0-Complete-Package.zip" (
    explorer /select,"%~dp0release\SoilNailDesignSuite1.0-Complete-Package.zip" >nul 2>nul
) else if exist "release\SoilNailDesignSuite1.0.exe" (
    explorer /select,"%~dp0release\SoilNailDesignSuite1.0.exe" >nul 2>nul
)
popd
pause
