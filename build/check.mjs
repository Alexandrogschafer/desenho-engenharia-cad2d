// Verificações estáticas e de rede local da saída (dist/). Rode depois de `npm run build`.
// Uso: npm run check
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { siteRoot, sha256, readJson, walk, toPosix } from './lib.mjs';
import { servir } from './servidor.mjs';

const DIST = path.resolve(siteRoot, process.env.CAD_OUT || 'dist');
const manifesto = readJson(path.join(siteRoot, 'content/MANIFESTO.json'));
const erros = [], avisos = [];
const ok = (c, m) => { if (!c) erros.push(m); };
const arquivos = walk(DIST).map((p) => toPosix(path.relative(DIST, p)));
const htmls = arquivos.filter((f) => f.endsWith('.html'));
const bytes = (f) => fs.readFileSync(path.join(DIST, f));
const texto = (f) => bytes(f).toString('utf8');

// 1. Lista de arquivos permitidos na saída
const PERMITIDAS = new Set(['.html', '.css', '.js', '.svg', '.png', '.dxf', '.pdf', '.json', '.md', '.woff2']);
for (const f of arquivos) if (!PERMITIDAS.has(path.extname(f)) && f !== '.nojekyll') erros.push(`Extensão inesperada na saída: ${f}`);
const esperadosDoManifesto = new Set(manifesto.arquivos.filter((a) => /\.(dxf|pdf|png|svg|json|md)$/.test(a.path)).map((a) => a.path));
for (const f of arquivos.filter((x) => /^(arquivos|assets)\//.test(x))) ok(esperadosDoManifesto.has(f), `Arquivo fora do manifesto: ${f}`);

// 2. Integridade dos downloads (manifesto e, se disponível, origem editorial)
const origem = path.resolve(siteRoot, '../apoio_digital/docs');
let comparadosOrigem = 0;
for (const a of manifesto.arquivos.filter((x) => /\.(dxf|pdf)$/.test(x.path))) {
  const f = path.join(DIST, a.path);
  ok(fs.existsSync(f), `Download ausente: ${a.path}`);
  if (!fs.existsSync(f)) continue;
  ok(sha256(fs.readFileSync(f)) === a.sha256, `Hash diferente do manifesto: ${a.path}`);
  const o = path.join(origem, a.path);
  if (fs.existsSync(o)) { comparadosOrigem++; ok(sha256(fs.readFileSync(o)) === a.sha256, `Hash diferente da origem editorial: ${a.path}`); }
}

// 3. Material privado
const PROIBIDOS = [/[A-Z]:[\\/]Users/i, /\/Users\//, /\/sessions\//, /codex/i, /alsch/i, /fichamentos/i, /arquivo_historico/i, /INVENTARIO/i, /planejamento\//i, /ORIENTACOES/i, /\bfontes\//i, /\bprompt\b/i, /node_modules/];
for (const f of arquivos.filter((x) => /\.(html|css|js|svg)$/.test(x))) {
  const t = texto(f);
  for (const re of PROIBIDOS) if (re.test(t)) erros.push(`Termo proibido ${re} em ${f}`);
}

// 4. HTML: links, ids, imagens, títulos, rótulos
const idsPorPagina = {};
const analise = {};
for (const f of htmls) {
  const t = texto(f);
  const ids = [...t.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  ok(!dup.length, `${f}: ids duplicados ${[...new Set(dup)].join(', ')}`);
  idsPorPagina[f] = new Set(ids);
  analise[f] = t;
  ok(/<html lang="pt-BR">/.test(t), `${f}: sem lang`);
  ok(/<meta name="viewport"/.test(t), `${f}: sem viewport`);
  ok((t.match(/<h1[\s>]/g) || []).length === 1, `${f}: deve haver exatamente um h1`);
  const niveis = [...t.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  niveis.forEach((n, i) => { if (i && n > niveis[i - 1] + 1) erros.push(`${f}: salto de título h${niveis[i - 1]} -> h${n}`); });
  for (const m of t.matchAll(/<img\b[^>]*>/g)) ok(/\salt="[^"]+"/.test(m[0]), `${f}: imagem sem alt`);
  for (const m of t.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
    const nome = m[1].replace(/<[^>]+>/g, '').trim() || (/aria-label="[^"]+"/.test(m[0]) ? 'x' : '') || (/alt="[^"]+"/.test(m[1]) ? 'x' : '');
    ok(nome, `${f}: link sem nome acessível: ${m[0].slice(0, 80)}`);
  }
  for (const m of t.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)) ok(m[1].replace(/<[^>]+>/g, '').trim(), `${f}: botão sem nome`);
  for (const m of t.matchAll(/<input\b(?![^>]*type="(?:checkbox|hidden)")[^>]*\sid="([^"]+)"/g)) ok(new RegExp(`for="${m[1]}"`).test(t), `${f}: campo ${m[1]} sem label`);
  if (/\b(src|href)="\//.test(t)) erros.push(`${f}: caminho absoluto de raiz (quebra sob /repositorio/)`);
  if (/<(?:script|link|img)[^>]+(?:src|href)="https?:/.test(t)) erros.push(`${f}: recurso externo carregado`);
}
let nLinks = 0;
for (const f of htmls) {
  for (const m of analise[f].matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const alvo = m[1];
    if (/^(https?:|mailto:|data:)/.test(alvo)) continue;
    nLinks++;
    const [p, hash] = alvo.split('#');
    const destino = p ? path.posix.normalize(path.posix.join(path.posix.dirname(f), p)) : f;
    ok(arquivos.includes(destino), `${f}: destino inexistente ${alvo}`);
    if (hash && destino.endsWith('.html') && idsPorPagina[destino]) ok(idsPorPagina[destino].has(hash), `${f}: âncora inexistente ${alvo}`);
  }
}

// 5. Contraste (WCAG) dos pares de cores do tema
const css = texto('css/site.css');
const cor = (n) => { const m = css.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, 'i')); if (!m) throw new Error('cor ' + n); return m[1]; };
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const pares = [['text', 'bg', 4.5], ['text', 'surface', 4.5], ['muted', 'bg', 4.5], ['muted', 'surface', 4.5], ['muted', 'tint', 4.5], ['primary', 'bg', 4.5], ['primary', 'surface', 4.5], ['primary', 'tint', 4.5], ['surface', 'primary', 4.5], ['surface', 'primary-dark', 4.5], ['focus', 'bg', 3], ['line-strong', 'surface', 1.8]];
const contraste = pares.map(([a, b, min]) => { const r = razao(cor(a), cor(b)); if (r < min) erros.push(`Contraste ${a}/${b} = ${r.toFixed(2)} < ${min}`); return `${a}/${b} ${r.toFixed(1)}`; });

// 6. Busca (núcleo executado fora do navegador)
const sandbox = { globalThis: {}, window: undefined };
vm.createContext(sandbox);
vm.runInContext(texto('js/search.js'), sandbox);
vm.runInContext(texto('js/search-index.js').replace('window.CAD_INDEX', 'globalThis.CAD_INDEX'), sandbox);
const B = sandbox.globalThis.CadBusca;
const prep = B.preparar(sandbox.globalThis.CAD_INDEX);
const casos = [
  ['P04.1', (r) => r[0]?.u === 'cap04/p04-01.html'],
  ['p04-01', (r) => r[0]?.u === 'cap04/p04-01.html'],
  ['P04.3', (r) => r[0]?.u === 'cap04/p04-03.html'],
  ['camadas', (r) => r.some((x) => x.u === 'cap04/p04-03.html')],
  ['camada', (r) => r.some((x) => x.u === 'cap04/p04-03.html')],
  ['primeiro diedro', (r) => r.some((x) => x.u === 'comece-aqui.html')],
  ['Por camada', (r) => r.some((x) => x.u === 'cap04/p04-03.html')],
  ['P04.2', (r) => r[0]?.u === 'cap04/p04-02.html'],
  ['P04.4', (r) => r[0]?.u === 'cap04/p04-04.html'],
  ['P04.5', (r) => r[0]?.u === 'cap04/p04-05.html'],
  ['janela', (r) => r.some((x) => x.u === 'cap04/p04-01.html')],
  ['atividades complementares', (r) => r.some((x) => x.u === 'cap04/atividades-complementares.html')],
  ['ficha', (r) => r.some((x) => x.u === 'cap04/ficha-p04.html')],
  ['P04_base.dxf', (r) => r.length > 0],
  ['zero relativo', (r) => r.length > 0],
  ['P02.3', (r) => r[0]?.u === 'cap02/p02-03.html'],
  ['P06.2', (r) => r[0]?.u === 'cap06/p06-02.html'],
  ['P09.4', (r) => r[0]?.u === 'cap09/p09-04.html'],
  ['P10.3', (r) => r[0]?.u === 'cap10/p10-03.html'],
  ['hachura', (r) => r.some((x) => x.u.startsWith('cap06/'))],
  ['bloco', (r) => r.some((x) => x.u.startsWith('cap08/'))],
  ['xyzzy', (r) => r.length === 0],
];
for (const [q, teste] of casos) ok(teste(B.buscar(prep, q)), `Busca "${q}" não retornou o esperado`);
// O aviso de material em desenvolvimento foi retirado: não deve voltar por descuido.
for (const f of htmls) ok(!/material em desenvolvimento|teste operacional|aguardam teste/i.test(analise[f]), `${f}: aviso de material em desenvolvimento`);
for (const f of htmls) ok(!/<a\b[^>]*>(?:(?!<\/a>)[\s\S])*<a\b/.test(analise[f]), `${f}: link dentro de link`);
// Todo roteiro tem etapas numeradas em sequência.
for (const f of htmls.filter((x) => /\/p\d\d-\d\d\.html$/.test(x))) ok(/class="balao"/.test(analise[f]), `${f}: roteiro sem etapas`);
// Referências de solução não podem aparecer no índice.
for (const r of sandbox.globalThis.CAD_INDEX.registros) ok(!/_referencia\.dxf/.test(r.x), `Índice contém nome de referência de solução (${r.u}#${r.a})`);

// 7. Navegação por HTTP sob prefixo de projeto
const base = '/apoio-teste/';
const { url, fechar } = await servir(DIST, { base, porta: 0 });
let nHttp = 0;
try {
  for (const f of htmls) {
    const r = await fetch(url + f);
    ok(r.status === 200, `HTTP ${r.status} em ${base}${f}`);
    for (const m of (await r.text()).matchAll(/\s(?:href|src)="([^"#]+)/g)) {
      if (/^(https?:|mailto:|data:)/.test(m[1])) continue;
      const u2 = new URL(m[1], url + f);
      const rr = await fetch(u2);
      nHttp++;
      ok(rr.status === 200, `HTTP ${rr.status} para ${m[1]} (a partir de ${f})`);
      await rr.arrayBuffer();
    }
  }
} finally { fechar(); }

console.log(`Páginas: ${htmls.length} · arquivos na saída: ${arquivos.length} · links/recursos locais: ${nLinks} · requisições sob ${base}: ${nHttp}`);
console.log(`Downloads conferidos com o manifesto; comparados com a origem editorial: ${comparadosOrigem}`);
console.log(`Contraste: ${contraste.join(' | ')}`);
avisos.forEach((a) => console.log('Aviso:', a));
if (erros.length) { console.error('\nFALHAS:\n- ' + erros.join('\n- ')); process.exit(1); }
console.log('Verificações estáticas: OK');
