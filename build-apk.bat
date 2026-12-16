@echo off
setlocal EnableExtensions EnableDelayedExpansion
title Soil Nail Design Suite 1.0 - Android ARM64-v8a (ARMv8) APK Builder
echo ======================================================================
echo    AASHTO ^& FHWA Soil Nail Design Suite 1.0
echo    Native Android APK Builder (ARMv8 / arm64-v8a)
echo ======================================================================
echo.

pushd "%~dp0"
set "AUTO_MODE=0"
if /I "%~1"=="--auto" set "AUTO_MODE=1"
if not exist "release" mkdir "release"

set "LIVE_URL=https://ais-pre-ngd2bk2rvmsm7bvtk2evdd-655471265608.europe-west2.run.app"
set "RELEASES_URL=https://github.com/saeedjmza/Soil-Nailing/releases"
set "ACTIONS_URL=https://github.com/saeedjmza/Soil-Nailing/actions"

if "%AUTO_MODE%"=="1" goto :opt_capacitor

echo  Choose APK build method:
echo  [1] Build Native Offline Android ARMv8 APK ^(release\SoilNailDesignSuite1.0-arm64-v8a.apk^)
echo      * Compiles standalone native Android *.APK ^(arm64-v8a^) via Capacitor + Gradle
echo      * Auto-downloads portable JDK 17 ^& Android SDK CLI Tools if missing
echo  [2] Download Ready Prebuilt *.APK ^& *.EXE from GitHub Actions / Releases
echo  [3] Generate Signed *.APK Online in 30 Seconds ^(Microsoft PWABuilder^)
echo ======================================================================
echo.

set "CHOICE=1"
set /p "CHOICE=Enter choice [1-3, Default is 1]: "
if "%CHOICE%"=="2" goto :opt_github
if "%CHOICE%"=="3" goto :opt_pwabuilder

:opt_capacitor
echo.
echo [1/4] Checking Node.js, Java JDK 17+, and Android SDK...

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed! Install Node.js LTS from https://nodejs.org/
    goto :done
)

if exist "%LOCALAPPDATA%\Android\jdk-17\bin\java.exe" (
    set "JAVA_HOME=%LOCALAPPDATA%\Android\jdk-17"
    set "PATH=%LOCALAPPDATA%\Android\jdk-17\bin;%PATH%"
)
where java >nul 2>nul
if not errorlevel 1 goto :check_android_sdk

echo [INFO] Java JDK 17+ not found. Installing portable Microsoft OpenJDK 17...
call :install_portable_jdk17
if errorlevel 1 (
    echo [WARN] JDK download failed. You can use Option [3] PWABuilder online instead.
    goto :done
)

:check_android_sdk
if "%ANDROID_HOME%"=="" if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if "%ANDROID_HOME%"=="" if exist "%USERPROFILE%\AppData\Local\Android\Sdk" set "ANDROID_HOME=%USERPROFILE%\AppData\Local\Android\Sdk"
if "%ANDROID_HOME%"=="" if exist "%USERPROFILE%\Android\Sdk" set "ANDROID_HOME=%USERPROFILE%\Android\Sdk"
if "%ANDROID_HOME%"=="" if exist "C:\Android\Sdk" set "ANDROID_HOME=C:\Android\Sdk"
if "%ANDROID_HOME%"=="" if exist "D:\Android\Sdk" set "ANDROID_HOME=D:\Android\Sdk"
if "%ANDROID_HOME%"=="" if exist "%USERPROFILE%\.bubblewrap\android_sdk" set "ANDROID_HOME=%USERPROFILE%\.bubblewrap\android_sdk"
if "%ANDROID_SDK_ROOT%"=="" if not "%ANDROID_HOME%"=="" set "ANDROID_SDK_ROOT=%ANDROID_HOME%"

if not "%ANDROID_HOME%"=="" goto :ensure_sdk_licenses

echo [INFO] Android SDK not found. Installing lightweight Google Android Command-Line Tools...
call :install_android_cli_sdk
if errorlevel 1 (
    echo [WARN] Android SDK download failed. Opening PWABuilder online fallback or check internet.
    goto :done
)

:ensure_sdk_licenses
if not exist "%ANDROID_HOME%\licenses\android-sdk-license" (
    if exist "%ANDROID_HOME%\cmdline-tools\latest\bin\sdkmanager.bat" (
        echo [INFO] Accepting Android SDK licenses...
        powershell -NoProfile -ExecutionPolicy Bypass -Command "1..30 | ForEach-Object { 'y' } | & '%ANDROID_HOME%\cmdline-tools\latest\bin\sdkmanager.bat' --licenses" >nul 2>nul
    )
)

:prep_web
echo [2/4] Preparing web production build ^(dist\^)...
if not exist "dist\index.html" (
    if exist "resources\app_assets.bundle" (
        if exist "scripts\unpack-assets.cjs" (
            echo       Unpacking prebuilt assets from resources\app_assets.bundle...
            node "scripts\unpack-assets.cjs"
        )
    )
)
if not exist "dist\index.html" (
    if not exist "node_modules\vite\package.json" (
        if exist "package-lock.json" del /f /q "package-lock.json" >nul 2>nul
        call npm install --include=optional --no-audit --no-fund --legacy-peer-deps
    )
    call npm run build
)
if not exist "dist\index.html" (
    echo [ERROR] dist\index.html could not be prepared.
    goto :done
)

echo [3/4] Configuring Capacitor Android project ^(ARMv8 / arm64-v8a^)...
if not exist "capacitor.config.json" (
    > capacitor.config.json (
        echo {
        echo   "appId": "com.geomechanics.soilnail",
        echo   "appName": "Soil Nail Design Suite",
        echo   "webDir": "dist",
        echo   "bundledWebRuntime": false
        echo }
    )
)

if not exist "node_modules\@capacitor\android\package.json" (
    call npm install --no-save --no-audit --no-fund --legacy-peer-deps @capacitor/core@^6 @capacitor/cli@^6 @capacitor/android@^6
)

if not exist "android" (
    call npx cap add android
) else (
    call npx cap sync android
)

if exist "public\app-icon.png" (
    if not exist "android\app\src\main\res\mipmap-xxxhdpi" mkdir "android\app\src\main\res\mipmap-xxxhdpi"
    copy /y "public\app-icon.png" "android\app\src\main\res\mipmap-xxxhdpi\ic_launcher.png" >nul 2>nul
)

rem Configure arm64-v8a (ARMv8) ABI filter in android/app/build.gradle cleanly
if exist "android\app\build.gradle" (
    node -e "const fs=require('fs');const p='android/app/build.gradle';let c=fs.readFileSync(p,'utf8');const q=String.fromCharCode(39);if(!c.includes('arm64-v8a')){c=c.replace(/defaultConfig\s*\{/,'defaultConfig {\r\n        ndk { abiFilters '+q+'arm64-v8a'+q+' }');fs.writeFileSync(p,c,'utf8');}"
)

rem Ensure android\local.properties points to ANDROID_HOME cleanly for Gradle
if not "%ANDROID_HOME%"=="" (
    node -e "const fs=require('fs');const p=process.env.ANDROID_HOME.replace(/\\/g,'/');fs.writeFileSync('android/local.properties','sdk.dir='+p+'\n');"
)

echo [4/4] Compiling ARMv8 APK via Gradle ^(assembleDebug^)...
if not exist "android\gradlew.bat" (
    echo [ERROR] android\gradlew.bat was not created.
    goto :done
)

pushd "android"
call gradlew.bat assembleDebug
set "GRADLE_ERR=%ERRORLEVEL%"
popd

if not "%GRADLE_ERR%"=="0" (
    echo [ERROR] Gradle APK compilation failed ^(exit code %GRADLE_ERR%^).
    goto :done
)

set "APK_SRC=android\app\build\outputs\apk\debug\app-debug.apk"
if exist "%APK_SRC%" (
    copy /y "%APK_SRC%" "release\SoilNailDesignSuite1.0-arm64-v8a.apk" >nul
    for %%F in ("release\SoilNailDesignSuite1.0-arm64-v8a.apk") do set "APK_SIZE=%%~zF"
    echo.
    echo ======================================================================
    echo [SUCCESS] Built %~dp0release\SoilNailDesignSuite1.0-arm64-v8a.apk
    echo           Arch: ARM64-v8a ^(ARMv8^) ^| Size: !APK_SIZE! bytes
    echo ======================================================================
    if "%AUTO_MODE%"=="0" explorer /select,"%~dp0release\SoilNailDesignSuite1.0-arm64-v8a.apk" >nul 2>nul
) else (
    echo [ERROR] APK output was not found at %APK_SRC%.
)
goto :done

:install_portable_jdk17
echo.
echo Downloading portable Microsoft OpenJDK 17 to %LOCALAPPDATA%\Android\jdk-17...
set "JDK_DIR=%LOCALAPPDATA%\Android\jdk-17"
if not exist "%LOCALAPPDATA%\Android" mkdir "%LOCALAPPDATA%\Android"
set "JDK_ZIP=%TEMP%\ms-openjdk-17.zip"
powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -UseBasicParsing -Uri 'https://aka.ms/download-jdk/microsoft-jdk-17-windows-x64.zip' -OutFile '%JDK_ZIP%'"
if errorlevel 1 (
    echo [ERROR] Could not download OpenJDK 17. Check internet connection.
    exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -Path '%JDK_ZIP%' -DestinationPath '%LOCALAPPDATA%\Android\_jdk_tmp' -Force; $sub = Get-ChildItem '%LOCALAPPDATA%\Android\_jdk_tmp' -Directory | Select-Object -First 1; if (Test-Path '%JDK_DIR%') { Remove-Item '%JDK_DIR%' -Recurse -Force }; Move-Item -Path $sub.FullName -Destination '%JDK_DIR%' -Force; Remove-Item '%LOCALAPPDATA%\Android\_jdk_tmp' -Recurse -Force"
del /f /q "%JDK_ZIP%" >nul 2>nul
if not exist "%JDK_DIR%\bin\java.exe" (
    echo [ERROR] OpenJDK 17 extraction failed.
    exit /b 1
)
set "JAVA_HOME=%JDK_DIR%"
set "PATH=%JDK_DIR%\bin;%PATH%"
exit /b 0

:install_android_cli_sdk
echo.
echo Installing Google Android Command-Line Tools to %LOCALAPPDATA%\Android\Sdk...
set "SDK_DIR=%LOCALAPPDATA%\Android\Sdk"
if not exist "%SDK_DIR%\cmdline-tools" mkdir "%SDK_DIR%\cmdline-tools"
set "CLI_ZIP=%TEMP%\android-cmdline-tools.zip"
powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -UseBasicParsing -Uri 'https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip' -OutFile '%CLI_ZIP%'"
if errorlevel 1 (
    echo [ERROR] Could not download Android Command-Line Tools. Check internet connection.
    exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -Path '%CLI_ZIP%' -DestinationPath '%SDK_DIR%\cmdline-tools\_tmp' -Force; if (Test-Path '%SDK_DIR%\cmdline-tools\latest') { Remove-Item '%SDK_DIR%\cmdline-tools\latest' -Recurse -Force }; Move-Item -Path '%SDK_DIR%\cmdline-tools\_tmp\cmdline-tools' -Destination '%SDK_DIR%\cmdline-tools\latest' -Force; Remove-Item '%SDK_DIR%\cmdline-tools\_tmp' -Recurse -Force"
del /f /q "%CLI_ZIP%" >nul 2>nul
set "ANDROID_HOME=%SDK_DIR%"
set "ANDROID_SDK_ROOT=%SDK_DIR%"
set "SDKMGR=%SDK_DIR%\cmdline-tools\latest\bin\sdkmanager.bat"
if not exist "%SDKMGR%" (
    echo [ERROR] sdkmanager.bat was not found after extraction.
    exit /b 1
)
echo Accepting Android SDK licenses and installing platform-tools ^& build-tools 34/35...
powershell -NoProfile -ExecutionPolicy Bypass -Command "1..30 | ForEach-Object { 'y' } | & '%SDKMGR%' --licenses" >nul 2>nul
call "%SDKMGR%" "platform-tools" "platforms;android-34" "platforms;android-35" "build-tools;34.0.0" "build-tools;35.0.0"
if errorlevel 1 (
    echo [ERROR] sdkmanager failed to install Android platform/build tools.
    exit /b 1
)
exit /b 0

:opt_github
start "" "%ACTIONS_URL%"
start "" "%RELEASES_URL%"
goto :done

:opt_pwabuilder
start "" "https://www.pwabuilder.com/?url=https%%3A%%2F%%2Fais-pre-ngd2bk2rvmsm7bvtk2evdd-655471265608.europe-west2.run.app"
goto :done

:done
popd
if "%AUTO_MODE%"=="0" pause
