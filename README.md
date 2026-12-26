# Apoio digital — Desenho de engenharia em CAD 2D

Site estático de apoio ao livro (LibreCAD). **Protótipo 0.1 (22/10/2026):** página inicial, Comece aqui e capítulo 4 completo. Não publicado; nenhum repositório remoto foi criado.

## Comandos

| Comando | O que faz |
|---|---|
| `npm ci` | instala as dependências exatas (`package-lock.json`) |
| `npm run importar` | copia para `content/` os arquivos do inventário (só na máquina do autor; exige a árvore editorial ao lado desta pasta) |
| `npm run build` | gera `dist/` a partir de `content/`, `pages/` e `src/` |
| `npm run check` | verifica `dist/`: links, âncoras, downloads (hash), material privado, contraste, busca e navegação sob prefixo |
| `npm run dev` / `npm run preview` | constrói e serve `dist/` localmente (com observação de arquivos) / só serve |
| `npm run check:navegador` | testes em Chrome/Edge: larguras 360/768/1440, rolagem, teclado, figuras, menu, busca, axe-core, impressão (defina `CHROME_PATH`) |

Dependência de execução: apenas `marked` (Markdown). Sem fontes nem recursos externos.

## Estrutura

- `content/` — **importado** (não edite): Markdown, figuras e DXFs dos apoios, com `MANIFESTO.json`.
- `pages/` — textos próprios do site (Comece aqui, versões).
- `site.config.json` — capítulos, descrições dos arquivos, textos alternativos e legendas das figuras, resumos dos procedimentos.
- `src/` — CSS, JavaScript e ícone. `build/` — importador, gerador e verificações.
- `dist/` — saída isolada (única coisa a publicar). Todas as URLs são relativas: funciona na raiz, em `/<repositorio>/` e aberto do disco.

## Contrato de endereços

Preservados: `cap04/p04-01.html`, `cap04/arquivos.html`, `cap04/ficha-p04.html`, `arquivos/cap04/{entradas,referencias}/…`, `assets/cap04/…`. Novo: `cap04/index.html` (visão geral do capítulo), `comece-aqui.html`, `busca.html`, `versoes.html`.

## Como acrescentar um capítulo

1. `npm run importar -- --capitulos cap04,cap05` (confere hashes).
2. Em `site.config.json`: acrescente o slug em `disponiveis`, uma entrada em `paginasCapitulo`, as descrições em `arquivos` e as figuras em `figuras` (o build falha se faltar alguma).
3. `npm run build && npm run check`.

## Publicação (ainda não feita)

`.github/workflows/pages.yml` está pronto, mas só vale quando esta pasta for a raiz de um repositório. Antes: definir repositório, conta, URL, licença e contato (ver pendências). Publicar somente `dist/`. Não use a raiz editorial como repositório: ela contém a biblioteca de pesquisa.

## Pendências

Ver `PENDENCIAS.md`.
