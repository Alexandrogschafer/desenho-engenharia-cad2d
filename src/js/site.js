// Comportamentos de apoio: etapas feitas, índice da página inicial, ampliação de figuras e impressão da ficha.
// O conteúdo e a navegação funcionam sem este script.
(function () {
  'use strict';

  // ----- Etapas feitas (guardadas só neste navegador) -----
  var baloes = document.querySelectorAll('.balao');
  if (baloes.length) {
    var chave = 'etapas:' + location.pathname.split('/').slice(-2).join('/');
    var limpar = document.querySelector('.limpar');
    var feitas = [];
    try { feitas = JSON.parse(localStorage.getItem(chave)) || []; } catch (e) { feitas = []; }
    var pintar = function () {
      baloes.forEach(function (b) { b.setAttribute('aria-pressed', feitas.indexOf(b.dataset.etapa) >= 0 ? 'true' : 'false'); });
      if (limpar) limpar.hidden = !feitas.length;
      try { if (feitas.length) localStorage.setItem(chave, JSON.stringify(feitas)); else localStorage.removeItem(chave); } catch (e) { /* sem armazenamento, a marca vale só nesta visita */ }
    };
    baloes.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = feitas.indexOf(b.dataset.etapa);
        if (k >= 0) feitas.splice(k, 1); else feitas.push(b.dataset.etapa);
        pintar();
      });
    });
    if (limpar) limpar.addEventListener('click', function () { feitas = []; pintar(); baloes[0].focus(); });
    pintar();
  }

  // ----- Índice da página inicial: filtra pelo código ou pelo assunto -----
  var campo = document.getElementById('codigo');
  if (campo) {
    var indice = document.querySelector('.indice');
    var situacao = document.getElementById('situacao');
    var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    // "p4.4", "P04-4" e "04.4" valem como "p04.4"
    var comoCodigo = function (q) {
      var m = q.match(/^p?\s*0?(\d{1,2})\s*[.,\-_ ]\s*0?(\d?)$/);
      return m ? 'p' + ('0' + m[1]).slice(-2) + '.' + m[2] : null;
    };
    var visiveis = [], porCodigo = false;
    var filtrar = function () {
      var q = norm(campo.value.trim());
      var cod = comoCodigo(q);
      var termos = q.split(/\s+/).filter(Boolean);
      var tem = function (el) {
        var t = norm(el.dataset.busca);
        if (cod) return t.indexOf(cod) === 0;
        // compara o começo das palavras, sem as duas últimas letras: "camadas" acha "camada", "hachura" acha "hachure"
        return termos.every(function (w) { return (' ' + t).indexOf(' ' + w.slice(0, Math.max(4, w.length - 2))) >= 0; });
      };
      visiveis = [];
      porCodigo = !!cod;
      indice.classList.toggle('filtrado', !!q);
      indice.querySelectorAll('.ind').forEach(function (cap) {
        var itens = [].slice.call(cap.querySelectorAll('li'));
        var achados = q ? itens.filter(tem) : itens;
        var peloTitulo = q && !cod && !achados.length && tem(cap);
        if (peloTitulo) achados = itens;
        itens.forEach(function (li) { li.hidden = achados.indexOf(li) < 0; });
        cap.hidden = !!q && !achados.length;
        if (q) visiveis = visiveis.concat(achados);
      });
      if (!q) situacao.textContent = situacao.dataset.inicial;
      else if (!visiveis.length) situacao.textContent = cod ? 'Nada com esse código. Confira o número no livro.' : 'Nada nos títulos. Pressione Enter para buscar dentro dos textos.';
      else situacao.textContent = visiveis.length === 1 ? '1 resultado na lista abaixo' : visiveis.length + ' resultados na lista abaixo';
    };
    campo.addEventListener('input', filtrar);
    campo.form.addEventListener('submit', function (e) {
      if (!campo.value.trim()) { e.preventDefault(); return; }
      if (porCodigo && visiveis.length === 1) { e.preventDefault(); location.href = visiveis[0].querySelector('a').href; }
    });
    filtrar();
  }

  // ----- Figuras ampliáveis -----
  var abridores = document.querySelectorAll('a.fig-open');
  if (abridores.length && typeof HTMLDialogElement !== 'undefined') {
    var dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.setAttribute('aria-label', 'Figura ampliada');
    dlg.innerHTML =
      '<div class="lb-barra">' +
      '<button type="button" class="btn btn-sec" data-lb="zoom" aria-pressed="false">Tamanho real</button>' +
      '<button type="button" class="btn" data-lb="fechar">Fechar</button>' +
      '</div><div class="lb-corpo"><img alt=""><p class="lb-leg"></p></div>';
    document.body.appendChild(dlg);
    var corpo = dlg.querySelector('.lb-corpo');
    var img = dlg.querySelector('img');
    var leg = dlg.querySelector('.lb-leg');
    var zoom = dlg.querySelector('[data-lb="zoom"]');
    var ultimo = null;

    abridores.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        ultimo = a;
        var origem = a.querySelector('img');
        img.src = a.getAttribute('href');
        img.alt = origem ? origem.alt : '';
        var fig = a.closest('figure');
        var cap = fig && fig.querySelector('figcaption');
        leg.textContent = cap ? cap.textContent : '';
        leg.hidden = !cap;
        corpo.classList.remove('real');
        zoom.setAttribute('aria-pressed', 'false');
        zoom.textContent = 'Tamanho real';
        dlg.showModal();
      });
    });
    dlg.addEventListener('click', function (e) {
      var acao = e.target.getAttribute && e.target.getAttribute('data-lb');
      if (acao === 'fechar' || e.target === dlg) dlg.close();
      if (acao === 'zoom') {
        var real = corpo.classList.toggle('real');
        zoom.setAttribute('aria-pressed', real ? 'true' : 'false');
        zoom.textContent = real ? 'Ajustar à janela' : 'Tamanho real';
      }
    });
    dlg.addEventListener('close', function () { if (ultimo) ultimo.focus(); });
  }

  // ----- Imprimir ficha -----
  document.querySelectorAll('[data-imprimir]').forEach(function (b) {
    b.addEventListener('click', function () { window.print(); });
  });
})();
