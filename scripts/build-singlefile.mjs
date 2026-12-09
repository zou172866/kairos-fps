import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const BANNED_FONTS = [
  'Microsoft YaHei',
  'Microsoft YaHei UI',
  '微软雅黑',
  'PingFang SC',
  'Hiragino Sans GB',
  'STSong',
  'STZhongsong',
  'Songti SC',
  'SimSun',
  'SimHei',
  'FangSong',
  'KaiTi',
  'DengXian',
  'Bahnschrift',
  'Consolas',
  'Segoe UI',
  'Arial',
  'Helvetica Neue',
  'Helvetica',
  'Times New Roman',
  'Cambria',
  'Georgia',
  'DIN Alternate',
  'SF Pro',
  'SF Mono',
  'Menlo',
  'Monaco',
  'msyh.ttc',
  'msyhbd.ttc',
  'simsun.ttc',
  'STSONG.TTF',
  'arial.ttf',
  'bahnschrift.ttf',
  'consolab.ttf',
  '华文',
  '方正',
  '汉仪',
];

async function buildSingleFile() {
  const result = await esbuild.build({
    entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
    bundle: true,
    minify: true,
    charset: 'utf8',
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    jsx: 'automatic',
    define: {
      'process.env.NODE_ENV': '"production"',
    },
    write: false,
    outdir: path.join(rootDir, 'out'),
  });

  const outputs = result.outputFiles ?? [];
  const jsFiles = outputs.filter((f) => f.path.endsWith('.js'));
  const cssFiles = outputs.filter((f) => f.path.endsWith('.css'));

  const rawJs = jsFiles.map((f) => f.text).join('\n');
  const rawCss = cssFiles.map((f) => f.text).join('\n');

  if (!rawJs.trim()) {
    console.error('FAIL: esbuild produced empty JS bundle.');
    process.exit(1);
  }
  if (!rawCss.trim()) {
    console.error('FAIL: esbuild produced empty CSS bundle.');
    process.exit(1);
  }

  const safeCss = rawCss.replace(/<\/style/gi, '<\\/style');
  const safeJs = rawJs.replace(/<\/script/gi, '<\\/script');

  const html = [
    '<!DOCTYPE html>',
    '<html lang="zh-CN">',
    '  <head>',
    '    <meta charset="UTF-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />',
    '    <meta name="apple-mobile-web-app-capable" content="yes" />',
    '    <meta name="mobile-web-app-capable" content="yes" />',
    '    <meta name="theme-color" content="#0D1119" />',
    '    <title>凯罗斯秘藏猎手 3D // KAIROS VAULT FPS</title>',
    `    <style>${safeCss}</style>`,
    '  </head>',
    '  <body>',
    '    <div id="root"></div>',
    `    <script>${safeJs}</script>`,
    '  </body>',
    '</html>',
    '',
  ].join('\n');

  // Self-validate before writing
  if (/<script\b[^>]*\bsrc\s*=/i.test(html)) {
    console.error('FAIL: External <script src=...> tag detected in single-file HTML.');
    process.exit(1);
  }
  if (/<link\b[^>]*\brel\s*=\s*["']?stylesheet/i.test(html)) {
    console.error('FAIL: External <link rel="stylesheet"> tag detected in single-file HTML.');
    process.exit(1);
  }
  if (!html.includes('Source Han Sans CN')) {
    console.error('FAIL: "Source Han Sans CN" font lock missing from single-file HTML.');
    process.exit(1);
  }

  const violations = [];
  for (const font of BANNED_FONTS) {
    const re = /^[A-Za-z0-9 ._]+$/.test(font)
      ? new RegExp(`\\b${font.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
      : new RegExp(font.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (re.test(html)) {
      violations.push(font);
    }
  }
  if (violations.length > 0) {
    console.error(`FAIL: Forbidden commercial/system font references detected in HTML: ${violations.join(', ')}`);
    process.exit(1);
  }

  const docsHtmlPath = path.join(rootDir, 'docs', 'index.html');
  const standaloneHtmlPath = path.join(rootDir, 'kairos-fps.html');
  const standaloneBatPath = path.join(rootDir, 'kairos-fps-300hz-standalone.bat');

  fs.mkdirSync(path.dirname(docsHtmlPath), { recursive: true });
  fs.writeFileSync(docsHtmlPath, html, 'utf8');
  fs.writeFileSync(standaloneHtmlPath, html, 'utf8');

  const payloadHash = crypto.createHash('sha256').update(html, 'utf8').digest('hex').slice(0, 12);
  const gzPayload = zlib.gzipSync(Buffer.from(html, 'utf8'), { level: 9 });
  const b64Raw = gzPayload.toString('base64');
  const b64Lines = b64Raw.match(/.{1,120}/g)?.join('\r\n') ?? b64Raw;

  const batScript = buildStandaloneBat(payloadHash, b64Lines);
  fs.writeFileSync(standaloneBatPath, batScript, 'ascii');

  const bytes = Buffer.byteLength(html, 'utf8');
  const kb = (bytes / 1024).toFixed(1);
  const jsKb = (Buffer.byteLength(safeJs, 'utf8') / 1024).toFixed(1);
  const cssKb = (Buffer.byteLength(safeCss, 'utf8') / 1024).toFixed(1);
  const batKb = (Buffer.byteLength(batScript, 'ascii') / 1024).toFixed(1);

  console.log(
    `Built docs/index.html (${kb} KB), kairos-fps.html (${kb} KB) & kairos-fps-300hz-standalone.bat (${batKb} KB) [JS ${jsKb} KB + CSS ${cssKb} KB]`
  );
  console.log(
    'PASS: Single-file HTML & standalone Windows 300Hz BAT built (0 external deps, 0 banned fonts).'
  );
}

function buildStandaloneBat(payloadHash, b64Lines) {
  const header = [
    '@echo off',
    'setlocal EnableExtensions DisableDelayedExpansion',
    'chcp 65001 >nul 2>&1',
    '',
    'title KAIROS FPS - 300Hz Standalone Launcher',
    '',
    'set "ONLINE_URL=https://zou172866.github.io/kairos-fps/"',
    `set "PAYLOAD_ID=${payloadHash}"`,
    'set "PROFILE_DIR=%LOCALAPPDATA%\\KairosFPS-300Hz-Profile"',
    'set "LOCAL_FILE=%PROFILE_DIR%\\kairos-fps.html"',
    'set "TAG_FILE=%PROFILE_DIR%\\kairos-fps.tag"',
    'set "DRY_RUN=0"',
    'set "UNCAPPED=0"',
    'set "EXTRACT_ONLY=0"',
    'set "USE_APP_WINDOW=0"',
    'for %%A in (%*) do (',
    '  if /i "%%~A"=="--dry-run" set "DRY_RUN=1"',
    '  if /i "%%~A"=="--uncapped" set "UNCAPPED=1"',
    '  if /i "%%~A"=="--extract-only" set "EXTRACT_ONLY=1"',
    '  if /i "%%~A"=="--app" set "USE_APP_WINDOW=1"',
    ')',
    '',
    'rem 1. Check cached extracted HTML matching embedded PAYLOAD_ID',
    'set "NEED_EXTRACT=1"',
    'if not exist "%LOCAL_FILE%" goto :after_cache_check',
    'if not exist "%TAG_FILE%" goto :after_cache_check',
    'set "CUR_TAG="',
    'set /p CUR_TAG=<"%TAG_FILE%"',
    'if "%CUR_TAG%"=="%PAYLOAD_ID%" set "NEED_EXTRACT=0"',
    ':after_cache_check',
    '',
    'set "TARGET_URL="',
    'if "%DRY_RUN%"=="1" goto :prepare_target',
    '',
    'if "%NEED_EXTRACT%"=="1" (',
    '  if not exist "%PROFILE_DIR%" mkdir "%PROFILE_DIR%" >nul 2>&1',
    '  set "KAIROS_BAT=%~f0"',
    '  set "KAIROS_TMP=%LOCAL_FILE%.tmp"',
    '  echo [KAIROS FPS] Extracting game data...',
    '  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference=\'Stop\';$t=[IO.File]::ReadAllText($env:KAIROS_BAT,[Text.Encoding]::ASCII);$m=\'===KAIROS_\'+\'PAYLOAD_BEGIN===\';$i=$t.LastIndexOf($m);if($i -lt 0){exit 2};$b=[regex]::Replace($t.Substring($i+$m.Length),\'\\s+\',\'\');$gz=[Convert]::FromBase64String($b);$ms=New-Object IO.MemoryStream(,$gz);$gs=New-Object IO.Compression.GzipStream($ms,[IO.Compression.CompressionMode]::Decompress);$fs=New-Object IO.FileStream($env:KAIROS_TMP,[IO.FileMode]::Create);$gs.CopyTo($fs);$fs.Close();$gs.Close();$ms.Close()"',
    '  if errorlevel 1 (',
    '    if exist "%LOCAL_FILE%.tmp" del /f /q "%LOCAL_FILE%.tmp" >nul 2>&1',
    '    echo [KAIROS FPS] Extraction failed. Falling back to online version...',
    '    set "TARGET_URL=%ONLINE_URL%"',
    '    goto :detect_browser',
    '  )',
    '  move /y "%LOCAL_FILE%.tmp" "%LOCAL_FILE%" >nul',
    '  echo %PAYLOAD_ID%>"%TAG_FILE%"',
    ')',
    '',
    ':prepare_target',
    'set "LOCAL_URI=%LOCAL_FILE:\\=/%"',
    'set "TARGET_URL=file:///%LOCAL_URI%"',
    '',
    ':detect_browser',
    'rem 2. Detect Chromium browser (Chrome first, then Microsoft Edge built into Windows 10/11)',
    'set "BROWSER="',
    'if not defined BROWSER if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"',
    'if not defined BROWSER if exist "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe"',
    'if not defined BROWSER if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER=%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe"',
    'if not defined BROWSER if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'if not defined BROWSER if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'if not defined BROWSER if exist "%LocalAppData%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER=%LocalAppData%\\Microsoft\\Edge\\Application\\msedge.exe"',
    '',
    'if "%USE_APP_WINDOW%"=="0" if "%UNCAPPED%"=="0" (',
    '  start "" "%TARGET_URL%"',
    '  exit /b 0',
    ')',
    'if not defined BROWSER (',
    '  for /f "delims=" %%W in (\'where chrome.exe 2^>nul\') do if not defined BROWSER set "BROWSER=%%W"',
    ')',
    'if "%USE_APP_WINDOW%"=="0" if "%UNCAPPED%"=="0" (',
    '  start "" "%TARGET_URL%"',
    '  exit /b 0',
    ')',
    'if not defined BROWSER (',
    '  for /f "delims=" %%W in (\'where msedge.exe 2^>nul\') do if not defined BROWSER set "BROWSER=%%W"',
    ')',
    '',
    'if "%DRY_RUN%"=="1" goto :dry_run_out',
    'if "%EXTRACT_ONLY%"=="1" goto :dry_run_out',
    '',
    'if "%USE_APP_WINDOW%"=="0" if "%UNCAPPED%"=="0" (',
    '  start "" "%TARGET_URL%"',
    '  exit /b 0',
    ')',
    'if not defined BROWSER (',
    '  echo [KAIROS FPS] No Chrome or Microsoft Edge found. Opening default browser...',
    '  start "" "%TARGET_URL%"',
    '  exit /b 0',
    ')',
    '',
    'if not exist "%PROFILE_DIR%" mkdir "%PROFILE_DIR%" >nul 2>&1',
    '',
    'rem 3. Launch dedicated borderless game window synced to native monitor refresh (up to 300Hz+ hardware VSync).',
    'rem    Daily 300Hz play: use the default VSync path. --uncapped is BENCHMARK ONLY (disables VSync -> screen tearing).',
    'set "VSYNC_FLAGS="',
    'if "%UNCAPPED%"=="1" set "VSYNC_FLAGS=--disable-frame-rate-limit --disable-gpu-vsync"',
    'if "%UNCAPPED%"=="1" echo [KAIROS FPS] --uncapped: benchmark only, VSync off - expect screen tearing. Use the default launch for daily play.',
    'start "" "%BROWSER%" ^',
    '  --app="%TARGET_URL%" ^',
    '  --user-data-dir="%PROFILE_DIR%" ^',
    '  %VSYNC_FLAGS% ^',
    '  --ignore-gpu-blocklist ^',
    '  --autoplay-policy=no-user-gesture-required ^',
    '  --no-first-run ^',
    '  --no-default-browser-check ^',
    '  --start-maximized',
    '',
    'exit /b 0',
    '',
    ':dry_run_out',
    'echo BROWSER=%BROWSER%',
    'echo TARGET_URL=%TARGET_URL%',
    'echo PROFILE_DIR=%PROFILE_DIR%',
    'echo PAYLOAD_ID=%PAYLOAD_ID%',
    'echo NEED_EXTRACT=%NEED_EXTRACT%',
    'exit /b 0',
    '',
    '===KAIROS_PAYLOAD_BEGIN===',
  ].join('\r\n');

  return `${header}\r\n${b64Lines}\r\n`;
}

buildSingleFile().catch((err) => {
  console.error('FAIL: Single-file build failed:', err);
  process.exit(1);
});
