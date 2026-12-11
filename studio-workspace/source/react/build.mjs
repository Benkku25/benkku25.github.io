import { build } from 'esbuild';
import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const output = new URL('../../booking/', import.meta.url);
await build({
  absWorkingDir: fileURLToPath(new URL('.', import.meta.url)),
  entryPoints: { panel: './panel.jsx' },
  outdir: fileURLToPath(output),
  bundle: true,
  format: 'esm',
  minify: true,
  legalComments: 'eof',
  define: { 'process.env.NODE_ENV': '"production"' },
});
await copyFile(new URL('index.html', import.meta.url), new URL('index.html', output));
