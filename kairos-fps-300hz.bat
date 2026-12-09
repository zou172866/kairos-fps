@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul 2>&1

title KAIROS FPS - 300Hz Unlocked Launcher

set "ONLINE_URL=https://zou172866.github.io/kairos-fps/"
set "SCRIPT_DIR=%~dp0"
set "PROFILE_DIR=%LOCALAPPDATA%\KairosFPS-300Hz-Profile"
set "DRY_RUN=0"
set "UNCAPPED=0"
set "USE_APP_WINDOW=0"
set "RAW_ARG=%~1"
if /i "%~1"=="--dry-run" (
  set "DRY_RUN=1"
  set "RAW_ARG=%~2"
)
if /i "%~1"=="--uncapped" (
  set "UNCAPPED=1"
  set "RAW_ARG=%~2"
)
if /i "%~1"=="--app" (
  set "USE_APP_WINDOW=1"
  set "RAW_ARG=%~2"
)

rem 1. Resolve target: CLI URL/file > same-folder kairos-fps.html > docs\index.html > online GitHub Pages
set "TARGET_URL="
if defined RAW_ARG (
  if exist "%RAW_ARG%" (
    set "LOCAL_FILE=%RAW_ARG%"
    goto :to_file_uri
  )
  set "TARGET_URL=%RAW_ARG%"
  goto :target_ready
)
if exist "%SCRIPT_DIR%kairos-fps.html" (
  set "LOCAL_FILE=%SCRIPT_DIR%kairos-fps.html"
  goto :to_file_uri
)
if exist "%SCRIPT_DIR%docs\index.html" (
  set "LOCAL_FILE=%SCRIPT_DIR%docs\index.html"
  goto :to_file_uri
)
set "TARGET_URL=%ONLINE_URL%"
goto :target_ready

:to_file_uri
set "LOCAL_URI=%LOCAL_FILE:\=/%"
set "TARGET_URL=file:///%LOCAL_URI%"

:target_ready

rem 2. Detect Chromium browser (Chrome first, then Microsoft Edge built into Windows 10/11)
set "BROWSER="
if not defined BROWSER if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "BROWSER=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%LocalAppData%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%LocalAppData%\Microsoft\Edge\Application\msedge.exe"

if "%USE_APP_WINDOW%"=="0" if "%UNCAPPED%"=="0" (
  start "" "%TARGET_URL%"
  exit /b 0
)

if not defined BROWSER (
  for /f "delims=" %%W in ('where chrome.exe 2^>nul') do if not defined BROWSER set "BROWSER=%%W"
)
if "%USE_APP_WINDOW%"=="0" if "%UNCAPPED%"=="0" (
  start "" "%TARGET_URL%"
  exit /b 0
)

if not defined BROWSER (
  for /f "delims=" %%W in ('where msedge.exe 2^>nul') do if not defined BROWSER set "BROWSER=%%W"
)

if "%DRY_RUN%"=="1" goto :dry_run_out

if "%USE_APP_WINDOW%"=="0" if "%UNCAPPED%"=="0" (
  start "" "%TARGET_URL%"
  exit /b 0
)

if not defined BROWSER (
  echo [KAIROS FPS] No Chrome or Microsoft Edge found. Opening default browser...
  start "" "%TARGET_URL%"
  exit /b 0
)

if not exist "%PROFILE_DIR%" mkdir "%PROFILE_DIR%" >nul 2>&1

rem 3. Launch dedicated borderless game window synced to native monitor refresh (up to 300Hz+ hardware VSync).
rem    Avoid passing --disable-frame-rate-limit/--disable-gpu-vsync by default because Chromium's unthrottled
rem    BeginFrameSource wastes 200%+ CPU spinning empty frames and can trigger 55-60 FPS no-damage Viz backoffs
rem    when an in-game FPS cap is active. Pass --uncapped explicitly only for synthetic >300 FPS benchmarks.
set "VSYNC_FLAGS="
if "%UNCAPPED%"=="1" set "VSYNC_FLAGS=--disable-frame-rate-limit --disable-gpu-vsync"
start "" "%BROWSER%" ^
  --app="%TARGET_URL%" ^
  --user-data-dir="%PROFILE_DIR%" ^
  %VSYNC_FLAGS% ^
  --ignore-gpu-blocklist ^
  --autoplay-policy=no-user-gesture-required ^
  --no-first-run ^
  --no-default-browser-check ^
  --start-maximized

exit /b 0

:dry_run_out
echo BROWSER=%BROWSER%
echo TARGET_URL=%TARGET_URL%
echo PROFILE_DIR=%PROFILE_DIR%
exit /b 0
