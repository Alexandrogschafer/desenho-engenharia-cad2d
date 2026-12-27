# Apoio digital — Desenho de engenharia em CAD 2D

Site estático de apoio ao livro *Desenho de engenharia em CAD 2D*, de Alexandro Schäfer (Unipampa), que usa o LibreCAD.

**Endereço:** https://alexandrogschafer.github.io/desenho-engenharia-cad2d/

**Versão 0.3 (26/12/2026):** capítulos 1 a 10, com roteiros, fichas de conferência, atividades complementares e arquivos DXF e PDF. A página "Versão e correções" do site registra as mudanças.

## Comandos

| Comando | O que faz |
|---|---|
| `npm ci` | instala as dependências exatas (`package-lock.json`) |
| `npm run importar` | copia para `content/` os arquivos do inventário (só na máquina do autor; exige a árvore editorial ao lado desta pasta) |
| `npm run build` | gera `dist/` a partir de `content/`, `pages/` e `src/` |
| `npm run check` | verifica `dist/`: links, âncoras, downloads (hash), material privado, contraste, busca e navegação sob prefixo |
| `npm run dev` / `npm run preview` | constrói e serve `dist/` localmente (com observação de arquivos) / só serve |
| `npm run check:navegador` | testes em Chrome/Edge: larguras 360/768/1440, rolagem, teclado, etapas, figuras, índice, busca, axe-core, impressão (defina `CHROME_PATH`) |

Dependência de execução: apenas `marked` (Markdown). As fontes (Barlow e Source Sans 3) ficam em `src/fonts/`; o site não carrega nada de fora.

## Estrutura

- `content/` — **importado** (não edite): Markdown, figuras e DXFs dos apoios, com `MANIFESTO.json`.
- `pages/` — textos próprios do site (Como usar, versões).
- `site.config.json` — capítulos, descrições dos arquivos, textos alternativos e legendas das figuras, resumos dos procedimentos.
- `src/` — CSS, JavaScript, fontes, ícone e o desenho da página inicial. `build/` — importador, gerador e verificações.
- `dist/` — saída isolada (única coisa a publicar). Todas as URLs são relativas: funciona na raiz, em `/<repositorio>/` e aberto do disco.

## Como escrever um roteiro

- Título: `# P04.4 — Título`. O livro cita esse título; não o mude.
- Etapas: lista numerada do Markdown. A numeração continua de uma seção para a outra, e cada número vira um botão que o estudante marca como feito.
- O quadro "Arquivo" e "Resultado" vem de `site.config.json` (`arquivo`, `resultado`, `partida` e, se preciso, `dados`).
- O nome de um arquivo de entrada entre crases vira link para baixar.

## Endereços

O livro impresso cita estes endereços. Não os altere:

- `capNN/index.html`: visão geral do capítulo (`cap01` a `cap10`).
- `capNN/pNN-MM.html`: roteiros, por exemplo `cap04/p04-01.html`.
- `capNN/arquivos.html` e `capNN/ficha-pNN.html`: arquivos e ficha do capítulo.
- `arquivos/capNN/…` e `assets/capNN/…`: downloads e figuras.

## Como atualizar o conteúdo

1. Edite os originais na árvore editorial (`apoio_digital/docs`), não em `content/`.
2. Atualize os tamanhos e hashes em `planejamento/INVENTARIO_SITE_ATUAL.json`, na árvore editorial.
3. Rode `npm run importar`. Importe sempre todos os capítulos juntos, porque o comando refaz o `MANIFESTO.json`.
4. Para página, arquivo ou figura nova, acrescente a descrição em `site.config.json`. O build falha se faltar alguma.
5. Rode `npm run build && npm run check`.

## Publicação

Cada push na `main` aciona `.github/workflows/pages.yml`, que gera o site, roda as verificações e publica somente `dist/` no GitHub Pages. Se uma verificação falhar, a versão anterior continua no ar.

## Licenças

Código: MIT (`LICENSE`). Conteúdo: CC BY-NC-SA 4.0. Detalhes em `LICENCAS.md`.
