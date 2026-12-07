import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const entryFile = path.join(rootDir, 'src', 'game', 'headlessVerify.ts');

// Bundle in memory (write: false) so zero temporary artifacts are written inside kairos-fps/
const built = await esbuild.build({
  entryPoints: [entryFile],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
});

const code = built.outputFiles[0].text;
const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;

try {
  const mod = await import(dataUrl);
  const report = mod.runHeadlessVerification();
  console.log(`PASS: All ${report.passed.length} headless 3D/gameplay/shader checks succeeded:`);
  for (const line of report.passed) {
    console.log(`  [OK] ${line}`);
  }
} catch (err) {
  console.error('FAIL:', err instanceof Error ? err.message : String(err));
  process.exit(1);
}
