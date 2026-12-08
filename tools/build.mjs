// Build script for Nebula Numbers.
// 1. Copies the vanilla client (game.html, styles.css, app.js) plus the shared
//    puzzle generator into dist/client — no client bundler needed.
// 2. Bundles the Hono server (TypeScript) into dist/server/index.cjs with esbuild.
import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('.', import.meta.url)); // tools/
const appRoot = path.resolve(root, '..');

await rm(path.join(appRoot, 'dist'), { recursive: true, force: true });
await mkdir(path.join(appRoot, 'dist', 'client'), { recursive: true });
await mkdir(path.join(appRoot, 'dist', 'server'), { recursive: true });

for (const f of ['game.html', 'styles.css', 'app.js']) {
  await cp(path.join(appRoot, 'src', 'client', f), path.join(appRoot, 'dist', 'client', f));
}
await cp(
  path.join(appRoot, 'src', 'shared', 'puzzle.cjs'),
  path.join(appRoot, 'dist', 'client', 'puzzle.js')
);

await build({
  entryPoints: [path.join(appRoot, 'src', 'server', 'index.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: path.join(appRoot, 'dist', 'server', 'index.cjs'),
  logLevel: 'info',
});

console.log('Build complete: dist/client + dist/server/index.cjs');
