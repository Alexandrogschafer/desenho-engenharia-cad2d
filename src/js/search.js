// Busca local no índice gerado na construção (js/search-index.js).
// O núcleo (normalizar, consultar, pontuar) não depende do DOM e é testado em build/check.mjs.
(function (global) {
  'use strict';

  function normalizar(s) {
    return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }
  // Radical simples: remove plural para casar "camadas" com "camada".
  function radical(w) {
    if (w.length > 4 && /es$/.test(w) && !/(ões|ães)$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function palavras(s) {
    return normalizar(s).split(/[^a-z0-9]+/).filter(Boolean);
  }
  // "P04.1", "p04-01", "P4 1" -> "p04.1"
  function codigo(q) {
    var m = normalizar(q).trim().match(/^p?\s*0?(\d{1,2})\s*[.\-_ ]\s*0?(\d{1,2})$/);
    return m ? 'p' + (m[1].length < 2 ? '0' + m[1] : m[1]) + '.' + m[2] : null;
  }
  function codigoCap(q) {
    var m = normalizar(q).trim().match(/^p0?(\d{1,2})$/);
    return m ? 'p' + (m[1].length < 2 ? '0' + m[1] : m[1]) : null;
  }

  function preparar(indice) {
    return indice.registros.map(function (r) {
      var ws = palavras(r.x).map(radical);
      return {
        r: r,
        corpo: ws,
        tit: palavras(r.t + ' ' + r.s + ' ' + r.k).map(radical),
        cod: normalizar(r.cod || ''),
      };
    });
  }

  function contem(lista, tok) {
    for (var i = 0; i < lista.length; i++) if (lista[i].indexOf(tok) === 0) return true;
    return false;
  }

  function buscar(prep, consulta) {
    var cod = codigo(consulta);
    var capc = codigoCap(consulta);
    var toks = palavras(consulta).map(radical);
    if (!toks.length) return [];
    var saida = [];
    prep.forEach(function (p) {
      var pontos = 0;
      if (cod && p.cod === cod) pontos += 1000 + (p.r.a ? 0 : 200);
      else if (capc && p.cod.indexOf(capc) === 0) pontos += 500 + (p.r.a ? 0 : 100);
      else {
        var ok = toks.every(function (t) { return contem(p.corpo, t) || contem(p.tit, t); });
        if (!ok) return;
        toks.forEach(function (t) {
          if (contem(p.tit, t)) pontos += 12;
          if (contem(p.corpo, t)) pontos += 3;
        });
        if (!p.r.a) pontos += 2;
      }
      if (pontos) saida.push({ p: p, pontos: pontos });
    });
    saida.sort(function (a, b) { return b.pontos - a.pontos; });
    return saida.map(function (s) { return s.p.r; });
  }

  function trecho(texto, toks) {
    var t = texto;
    var ws = t.split(/(\s+)/);
    var achou = -1;
    for (var i = 0; i < ws.length; i += 2) {
      var n = radical(normalizar(ws[i]).replace(/[^a-z0-9]/g, ''));
      if (toks.some(function (k) { return n.indexOf(k) === 0 && n; })) { achou = i; break; }
    }
    var ini = Math.max(0, (achou < 0 ? 0 : achou) - 14 * 2);
    var fim = Math.min(ws.length, ini + 50 * 2);
    return { palavras: ws.slice(ini, fim), antes: ini > 0, depois: fim < ws.length };
  }

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function destacar(parte, toks) {
    return parte.palavras.map(function (w, i) {
      if (i % 2) return w;
      var n = radical(normalizar(w).replace(/[^a-z0-9]/g, ''));
      var hit = n && toks.some(function (k) { return n.indexOf(k) === 0; });
      return hit ? '<mark>' + esc(w) + '</mark>' : esc(w);
    }).join('');
  }

  global.CadBusca = { normalizar: normalizar, radical: radical, codigo: codigo, preparar: preparar, buscar: buscar };

  // ----- Interface (somente no navegador) -----
  if (typeof document === 'undefined') return;
  var alvo = document.getElementById('resultados');
  if (!alvo || !global.CAD_INDEX) return;
  var prep = preparar(global.CAD_INDEX);
  var campo = document.getElementById('q-pagina');
  var params = new URLSearchParams(location.search);
  var q = (params.get('q') || '').trim();
  if (campo) campo.value = q;
  var topo = document.getElementById('q-topo');
  if (topo) topo.value = q;

  if (!q) { alvo.innerHTML = ''; return; }
  document.title = 'Busca: ' + q + ' — Desenho de engenharia em CAD 2D';
  var achados = buscar(prep, q);
  var toks = palavras(q).map(radical);
  if (!achados.length) {
    alvo.innerHTML = '<div class="vazio"><p><strong>Nenhum resultado para “' + esc(q) + '”.</strong></p>' +
      '<p>A busca cobre ' + esc(global.CAD_INDEX.escopo) + '. Tente o código de um procedimento (por exemplo, P04.1), uma palavra do assunto (por exemplo, camadas) ou use o menu Capítulos.</p></div>';
    return;
  }
  var max = 30;
  var html = '<p><strong>' + achados.length + (achados.length === 1 ? ' resultado' : ' resultados') + '</strong> para “' + esc(q) + '”.</p><ul class="res-lista">';
  achados.slice(0, max).forEach(function (r) {
    var href = r.u + (r.a ? '#' + r.a : '');
    var onde = [r.k, r.c].filter(Boolean).join(' · ');
    var parte = trecho(r.x, toks);
    html += '<li class="res"><h2><a href="' + esc(href) + '">' + esc(r.t) + (r.s && r.s !== r.t ? ' — ' + esc(r.s) : '') + '</a></h2>' +
      '<p class="res-ond">' + esc(onde) + '</p><p>' + (parte.antes ? '… ' : '') + destacar(parte, toks) + (parte.depois ? ' …' : '') + '</p></li>';
  });
  html += '</ul>' + (achados.length > max ? '<p>Mostrando os ' + max + ' primeiros. Refine a busca para ver os demais.</p>' : '');
  alvo.innerHTML = html;
})(typeof window !== 'undefined' ? window : globalThis);
