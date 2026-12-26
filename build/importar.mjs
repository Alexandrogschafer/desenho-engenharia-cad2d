// Importa para content/ somente os arquivos listados no inventário, conferindo sha256.
// Uso: npm run importar [-- --origem ../apoio_digital/docs --inventario ../planejamento/INVENTARIO_SITE_PARA_CLAUDE_CODE.json --capitulos cap04]
// Depois da importação o site constrói sem acesso à árvore editorial (inclusive no GitHub Actions).
import fs from 'node:fs';
import path from 'node:path';
import { siteRoot, sha256, readJson, toPosix } from './lib.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const origem = path.resolve(siteRoot, opt('origem', '../apoio_digital/docs'));
const invPath = path.resolve(siteRoot, opt('inventario', '../planejamento/INVENTARIO_SITE_ATUAL.json'));
const capitulos = opt('capitulos', 'cap01,cap02,cap03,cap04,cap05,cap06,cap07,cap08,cap09,cap10').split(',');
const destino = path.join(siteRoot, 'content');

const inv = readJson(invPath);
const papeis = new Set(['pagina_fonte', 'recurso', 'entrada', 'referencia_para_comparacao', 'caderno_pdf']);
const noEscopo = (sp) => capitulos.some((c) => sp.startsWith(`${c}/`) || sp.startsWith(`assets/${c}/`) || sp.startsWith(`arquivos/${c}/`));

const lista = inv.files.filter((f) => papeis.has(f.role) && noEscopo(f.site_path));
const manifesto = [];
let erros = 0;
for (const f of lista) {
  const src = path.join(origem, f.site_path);
  if (!fs.existsSync(src)) { console.error('AUSENTE na origem:', f.site_path); erros++; continue; }
  const buf = fs.readFileSync(src);
  const h = sha256(buf);
  if (h !== f.sha256) { console.error(`HASH DIVERGENTE (origem alterada após o inventário): ${f.site_path}`); erros++; continue; }
  const dst = path.join(destino, f.site_path);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, buf);
  manifesto.push({ path: f.site_path, role: f.role, bytes: buf.length, sha256: h });
}
if (erros) { console.error(`\n${erros} problema(s). Nada foi registrado no manifesto.`); process.exit(1); }

// Estatísticas por capítulo (para a página inicial), calculadas a partir do inventário completo.
const stats = {};
for (const f of inv.files) {
  const m = f.site_path.match(/^(?:cap(\d\d)\/|assets\/cap(\d\d)\/|arquivos\/cap(\d\d)\/)/);
  if (!m) continue;
  const c = 'cap' + (m[1] || m[2] || m[3]);
  const s = (stats[c] ||= { procedimentos: 0, ficha: false, dxf: 0, pdf: 0 });
  if (f.role === 'pagina_fonte' && /\/p\d\d-\d\d\.md$/.test(f.site_path)) s.procedimentos++;
  if (f.role === 'pagina_fonte' && /\/ficha-p\d\d\.md$/.test(f.site_path)) s.ficha = true;
  if (f.site_path.endsWith('.dxf')) s.dxf++;
  if (f.site_path.endsWith('.pdf')) s.pdf++;
}
manifesto.sort((a, b) => a.path.localeCompare(b.path));
fs.writeFileSync(path.join(destino, 'MANIFESTO.json'), JSON.stringify({
  origem: 'apoio_digital/docs (relativo à raiz editorial)',
  capitulosImportados: capitulos,
  arquivos: manifesto,
  estatisticasPorCapitulo: stats,
}, null, 2) + '\n');
console.log(`Importados ${manifesto.length} arquivos (${capitulos.join(', ')}) com hashes conferidos.`);
