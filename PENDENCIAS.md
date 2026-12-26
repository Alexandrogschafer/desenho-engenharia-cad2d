# Pendências do protótipo 0.1 (22/10/2026)

## Decisões do autor
- Nome final do livro, repositório, conta/organização, URL pública e domínio.
- Licença dos materiais (nenhuma foi atribuída), créditos de colaboradores, logotipo institucional, contato público (a página "Versão e correções" não oferece canal de contato por esse motivo).
- Formato da ficha para download: hoje ela é uma página imprimível (botão "Imprimir esta ficha"); não há .docx, .pdf ou .md para baixar.
- ZIP por atividade ("Para começar"): não implementado; os DXFs são baixados individualmente.
- QR codes: não gerados (aguardam URL pública verificada).

## Conteúdo a conferir (texto novo do site, derivado do material existente; nada geométrico foi alterado)
- Resumos, "Objetivo", "Preparação" e "Resultado esperado" dos três procedimentos e da visão geral do capítulo 4, em `site.config.json`; a página `pages/comece-aqui.md`; as descrições dos 6 arquivos.
- `P04_organizada_referencia.dxf` está indicado como referência de P04.2. Sua geometria também coincide com a nominal de `P04_para_organizar.dxf`; confirme se deve ser apontada como comparação para o arquivo recebido.
- Textos alternativos e legendas das duas figuras foram redigidos a partir das legendas existentes; as imagens não foram inspecionadas visualmente pelo assistente. Conferir.
- Mantido o conteúdo dos Markdown. Alterações de apresentação: o parágrafo de bastidor ("Procedimento preservado da redação desenvolvida…") e a linha de links no topo foram substituídos por um aviso discreto e pela navegação do modelo; o `##` inicial idêntico ao título foi suprimido.
- Os Markdown ainda dizem "teste operacional integral pendente"; o aviso do site repete isso. Nenhum procedimento foi declarado validado.

## Expansão
- Capítulos 1–3 e 5–11 não têm páginas no site (aparecem como "em preparação", sem link). Os links do livro para eles só passam a funcionar na expansão; os endereços do capítulo 4 já seguem o contrato atual.
- Busca cobre apenas Comece aqui e capítulo 4 (indicado na própria página). "Escala" só passa a retornar resultados com os capítulos seguintes.
- Capítulo 4 não tem PDFs; a seção "PDFs de consulta" só aparece onde houver.

## Verificação não feita
- Teste operacional dos procedimentos no LibreCAD v2.2.1.5.
- Git/GitHub do autor: a sessão rodou em ambiente Linux isolado e não inspecionou a configuração do Windows. Nenhum `git init`, repositório remoto ou push.
- Navegadores: testes automáticos em Chromium headless (Linux). Não testado em Edge, Firefox, Safari nem em celular físico.
- `.github/workflows/pages.yml` não foi executado (não há repositório).
