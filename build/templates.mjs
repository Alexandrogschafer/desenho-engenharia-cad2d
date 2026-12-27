// Modelos HTML do site. Todas as URLs são relativas à página que as contém,
// de modo que o site funciona na raiz, sob /<repositorio>/ e aberto direto do disco.
import { esc, relUrl, formatSize } from './lib.mjs';

export function layout({ cfg, page, mainHtml, scripts = [] }) {
  const from = page.out;
  const u = (to, hash) => relUrl(from, to, hash);
  const s = cfg.site;
  const titulo = page.home ? `${s.titulo} — apoio digital` : `${page.titulo} — ${s.titulo}`;
  const aqui = (o) => (page.out === o ? ' aria-current="page"' : '');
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
</head>
<body>
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<header class="topo"><div class="faixa">
<a class="marca" href="${u('index.html')}">${esc(s.titulo)}</a>
<nav aria-label="Principal"><a href="${u('index.html', 'capitulos')}">Capítulos</a><a href="${u('comece-aqui.html')}"${aqui('comece-aqui.html')}>Como usar</a></nav>
</div></header>
<main id="conteudo" class="faixa" tabindex="-1">
${mainHtml}
</main>
<footer class="rodape"><div class="faixa">
<span>${esc(s.autor)}, ${esc(s.afiliacao)}</span>
<span>LibreCAD ${esc(s.librecad)} em português</span>
<a href="${u('versoes.html')}"${aqui('versoes.html')}>${esc(s.versao)}, ${esc(s.dataVersao)}</a>
</div></footer>
${scriptTags}
</body>
</html>
`;
}

const TIPO = { dxf: 'DXF', pdf: 'PDF', json: 'Texto em JSON', md: 'Texto' };

export function cartaoArquivo(f, from) {
  const href = relUrl(from, f.path);
  const nome = `<span class="sr-only"> ${esc(f.nome)}</span>`;
  const acoes = f.ext === 'pdf'
    ? `<a class="btn" href="${href}" target="_blank" rel="noopener">Abrir${nome}<span class="sr-only"> em nova aba</span></a> <a class="btn btn-sec" href="${href}" download>Baixar${nome}</a>`
    : `<a class="btn" href="${href}" download>Baixar${nome}</a>`;
  const usado = f.usadoEm?.length ? `. Usado em ${esc(f.usadoEm.join(', '))}` : '';
  return `<li class="linha"><div class="linha-t"><h3>${esc(f.titulo)}</h3><p class="arq-nome">${esc(f.nome)}</p><p>${esc(f.descricao)}</p><p class="arq-meta">${TIPO[f.ext]}, ${formatSize(f.bytes)}${usado}</p></div><div class="linha-lado">${acoes}</div></li>`;
}
