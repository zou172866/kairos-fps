import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

  fs.mkdirSync(path.dirname(docsHtmlPath), { recursive: true });
  fs.writeFileSync(docsHtmlPath, html, 'utf8');
  fs.writeFileSync(standaloneHtmlPath, html, 'utf8');

  const bytes = Buffer.byteLength(html, 'utf8');
  const kb = (bytes / 1024).toFixed(1);
  const jsKb = (Buffer.byteLength(safeJs, 'utf8') / 1024).toFixed(1);
  const cssKb = (Buffer.byteLength(safeCss, 'utf8') / 1024).toFixed(1);

  console.log(`Built docs/index.html (${kb} KB) & kairos-fps.html (${kb} KB) [JS ${jsKb} KB + CSS ${cssKb} KB]`);
  console.log('PASS: Single-file HTML built (docs/index.html & kairos-fps.html, 0 external deps, 0 banned fonts).');
}

buildSingleFile().catch((err) => {
  console.error('FAIL: Single-file build failed:', err);
  process.exit(1);
});
