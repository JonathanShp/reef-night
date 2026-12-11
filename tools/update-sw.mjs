// Rewrites the FILES list in sw.js from what is on disk and bumps the cache version.
// Run after adding or removing files:  node tools/update-sw.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const dirs = ['js', 'css', 'fonts', 'icons', 'sfx', 'vo'];
const files = ['./', 'index.html', 'manifest.webmanifest', ...dirs.flatMap((d) => readdirSync(d).filter((f) => !/\.(txt|md)$/.test(f)).map((f) => d + '/' + f))];
let sw = readFileSync('sw.js', 'utf8');
const v = +(sw.match(/reefnight-v(\d+)/)?.[1] || 0) + 1;
sw = sw.replace(/const V = '[^']*';/, `const V = 'reefnight-v${v}';`).replace(/const FILES = \[[\s\S]*?\];/, 'const FILES = ' + JSON.stringify(files).replace(/","/g, '", "') + ';');
writeFileSync('sw.js', sw);
console.log('sw.js: reefnight-v' + v + ', ' + files.length + ' files');
