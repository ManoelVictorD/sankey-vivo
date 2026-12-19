// Format check (ESP-17): espaco no fim de linha e quebra final.
// Exclui dado gerado/snapshot/lockfile (nao e codigo-fonte).
import { closeSync, fstatSync, openSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const pular = new Set(['node_modules','.git','coverage','dist','data','visual-baselines','visual-regression-snapshots','__snapshots__','target']);
let erros = 0, total = 0;
// Sem check-then-use (js/file-system-race): o tipo vem do Dirent da
// listagem e a leitura usa o mesmo fd aberto (fstatSync no fd), nunca
// statSync(path) seguido de readFileSync(path).
(function andar(d){ for (const e of readdirSync(d, { withFileTypes: true })) { if (pular.has(e.name)) continue;
  const p = join(d, e.name);
  if (e.isDirectory()) { andar(p); continue; }
  if (!e.isFile() && !e.isSymbolicLink()) continue;
  if (!/\.(mjs|js|cjs|json|md|html|css|yml|yaml)$/.test(e.name) || /lock|sbom/i.test(e.name)) continue;
  let fd;
  try { fd = openSync(p, 'r'); } catch { continue; }
  try {
    if (!fstatSync(fd).isFile()) continue;
    total++; const t = readFileSync(fd, 'utf8');
    if (/[ \t]+\n/.test(t)) { console.error('espaco no fim:', p); erros++; }
    if (t && !t.endsWith('\n')) { console.error('sem quebra final:', p); erros++; }
  } finally { closeSync(fd); }
} })('.');
if (erros) process.exit(1);
console.log(`format ok: ${total} arquivos`);
