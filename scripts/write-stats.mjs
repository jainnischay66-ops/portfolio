import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeStats } from './compute-stats.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outPath = path.join(rootDir, 'data', 'stats.json');

const stats = await computeStats('insaneNischay');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${JSON.stringify(stats, null, 2)}\n`, 'utf-8');
console.log(`Wrote ${outPath} (totalSolved=${stats.totalSolved}, rating=${stats.rating})`);
