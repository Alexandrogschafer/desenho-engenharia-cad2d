// Utilitários compartilhados pelos scripts de construção.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
export const toPosix = (p) => p.split(path.sep).join('/');
export const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, ''));

export function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  }).sort();
}

export const esc = (s) => String(s)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function slugify(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'secao';
}

/** URL relativa entre dois caminhos da saída (posix, relativos à raiz de dist). */
export function relUrl(fromFile, toFile, hash = '') {
  let r = path.posix.relative(path.posix.dirname(fromFile), toFile);
  if (!r) r = path.posix.basename(toFile);
  return r + (hash ? '#' + hash : '');
}

export function formatSize(n) {
  const f = (v, d) => v.toFixed(d).replace('.', ',');
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) { const k = n / 1024; return `${f(k, k < 100 ? 1 : 0)} KB`; }
  return `${f(n / 1024 / 1024, 1)} MB`;
}

export function pngSize(buf) {
  if (buf.length > 24 && buf.toString('ascii', 1, 4) === 'PNG') return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  return null;
}
