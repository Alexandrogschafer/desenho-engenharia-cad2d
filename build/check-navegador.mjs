// Verificações em navegador real (Chrome/Edge/Chromium): larguras, rolagem horizontal, teclado,
// etapas, ampliação de figuras, busca, acessibilidade (axe-core) e impressão.
// Uso: CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe" npm run check:navegador
// Se CHROME_PATH não for definido, tenta caminhos usuais de Chrome/Edge/Chromium.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
import { siteRoot, walk, toPosix } from './lib.mjs';
import { servir } from './servidor.mjs';

const require = createRequire(import.meta.url);
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const DIST = path.join(siteRoot, 'dist');
const SAIDA = path.join(siteRoot, process.env.CAD_SHOTS || 'tmp-screenshots');
const candidatos = [process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const exe = candidatos.find((p) => fs.existsSync(p));
if (!exe) { console.error('Navegador não encontrado. Defina CHROME_PATH.'); process.exit(2); }

const erros = [];
const falha = (m) => { erros.push(m); console.error('  ✗', m); };
const paginas = walk(DIST).map((p) => toPosix(path.relative(DIST, p))).filter((f) => f.endsWith('.html'));
const { url, fechar } = await servir(DIST, { base: '/apoio-teste/', porta: 0 });
const args = (process.env.CHROME_ARGS || '').split(' ').filter(Boolean);
const browser = await chromium.launch({ executablePath: exe, args, headless: true });
fs.mkdirSync(SAIDA, { recursive: true });

const LARGURAS = [[360, 740], [768, 1024], [1440, 900]];
for (const [w, h] of LARGURAS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500 });
  const page = await ctx.newPage();
  const consoleErros = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErros.push(m.text()); });
  page.on('pageerror', (e) => consoleErros.push(String(e)));
  console.log(`\n== ${w}px`);
  for (const f of paginas) {
    await page.goto(url + f + (f === 'busca.html' ? '?q=camadas' : ''));
    await page.waitForLoadState('load');
    await page.evaluate(async () => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
    const r = await page.evaluate(() => {
      const de = document.documentElement;
      const out = [];
      document.querySelectorAll('body *').forEach((el) => {
        const b = el.getBoundingClientRect();
        if (b.width && b.right > de.clientWidth + 1 && !el.closest('.tabela-wrap') && !el.closest('.fig-open') && !el.closest('pre') && getComputedStyle(el).position !== 'fixed' && !el.closest('dialog')) out.push(el.tagName.toLowerCase() + '.' + (el.className || '') + ' ' + Math.round(b.right));
      });
      const imgs = [...document.images].filter((i) => !i.closest('dialog')).filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
      const pequenos = [];
      document.querySelectorAll('a.btn, button, .barra a, .topo nav a, .ind a, summary').forEach((el) => {
        const b = el.getBoundingClientRect();
        if (b.width && b.height && (b.height < 43.5)) pequenos.push((el.textContent || '').trim().slice(0, 30) + ' h=' + Math.round(b.height));
      });
      return { sw: de.scrollWidth, cw: de.clientWidth, out: out.slice(0, 5), imgs, pequenos };
    });
    if (r.sw > r.cw + 1) falha(`${f} @${w}: rolagem horizontal (scrollWidth ${r.sw} > ${r.cw}); ${r.out.join(' | ')}`);
    if (r.imgs.length) falha(`${f} @${w}: imagem não carregou ${r.imgs.join(', ')}`);
    if (r.pequenos.length) falha(`${f} @${w}: alvos de toque < 44px: ${r.pequenos.join('; ')}`);
    if (consoleErros.length) falha(`${f} @${w}: erros no console ${consoleErros.splice(0).join(' | ')}`);
    if (w === 360 || w === 1440) await page.screenshot({ path: path.join(SAIDA, `${f.replace(/\//g, '_').replace('.html', '')}_${w}.png`), fullPage: true });
    if (w === 1440) {
      await page.evaluate(axeSrc);
      const ax = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] })).violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nó(s) ${v.nodes[0].target.join(' ')}`));
      ax.forEach((v) => falha(`${f}: axe ${v}`));
    }
  }

  // Etapas: marcar, guardar e desmarcar
  await page.goto(url + 'cap04/p04-04.html');
  const balao = page.locator('.balao').first();
  await balao.click();
  if ((await balao.getAttribute('aria-pressed')) !== 'true') falha(`@${w}: a etapa não foi marcada`);
  await page.reload();
  if ((await page.locator('.balao').first().getAttribute('aria-pressed')) !== 'true') falha(`@${w}: a marca da etapa não foi guardada`);
  await page.locator('[data-limpar]').click();
  if (await page.locator('.balao[aria-pressed="true"]').count()) falha(`@${w}: as etapas não foram desmarcadas`);

  // Ampliação de figura: abre, fecha por teclado e devolve o foco
  await page.goto(url + 'cap04/p04-04.html');
  const abre = page.locator('a.fig-open').first();
  await abre.focus();
  await page.keyboard.press('Enter');
  if (!(await page.locator('dialog.lightbox[open]').count())) falha(`@${w}: figura não ampliou`);
  else {
    const natural = await page.evaluate(() => { const i = document.querySelector('dialog img'); return i.naturalWidth; });
    if (!natural) falha('imagem ampliada sem conteúdo');
    await page.keyboard.press('Escape');
    const foco = await page.evaluate(() => document.activeElement.className);
    if (!/fig-open/.test(foco)) falha(`@${w}: foco não voltou ao acionador (${foco})`);
  }

  // Índice da página inicial: filtro por código e por assunto; Enter abre o roteiro ou a busca
  for (const [q, n] of [['P04.4', 1], ['p4-4', 1], ['p04', 5], ['P04.', 5], ['hachura', 3], ['zzzz', 0]]) {
    await page.goto(url + 'index.html');
    await page.fill('#codigo', q);
    const v = await page.locator('.ind li:visible').count();
    if (v !== n) falha(`@${w}: "${q}" mostrou ${v} roteiros, esperado ${n}`);
  }
  await page.goto(url + 'index.html');
  await page.fill('#codigo', 'P04.4');
  await page.keyboard.press('Enter');
  await page.waitForURL(/cap04\/p04-04\.html/);
  await page.goto(url + 'index.html');
  await page.fill('#codigo', 'camadas');
  await page.keyboard.press('Enter');
  await page.waitForURL(/busca\.html\?q=camadas/);
  await page.goto(url + 'busca.html?q=zzzz');
  if (!(await page.locator('.vazio').count())) falha('busca sem resultado não mostrou mensagem');

  // Teclado: primeiro Tab = link de pular; foco visível
  await page.goto(url + 'cap04/p04-01.html');
  await page.keyboard.press('Tab');
  const t1 = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { cls: e.className, outline: s.outlineStyle + ' ' + s.outlineWidth }; });
  if (t1.cls !== 'pular') falha(`primeiro Tab não foi o link de pular (${t1.cls})`);
  if (!/solid 3px/.test(t1.outline)) falha(`foco sem contorno visível (${t1.outline})`);
  await ctx.close();
}

// Impressão
{
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 800 } });
  const page = await ctx.newPage();
  for (const f of ['cap04/p04-01.html', 'cap04/ficha-p04.html']) {
    await page.goto(url + f);
    await page.emulateMedia({ media: 'print' });
    const r = await page.evaluate(() => ({ topo: getComputedStyle(document.querySelector('.topo')).display, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    if (r.topo !== 'none') falha(`${f}: menus aparecem na impressão`);
    if (r.sw > r.cw + 1) falha(`${f}: impressão com rolagem horizontal`);
    await page.pdf({ path: path.join(SAIDA, f.replace(/\//g, '_').replace('.html', '') + '_impressao.pdf'), format: 'A4' }).catch(() => {});
  }
  await ctx.close();
}
await browser.close();
fechar();
if (erros.length) { console.error(`\n${erros.length} falha(s).`); process.exit(1); }
console.log('\nVerificações em navegador: OK');
