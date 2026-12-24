@echo off
setlocal EnableExtensions
title Soil Nail Design Suite 1.0 - All-in-One Package Builder (Windows EXE + Web App + Android APK)
echo ==============================================================================
echo    AASHTO LRFD (2020) ^& FHWA GEC-7 Soil Nail Design Suite 1.0
echo    All-in-One Release Packager (Zero Extra Downloads Required):
echo      [1] Windows Standalone Desktop EXE (Browser-Independent Electron x64)
echo      [2] Web App Edition (Offline Single-File HTML + PWA + WebApp Launcher)
echo      [3] Android APK (ARM64-v8a / ARMv8) ^& Complete Unified ZIP
echo ==============================================================================
echo.

pushd "%~dp0"
set "NO_PAUSE=0"
set "FORCE_REBUILD=0"
for %%A in (%*) do (
    if /I "%%~A"=="--nopause" set "NO_PAUSE=1"
    if /I "%%~A"=="--rebuild" set "FORCE_REBUILD=1"
)

if not exist "build" mkdir "build"
if not exist "release" mkdir "release"
if not exist "release\WebApp" mkdir "release\WebApp"
if not exist "release\WindowsApp" mkdir "release\WindowsApp"
if not exist "release\Android" mkdir "release\Android"

if exist "public\favicon.ico" copy /y "public\favicon.ico" "build\icon.ico" >nul 2>nul

echo.
echo ==============================================================================
echo [1/4] Preparing Web App Edition ^(Offline HTML + PWA dist\ + WebApp Launcher^)...
echo ==============================================================================
set "WEB_REBUILT=0"
where node.exe >nul 2>nul
if not errorlevel 1 (
    if exist "node_modules\vite" (
        echo [INFO] Local Vite detected; building fresh Web App bundle...
        call npm run build
        if not errorlevel 1 set "WEB_REBUILT=1"
        call npx vite build --config vite.singlefile.config.ts >nul 2>nul
        if exist "dist-singlefile\index.html" (
            copy /y "dist-singlefile\index.html" "public\SoilNail_Design_Suite_Offline.html" >nul 2>nul
            rmdir /s /q "dist-singlefile" >nul 2>nul
        )
        if exist "dist\index.html" node "scripts\pack-assets.cjs" >nul 2>nul
    ) else (
        echo [INFO] Using prebuilt Web App bundle ^(no npm download needed^)...
    )
) else (
    echo [INFO] Node.js not installed; using prebuilt offline Web App assets...
)

if exist "public\SoilNail_Design_Suite_Offline.html" (
    copy /y "public\SoilNail_Design_Suite_Offline.html" "release\WebApp\SoilNail_Design_Suite_Offline.html" >nul 2>nul
    echo [OK] Offline Single-File Web App : release\WebApp\SoilNail_Design_Suite_Offline.html
)

if not exist "dist\index.html" if exist "resources\app_assets.bundle" (
    where node.exe >nul 2>nul
    if not errorlevel 1 node "scripts\unpack-assets.cjs" >nul 2>nul
)
if exist "release\WebApp\dist" rmdir /s /q "release\WebApp\dist" >nul 2>nul

(
echo @echo off
echo title Soil Nail Wall Design Suite v1.0 - Web App Launcher
echo cd /d "%%~dp0"
echo if exist "%%ProgramFiles(x86)%%\Microsoft\Edge\Application\msedge.exe" ^(
echo     start "" "%%ProgramFiles(x86)%%\Microsoft\Edge\Application\msedge.exe" --app="file:///%%~dp0SoilNail_Design_Suite_Offline.html" --window-size=1440,900
echo     exit
echo ^)
echo if exist "%%ProgramFiles%%\Microsoft\Edge\Application\msedge.exe" ^(
echo     start "" "%%ProgramFiles%%\Microsoft\Edge\Application\msedge.exe" --app="file:///%%~dp0SoilNail_Design_Suite_Offline.html" --window-size=1440,900
echo     exit
echo ^)
echo if exist "%%ProgramFiles%%\Google\Chrome\Application\chrome.exe" ^(
echo     start "" "%%ProgramFiles%%\Google\Chrome\Application\chrome.exe" --app="file:///%%~dp0SoilNail_Design_Suite_Offline.html" --window-size=1440,900
echo     exit
echo ^)
echo start "" "SoilNail_Design_Suite_Offline.html"
) > "release\WebApp\Start_WebApp.bat"

(
echo Set WshShell = CreateObject^("WScript.Shell"^)
echo WshShell.Run chr^(34^) ^& WshShell.CurrentDirectory ^& "\Start_WebApp.bat" ^& Chr^(34^), 0
echo Set WshShell = Nothing
) > "release\WebApp\Start_WebApp.vbs"

(
echo ^<!DOCTYPE html^>
echo ^<html^>^<head^>
echo ^<title^>Soil Nail Wall Design Suite ^(AASHTO LRFD / FHWA GEC-7^)^</title^>
echo ^<hta:application id="SoilNailDesignSuite" applicationname="SoilNailDesignSuite" border="thick" borderstyle="normal" caption="yes" maximizebutton="yes" minimizebutton="yes" showintaskbar="yes" singleinstance="yes" sysmenu="yes" windowstate="maximize" navigable="yes" /^>
echo ^<meta http-equiv="x-ua-compatible" content="ie=edge" /^>
echo ^<style^>body, html { margin:0; padding:0; width:100%%; height:100%%; overflow:hidden; background:#020617; } iframe { width:100%%; height:100%%; border:none; }^</style^>
echo ^</head^>^<body^>^<iframe src="SoilNail_Design_Suite_Offline.html"^>^</iframe^>^</body^>^</html^>
) > "release\WebApp\SoilNail_Design_Suite_App.hta"

taskkill /f /im "SoilNailDesignSuite1.0-WebApp.exe" >nul 2>nul
taskkill /f /im "SoilNailDesignSuite1.0.exe" >nul 2>nul
call "%~dp0build-portable-exe.bat" --nopause
if exist "release\SoilNailDesignSuite1.0.exe" (
    copy /y "release\SoilNailDesignSuite1.0.exe" "release\WebApp\SoilNailDesignSuite1.0-WebApp.exe" >nul 2>nul
    if errorlevel 1 (
        ping 127.0.0.1 -n 3 >nul
        copy /y "release\SoilNailDesignSuite1.0.exe" "release\WebApp\SoilNailDesignSuite1.0-WebApp.exe" >nul 2>nul
    )
    del /f /q "release\SoilNailDesignSuite1.0.exe" >nul 2>nul
    if exist "release\WebApp\SoilNailDesignSuite1.0-WebApp.exe" echo [OK] WebApp EXE Launcher         : release\WebApp\SoilNailDesignSuite1.0-WebApp.exe
)

echo.
echo ==============================================================================
echo [2/4] Preparing Browser-Independent Standalone Windows Desktop EXE...
echo ==============================================================================
set "DESKTOP_EXE_OUT=release\WindowsApp\SoilNailDesignSuite1.0-Desktop-x64.exe"
set "DESKTOP_PREBUILT=public\SoilNailDesignSuite1.0-Desktop-x64.exe"
set "DESKTOP_MANIFEST=public\win-desktop-parts\manifest.json"

rem Reject 0-byte or truncated Desktop EXE files before checking existence
if exist "%DESKTOP_EXE_OUT%" (
    for %%F in ("%DESKTOP_EXE_OUT%") do if %%~zF LSS 50000000 del /f /q "%DESKTOP_EXE_OUT%" >nul 2>nul
)
if exist "release\SoilNailDesignSuite1.0-Desktop-x64.exe" (
    for %%F in ("release\SoilNailDesignSuite1.0-Desktop-x64.exe") do if %%~zF LSS 50000000 del /f /q "release\SoilNailDesignSuite1.0-Desktop-x64.exe" >nul 2>nul
)
if exist "%DESKTOP_PREBUILT%" (
    for %%F in ("%DESKTOP_PREBUILT%") do if %%~zF LSS 50000000 set "DESKTOP_PREBUILT="
)

if "%FORCE_REBUILD%"=="0" (
    if exist "%DESKTOP_EXE_OUT%" (
        echo [OK] Prebuilt standalone Windows Desktop EXE already present in release\WindowsApp\.
    ) else if exist "release\SoilNailDesignSuite1.0-Desktop-x64.exe" (
        echo [OK] Copying prebuilt standalone Windows Desktop EXE from release\...
        copy /y "release\SoilNailDesignSuite1.0-Desktop-x64.exe" "%DESKTOP_EXE_OUT%" >nul 2>nul
    ) else if not "%DESKTOP_PREBUILT%"=="" if exist "%DESKTOP_PREBUILT%" (
        echo [OK] Copying prebuilt standalone Windows Desktop EXE from public\...
        copy /y "%DESKTOP_PREBUILT%" "%DESKTOP_EXE_OUT%" >nul 2>nul
    ) else if exist "%DESKTOP_MANIFEST%" (
        echo [INFO] Assembling standalone Windows Desktop EXE from offline parts ^(public\win-desktop-parts\^)...
        powershell -NoProfile -ExecutionPolicy Bypass -Command "$root = (Get-Location).Path; $partsDir = Join-Path $root 'public\win-desktop-parts'; $m = Get-Content -Raw (Join-Path $partsDir 'manifest.json') | ConvertFrom-Json; $finalPath = Join-Path $root 'release\WindowsApp\SoilNailDesignSuite1.0-Desktop-x64.exe'; $tmpPath = $finalPath + '.tmp'; if (Test-Path $tmpPath) { Remove-Item $tmpPath -Force }; $out = [System.IO.File]::Create($tmpPath); [long]$written = 0; try { foreach ($p in $m.parts) { $pPath = Join-Path $partsDir $p.file; $bytes = [System.IO.File]::ReadAllBytes($pPath); if ($bytes.Length -ne [long]$p.bytes) { throw ('Chunk truncated or corrupted: ' + $p.file + ' (' + $bytes.Length + ' != ' + $p.bytes + ' bytes)') }; $out.Write($bytes, 0, $bytes.Length); $written += $bytes.Length } } finally { $out.Close() }; if ($written -ne [long]$m.totalBytes -or $written -lt 50000000) { Remove-Item $tmpPath -Force -ErrorAction SilentlyContinue; throw ('Desktop EXE assembly size mismatch: ' + $written) }; Move-Item -Force $tmpPath $finalPath"
    )
)

if not exist "%DESKTOP_EXE_OUT%" (
    where node.exe >nul 2>nul
    if not errorlevel 1 (
        if not exist "node_modules\electron-builder" (
            if "%FORCE_REBUILD%"=="1" (
                echo [INFO] Installing Electron ^& electron-builder...
                call npm install --no-save --legacy-peer-deps electron@^35.0.0 electron-builder@^25.1.8
            )
        )
        if exist "node_modules\electron-builder" (
            echo [INFO] Building standalone Chromium desktop executable ^(Electron Portable x64^)...
            set "CSC_IDENTITY_AUTO_DISCOVERY=false"
            call npx --no-install electron-builder --win portable --x64 --config electron-builder.json --publish never
        )
    )
    if not exist "%DESKTOP_EXE_OUT%" if not "%DESKTOP_PREBUILT%"=="" if exist "%DESKTOP_PREBUILT%" (
        copy /y "%DESKTOP_PREBUILT%" "%DESKTOP_EXE_OUT%" >nul 2>nul
    )
    if not exist "%DESKTOP_EXE_OUT%" if exist "%DESKTOP_MANIFEST%" (
        powershell -NoProfile -ExecutionPolicy Bypass -Command "$root = (Get-Location).Path; $partsDir = Join-Path $root 'public\win-desktop-parts'; $m = Get-Content -Raw (Join-Path $partsDir 'manifest.json') | ConvertFrom-Json; $finalPath = Join-Path $root 'release\WindowsApp\SoilNailDesignSuite1.0-Desktop-x64.exe'; $tmpPath = $finalPath + '.tmp'; if (Test-Path $tmpPath) { Remove-Item $tmpPath -Force }; $out = [System.IO.File]::Create($tmpPath); [long]$written = 0; try { foreach ($p in $m.parts) { $pPath = Join-Path $partsDir $p.file; $bytes = [System.IO.File]::ReadAllBytes($pPath); if ($bytes.Length -ne [long]$p.bytes) { throw ('Chunk truncated or corrupted: ' + $p.file + ' (' + $bytes.Length + ' != ' + $p.bytes + ' bytes)') }; $out.Write($bytes, 0, $bytes.Length); $written += $bytes.Length } } finally { $out.Close() }; if ($written -ne [long]$m.totalBytes -or $written -lt 50000000) { Remove-Item $tmpPath -Force -ErrorAction SilentlyContinue; throw ('Desktop EXE assembly size mismatch: ' + $written) }; Move-Item -Force $tmpPath $finalPath"
    )
)

set "DESKTOP_VALID=0"
if exist "%DESKTOP_EXE_OUT%" (
    for %%F in ("%DESKTOP_EXE_OUT%") do if %%~zF GEQ 50000000 (
        set "DESKTOP_VALID=1"
        echo [OK] Standalone Windows EXE ^(No Browser Required^): %DESKTOP_EXE_OUT% ^(%%~zF bytes^)
    )
)
if exist "release\SoilNailDesignSuite1.0-Desktop-x64.exe" del /f /q "release\SoilNailDesignSuite1.0-Desktop-x64.exe" >nul 2>nul
if "%DESKTOP_VALID%"=="0" (
    if exist "%DESKTOP_EXE_OUT%" del /f /q "%DESKTOP_EXE_OUT%" >nul 2>nul
    echo [WARN] Valid Standalone Windows Desktop EXE was not found. Ensure public\win-desktop-parts\ exists or run builtall.bat --rebuild online.
)

echo.
echo ==============================================================================
echo [3/4] Preparing Android Mobile APK ^(ARM64-v8a / ARMv8^)...
echo ==============================================================================
set "APK_OUT=release\Android\SoilNailDesignSuite1.0-arm64-v8a.apk"
set "APK_PREBUILT=public\SoilNailDesignSuite1.0-arm64-v8a.apk"
set "APK_MANIFEST=public\android-apk-parts\manifest.json"

if "%FORCE_REBUILD%"=="1" (
    set "SDK_FOUND="
    if not "%ANDROID_HOME%"=="" set "SDK_FOUND=%ANDROID_HOME%"
    if "%SDK_FOUND%"=="" if exist "%LOCALAPPDATA%\Android\Sdk" set "SDK_FOUND=%LOCALAPPDATA%\Android\Sdk"
    if "%SDK_FOUND%"=="" if exist "%USERPROFILE%\Android\Sdk" set "SDK_FOUND=%USERPROFILE%\Android\Sdk"
    if "%SDK_FOUND%"=="" if exist "C:\Android\Sdk" set "SDK_FOUND=C:\Android\Sdk"
    if not "%SDK_FOUND%"=="" call "%~dp0build-apk.bat" --auto
)

rem Reject 0-byte or truncated APK placeholders before copying
if exist "release\SoilNailDesignSuite1.0-arm64-v8a.apk" (
    for %%F in ("release\SoilNailDesignSuite1.0-arm64-v8a.apk") do if %%~zF LSS 1000000 del /f /q "release\SoilNailDesignSuite1.0-arm64-v8a.apk" >nul 2>nul
)
if exist "%APK_OUT%" (
    for %%F in ("%APK_OUT%") do if %%~zF LSS 1000000 del /f /q "%APK_OUT%" >nul 2>nul
)
if exist "%APK_PREBUILT%" (
    for %%F in ("%APK_PREBUILT%") do if %%~zF LSS 1000000 set "APK_PREBUILT="
)

if exist "release\SoilNailDesignSuite1.0-arm64-v8a.apk" (
    if not exist "%APK_OUT%" copy /y "release\SoilNailDesignSuite1.0-arm64-v8a.apk" "%APK_OUT%" >nul 2>nul
    del /f /q "release\SoilNailDesignSuite1.0-arm64-v8a.apk" >nul 2>nul
) else if exist "%APK_MANIFEST%" (
    echo [INFO] Assembling signed Android ARM64 APK from offline parts ^(public\android-apk-parts\^)...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "$root = (Get-Location).Path; $partsDir = Join-Path $root 'public\android-apk-parts'; $m = Get-Content -Raw (Join-Path $partsDir 'manifest.json') | ConvertFrom-Json; $finalPath = Join-Path $root 'release\Android\SoilNailDesignSuite1.0-arm64-v8a.apk'; $tmpPath = $finalPath + '.tmp'; if (Test-Path $tmpPath) { Remove-Item $tmpPath -Force }; $out = [System.IO.File]::Create($tmpPath); [long]$written = 0; try { foreach ($p in $m.parts) { $pPath = Join-Path $partsDir $p.file; $bytes = [System.IO.File]::ReadAllBytes($pPath); if ($bytes.Length -ne [long]$p.bytes) { throw ('Chunk truncated or corrupted: ' + $p.file + ' (' + $bytes.Length + ' != ' + $p.bytes + ' bytes)') }; $out.Write($bytes, 0, $bytes.Length); $written += $bytes.Length } } finally { $out.Close() }; if ($written -ne [long]$m.totalBytes -or $written -lt 1000000) { Remove-Item $tmpPath -Force -ErrorAction SilentlyContinue; throw ('Android APK assembly size mismatch: ' + $written) }; Move-Item -Force $tmpPath $finalPath"
) else if not "%APK_PREBUILT%"=="" if exist "%APK_PREBUILT%" (
    copy /y "%APK_PREBUILT%" "%APK_OUT%" >nul 2>nul
)

set "APK_VALID=0"
if exist "%APK_OUT%" (
    for %%F in ("%APK_OUT%") do if %%~zF GEQ 1000000 (
        set "APK_VALID=1"
        echo [OK] Android Signed ARM64 APK : %APK_OUT% ^(%%~zF bytes^)
    )
)
if "%APK_VALID%"=="0" (
    if exist "%APK_OUT%" del /f /q "%APK_OUT%" >nul 2>nul
    echo [WARN] Valid Android APK not found. Run build-apk.bat or ensure public\android-apk-parts\ exists.
)

echo.
echo ==============================================================================
echo [4/4] Creating Unified Package Archive ^(All 3 Versions Ready Inside^)...
echo ==============================================================================
(
echo ========================================================================
echo Soil Nail Wall Design Suite v1.0 ^(AASHTO LRFD 2020 ^& FHWA GEC-7^)
echo Open-Source License: Apache-2.0
echo ========================================================================
echo 1. Windows Standalone Desktop Edition ^(No Browser Needed^):
echo    Run: WindowsApp\SoilNailDesignSuite1.0-Desktop-x64.exe
echo.
echo 2. Web App Edition ^(100%% Offline Browser / PWA^):
echo    Open: WebApp\SoilNail_Design_Suite_Offline.html
echo    Or run: WebApp\Start_WebApp.vbs / WebApp\Start_WebApp.bat
echo.
echo 3. Android Edition:
echo    Install: Android\SoilNailDesignSuite1.0-arm64-v8a.apk
echo ========================================================================
) > "release\README.txt"

if exist "release\SoilNailDesignSuite1.0-Complete-Package.zip" del /f /q "release\SoilNailDesignSuite1.0-Complete-Package.zip" >nul 2>nul

powershell -NoProfile -ExecutionPolicy Bypass -Command "Add-Type -AssemblyName System.IO.Compression; Add-Type -AssemblyName System.IO.Compression.FileSystem; $root = (Get-Location).Path; $relRoot = Join-Path $root 'release'; $zipOut = Join-Path $relRoot 'SoilNailDesignSuite1.0-Complete-Package.zip'; $zipTmp = $zipOut + '.tmp'; if (Test-Path $zipTmp) { Remove-Item $zipTmp -Force -ErrorAction SilentlyContinue }; $fsOut = [System.IO.File]::Open($zipTmp, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None); $archive = New-Object System.IO.Compression.ZipArchive($fsOut, [System.IO.Compression.ZipArchiveMode]::Create, $false); try { foreach ($sub in @('WindowsApp','WebApp','Android')) { $dir = Join-Path $relRoot $sub; if (Test-Path $dir) { foreach ($file in (Get-ChildItem -Path $dir -Recurse -File)) { $entryName = $file.FullName.Substring($relRoot.Length + 1).Replace('\','/'); $ext = $file.Extension.ToLowerInvariant(); $lvl = if ($ext -eq '.exe' -or $ext -eq '.apk' -or $ext -eq '.zip') { [System.IO.Compression.CompressionLevel]::NoCompression } else { [System.IO.Compression.CompressionLevel]::Optimal }; $added = $false; for ($try = 0; $try -lt 6 -and -not $added; $try++) { try { $src = [System.IO.File]::Open($file.FullName, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, ([System.IO.FileShare]::ReadWrite -bor [System.IO.FileShare]::Delete)); try { $entry = $archive.CreateEntry($entryName, $lvl); $es = $entry.Open(); try { $src.CopyTo($es) } finally { $es.Dispose() }; $added = $true } finally { $src.Dispose() } } catch { Start-Sleep -Milliseconds 400 } }; if (-not $added) { if ($file.Name -eq 'SoilNailDesignSuite1.0-WebApp.exe') { Write-Host '[WARN] Skipped SoilNailDesignSuite1.0-WebApp.exe inside ZIP (blocked by Windows Defender/Antivirus); WebApp HTML/BAT/HTA + Desktop EXE + APK are included.' } else { throw ('Failed to add file to ZIP: ' + $file.FullName) } } } } }; $extras = @(@{ p = (Join-Path $relRoot 'README.txt'); n = 'README.txt' }, @{ p = (Join-Path $root 'LICENSE'); n = 'LICENSE' }, @{ p = (Join-Path $root 'README.md'); n = 'README.md' }, @{ p = (Join-Path $root 'README_FA.md'); n = 'README_FA.md' }); foreach ($ex in $extras) { if (Test-Path $ex.p) { $src = [System.IO.File]::Open($ex.p, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, ([System.IO.FileShare]::ReadWrite -bor [System.IO.FileShare]::Delete)); try { $entry = $archive.CreateEntry($ex.n, [System.IO.Compression.CompressionLevel]::Optimal); $es = $entry.Open(); try { $src.CopyTo($es) } finally { $es.Dispose() }; } finally { $src.Dispose() } } } } finally { $archive.Dispose(); $fsOut.Dispose() }; Move-Item -Force $zipTmp $zipOut"

echo.
echo ==============================================================================
echo   ALL 3 EDITIONS READY IN %~dp0release\
echo ==============================================================================
if exist "%DESKTOP_EXE_OUT%"                                   echo   [1] Windows Desktop EXE ^(Browser-Independent^) : %DESKTOP_EXE_OUT%
if exist "release\WebApp\SoilNail_Design_Suite_Offline.html" echo   [2] Web App Edition ^(Offline HTML / PWA^)      : release\WebApp\SoilNail_Design_Suite_Offline.html
if exist "release\WebApp\SoilNailDesignSuite1.0-WebApp.exe"  echo       Web App Launcher EXE                       : release\WebApp\SoilNailDesignSuite1.0-WebApp.exe
if exist "%APK_OUT%"                                           echo   [3] Android Mobile APK ^(ARM64-v8a^)             : %APK_OUT%
if exist "release\SoilNailDesignSuite1.0-Complete-Package.zip" (
    for %%F in ("release\SoilNailDesignSuite1.0-Complete-Package.zip") do echo   [*] All-in-One Package ZIP ^(All 3 Inside^)     : release\SoilNailDesignSuite1.0-Complete-Package.zip ^(%%~zF bytes^)
)
echo ==============================================================================

if exist "release\SoilNailDesignSuite1.0-Complete-Package.zip" (
    explorer /select,"%~dp0release\SoilNailDesignSuite1.0-Complete-Package.zip" >nul 2>nul
) else (
    explorer "%~dp0release" >nul 2>nul
)

popd
if "%NO_PAUSE%"=="0" pause
