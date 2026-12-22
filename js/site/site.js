/* TCRUN — porta de entrada: planos (de js/dados/planos.js), topo para quem já entrou e animações discretas. */
'use strict';

(() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seta = '<svg class="seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* planos: cada botão leva para a compra com o plano escolhido */
  $('#lista-planos').innerHTML = PLANOS.map(p => '<article class="s-plano' + (p.destaque ? ' destaque-plano' : '') + '">' +
    (p.destaque ? '<span class="selo-plano">Mais escolhido</span>' : '') +
    '<small>' + (p.periodo === 'mês' ? 'Mensal' : p.periodo === 'trimestre' ? 'Trimestral' : U.esc(p.periodo)) + '</small>' +
    '<h3>' + U.esc(p.nome) + '</h3><p class="s-preco">' + DINHEIRO(p.preco) + '<small> /' + U.esc(p.periodo) + '</small></p>' +
    '<ul>' + p.inclui.map(x => '<li>' + U.esc(x) + '</li>').join('') + '</ul>' +
    '<a class="btn ' + (p.destaque ? 'pri' : '') + ' largo" href="assinar.html?plano=' + encodeURIComponent(p.id) + '">Assinar ' + U.esc(p.nome) + ' ' + seta + '</a></article>').join('');

  /* quem já entrou vê "Abrir o app" no lugar de "Entrar" */
  DB.carregar();
  const u = CONTA.atual();
  if (u) {
    $('#acoes-topo').innerHTML = '<a class="btn pri" href="app.html">Abrir o app ' + seta + '</a>';
  }

  /* faixa que corre: duas metades iguais, cada uma mais larga que a tela, para o laço não deixar vazio em telas largas */
  const faixa = $('.s-faixa');
  if (faixa) {
    const trilho = $('div', faixa), frase = faixa.dataset.frase;
    const monta = () => {
      trilho.innerHTML = '<span>' + U.esc(frase) + '</span>';
      const largura = trilho.firstChild.getBoundingClientRect().width || 400;
      const vezes = Math.ceil(faixa.clientWidth / largura) + 1;
      const metade = '<span>' + U.esc(frase.repeat(vezes)) + '</span>';
      trilho.innerHTML = metade + metade;
      /* mesma velocidade em qualquer largura: cerca de 60 px por segundo */
      trilho.style.setProperty('--duracao', Math.round(largura * vezes / 60) + 's');
    };
    monta();
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(monta, 150); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(monta);
  }

  /* termos */
  const dlg = $('#termos');
  $('[data-termos]').addEventListener('click', () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });

  /* seções aparecem ao rolar */
  if (!calmo && 'IntersectionObserver' in window) {
    document.body.classList.add('anima');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(x => io.observe(x));
    setTimeout(() => $$('.rv').forEach(x => x.classList.add('vis')), 5000);
  }

  /* o ritmo do cartão conta até 6'10" uma vez */
  const b = $('[data-ritmo]');
  if (b && !calmo) {
    const fim = +b.dataset.ritmo, f = s => Math.floor(s / 60) + '\'' + String(Math.floor(s % 60)).padStart(2, '0') + '"', t0 = performance.now() + 300;
    const vai = t => { const p = Math.min(1, Math.max(0, (t - t0) / 800)), e = 1 - Math.pow(1 - p, 3); b.textContent = f(fim * e); if (p < 1) requestAnimationFrame(vai); };
    requestAnimationFrame(vai);
  }

  /* como funciona: o destaque amarelo avança do passo 1 ao 4 conforme a rolagem */
  const ol = $('.s-passos');
  if (ol) {
    const ps = $$('li', ol), marca = p => ps.forEach((x, i) => x.classList.toggle('on', p >= i / (ps.length - 1) - 0.001));
    if (calmo) marca(1);
    else {
      let pend = false;
      const calc = () => { pend = false; const r = ol.getBoundingClientRect(); marca(Math.min(1, Math.max(0, (innerHeight * 0.75 - r.top) / Math.max(1, r.height + innerHeight * 0.25)))); };
      const on = () => { if (!pend) { pend = true; requestAnimationFrame(calc); } };
      addEventListener('scroll', on, { passive: true }); addEventListener('resize', on, { passive: true }); calc();
    }
  }
})();
