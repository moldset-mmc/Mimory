import { readdir } from 'node:fs/promises';
import { relative, resolve, sep } from 'node:path';
import { build } from 'esbuild';

const projectRoot = resolve(import.meta.dirname, '..');
const distDirectory = resolve(projectRoot, 'dist');

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectFiles(fullPath));
    else files.push(fullPath);
  }

  return files;
}

const precacheManifest = (await collectFiles(distDirectory))
  .filter(file => !file.endsWith('.map') && !file.endsWith(`${sep}sw.js`))
  .map(file => ({ url: relative(distDirectory, file).split(sep).join('/') }));

await build({
  entryPoints: [resolve(projectRoot, 'src/sw.js')],
  outfile: resolve(distDirectory, 'sw.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2022'],
  sourcemap: true,
  define: {
    'self.__WB_MANIFEST': JSON.stringify(precacheManifest),
  },
});

console.log(`Service worker: ${precacheManifest.length} файлов для автономной работы.`);
