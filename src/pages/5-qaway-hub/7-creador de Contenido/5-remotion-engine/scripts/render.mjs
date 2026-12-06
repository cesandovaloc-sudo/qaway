import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const slug = process.argv[2] || 'metricas-vs-kpi';
const outDir = path.resolve('out');
fs.mkdirSync(outDir, { recursive: true });

const outFile = path.join(outDir, `${slug}.mp4`);
const cmd = `npx remotion render src/index.ts ${slug} "${outFile}" --codec=h264`;

console.log(`Renderizando ${slug} -> ${outFile}`);
execSync(cmd, { stdio: 'inherit' });
