// Gera o site estático em dist/ a partir de content/ (importado), pages/ (textos do site)
// e src/ (CSS e JS). Não lê nada fora da pasta do site.
import fs from 'node:fs';
import path from 'node:path';
import { Marked } from 'marked';
import { siteRoot, sha256, readJson, toPosix, walk, esc, slugify, relUrl, pngSize, formatSize } from './lib.mjs';
import { layout, cartaoArquivo } from './templates.mjs';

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
const ctx = { fonte: '', out: '', ids: new Set(), entradas: null };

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
    codespan({ text }) {
      // Nome de arquivo de entrada citado no texto vira link para baixar (as soluções, não).
      const a = ctx.entradas?.get(text);
      const c = `<code>${esc(text)}</code>`;
      return a ? `<a href="${relUrl(ctx.out, a.path)}" download>${c}</a>` : c;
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
  const dados = fs.readFileSync(arq);
  const vb = abs.endsWith('.svg') && dados.toString('utf8', 0, 2000).match(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/);
  const dim = pngSize(dados) || (vb ? { w: Math.round(vb[1]), h: Math.round(vb[2]) } : null);
  const larga = dim && dim.w / dim.h > 1.35;
  const wh = dim ? ` width="${dim.w}" height="${dim.h}"` : '';
  const alt = meta.alt || altMd;
  const url = relUrl(ctx.out, abs);
  return `<figure class="figura${larga ? ' larga' : ''}"><a class="fig-open" href="${url}"><img src="${url}" alt="${esc(alt)}"${wh} loading="lazy" decoding="async"><span class="fig-dica" aria-hidden="true">Ampliar</span><span class="sr-only"> — abrir a figura em tamanho maior</span></a>${legendaHtml ? `<figcaption>${legendaHtml}</figcaption>` : ''}</figure>\n`;
}

/** Lista numerada de um roteiro: cada número é um balão que marca a etapa como feita (src/js/site.js). */
function etapasHtml(lista, proxima) {
  const ini = Number(lista.start) || 1;
  const lis = lista.items.map((it, k) => {
    const n = ini + k;
    return `<li class="etapa" value="${n}"><button type="button" class="balao" aria-pressed="false" data-etapa="${proxima()}"><span class="sr-only">Marcar como feita a etapa </span>${n}</button><div class="etapa-t">${md.parser(it.tokens)}</div></li>`;
  }).join('\n');
  return `<ol class="etapas"${ini > 1 ? ` start="${ini}"` : ''}>${lis}</ol>\n`;
}

/** Converte um arquivo Markdown em HTML, aplicando os ajustes de apresentação. */
function renderMd(fonte, out, { removerChrome = true, tituloSemCodigo = '', etapas = false } = {}) {
  Object.assign(ctx, { fonte, out, ids: new Set(), entradas: new Map(arquivos.filter((a) => a.role === 'entrada').map((a) => [a.nome, a])) });
  const txt = readText(fonte);
  const tokens = md.lexer(txt);
  const novos = [];
  let titulo = '';
  let removeuH2 = false;
  let nEtapa = 0;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'heading' && t.depth === 1 && !titulo) { titulo = t.text.trim(); continue; }
    if (removerChrome && t.type === 'paragraph') {
      // Texto de bastidor repetido em cada apoio: a navegação do modelo o substitui.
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
    if (etapas && t.type === 'list' && t.ordered) { novos.push({ type: 'html', block: true, raw: '', text: etapasHtml(t, () => ++nEtapa) }); continue; }
    novos.push(t);
  }
  let html = md.parser(novos);
  let nTab = 0;
  html = html.replace(/<table>/g, () => `<div class="tabela-wrap" role="region" tabindex="0" aria-label="Tabela ${++nTab} (rolável na horizontal)"><table>`).replaceAll('</table>', '</table></div>');
  // Caixas de seleção da ficha ganham rótulo (o texto do item).
  html = html.replace(/<li><input type="checkbox" disabled( checked)?> ([\s\S]*?)<\/li>/g, (_, c, t) => `<li><label><input type="checkbox" disabled${c || ''}> ${t}</label></li>`);
  return { titulo, html };
}

// ---------- 4. Partes comuns ----------
const subTitulo = (t) => t.replace(/^P\d\d\.\d\s+—\s+/, '');
const curto = (t) => subTitulo(t).replace(/ no LibreCAD$/, '');
const tituloHtml = (t) => esc(t).replace(/\S+-\S+/g, '<span class="junto">$&</span>'); // não separa "compará-la" em duas linhas
const negrito = (t) => esc(t).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const arqPorCaminho = (p) => arquivos.find((a) => a.path === p) || (falha(`Arquivo de partida ausente: ${p}`), arquivos[0]);
const botaoBaixar = (a, from) => `<a class="btn" href="${relUrl(from, a.path)}" download>Baixar ${esc(a.nome)}</a>`;

/** Barra do capítulo: volta ao capítulo e salta entre os roteiros. */
function barraCap(from, slug, atual) {
  const pc = paginasCap[slug], cap = capBySlug[slug];
  const itens = pc.procs.map((p) => (p.out === atual
    ? `<li><span class="atual" aria-current="page">${esc(p.codigo)}</span></li>`
    : `<li><a href="${relUrl(from, p.out)}" title="${esc(subTitulo(p.titulo))}">${esc(p.codigo)}<span class="sr-only">: ${esc(subTitulo(p.titulo))}</span></a></li>`)).join('');
  return `<nav class="barra" aria-label="Capítulo ${cap.n}"><a class="barra-cap" href="${relUrl(from, pc.home)}">Capítulo ${cap.n}</a>${itens ? `<ul>${itens}</ul>` : ''}</nav>`;
}

// ---------- 5. Páginas ----------
const paginas = []; // {out, html, search:{...}}
function registrar(p) { paginas.push(p); }
const semBotoes = (h) => h.replace(/<button[\s\S]*?<\/button>/g, ' ');

for (const [slug, pc] of Object.entries(paginasCap)) {
  const cap = capBySlug[slug];
  const rotuloCap = `Capítulo ${cap.n} · ${cap.titulo}`;
  const fichaCurta = pc.ficha.codigo;

  // 5a. Roteiros
  pc.procs.forEach((p, i) => {
    const r = renderMd(p.fonte, p.out, { tituloSemCodigo: subTitulo(p.titulo), etapas: true });
    const prox = pc.procs[i + 1];
    const partida = p.partida.map((x) => botaoBaixar(arqPorCaminho(x), p.out)).join('');
    const painel = `<aside class="painel" aria-label="Resumo do roteiro">
<div><h2>Arquivo</h2><p>${negrito(p.arquivo)}</p>${partida ? `<p class="painel-acoes">${partida}</p>` : ''}</div>
<div><h2>Resultado</h2><p>${esc(p.resultado)}</p></div>
${p.dados ? `<div><h2>${esc(p.dados.titulo)}</h2><p>${p.dados.linhas.map(esc).join('<br>')}</p></div>` : ''}
</aside>`;
    const corpo = `<article class="roteiro">
${barraCap(p.out, slug, p.out)}
<h1><span class="sr-only">${esc(p.codigo)}: </span>${tituloHtml(subTitulo(p.titulo))}</h1>
<div class="roteiro-corpo">
${painel}
<div class="prosa">
${r.html}
<p class="limpar" hidden><button type="button" class="btn-texto" data-limpar>Desmarcar todas as etapas</button></p>
<nav class="continuar" aria-label="Continuar">${prox
    ? `<a class="btn" rel="next" href="${relUrl(p.out, prox.out)}">Continuar para o ${esc(prox.codigo)}</a> <a href="${relUrl(p.out, pc.ficha.out)}">Registrar na ${esc(fichaCurta.replace('Ficha', 'ficha'))}</a>`
    : `<a class="btn" href="${relUrl(p.out, pc.ficha.out)}">Registrar na ${esc(fichaCurta.replace('Ficha', 'ficha'))}</a> <a href="${relUrl(p.out, pc.home)}">Voltar ao capítulo ${cap.n}</a>`}</nav>
</div>
</div>
</article>`;
    registrar({ out: p.out, titulo: p.titulo, descricao: p.resumo, kind: 'Roteiro', codigo: p.codigo, cap: rotuloCap, main: corpo, indexar: `<div class="prosa">${semBotoes(r.html)}</div>`, resumoIndex: `${p.resumo} ${p.resultado}` });
  });

  // 5b. Ficha
  {
    const f = pc.ficha;
    const r = renderMd(f.fonte, f.out);
    const corpo = `<article class="folha">
${barraCap(f.out, slug, f.out)}
<h1>${esc(f.titulo)}</h1>
<p class="chamada">${esc(f.resumo)}</p>
<p class="acoes-ficha"><button class="btn" type="button" data-imprimir>Imprimir esta ficha</button></p>
<div class="prosa">${r.html}</div>
</article>`;
    registrar({ out: f.out, titulo: f.titulo, descricao: f.resumo, kind: 'Ficha', codigo: f.codigo, cap: rotuloCap, main: corpo, indexar: `<div class="prosa">${r.html}</div>` });
  }

  // 5c. Páginas complementares
  for (const c of pc.comps) {
    const r = renderMd(c.fonte, c.out);
    const corpo = `<article class="folha">
${barraCap(c.out, slug, c.out)}
<h1>${esc(c.titulo)}</h1>
<div class="prosa">${r.html}</div>
</article>`;
    registrar({ out: c.out, titulo: c.titulo, descricao: c.resumo, kind: 'Complementar', cap: rotuloCap, main: corpo, indexar: `<div class="prosa">${r.html}</div>` });
  }

  // 5d. Arquivos
  {
    const a = pc.arq;
    const r = renderMd(a.fonte, a.out);
    const intro = r.html.split(/<h2/)[0].replace(/<ul>[\s\S]*?<\/ul>|<p>(?:<a[^>]*>[^<]*<\/a>(?: · )?\.?)+<\/p>/g, ''); // só o parágrafo de abertura; as listas são geradas abaixo
    const doCap = arquivos.filter((x) => x.cap === slug);
    const entradas = doCap.filter((x) => x.role === 'entrada');
    const refs = doCap.filter((x) => x.role === 'referencia_para_comparacao' && (x.ext === 'dxf' || x.ext === 'json'));
    const pdfs = doCap.filter((x) => x.ext === 'pdf');
    // Conferência de paridade com a lista original (arquivos.md).
    const listadosNoMd = [...readText(a.fonte).matchAll(/\]\(\.\.\/(arquivos\/[^)]+)\)/g)].map((m) => m[1]).sort();
    const nossos = doCap.map((x) => x.path).sort();
    if (JSON.stringify(listadosNoMd) !== JSON.stringify(nossos)) falha(`${a.fonte}: lista de arquivos difere dos arquivos importados`);
    const ul = (l) => `<ul class="linhas arq-lista">${l.map((x) => cartaoArquivo(x, a.out)).join('')}</ul>`;
    const sec = [];
    if (entradas.length) sec.push(`<h2 id="para-comecar">Para começar</h2>${ul(entradas)}`);
    if (pdfs.length) sec.push(`<h2 id="pdfs">PDFs de consulta</h2>${ul(pdfs)}`);
    if (refs.length) sec.push(`<h2 id="referencias">Soluções para comparar</h2>
<p>São arquivos já resolvidos. Abra só depois de tentar.</p>
<details class="solucoes"><summary>Mostrar ${plural(refs.length, 'solução', 'soluções')}</summary>${ul(refs)}</details>`);
    if (!doCap.length) sec.push(`<ul class="linhas">${[...pc.comps, pc.ficha].map((c) => `<li class="linha"><div class="linha-t"><a href="${relUrl(a.out, c.out)}">${esc(c.titulo)}</a><p>${esc(c.resumo)}</p></div></li>`).join('')}</ul>`);
    const corpo = `<article class="folha">
${barraCap(a.out, slug, a.out)}
<h1>${doCap.length ? 'Arquivos' : 'Materiais'} do capítulo ${cap.n}</h1>
<div class="prosa">${intro}</div>
${sec.join('\n')}
</article>`;
    const idxHtml = `<div class="prosa">${intro}${sec.filter((x) => !x.includes('id="referencias"')).join('\n')}</div>`;
    registrar({ out: a.out, titulo: a.titulo, descricao: `Arquivos do capítulo ${cap.n}: entradas e soluções para comparar.`, kind: 'Arquivos', cap: rotuloCap, main: corpo, indexar: idxHtml });
    pc.entradas = entradas; pc.refs = refs; pc.pdfs = pdfs; pc.temArquivos = doCap.length > 0;
  }

  // 5e. Página do capítulo
  {
    const h = pc.home;
    const linha = (p) => {
      const lado = p.origem ? esc(p.origem) : p.partida.length === 1 ? botaoBaixar(arqPorCaminho(p.partida[0]), h) : '';
      const lado2 = p.origem?.startsWith('Baixar ') ? botaoBaixar(arqPorCaminho(p.partida[0]), h) : lado;
      return `<li class="linha"><span class="linha-cod">${esc(p.codigo)}</span><div class="linha-t"><a href="${relUrl(h, p.out)}">${esc(subTitulo(p.titulo))}</a><p>${esc(p.resumo)}</p></div><div class="linha-lado">${lado2}</div></li>`;
    };
    const item = (out, t, d) => `<li><a href="${relUrl(h, out)}">${esc(t)}</a><p>${esc(d)}</p></li>`;
    const resumoArq = () => {
      const partes = [];
      if (pc.entradas.length) partes.push(plural(pc.entradas.length, 'arquivo para começar', 'arquivos para começar'));
      if (pc.pdfs.length) partes.push(plural(pc.pdfs.length, 'PDF de consulta', 'PDFs de consulta'));
      if (pc.refs.length) partes.push(plural(pc.refs.length, 'solução para comparar', 'soluções para comparar'));
      const t = partes.length > 1 ? partes.slice(0, -1).join(', ') + ' e ' + partes.at(-1) : partes[0];
      return `${t[0].toUpperCase()}${t.slice(1)}. Abra ${pc.refs.length === 1 ? 'a solução' : 'as soluções'} só depois de tentar.`;
    };
    const ant = cfg.capitulos.find((c) => c.n === cap.n - 1), seg = cfg.capitulos.find((c) => c.n === cap.n + 1);
    const viz = (c) => (c ? `<a href="${relUrl(h, paginasCap[c.slug].home)}">Capítulo ${c.n}: ${esc(c.titulo)}</a>` : '<span></span>');
    const comRot = pc.procs.length > 0;
    const corpo = `<article class="capitulo">
<header class="cap-cab"><span class="cap-num" aria-hidden="true">${cap.n}</span><div><h1><span class="sr-only">Capítulo ${cap.n}: </span>${esc(cap.titulo)}</h1>
<p class="chamada">${esc(pc.chamada)}</p>${pc.antes ? `\n<p class="antes">${esc(pc.antes)}</p>` : ''}</div></header>
${comRot ? `<h2 id="roteiros">Roteiros, na ordem do livro</h2>
<ol class="linhas">${pc.procs.map(linha).join('')}</ol>
<h2 id="depois">Depois dos roteiros</h2>
<ul class="trio">${item(pc.ficha.out, fichaCurta, pc.ficha.resumo)}${pc.comps.map((c) => item(c.out, c.rotulo, c.resumo)).join('')}${pc.temArquivos ? item(pc.arq.out, 'Arquivos do capítulo', resumoArq()) : ''}</ul>`
    : `<h2 id="leituras">Leituras e atividades</h2>
<ul class="linhas">${[...pc.comps, { ...pc.ficha, rotulo: pc.ficha.codigo }].map((c) => `<li class="linha"><div class="linha-t"><a href="${relUrl(h, c.out)}">${esc(c.rotulo)}</a><p>${esc(c.resumo)}</p></div></li>`).join('')}</ul>
<p class="nota">Este capítulo é de leitura e não usa o LibreCAD.</p>`}
<nav class="vizinhos" aria-label="Outros capítulos">${viz(ant)}${viz(seg)}</nav>
</article>`;
    registrar({ out: h, titulo: `Capítulo ${cap.n} — ${cap.titulo}`, descricao: cap.resumo, kind: 'Capítulo', cap: rotuloCap, main: corpo, indexar: corpo.replace(/<nav class="vizinhos"[\s\S]*<\/nav>/, ''), resumoIndex: cap.resumo });
  }
}

// 5f. Como usar e Versões (textos próprios do site)
for (const [fonteRel, out, kind, desc] of [
  ['comece-aqui.md', 'comece-aqui.html', 'Guia', 'Como usar o apoio digital junto com o livro: códigos, cópias de trabalho, DXF, PDF e soluções.'],
  ['versoes.md', 'versoes.html', 'Versões', 'Versão do material e correções registradas.'],
]) {
  Object.assign(ctx, { fonte: fonteRel, out, ids: new Set(), entradas: null });
  const txt = fs.readFileSync(path.join(siteRoot, 'pages', fonteRel), 'utf8');
  const tokens = md.lexer(txt);
  const h1 = tokens.find((t) => t.type === 'heading' && t.depth === 1);
  const html = md.parser(tokens.filter((t) => t !== h1));
  const corpo = `<article class="folha folha-texto">
<h1>${esc(h1.text)}</h1>
<div class="prosa">${html}</div>
</article>`;
  registrar({ out, titulo: h1.text, descricao: desc, kind, cap: '', main: corpo, indexar: `<div class="prosa">${html}</div>` });
}

// 5g. Busca
registrar({ out: 'busca.html', titulo: 'Busca', descricao: 'Busca no conteúdo do apoio digital.', kind: 'Busca', semIndice: true, scripts: ['js/search-index.js', 'js/search.js'],
  main: `<article class="folha folha-texto">
<h1>Busca</h1>
<form class="busca" role="search" action="busca.html" method="get">
  <label for="q-pagina">Código ou assunto</label>
  <div class="busca-linha"><input id="q-pagina" name="q" type="search" autocomplete="off" placeholder="P04.4 ou camadas" enterkeyhint="search"><button class="btn" type="submit">Buscar</button></div>
</form>
<div id="resultados" aria-live="polite" role="region" aria-label="Resultados da busca"></div>
<noscript><p>A busca precisa de JavaScript. Sem ele, escolha o capítulo na <a href="index.html">página inicial</a>.</p></noscript>
</article>` });

// 5h. Página inicial: índice por código
{
  const out = 'index.html';
  const linhaCap = (c) => {
    const pc = paginasCap[c.slug];
    const itens = pc.procs.length
      ? pc.procs.map((p) => ({ out: p.out, cod: p.codigo, t: subTitulo(p.titulo), busca: `${p.codigo} ${subTitulo(p.titulo)} ${p.resumo}` }))
      : pc.comps.filter((x) => x.curto).map((x) => ({ out: x.out, cod: x.curto, t: '', busca: `${x.titulo} ${x.resumo}` }));
    const lis = itens.map((i) => `<li data-busca="${esc(i.busca)}"><a href="${relUrl(out, i.out)}"${i.t ? ` title="${esc(i.t)}"` : ''}><span class="cod">${esc(i.cod)}</span>${i.t ? `<span class="ind-t"> ${esc(i.t)}</span>` : ''}</a></li>`).join('');
    return `<li class="ind" data-busca="${esc(`${c.titulo} capítulo ${c.n}`)}"><span class="ind-n" aria-hidden="true">${c.n}</span><h3><a href="${relUrl(out, pc.home)}"><span class="sr-only">Capítulo ${c.n}: </span>${esc(c.titulo)}</a></h3><ul>${lis}</ul></li>`;
  };
  const placa = fs.readFileSync(path.join(siteRoot, 'src/placa.svg'), 'utf8').trim();
  const nRot = Object.values(paginasCap).reduce((n, pc) => n + pc.procs.length, 0);
  const corpo = `<section class="abertura">
<div class="abertura-t">
<h1><span class="h1-linha">Apoio digital ao livro</span> Desenho de engenharia em CAD 2D</h1>
<p class="chamada">O livro explica o desenho técnico e propõe as atividades. Este site mostra como fazê-las no LibreCAD, etapa por etapa, e fornece os arquivos para praticar.</p>
<p>Use os dois juntos: leia o capítulo, abra o roteiro indicado e desenhe. O LibreCAD é um programa livre e gratuito.</p>
<p>O material é para estudantes de engenharia e para quem está começando a ler e a produzir desenhos técnicos. Docentes também podem usar as atividades em aula.</p>
</div>
<div class="abertura-d">${placa}</div>
</section>
<section class="oferece" aria-labelledby="oferece-t">
<h2 id="oferece-t">O que você encontra aqui</h2>
<ul class="trio">
<li><h3>Roteiros</h3><p>São ${nRot}, com as etapas de cada atividade no LibreCAD e o resultado que você deve obter.</p></li>
<li><h3>Arquivos</h3><p>Desenhos em DXF para começar as atividades e soluções para comparar com o seu trabalho.</p></li>
<li><h3>Fichas e atividades</h3><p>Fichas para registrar as medidas e, em cada capítulo, questões e exercícios complementares.</p></li>
</ul>
</section>
<section id="capitulos" class="escolha" aria-labelledby="escolha-t">
<h2 id="escolha-t">Encontre o roteiro pelo código do livro</h2>
<p>O livro indica cada roteiro por um código. P04.3, por exemplo, é o terceiro roteiro do capítulo 4. Digite o código ou escolha o capítulo na lista. Se for sua primeira vez aqui, <a href="comece-aqui.html">veja como usar</a>.</p>
<form class="busca" role="search" action="busca.html" method="get" id="busca-inicial">
<label for="codigo">Código ou assunto</label>
<input id="codigo" name="q" type="search" placeholder="P04.4 ou camadas" autocomplete="off" enterkeyhint="go" aria-describedby="situacao">
<p id="situacao" aria-live="polite" data-inicial="A lista abaixo mostra só o que combina com o que você digitar."><noscript>Digite e pressione Enter para buscar.</noscript></p>
</form>
<ol class="indice">${cfg.capitulos.map(linhaCap).join('\n')}</ol>
</section>
<section class="como"><h2>Sobre o livro</h2><div><p><em>Desenho de engenharia em CAD 2D</em> foi escrito por ${esc(cfg.site.autor)}, professor da Universidade Federal do Pampa (${esc(cfg.site.afiliacao)}).</p>
<p>O estudo começa pelo papel do desenho técnico na engenharia e pelos primeiros traçados. Segue com precisão, camadas, vistas, cortes, cotas, blocos e pranchas, até a revisão e a entrega dos arquivos.</p>
<p>A produção da obra teve apoio financeiro da Pró-Reitoria de Graduação da Universidade Federal do Pampa, pela Chamada Interna PROGRAD nº&nbsp;03/2026, Apoio à Inovação Pedagógica.</p></div></section>`;
  registrar({ out, titulo: cfg.site.titulo, descricao: cfg.site.chamada, home: true, kind: 'Início', main: corpo, semIndice: true });
}

// ---------- 6. Escrita ----------
if (falhas.length) { console.error('Problemas:\n- ' + falhas.join('\n- ')); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const gravar = (rel, data) => { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); };

for (const p of paginas) {
  gravar(p.out, layout({ cfg, page: p, mainHtml: p.main, scripts: p.scripts || [] }));
}
for (const rel of usados) gravar(rel, fs.readFileSync(path.join(CONTENT, rel)));
// Os arquivos baixáveis do capítulo disponível são sempre copiados (inclusive as referências).
for (const a of arquivos) gravar(a.path, fs.readFileSync(path.join(CONTENT, a.path)));
for (const [de, para] of [['src/css/site.css', 'css/site.css'], ['src/js/site.js', 'js/site.js'], ['src/js/search.js', 'js/search.js'], ['src/favicon.svg', 'favicon.svg'], ...fs.readdirSync(path.join(siteRoot, 'src/fonts')).filter((f) => f.endsWith('.woff2')).map((f) => [`src/fonts/${f}`, `fonts/${f}`])]) gravar(para, fs.readFileSync(path.join(siteRoot, de)));
gravar('.nojekyll', '');

// ---------- 7. Índice de busca ----------
const decod = (s) => s.replaceAll('&nbsp;', ' ').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');
const paraTexto = (h) => decod(h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<(p|li|div|h\d|td|th)[\s>]/g, ' $&').replace(/<\/(p|li|tr|h\d|div|figcaption|summary|dt|dd|ol|ul)>/g, ' ').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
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
gravar('js/search-index.js', `window.CAD_INDEX=${JSON.stringify({ escopo: 'a página Como usar e os dez capítulos', registros })};\n`);

console.log(`Site gerado em ${path.relative(process.cwd(), OUT) || OUT}: ${paginas.length} páginas, ${registros.length} trechos indexados, ${arquivos.length} arquivos baixáveis.`);
