// Prévia local: constrói, serve dist/ e reconstrói ao salvar arquivos.
// Uso: npm run dev [-- --porta 4173 --base /nome-do-repositorio/]   |   npm run preview (só serve)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { siteRoot } from './lib.mjs';
import { servir } from './servidor.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const construir = () => {
  const r = spawnSync(process.execPath, [path.join(siteRoot, 'build/build.mjs')], { stdio: 'inherit' });
  return r.status === 0;
};
if (!args.includes('--sem-build')) construir();
const { url } = await servir(path.join(siteRoot, 'dist'), { base: opt('base', '/'), porta: Number(opt('porta', 4173)) });
console.log(`\nPrévia em ${url}\nCtrl+C para encerrar.`);
if (!args.includes('--sem-build')) {
  let t;
  for (const pasta of ['src', 'pages', 'content', 'build']) {
    try {
      fs.watch(path.join(siteRoot, pasta), { recursive: true }, () => { clearTimeout(t); t = setTimeout(() => { console.log('\nReconstruindo…'); construir(); }, 300); });
    } catch { /* observação recursiva indisponível: reinicie o comando após editar */ }
  }
}
