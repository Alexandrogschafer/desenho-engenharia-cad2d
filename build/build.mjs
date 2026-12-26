// Gera o site estático em dist/ a partir de content/ (importado), pages/ (textos do site)
// e src/ (CSS e JS). Não lê nada fora da pasta do site.
import fs from 'node:fs';
import path from 'node:path';
import { Marked } from 'marked';
import { siteRoot, sha256, readJson, toPosix, walk, esc, slugify, relUrl, pngSize, formatSize } from './lib.mjs';
import { layout, crumbs, cartaoArquivo } from './templates.mjs';

const OUT = path.resolve(siteRoot, process.env.CAD_OUT || 'dist');
const CONTENT = path.join(siteRoot, 'content');
const cfg = readJson(path.join(siteRoot, 'site.config.json'));
const manifesto = readJson(path.join(CONTENT, 'MANIFESTO.json'));
const falhas = [];
const falha = (m) => { falhas.push(m); };

// ---------- 1. Conferir o conteúdo importado contra o manifesto ----------
for (const f of manifesto.arquivos) {
  const p = path.join(CONTENT, f.path);
  if (!fs.existsSync(p)) { falha(`content/${f.path} ausente (rode npm run importar)`); continue; }
  if (sha256(fs.readFileSync(p)) !== f.sha256) falha(`content/${f.path} difere do manifesto`);
}
if (falhas.length) { console.error(falhas.join('\n')); process.exit(1); }

// ---------- 2. Modelos de dados ----------
const capBySlug = Object.fromEntries(cfg.capitulos.map((c) => [c.slug, c]));
const stats = manifesto.estatisticasPorCapitulo;
const arquivos = manifesto.arquivos
  .filter((f) => /\.(dxf|pdf)$/.test(f.path) || (/^arquivos\//.test(f.path) && /\.(json|md)$/.test(f.path)))
  .map((f) => {
    const meta = cfg.arquivos[f.path];
    if (!meta) falha(`Sem descrição em site.config.json para ${f.path}`);
    return { ...meta, path: f.path, bytes: f.bytes, role: f.role, ext: f.path.split('.').pop(), nome: path.posix.basename(f.path), cap: f.path.split('/')[1] };
  });
for (const k of Object.keys(cfg.arquivos)) if (!arquivos.some((a) => a.path === k)) falha(`Descrição sem arquivo importado: ${k}`);

const readText = (rel) => fs.readFileSync(path.join(CONTENT, rel), 'utf8').replace(/^﻿/, '');
const primeiroTitulo = (txt) => (txt.match(/^#\s+(.+)$/m) || [, ''])[1].trim();

// Mapa fonte .md -> arquivo de saída (contrato de URLs do apoio preservado).
const fonteParaSaida = new Map([['index.md', 'index.html']]);
const paginasCap = {};
for (const slug of cfg.disponiveis) {
  const pc = cfg.paginasCapitulo[slug];
  const procs = pc.procedimentos.map((p) => ({ ...p, out: `${slug}/${p.slug}.html`, titulo: primeiroTitulo(readText(p.fonte)) }));
  const ficha = { ...pc.ficha, out: `${slug}/${pc.ficha.slug}.html`, titulo: primeiroTitulo(readText(pc.ficha.fonte)) };
  const arq = { ...pc.arquivosPagina, out: `${slug}/${pc.arquivosPagina.slug}.html`, titulo: 'Arquivos do capítulo ' + capBySlug[slug].n };
  const comps = (pc.complementares || (pc.complementar ? [pc.complementar] : [])).map((c) => { const titulo = primeiroTitulo(readText(c.fonte)); return { ...c, out: `${slug}/${c.slug}.html`, titulo, rotulo: c.rotulo || titulo }; });
  for (const p of [...procs, ficha, arq, ...comps]) fonteParaSaida.set(p.fonte, p.out);
  paginasCap[slug] = { ...pc, procs, ficha, arq, comps, home: `${slug}/index.html` };
}

// ---------- 3. Markdown -> HTML ----------
const usados = new Set(); // arquivos de content/ que a saída precisa copiar
const ctx = { fonte: '', out: '', toc: [], ids: new Set() };

function idUnico(texto) {
  let base = slugify(texto), id = base, n = 2;
  while (ctx.ids.has(id)) id = `${base}-${n++}`;
  ctx.ids.add(id);
  return id;
}
const semTags = (h) => h.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'");

function resolverLocal(href) {
  const [alvo, hash] = href.split('#');
  let abs = path.posix.normalize(path.posix.join(path.posix.dirname(ctx.fonte), alvo));
  // Algumas páginas do apoio apontam para a prévia .html de outra página; no site vale a página .md correspondente.
  if (abs.endsWith('.html') && fonteParaSaida.has(abs.replace(/\.html$/, '.md'))) abs = abs.replace(/\.html$/, '.md');
  if (abs.endsWith('.md') && !abs.startsWith('arquivos/')) {
    const out = fonteParaSaida.get(abs);
    if (!out) { falha(`${ctx.fonte}: link para página que não está no site: ${href}`); return '#'; }
    return relUrl(ctx.out, out, hash);
  }
  if (!fs.existsSync(path.join(CONTENT, abs))) { falha(`${ctx.fonte}: arquivo ausente: ${href}`); return '#'; }
  usados.add(abs);
  return relUrl(ctx.out, abs, hash);
}

const md = new Marked({
  gfm: true,
  renderer: {
    heading({ tokens, depth }) {
      const inner = this.parser.parseInline(tokens);
      const texto = semTags(inner);
      const id = idUnico(texto);
      ctx.toc.push({ depth, id, texto });
      return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
    },
    link({ href, title, tokens }) {
      const inner = this.parser.parseInline(tokens);
      const t = title ? ` title="${esc(title)}"` : '';
      if (/^(https?:|mailto:)/.test(href)) return `<a href="${esc(href)}"${t} rel="noopener" class="externo">${inner}</a>`;
      if (href.startsWith('#')) return `<a href="${esc(href)}"${t}>${inner}</a>`;
      const absL = path.posix.normalize(path.posix.join(path.posix.dirname(ctx.fonte), href.split('#')[0]));
      if ((cfg.linksSemDestino || []).includes(absL)) return `<span class="sem-link">${inner}</span>`;
      return `<a href="${esc(resolverLocal(href))}"${t}>${inner}</a>`;
    },
    image({ href, text }) {
      return figuraHtml(href, text, '');
    },
    checkbox({ checked }) {
      return `<input type="checkbox" disabled${checked ? ' checked' : ''}> `;
    },
  },
});

function figuraHtml(href, altMd, legendaHtml) {
  const abs = path.posix.normalize(path.posix.join(path.posix.dirname(ctx.fonte), href));
  const arq = path.join(CONTENT, abs);
  if (!fs.existsSync(arq)) { falha(`${ctx.fonte}: imagem ausente ${href}`); return ''; }
  usados.add(abs);
  const meta = cfg.figuras[abs] || {};
  if (!meta.alt) falha(`Figura sem texto alternativo em site.config.json: ${abs}`);
  const dim = pngSize(fs.readFileSync(arq));
  const wh = dim ? ` width="${dim.w}" height="${dim.h}"` : '';
  const alt = meta.alt || altMd;
  const url = relUrl(ctx.out, abs);
  return `<figure class="figura"><a class="fig-open" href="${url}"><img src="${url}" alt="${esc(alt)}"${wh} loading="lazy" decoding="async"><span class="fig-dica" aria-hidden="true">Ampliar</span><span class="sr-only"> — abrir a figura em tamanho maior</span></a>${legendaHtml ? `<figcaption>${legendaHtml}</figcaption>` : ''}</figure>\n`;
}

/** Converte um arquivo Markdown em HTML, aplicando os ajustes de apresentação. */
function renderMd(fonte, out, { removerChrome = true, tituloSemCodigo = '' } = {}) {
  Object.assign(ctx, { fonte, out, toc: [], ids: new Set() });
  const txt = readText(fonte);
  const tokens = md.lexer(txt);
  const novos = [];
  let titulo = '';
  let removeuH2 = false;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'heading' && t.depth === 1 && !titulo) { titulo = t.text.trim(); continue; }
    if (removerChrome && t.type === 'paragraph') {
      // Texto de bastidor repetido em cada apoio: substituído pelo aviso e pela navegação do modelo.
      if (/^Apoio ao capítulo \d+\. Procedimento preservado/.test(t.text)) continue;
      if (/^\[Índice dos apoios\]/.test(t.text)) continue;
      if (/^\[Índice geral\]/.test(t.text)) continue;
    }
    if (t.type === 'heading' && t.depth === 2 && !removeuH2 && tituloSemCodigo && t.text.trim() === tituloSemCodigo) { removeuH2 = true; continue; }
    // Figura = parágrafo só com imagem; o parágrafo seguinte é a legenda, conforme site.config.json.
    if (t.type === 'paragraph' && t.tokens?.length === 1 && t.tokens[0].type === 'image') {
      const im = t.tokens[0];
      const abs = path.posix.normalize(path.posix.join(path.posix.dirname(fonte), im.href));
      let leg = '';
      if (cfg.figuras[abs]?.legenda === 'proxima') {
        let j = i + 1;
        while (tokens[j]?.type === 'space') j++;
        if (tokens[j]?.type === 'paragraph') { leg = md.parseInline(tokens[j].text); i = j; }
      }
      novos.push({ type: 'html', block: true, raw: '', text: figuraHtml(im.href, im.text, leg) });
      continue;
    }
    novos.push(t);
  }
  let html = md.parser(novos);
  let nTab = 0;
  html = html.replace(/<table>/g, () => `<div class="tabela-wrap" role="region" tabindex="0" aria-label="Tabela ${++nTab} (rolável na horizontal)"><table>`).replaceAll('</table>', '</table></div>');
  // Caixas de seleção da ficha ganham rótulo (o texto do item).
  html = html.replace(/<li><input type="checkbox" disabled( checked)?> ([\s\S]*?)<\/li>/g, (_, c, t) => `<li><label><input type="checkbox" disabled${c || ''}> ${t}</label></li>`);
  return { titulo, html, toc: ctx.toc.slice() };
}

// ---------- 4. Navegação ----------
const subTitulo = (t) => t.replace(/^P\d\d\.\d\s+—\s+/, '');
function capNav(from, atual, modo, curOut) {
  const itens = cfg.capitulos.map((c) => {
    const rot = `<span class="cap-n">${c.n}</span><span class="cap-t">${esc(c.titulo)}</span>`;
    const pc = paginasCap[c.slug];
    if (!pc) return `<li class="cap-ind"><span class="cap-item">${rot}<span class="cap-st">em preparação</span></span></li>`;
    const curr = atual === c.slug;
    const aria = (o) => (curOut === o ? ' aria-current="page"' : '');
    let sub = '';
    if (curr) {
      const li = (o, t, cod) => `<li><a href="${relUrl(from, o)}"${aria(o)}>${cod ? `<span class="sub-cod">${esc(cod)}</span> ` : ''}${esc(t)}</a></li>`;
      sub = `<ul class="cap-sub">${pc.procs.map((p) => li(p.out, subTitulo(p.titulo), p.codigo)).join('')}${li(pc.ficha.out, 'Ficha P' + c.slug.slice(3))}${pc.comps.map((c) => li(c.out, c.rotulo)).join('')}${li(pc.arq.out, 'Arquivos')}</ul>`;
    }
    return `<li class="${curr ? 'cap-atual' : ''}"><a class="cap-item" href="${relUrl(from, pc.home)}"${aria(pc.home)}>${rot}</a>${sub}</li>`;
  }).join('');
  return `<p class="lat-t">Capítulos</p><ol class="cap-lista">${itens}</ol>`;
}

function tocBlocos(toc, from) {
  const it = toc.filter((h) => h.depth === 2 || h.depth === 3);
  if (it.length < 3) return '';
  const lis = it.map((h) => `<li class="d${h.depth}"><a href="#${h.id}">${esc(h.texto)}</a></li>`).join('');
  return `<div class="toc-wrap"><details class="toc-estreito"><summary>Nesta página</summary><ol>${lis}</ol></details><nav class="toc-largo" aria-label="Nesta página"><p class="lat-t">Nesta página</p><ol>${lis}</ol></nav></div>`;
}

// ---------- 5. Páginas ----------
const paginas = []; // {out, html, search:{...}}
function registrar(p) { paginas.push(p); }

const AVISO = `<aside class="aviso" aria-label="Estado do material"><p><strong>Material em desenvolvimento.</strong> Este procedimento foi preparado para o LibreCAD ${esc(cfg.site.librecad)} em português e ainda aguarda teste operacional integral. As figuras explicativas não substituem capturas reais das operações.</p></aside>`;

function arqPorCaminho(p) { return arquivos.find((a) => a.path === p); }
const miniDownload = (a, from) => `<a class="arq-mini" href="${relUrl(from, a.path)}" download><span class="arq-ext" aria-hidden="true">.${a.ext}</span><span><strong>Baixar ${a.ext.toUpperCase()}: <code>${esc(a.nome)}</code></strong><small>${a.ext === "dxf" ? "DXF editável no LibreCAD" : a.ext.toUpperCase()} · ${formatSize(a.bytes)}</small></span></a>`;

for (const [slug, pc] of Object.entries(paginasCap)) {
  const cap = capBySlug[slug];
  const rotuloCap = `Capítulo ${cap.n} · ${cap.titulo}`;
  const seq = [...pc.procs, pc.ficha];

  // 5a. Procedimentos
  pc.procs.forEach((p, i) => {
    const r = renderMd(p.fonte, p.out, { tituloSemCodigo: subTitulo(p.titulo) });
    const nomeTit = subTitulo(p.titulo);
    const ant = seq[i - 1], prox = seq[i + 1];
    const partida = p.partida.length
      ? p.partida.map((x) => miniDownload(arqPorCaminho(x), p.out)).join('')
      : '';
    const resumo = `<section class="resumo" aria-labelledby="resumo-t">
<h2 id="resumo-t">Neste procedimento</h2>
<dl>
<dt>Objetivo</dt><dd>${esc(p.objetivo)}</dd>
<dt>Preparação</dt><dd>${partida ? `<span class="nota">${esc(p.partidaNota)}</span>${partida}` : esc(p.partidaNota)}</dd>
<dt>Resultado esperado</dt><dd>${esc(p.resultado)}</dd>
</dl>
<p class="atalhos"><a href="${relUrl(p.out, pc.home)}">Voltar ao capítulo ${cap.n}</a> <a href="${relUrl(p.out, pc.arq.out)}">Arquivos do capítulo</a> <a href="${relUrl(p.out, pc.ficha.out)}">Ficha ${esc(pc.ficha.codigo.replace('Ficha ', ''))}</a></p>
</section>`;
    const pn = `<nav class="pn" aria-label="Sequência de procedimentos">
${ant ? `<a class="pn-ant" rel="prev" href="${relUrl(p.out, ant.out)}"><small>Anterior</small><span>${esc(ant.codigo || ant.titulo)}${ant.codigo ? ' — ' + esc(subTitulo(ant.titulo)) : ''}</span></a>` : '<span></span>'}
${prox ? `<a class="pn-prox" rel="next" href="${relUrl(p.out, prox.out)}"><small>Próximo</small><span>${esc(prox.codigo || prox.titulo)}${prox.codigo ? ' — ' + esc(subTitulo(prox.titulo)) : ''}</span></a>` : '<span></span>'}
</nav>`;
    const corpo = `<article class="pagina">
${crumbs(p.out, [{ t: 'Início', to: 'index.html' }, { t: `Capítulo ${cap.n}`, to: pc.home }, { t: p.codigo }])}
<header class="cab"><p class="kicker">${esc(rotuloCap)}</p><h1><span class="cod">${esc(p.codigo)}</span> ${esc(nomeTit)}</h1></header>
${AVISO}
${resumo}
<div class="prosa">${r.html}</div>
${pn}
</article>`;
    registrar({ out: p.out, titulo: p.titulo, descricao: p.resumo, capAtual: slug, kind: 'Procedimento', codigo: p.codigo, cap: rotuloCap, main: corpo, toc: r.toc, tocPrefixo: [{ depth: 2, id: 'resumo-t', texto: 'Neste procedimento' }], indexar: `<div class="prosa">${r.html}</div>`, resumoIndex: `${p.objetivo} ${p.resultado}` });
  });

  // 5b. Ficha
  {
    const f = pc.ficha;
    const r = renderMd(f.fonte, f.out);
    const ant = seq[seq.length - 2];
    const corpo = `<article class="pagina pagina-ficha">
${crumbs(f.out, [{ t: 'Início', to: 'index.html' }, { t: `Capítulo ${cap.n}`, to: pc.home }, { t: f.codigo }])}
<header class="cab"><p class="kicker">${esc(rotuloCap)}</p><h1>${esc(f.titulo)}</h1></header>
<p class="lede">${esc(f.resumo)}</p>
<p class="acoes-ficha"><button class="btn" type="button" data-imprimir>Imprimir esta ficha</button></p>
<div class="prosa">${r.html}</div>
<nav class="pn" aria-label="Sequência de procedimentos">${ant ? `<a class="pn-ant" rel="prev" href="${relUrl(f.out, ant.out)}"><small>Anterior</small><span>${esc(ant.codigo)} — ${esc(subTitulo(ant.titulo))}</span></a>` : '<span></span>'}<a class="pn-prox" href="${relUrl(f.out, pc.home)}"><small>Voltar</small><span>Visão geral do capítulo ${cap.n}</span></a></nav>
</article>`;
    registrar({ out: f.out, titulo: f.titulo, descricao: f.resumo, capAtual: slug, kind: 'Ficha', codigo: f.codigo, cap: rotuloCap, main: corpo, toc: r.toc, indexar: `<div class="prosa">${r.html}</div>` });
    pc.entregaHtml = (() => {
      // Lista "Entrega" da ficha, reaproveitada na página do capítulo (sem duplicar o texto na fonte).
      const m = r.html.match(/<h2 id="entrega[^"]*">[\s\S]*?<\/h2>\s*(<ul[\s\S]*?<\/ul>)/);
      return m ? m[1].replace(/<label><input[^>]*> ([\s\S]*?)<\/label>/g, '$1') : '';
    })();
  }

  // 5b2. Páginas complementares (opcionais por capítulo)
  for (const c of pc.comps) {
    const r = renderMd(c.fonte, c.out);
    const ant = pc.ficha;
    const corpo = `<article class="pagina">
${crumbs(c.out, [{ t: 'Início', to: 'index.html' }, { t: `Capítulo ${cap.n}`, to: pc.home }, { t: c.rotulo }])}
<header class="cab"><p class="kicker">${esc(rotuloCap)}</p><h1>${esc(c.titulo)}</h1></header>
<p class="lede">${esc(c.resumo)}</p>
<div class="prosa">${r.html}</div>
<nav class="pn" aria-label="Sequência de páginas"><a class="pn-ant" rel="prev" href="${relUrl(c.out, ant.out)}"><small>Anterior</small><span>${esc(ant.titulo)}</span></a><a class="pn-prox" href="${relUrl(c.out, pc.home)}"><small>Voltar</small><span>Visão geral do capítulo ${cap.n}</span></a></nav>
</article>`;
    registrar({ out: c.out, titulo: c.titulo, descricao: c.resumo, capAtual: slug, kind: 'Complementar', cap: rotuloCap, main: corpo, toc: r.toc, indexar: `<div class="prosa">${r.html}</div>` });
  }

  // 5c. Arquivos
  {
    const a = pc.arq;
    const r = renderMd(a.fonte, a.out);
    const intro = r.html.split(/<h2/)[0]; // só o parágrafo de abertura; as listas são geradas abaixo
    const doCap = arquivos.filter((x) => x.cap === slug);
    const entradas = doCap.filter((x) => x.role === 'entrada');
    const refs = doCap.filter((x) => x.role === 'referencia_para_comparacao' && (x.ext === 'dxf' || x.ext === 'json'));
    const pdfs = doCap.filter((x) => x.ext === 'pdf');
    // Conferência de paridade com a lista original (arquivos.md).
    const listadosNoMd = [...readText(a.fonte).matchAll(/\]\(\.\.\/(arquivos\/[^)]+)\)/g)].map((m) => m[1]).sort();
    const nossos = doCap.map((x) => x.path).sort();
    if (JSON.stringify(listadosNoMd) !== JSON.stringify(nossos)) falha(`${a.fonte}: lista de arquivos difere dos arquivos importados`);
    const ul = (l) => `<ul class="arq-lista">${l.map((x) => cartaoArquivo(x, a.out)).join('')}</ul>`;
    const sec = [];
    sec.push(`<h2 id="apoios">${pc.procs.length ? 'Procedimentos e ficha' : 'Materiais do capítulo'}</h2><ul class="lista-links">${pc.procs.map((p) => `<li><a href="${relUrl(a.out, p.out)}"><span class="cod">${esc(p.codigo)}</span> ${esc(subTitulo(p.titulo))}</a></li>`).join('')}<li><a href="${relUrl(a.out, pc.ficha.out)}">${esc(pc.ficha.titulo)}</a></li>${pc.comps.map((c) => `<li><a href="${relUrl(a.out, c.out)}">${esc(c.titulo)}</a></li>`).join('')}</ul>`);
    if (entradas.length) sec.push(`<h2 id="para-comecar">Para começar</h2><p>Arquivos de entrada dos exercícios. Baixe, abra no LibreCAD e trabalhe em cópias.</p>${ul(entradas)}`);
    if (pdfs.length) sec.push(`<h2 id="pdfs">PDFs de consulta</h2>${ul(pdfs)}`);
    if (refs.length) sec.push(`<h2 id="referencias">Referências para comparação</h2>
<p>Arquivos já resolvidos, para conferir o resultado <strong>depois</strong> de tentar. O acesso não é bloqueado; a ordem é uma escolha de estudo.</p>
<details class="solucoes"><summary>Mostrar as ${refs.length} referências para comparação</summary>${ul(refs)}</details>`);
    const corpo = `<article class="pagina">
${crumbs(a.out, [{ t: 'Início', to: 'index.html' }, { t: `Capítulo ${cap.n}`, to: pc.home }, { t: 'Arquivos' }])}
<header class="cab"><p class="kicker">${esc(rotuloCap)}</p><h1>Arquivos do capítulo ${cap.n}</h1></header>
<div class="prosa">${intro}${sec.join('\n')}</div>
</article>`;
    const idxHtml = `<div class="prosa">${intro}${sec.filter((x) => !x.includes('id="referencias"')).join('\n')}</div>`;
    registrar({ out: a.out, titulo: a.titulo, descricao: `Arquivos do capítulo ${cap.n}: entradas e referências para comparação.`, capAtual: slug, kind: 'Arquivos', cap: rotuloCap, main: corpo, toc: [{ depth: 2, id: 'apoios', texto: pc.procs.length ? 'Procedimentos e ficha' : 'Materiais do capítulo' }, ...(entradas.length ? [{ depth: 2, id: 'para-comecar', texto: 'Para começar' }] : []), ...(pdfs.length ? [{ depth: 2, id: 'pdfs', texto: 'PDFs de consulta' }] : []), ...(refs.length ? [{ depth: 2, id: 'referencias', texto: 'Referências para comparação' }] : [])], indexar: idxHtml });
    pc.entradas = entradas; pc.refs = refs;
  }

  // 5d. Página do capítulo
  {
    const h = pc.home;
    const cards = pc.procs.map((p) => `<li class="proc-card"><a href="${relUrl(h, p.out)}"><span class="cod">${esc(p.codigo)}</span><span class="proc-t">${esc(subTitulo(p.titulo))}</span><span class="proc-d">${esc(p.resumo)}</span></a></li>`).join('');
    const inicio = pc.procs[0] || pc.ficha;
    const rotInicio = pc.procs[0] ? `${esc(pc.procs[0].codigo)} — ${esc(subTitulo(pc.procs[0].titulo))}` : esc(pc.ficha.titulo);
    const tocCap = [{ depth: 2, id: 'objetivo', texto: 'Objetivo' }, { depth: 2, id: 'antes', texto: 'Antes de começar' }];
    if (pc.procs.length) tocCap.push({ depth: 2, id: 'procedimentos', texto: 'Procedimentos' });
    tocCap.push({ depth: 2, id: 'ficha', texto: 'Ficha' });
    if (pc.comps.length) tocCap.push({ depth: 2, id: 'complementares', texto: 'Materiais complementares' });
    if (pc.entregaHtml) tocCap.push({ depth: 2, id: 'entrega', texto: 'Entrega e conferência' });
    if (pc.refs.length) tocCap.push({ depth: 2, id: 'solucoes', texto: 'Referências de solução' });
    const corpo = `<article class="pagina">
${crumbs(h, [{ t: 'Início', to: 'index.html' }, { t: `Capítulo ${cap.n}` }])}
<header class="cab"><p class="kicker">Capítulo ${cap.n}</p><h1>${esc(cap.titulo)}</h1></header>
<div class="prosa">
<h2 id="objetivo">Objetivo</h2>
<p>${esc(pc.objetivo)}</p>
<p>${esc(pc.noLivro)}</p>
<h2 id="antes">Antes de começar</h2>
<p><strong>Conhecimentos prévios:</strong> ${esc(pc.previos)}</p>
${pc.entradas.length ? `<p><strong>Arquivos iniciais:</strong></p>
<ul class="arq-lista">${pc.entradas.map((x) => cartaoArquivo(x, h)).join('')}</ul>
<p>Baixe e trabalhe sempre em cópias. Veja <a href="${relUrl(h, pc.arq.out)}">todos os arquivos do capítulo</a>.</p>` : (pc.refs.length ? `<p>Este capítulo não tem arquivo de partida: os desenhos são construídos do zero. Veja os <a href="${relUrl(h, pc.arq.out)}">arquivos de referência do capítulo</a>.</p>` : `<p>Este capítulo não usa arquivos de desenho. Veja os <a href="${relUrl(h, pc.arq.out)}">materiais do capítulo</a>.</p>`)}
${pc.procs.length ? `<h2 id="procedimentos">Procedimentos</h2>
<p>Siga na ordem: cada procedimento continua o arquivo do anterior.</p>
<ol class="proc-lista">${cards}</ol>` : ''}
<h2 id="ficha">Ficha</h2>
<p><a href="${relUrl(h, pc.ficha.out)}">${esc(pc.ficha.titulo)}</a> — ${esc(pc.ficha.resumo)}</p>
${pc.comps.length ? `<h2 id="complementares">Materiais complementares</h2>
<ul class="lista-links">${pc.comps.map((c) => `<li><a href="${relUrl(h, c.out)}">${esc(c.titulo)}</a> — ${esc(c.resumo)}</li>`).join('')}</ul>` : ''}
${pc.entregaHtml ? `<h2 id="entrega">Entrega e conferência</h2>
<p>Ao final, confira cada item. A lista é a mesma da ficha:</p>
${pc.entregaHtml}` : ''}
${pc.refs.length ? `<h2 id="solucoes">Referências de solução</h2>
<p>Há ${pc.refs.length} arquivos de referência para comparação, em uma seção identificada e recolhível. Consulte-os depois de tentar. <a href="${relUrl(h, pc.arq.out, 'referencias')}">Ir para as referências</a>.</p>` : ''}
</div>
<nav class="pn" aria-label="Seguir"><span></span><a class="pn-prox" href="${relUrl(h, inicio.out)}"><small>Começar</small><span>${rotInicio}</span></a></nav>
</article>`;
    registrar({ out: h, titulo: `Capítulo ${cap.n} — ${cap.titulo}`, descricao: cap.resumo, capAtual: slug, kind: 'Capítulo', cap: rotuloCap, main: corpo, toc: tocCap, indexar: corpo.match(/<div class="prosa">[\s\S]*<\/div>\s*<nav class="pn"/)[0].replace(/<ul class="arq-lista">[\s\S]*?<\/ul>/, '') });
  }
}

// 5e. Comece aqui e Versões (textos próprios do site)
for (const [fonteRel, out, kind, desc] of [
  ['comece-aqui.md', 'comece-aqui.html', 'Guia', 'Como usar o apoio digital junto com o livro: códigos, LibreCAD, DXF e PDF, cópias de trabalho e referências.'],
  ['versoes.md', 'versoes.html', 'Versões', 'Versão do material e correções registradas.'],
]) {
  Object.assign(ctx, { fonte: fonteRel, out, toc: [], ids: new Set() });
  const txt = fs.readFileSync(path.join(siteRoot, 'pages', fonteRel), 'utf8');
  const tokens = md.lexer(txt);
  const h1 = tokens.find((t) => t.type === 'heading' && t.depth === 1);
  const resto = tokens.filter((t) => t !== h1);
  const html = md.parser(resto);
  const corpo = `<article class="pagina">
${crumbs(out, [{ t: 'Início', to: 'index.html' }, { t: h1.text }])}
<header class="cab"><h1>${esc(h1.text)}</h1></header>
<div class="prosa">${html}</div>
</article>`;
  registrar({ out, titulo: h1.text, descricao: desc, kind, cap: '', main: corpo, toc: ctx.toc.slice(), indexar: `<div class="prosa">${html}</div>` });
}

// 5f. Busca
registrar({ out: 'busca.html', titulo: 'Busca', descricao: 'Busca no conteúdo disponível do apoio digital.', kind: 'Busca', semIndice: true, scripts: ['js/search-index.js', 'js/search.js'],
  main: `<article class="pagina">
${crumbs('busca.html', [{ t: 'Início', to: 'index.html' }, { t: 'Busca' }])}
<header class="cab"><h1>Busca</h1></header>
<form class="busca-grande" role="search" action="busca.html" method="get">
  <label for="q-pagina">Termo ou código</label>
  <div class="busca-linha"><input id="q-pagina" name="q" type="search" autocomplete="off" placeholder="Por exemplo: P04.1, camadas, Por camada" enterkeyhint="search"><button class="btn" type="submit">Buscar</button></div>
</form>
<p class="escopo" id="escopo">A busca cobre a página Comece aqui e os capítulos disponíveis neste site (procedimentos, fichas, materiais complementares e arquivos).</p>
<div id="resultados" aria-live="polite" role="region" aria-label="Resultados da busca"></div>
<noscript><p class="aviso-js">A busca precisa de JavaScript. Sem ele, use o menu Capítulos para navegar.</p></noscript>
</article>` });

// 5g. Página inicial
{
  const out = 'index.html';
  const abrir = (c) => {
    const s = stats[c.slug] || {};
    const tags = [];
    if (s.procedimentos) tags.push(`${s.procedimentos} procedimentos`);
    if (s.ficha) tags.push(s.procedimentos ? 'ficha' : 'atividade de leitura com ficha');
    if (s.dxf) tags.push(`${s.dxf} arquivos DXF`);
    if (s.pdf) tags.push(`${s.pdf} ${s.pdf === 1 ? 'PDF' : 'PDFs'}`);
    const disp = !!paginasCap[c.slug];
    const t = `<span class="cl-n" aria-hidden="true">${c.extra ? '+' : c.n}</span>`;
    const titulo = disp ? `<a href="${relUrl(out, paginasCap[c.slug].home)}"><span class="sr-only">${c.extra ? 'Material complementar' : 'Capítulo ' + c.n}: </span>${esc(c.titulo)}</a>` : `<span class="sr-only">${c.extra ? 'Material complementar' : 'Capítulo ' + c.n}: </span>${esc(c.titulo)}`;
    return `<li class="cl${disp ? ' cl-disp' : ''}">${t}<div class="cl-corpo"><h3>${titulo}</h3><p>${esc(c.resumo)}</p><p class="cl-meta"><span class="disp ${disp ? 'disp-sim' : 'disp-nao'}">${disp ? 'Disponível' : 'Em preparação neste site'}</span>${tags.length ? `<span class="cl-tags">${disp ? '' : 'Previsto: '}${tags.join(' · ')}</span>` : ''}</p></div></li>`;
  };
  const corpo = `<section class="hero">
  <div class="hero-t">
    <p class="kicker">Apoio digital ao livro</p>
    <h1>Desenho de engenharia em CAD 2D</h1>
    <p class="chamada">${esc(cfg.site.chamada)}</p>
    <p class="hero-acoes"><a class="btn btn-grande" href="${relUrl(out, 'comece-aqui.html')}">Comece aqui</a><a class="btn btn-grande btn-sec" href="#capitulos">Explorar capítulos</a></p>
    <p class="hero-aut">${esc(cfg.site.autor)} · ${esc(cfg.site.afiliacao)}</p>
  </div>
</section>
<section class="caps" id="capitulos" aria-labelledby="caps-t">
  <h2 id="caps-t">Capítulos</h2>
  <p class="caps-nota">Os capítulos seguem a ordem do livro. Cada um reúne procedimentos, ficha, materiais complementares e arquivos para baixar.</p>
  <ol class="caps-lista">${cfg.capitulos.map(abrir).join('\n')}</ol>
</section>
<p class="nota-versao">Versão do material: ${esc(cfg.site.versao)} (${esc(cfg.site.dataVersao)}). Material em desenvolvimento. <a href="${relUrl(out, 'versoes.html')}">Versão e correções</a>.</p>`;
  registrar({ out, titulo: cfg.site.titulo, descricao: cfg.site.chamada, home: true, kind: 'Início', main: corpo, toc: [], semIndice: true });
}

// ---------- 6. Escrita ----------
if (falhas.length) { console.error('Problemas:\n- ' + falhas.join('\n- ')); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const gravar = (rel, data) => { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); };

for (const p of paginas) {
  const tocLista = [...(p.tocPrefixo || []), ...(p.toc || [])];
  gravar(p.out, layout({ cfg, page: p, capNav, tocHtml: p.home ? '' : tocBlocos(tocLista, p.out), mainHtml: p.main, scripts: p.scripts || [] }));
}
for (const rel of usados) gravar(rel, fs.readFileSync(path.join(CONTENT, rel)));
// Os arquivos baixáveis do capítulo disponível são sempre copiados (inclusive as referências).
for (const a of arquivos) gravar(a.path, fs.readFileSync(path.join(CONTENT, a.path)));
for (const [de, para] of [['src/css/site.css', 'css/site.css'], ['src/js/site.js', 'js/site.js'], ['src/js/search.js', 'js/search.js'], ['src/favicon.svg', 'favicon.svg']]) gravar(para, fs.readFileSync(path.join(siteRoot, de)));
gravar('.nojekyll', '');

// ---------- 7. Índice de busca ----------
const decod = (s) => s.replaceAll('&nbsp;', ' ').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');
const paraTexto = (h) => decod(h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<\/(p|li|tr|h\d|div|figcaption|summary|dt|dd|ol|ul)>/g, ' ').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const registros = [];
for (const p of paginas.filter((x) => !x.semIndice)) {
  const html = p.indexar ?? p.main;
  const partes = html.split(/(?=<h[23] id=")/);
  partes.forEach((trecho, i) => {
    const m = trecho.match(/^<h([23]) id="([^"]+)">([\s\S]*?)<\/h\1>/);
    // Nomes de arquivos de solução não entram na busca: quem procura não deve cair direto na resposta.
    const texto = paraTexto(trecho).replace(/[\w-]*_referencia\.dxf/g, 'o arquivo de referência');
    if (!texto) return;
    registros.push({ u: p.out, a: m ? m[2] : '', t: p.titulo, s: m ? paraTexto(m[3]) : '', k: p.kind, c: p.cap || '', cod: p.codigo || '', x: i === 0 && p.resumoIndex ? `${texto} ${p.resumoIndex}` : texto });
  });
}
gravar('js/search-index.js', `window.CAD_INDEX=${JSON.stringify({ escopo: 'Comece aqui e capítulos disponíveis', registros })};\n`);

console.log(`Site gerado em ${path.relative(process.cwd(), OUT) || OUT}: ${paginas.length} páginas, ${registros.length} trechos indexados, ${arquivos.length} arquivos baixáveis.`);
