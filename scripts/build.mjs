import { cp, rm } from 'node:fs/promises';
import { build } from 'esbuild';

await rm('dist', { recursive: true, force: true });
await cp('client', 'dist/client', { recursive: true });
await Promise.all([
  build({ entryPoints: ['src/splash.js'], bundle: true, outfile: 'dist/client/splash.js', format: 'esm', platform: 'browser', minify: true }),
  build({ entryPoints: ['src/server.mjs'], bundle: true, outfile: 'dist/server/index.cjs', format: 'cjs', platform: 'node', minify: true })
]);
