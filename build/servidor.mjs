// Servidor estático mínimo, com prefixo opcional (simula https://conta.github.io/<repositorio>/).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.pdf': 'application/pdf',
  '.dxf': 'application/octet-stream', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

export function servir(raiz, { base = '/', porta = 4173 } = {}) {
  if (!base.startsWith('/')) base = '/' + base;
  if (!base.endsWith('/')) base += '/';
  const srv = http.createServer((req, res) => {
    let url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!url.startsWith(base)) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('Fora do prefixo ' + base); }
    let rel = url.slice(base.length);
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    const arq = path.resolve(raiz, rel);
    if (!arq.startsWith(path.resolve(raiz) + path.sep) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('Não encontrado');
    }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(arq).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(arq).pipe(res);
  });
  return new Promise((ok, erro) => { srv.on('error', erro); srv.listen(porta, '127.0.0.1', () => ok({ srv, url: `http://127.0.0.1:${srv.address().port}${base}`, fechar: () => srv.close() })); });
}
