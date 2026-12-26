// Comportamentos de apoio: menu no celular, ampliação de figuras e impressão da ficha.
// O conteúdo e a navegação funcionam sem este script.
(function () {
  'use strict';

  // ----- Menu no celular -----
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu-principal');
  if (btn && menu) {
    btn.addEventListener('click', function () {
      var aberto = menu.classList.toggle('aberto');
      btn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('aberto')) {
        menu.classList.remove('aberto');
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    });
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
