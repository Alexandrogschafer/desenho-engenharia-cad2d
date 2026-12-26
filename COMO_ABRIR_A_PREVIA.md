# Como abrir a prévia

**Jeito mais simples (sem instalar nada):** abra a pasta `dist` e dê dois cliques em `index.html`. Ele abre no navegador, e a busca, as figuras e os downloads funcionam.

**Com servidor local (simula a hospedagem real):**

1. Instale o Node.js 20 ou superior (https://nodejs.org).
2. Na pasta `site_github_pages`, rode `npm ci` (uma vez).
3. Rode `npm run dev` e abra o endereço mostrado (por padrão http://127.0.0.1:4173/).
   Para testar sob o prefixo de um repositório: `npm run dev -- --base /nome-do-repositorio/`.

A pasta `dist` só existe depois de `npm run build`; ela já acompanha este protótipo.
