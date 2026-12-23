/* TCRUN — porta de entrada: planos (de js/dados/planos.js), topo para quem já entrou e animações discretas. */
'use strict';

(() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seta = '<svg class="seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* planos: preço por mês em destaque, total do período e o valor por dia; cada botão leva para a compra */
  const periodoNome = p => ({ 'mês': 'Mensal', trimestre: 'Trimestral', semestre: 'Semestral', ano: 'Anual' }[p.periodo] || p.periodo);
  const lista = $('#lista-planos');
  if (lista) lista.innerHTML = PLANOS.map(p => {
    const meses = p.meses || 1, mensal = p.preco / meses, [reais, cent] = mensal.toFixed(2).split('.');
    return '<article class="h-plano' + (p.destaque ? ' destaque-plano' : '') + '" data-plano="' + U.esc(p.id) + '">' +
      (p.destaque ? '<span class="h-selo">Mais escolhido</span>' : '') +
      '<span class="h-plano-periodo">' + U.esc(periodoNome(p)) + '</span><h3>' + U.esc(p.nome) + '</h3>' +
      '<p class="h-preco"><small>R$</small><b>' + Number(reais).toLocaleString('pt-BR') + '</b><span>,' + cent + '<br>/mês</span></p>' +
      '<p class="h-preco-sub">' + (meses > 1 ? DINHEIRO(p.preco) + ' no ' + U.esc(p.periodo) + ' · ' : '') + 'cerca de ' + DINHEIRO(p.preco / (meses * 30)) + ' por dia</p>' +
      '<ul>' + (p.inclui || []).map(x => '<li>' + U.esc(x) + '</li>').join('') + '</ul>' +
      '<a class="btn ' + (p.destaque ? 'escuro' : 'pri') + ' lg largo" href="assinar.html?plano=' + encodeURIComponent(p.id) + '">Quero o ' + U.esc(p.nome) + ' ' + seta + '</a></article>';
  }).join('');

  /* "onde você está hoje": destaca o plano indicado e rola até ele */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-perfil]');
    if (!b) return;
    const alvo = $('.h-plano[data-plano="' + CSS.escape(b.dataset.perfil) + '"]') || $('.h-plano.destaque-plano') || $('.h-plano');
    $$('.h-plano').forEach(x => x.classList.toggle('indicado', x === alvo));
    $('#planos').scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' });
  });

  /* onde a gente treina: um cartão por ponto, com os horários; abas presencial / online */
  const grade = $('#lista-locais');
  if (grade && typeof LOCAIS !== 'undefined') {
    $('#cidade-locais').textContent = LOCAIS.cidade.split(' —')[0];
    grade.innerHTML = LOCAIS.pontos.map((l, i) => '<article class="h-local" tabindex="0"><div class="h-local-capa c' + (i % 3) + '" aria-hidden="true"><span>' + U.esc(l.tipo) + '</span></div>' +
      '<div class="h-local-txt"><h3>' + U.esc(l.nome) + '</h3><p class="mudo">' + U.esc(l.bairro) + ' · ' + U.esc(LOCAIS.cidade) + '</p>' +
      '<ul>' + l.horarios.map(([dias, hora, o]) => '<li><b>' + U.esc(hora) + '</b><span>' + U.esc(dias) + '<small>' + U.esc(o) + '</small></span></li>').join('') + '</ul></div></article>').join('');
    $('#aviso-locais').hidden = !LOCAIS.EXEMPLO;
  }
  const abas = $$('.h-abas [role=tab]');
  const escolhe = aba => abas.forEach(a => { const on = a === aba; a.setAttribute('aria-selected', on); a.tabIndex = on ? 0 : -1; $('#' + a.getAttribute('aria-controls')).hidden = !on; });
  abas.forEach((a, i) => {
    a.addEventListener('click', () => escolhe(a));
    a.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = abas[(i + (e.key === 'ArrowRight' ? 1 : abas.length - 1)) % abas.length]; escolhe(n); n.focus(); } });
  });

  /* menu no celular */
  const mb = $('.h-menu-btn'), menu = $('#menu');
  if (mb) {
    const abre = on => { document.body.classList.toggle('menu-aberto', on); mb.setAttribute('aria-expanded', on); mb.setAttribute('aria-label', on ? 'Fechar menu' : 'Abrir menu'); };
    mb.addEventListener('click', () => abre(!document.body.classList.contains('menu-aberto')));
    menu.addEventListener('click', e => { if (e.target.closest('a')) abre(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') abre(false); });
  }
  const ano = $('#ano'); if (ano) ano.textContent = new Date().getFullYear();

  /* quem já entrou vê "Abrir o app" no lugar de "Entrar" */
  DB.carregar();
  const u = CONTA.atual();

  /* histórias: só os depoimentos que a administração aprovou no app */
  const depos = DB.todos('depoimentos').filter(d => d.status === 'aprovado').sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || '')).slice(0, 6);
  const secH = $('#historias');
  if (secH) {
    secH.hidden = !depos.length;
    $$('[data-so-com-historias]').forEach(x => { x.hidden = !depos.length; });
    $('#lista-depoimentos').innerHTML = depos.map(d => '<figure class="h-depo"><span class="h-aspas" aria-hidden="true">“</span><blockquote>' + U.esc(d.texto) + '</blockquote>' +
      '<figcaption><span class="avatar-h">' + U.esc(U.iniciais(d.nome)) + '</span><span><b>' + U.esc(d.nome) + '</b><small>' + U.esc([d.desde ? 'Aluno desde ' + d.desde : '', d.modalidade || ''].filter(Boolean).join(' · ')) + '</small></span></figcaption></figure>').join('');
  }
  if (u) {
    $$('#acoes-topo > a').forEach(x => x.remove());
    $('#acoes-topo').insertAdjacentHTML('beforeend', '<a class="btn pri" href="app.html">Abrir o app ' + seta + '</a>');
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
