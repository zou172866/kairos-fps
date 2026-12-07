import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

function walkFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(css|ts|tsx|js|mjs|html|svg)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const targets = [path.join(rootDir, 'src'), path.join(rootDir, 'dist')];
const violations = [];
let sourceHanHits = 0;
let scannedFiles = 0;

for (const dir of targets) {
  const files = walkFiles(dir);
  for (const file of files) {
    scannedFiles += 1;
    const text = fs.readFileSync(file, 'utf8');
    if (text.includes('Source Han Sans CN')) {
      sourceHanHits += 1;
    }
    for (const font of BANNED_FONTS) {
      const re = /^[A-Za-z0-9 ._]+$/.test(font)
        ? new RegExp(`\\b${font.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
        : new RegExp(font.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      if (re.test(text)) {
        violations.push({ file: path.relative(rootDir, file), font });
      }
    }
  }
}

if (sourceHanHits === 0) {
  console.error('FAIL: "Source Han Sans CN" was not found in scanned src/dist files.');
  process.exit(1);
}

if (violations.length > 0) {
  console.error('FAIL: Forbidden commercial/system font references detected:');
  for (const v of violations) {
    console.error(`  - ${v.file}: matched "${v.font}"`);
  }
  process.exit(1);
}

console.log(
  `PASS: Font compliance verified (${scannedFiles} files across src/ & dist/, ${sourceHanHits} files lock Source Han Sans CN, 0 banned font residues).`
);
