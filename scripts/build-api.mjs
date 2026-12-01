import fs from 'node:fs';
import path from 'node:path';
import { build } from '../client/node_modules/esbuild/lib/main.js';

fs.mkdirSync(path.resolve(process.cwd(), 'api'), { recursive: true });

await build({
  entryPoints: [path.resolve(process.cwd(), 'server', 'vercel-entry.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outfile: path.resolve(process.cwd(), 'api', 'index.mjs'),
  external: ['node:*'],
});

console.log('Built api/index.mjs cleanly.');
