// Modelos HTML do site. Todas as URLs são relativas à página que as contém,
// de modo que o site funciona na raiz, sob /<repositorio>/ e aberto direto do disco.
import { esc, relUrl, formatSize } from './lib.mjs';

export function layout({ cfg, page, capNav, tocHtml, mainHtml, extraHead = '', scripts = [] }) {
  const from = page.out;
  const u = (to, hash) => relUrl(from, to, hash);
  const s = cfg.site;
  const titulo = page.home ? `${s.titulo} — apoio digital` : `${page.titulo} — ${s.titulo}`;
  const menuCap = capNav(from, page.capAtual, 'menu');
  const lateral = page.home ? '' : `<aside class="lateral" aria-label="Capítulos">${capNav(from, page.capAtual, 'lateral', page.out)}</aside>`;
  const scriptTags = ['js/site.js', ...scripts].map((j) => `<script src="${u(j)}" defer></script>`).join('\n');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(page.descricao || s.chamada)}">
<meta name="color-scheme" content="light">
<link rel="icon" href="${u('favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${u('css/site.css')}">
${extraHead}
</head>
<body class="${page.home ? 'pg-home' : 'pg-interna'}">
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<header class="topo">
  <div class="topo-in">
    <a class="marca" href="${u('index.html')}"><span class="marca-t">Desenho de engenharia em CAD 2D</span><span class="marca-s">Apoio digital · LibreCAD</span></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu-principal">Menu</button>
    <div class="menu" id="menu-principal">
      <nav class="menu-nav" aria-label="Principal">
        <a href="${u('comece-aqui.html')}"${page.out === 'comece-aqui.html' ? ' aria-current="page"' : ''}>Comece aqui</a>
        <a href="${u('index.html', 'capitulos')}">Capítulos</a>
      </nav>
      <form class="busca-form" role="search" action="${u('busca.html')}" method="get">
        <label class="sr-only" for="q-topo">Buscar no apoio digital</label>
        <input id="q-topo" name="q" type="search" placeholder="Buscar: P04.1, camadas…" autocomplete="off" enterkeyhint="search">
        <button type="submit">Buscar</button>
      </form>
      <div class="menu-cap">${menuCap}</div>
    </div>
  </div>
</header>
<div class="layout${page.home ? ' layout-home' : ''}">
${lateral}
<main id="conteudo" tabindex="-1">
${mainHtml}
</main>
${tocHtml || ''}
</div>
<footer class="rodape">
  <div class="rodape-in">
    <p><strong>Desenho de engenharia em CAD 2D</strong> · apoio digital ao livro · ${esc(s.autor)}, ${esc(s.afiliacao)}</p>
    <p>Versão do material: ${esc(s.versao)} (${esc(s.dataVersao)}). Material em desenvolvimento; os procedimentos aguardam teste operacional integral. <a href="${u('versoes.html')}">Versão e correções</a></p>
  </div>
</footer>
${scriptTags}
</body>
</html>
`;
}

export function crumbs(from, itens) {
  const li = itens.map((i, k) => (k === itens.length - 1
    ? `<li aria-current="page">${esc(i.t)}</li>`
    : `<li><a href="${relUrl(from, i.to)}">${esc(i.t)}</a></li>`)).join('');
  return `<nav class="trilha" aria-label="Localização"><ol>${li}</ol></nav>`;
}

const EXT = {
  dxf: { nome: 'DXF', fin: 'Arquivo editável: abra no LibreCAD depois de baixar' },
  pdf: { nome: 'PDF', fin: 'Documento de consulta' },
  json: { nome: 'JSON', fin: 'Arquivo de texto: abra em qualquer editor de texto' },
  md: { nome: 'Texto', fin: 'Arquivo de texto: abra em qualquer editor de texto' },
};

export function cartaoArquivo(f, from) {
  const ext = EXT[f.ext];
  const href = relUrl(from, f.path);
  const acoes = f.ext === 'pdf'
    ? `<a class="btn btn-sec" href="${href}" target="_blank" rel="noopener">Abrir PDF<span class="sr-only">: ${esc(f.nome)} (nova aba)</span></a>
       <a class="btn" href="${href}" download>Baixar PDF<span class="sr-only">: ${esc(f.nome)}</span></a>`
    : `<a class="btn" href="${href}" download>Baixar ${ext.nome === 'Texto' ? 'texto' : ext.nome}<span class="sr-only">: ${esc(f.nome)}</span></a>`;
  const usado = f.usadoEm?.length ? ` · Usado em: ${esc(f.usadoEm.join(', '))}` : '';
  return `<li class="arq">
  <span class="arq-ext" aria-hidden="true">.${esc(f.ext)}</span>
  <div class="arq-corpo">
    <p class="arq-tit">${esc(f.titulo)}</p>
    <p class="arq-nome"><code>${esc(f.nome)}</code></p>
    <p class="arq-desc">${esc(f.descricao)}</p>
    <p class="arq-meta">${ext.nome} · ${ext.fin} · ${formatSize(f.bytes)}${usado}</p>
  </div>
  <div class="arq-acoes">${acoes}</div>
</li>`;
}
