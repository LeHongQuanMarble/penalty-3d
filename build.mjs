import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const out = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2019', legalComments: 'none' });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('src/template.html', 'utf8').replace('<!--SCRIPT-->', () => js);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/penalty-3d.html', html);
console.log(`dist/penalty-3d.html ${Buffer.byteLength(html)} bytes`);
