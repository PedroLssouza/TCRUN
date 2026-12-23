/* TCRUN — histórico e evolução: km por semana (planejado x realizado), peso ao longo do tempo e provas.
   Aparece na ficha do aluno (treinador) e em "Minha evolução" (aluno).
   Gráficos em SVG: o planejado em cinza (referência), o realizado no amarelo da marca; passar o mouse
   ou focar uma barra/ponto mostra os números; "Ver tabela" mostra tudo sem depender do gráfico. */
'use strict';

const EVOL = {
  /* cores dos gráficos em cada tema (o claro usa dourado-escuro no lugar do amarelo, que some no branco) */
  CORES: {
    escuro: { plan: '#3d3d3a', feito: '#fdfd00', linha: '#fdfd00', grade: '#2a2a2a', texto: '#a3a3a3', fundo: '#151515', receita: '#fdfd00', despesa: '#5b8def' },
    claro: { plan: '#d6d2c8', feito: '#8a7a00', linha: '#8a7a00', grade: '#e3ded5', texto: '#5e5d57', fundo: '#ffffff', receita: '#8a7a00', despesa: '#2f5bd3' }
  },
  get COR() { return EVOL.CORES[document.documentElement.dataset.tema === 'claro' ? 'claro' : 'escuro']; },

  /* últimas n semanas com data que já começaram */
  semanas(alunoId, n = 12) {
    const h = U.hoje();
    return SEMANA.semanasDo(alunoId).filter(w => w.inicio && w.inicio <= h).slice(-n).map(w => {
      const r = REG.semana(w);
      return { inicio: w.inicio, nome: w.nome, kmPlan: TRE.semana(w).km, kmFeito: r.kmFeito, adesao: r.adesao, atual: TRE.ehAtual(w.inicio) };
    });
  },

  /* pesos em ordem de data; sem histórico, usa o peso do cadastro */
  pesos(a) {
    const l = (a.pesos || []).slice().sort((x, y) => x.data.localeCompare(y.data));
    if (!l.length && a.peso) l.push({ data: (a.criadoEm || new Date().toISOString()).slice(0, 10), kg: +a.peso });
    return l;
  },

  /* novo peso: guarda no histórico (um por dia) e atualiza o peso do cadastro */
  registraPeso(a, kg, data = U.hoje()) {
    const pesos = (a.pesos || []).filter(p => p.data !== data).concat([{ data, kg }]).sort((x, y) => x.data.localeCompare(y.data));
    return DB.salva('alunos', { ...a, pesos, peso: pesos[pesos.length - 1].kg });
  },

  dm(iso) { const d = TRE.data(iso); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); },
  teto(v) { if (v <= 10) return 10; const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; },
  /* barra com o topo arredondado, presa à linha de base */
  barra(x, y, w, h, cor) { if (h <= 0) return ''; const r = Math.min(4, h, w / 2); return '<path d="M' + x + ',' + (y + h) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h) + 'Z" fill="' + cor + '"/>'; },

  /* ---------- km por semana ---------- */
  graficoKm(ss) {
    if (!ss.length) return '<p class="mudo">Ainda não há semanas com data para mostrar.</p>';
    const L = 40, R = 8, T = 14, B = 30, W = 720, H = 230, pw = W - L - R, ph = H - T - B, max = EVOL.teto(Math.max(...ss.map(s => Math.max(s.kmPlan, s.kmFeito)), 1));
    const y = v => T + ph - v / max * ph, gw = pw / ss.length, bw = Math.max(4, Math.min(22, (gw - 10) / 2)), C = EVOL.COR;
    let g = '';
    for (const v of [0, max / 2, max]) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + C.grade + '" stroke-width="1"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" fill="' + C.texto + '" font-size="11">' + U.nf(v) + '</text>';
    const passo = ss.length > 8 ? 2 : 1;
    const barras = ss.map((s, i) => {
      const cx = L + gw * i + gw / 2;
      return EVOL.barra(cx - bw - 1, y(s.kmPlan), bw, T + ph - y(s.kmPlan), C.plan) + EVOL.barra(cx + 1, y(s.kmFeito), bw, T + ph - y(s.kmFeito), C.feito) +
        ((ss.length - 1 - i) % passo === 0 ? '<text x="' + cx + '" y="' + (H - 10) + '" text-anchor="middle" fill="' + C.texto + '" font-size="11"' + (s.atual ? ' font-weight="700"' : '') + '>' + (s.atual ? 'esta' : EVOL.dm(s.inicio)) + '</text>' : '') +
        '<rect class="alvo" x="' + (L + gw * i) + '" y="' + T + '" width="' + gw + '" height="' + ph + '" fill="transparent" tabindex="0" data-dica="' + U.esc(JSON.stringify(['Semana de ' + EVOL.dm(s.inicio) + (s.atual ? ' (atual)' : ''), [['Realizado', U.nf(s.kmFeito, 1) + ' km', 'feito'], ['Planejado', U.nf(s.kmPlan, 1) + ' km', 'plan'], ['Adesão', s.adesao == null ? '–' : s.adesao + '%', '']]])) + '" aria-label="Semana de ' + EVOL.dm(s.inicio) + ': ' + U.nf(s.kmFeito, 1) + ' de ' + U.nf(s.kmPlan, 1) + ' km"/>';
    }).join('');
    return '<div class="grafico"><div class="legenda-g"><span><i style="background:' + C.feito + '"></i>Realizado</span><span><i style="background:' + C.plan + '"></i>Planejado</span><small>km por semana</small></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Km por semana, planejado e realizado, nas últimas ' + ss.length + ' semanas" font-family="inherit">' + g + barras + '</svg><div class="dica" hidden></div></div>' +
      '<details class="tabela-g"><summary>Ver tabela</summary><div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Semana</th><th class="num">Planejado</th><th class="num">Realizado</th><th class="num">Adesão</th></tr></thead><tbody>' +
      ss.slice().reverse().map(s => '<tr><td>' + EVOL.dm(s.inicio) + (s.atual ? ' (atual)' : '') + '</td><td class="num">' + U.nf(s.kmPlan, 1) + ' km</td><td class="num">' + U.nf(s.kmFeito, 1) + ' km</td><td class="num">' + (s.adesao == null ? '–' : s.adesao + '%') + '</td></tr>').join('') + '</tbody></table></div></details>';
  },

  /* ---------- peso ---------- */
  graficoPeso(ps) {
    if (!ps.length) return '<p class="mudo">Sem peso registrado.</p>';
    if (ps.length === 1) return '<p class="numero-unico"><b>' + U.nf(ps[0].kg, 1) + ' kg</b><span>em ' + EVOL.dm(ps[0].data) + '. Registre o peso de novo para ver a evolução.</span></p>';
    const L = 40, R = 60, T = 14, B = 30, W = 720, H = 200, pw = W - L - R, ph = H - T - B, C = EVOL.COR;
    const kgs = ps.map(p => +p.kg), lo = Math.floor(Math.min(...kgs) - 1), hi = Math.ceil(Math.max(...kgs) + 1);
    const t0 = TRE.data(ps[0].data).getTime(), t1 = TRE.data(ps[ps.length - 1].data).getTime();
    const x = d => L + (t1 === t0 ? pw / 2 : (TRE.data(d).getTime() - t0) / (t1 - t0) * pw), y = v => T + ph - (v - lo) / (hi - lo) * ph;
    let g = '';
    for (const v of [lo, (lo + hi) / 2, hi]) g += '<line x1="' + L + '" x2="' + (L + pw) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + C.grade + '"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" fill="' + C.texto + '" font-size="11">' + U.nf(v, v % 1 ? 1 : 0) + '</text>';
    const pts = ps.map(p => [x(p.data), y(+p.kg)]);
    const ult = ps[ps.length - 1], dif = +ult.kg - +ps[0].kg;
    const alvos = ps.map((p, i) => { const a = i ? (pts[i - 1][0] + pts[i][0]) / 2 : L, b = i < ps.length - 1 ? (pts[i][0] + pts[i + 1][0]) / 2 : L + pw;
      return '<rect class="alvo" x="' + a + '" y="' + T + '" width="' + Math.max(1, b - a) + '" height="' + ph + '" fill="transparent" tabindex="0" data-x="' + pts[i][0] + '" data-dica="' + U.esc(JSON.stringify([TRE.data(p.data).toLocaleDateString('pt-BR'), [['Peso', U.nf(p.kg, 1) + ' kg', 'feito']]])) + '" aria-label="' + U.esc(TRE.data(p.data).toLocaleDateString('pt-BR') + ': ' + U.nf(p.kg, 1) + ' kg') + '"/>'; }).join('');
    return '<div class="grafico"><div class="legenda-g"><small>peso (kg) · ' + (dif ? (dif > 0 ? '+' : '') + U.nf(dif, 1) + ' kg desde ' + EVOL.dm(ps[0].data) : 'estável') + '</small></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Peso ao longo do tempo, de ' + U.nf(ps[0].kg, 1) + ' a ' + U.nf(ult.kg, 1) + ' kg" font-family="inherit">' + g +
      '<text x="' + L + '" y="' + (H - 10) + '" fill="' + C.texto + '" font-size="11">' + EVOL.dm(ps[0].data) + '</text><text x="' + (L + pw) + '" y="' + (H - 10) + '" text-anchor="end" fill="' + C.texto + '" font-size="11">' + EVOL.dm(ult.data) + '</text>' +
      '<line class="mira" x1="0" x2="0" y1="' + T + '" y2="' + (T + ph) + '" stroke="#6b6b66" stroke-width="1" visibility="hidden"/>' +
      '<polyline points="' + pts.map(p => p.join(',')).join(' ') + '" fill="none" stroke="' + C.linha + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      pts.map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + C.linha + '" stroke="' + C.fundo + '" stroke-width="2"/>').join('') +
      '<text x="' + (pts[pts.length - 1][0] + 10) + '" y="' + (pts[pts.length - 1][1] + 4) + '" fill="#f5f5f2" font-size="12" font-weight="600">' + U.nf(ult.kg, 1) + ' kg</text>' + alvos + '</svg><div class="dica" hidden></div></div>' +
      '<details class="tabela-g"><summary>Ver tabela</summary><div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Data</th><th class="num">Peso</th></tr></thead><tbody>' +
      ps.slice().reverse().map(p => '<tr><td>' + TRE.data(p.data).toLocaleDateString('pt-BR') + '</td><td class="num">' + U.nf(p.kg, 1) + ' kg</td></tr>').join('') + '</tbody></table></div></details>';
  },

  /* dica (tooltip) dos gráficos: valor primeiro, rótulo depois; montada com textContent */
  ligar(el) {
    const mostra = alvo => {
      const box = alvo.closest('.grafico'), dica = $('.dica', box), [tit, linhas] = JSON.parse(alvo.dataset.dica);
      dica.textContent = '';
      const t = document.createElement('b'); t.textContent = tit; dica.append(t);
      for (const [rot, val, cor] of linhas) {
        const l = document.createElement('span'), k = document.createElement('i'), v = document.createElement('strong'), r = document.createElement('small');
        if (cor) k.style.background = EVOL.COR[cor]; else k.className = 'sem-cor';
        v.textContent = val; r.textContent = rot; l.append(k, v, r); dica.append(l);
      }
      dica.hidden = false;
      const bx = box.getBoundingClientRect(), ax = alvo.getBoundingClientRect();
      let left = ax.left - bx.left + ax.width / 2 - dica.offsetWidth / 2;
      left = Math.max(0, Math.min(bx.width - dica.offsetWidth, left));
      dica.style.left = left + 'px'; dica.style.top = Math.max(0, ax.top - bx.top - 6) + 'px';
      $$('.alvo', box).forEach(a => a.classList.toggle('on', a === alvo));
      const mira = $('.mira', box);
      if (mira && alvo.dataset.x) { mira.setAttribute('x1', alvo.dataset.x); mira.setAttribute('x2', alvo.dataset.x); mira.setAttribute('visibility', 'visible'); }
    };
    const some = box => { const d = $('.dica', box); if (d) d.hidden = true; const m = $('.mira', box); if (m) m.setAttribute('visibility', 'hidden'); $$('.alvo', box).forEach(a => a.classList.remove('on')); };
    $$('.grafico', el).forEach(box => {
      box.addEventListener('pointerover', e => { const a = e.target.closest('.alvo'); if (a) mostra(a); });
      box.addEventListener('pointerleave', () => some(box));
      box.addEventListener('focusin', e => { const a = e.target.closest('.alvo'); if (a) mostra(a); });
      box.addEventListener('focusout', () => some(box));
    });
  },

  /* ---------- painel completo (ficha do aluno e Minha evolução) ---------- */
  html(a, o = {}) {
    const ss = EVOL.semanas(a.id, 12), ult4 = ss.slice(-4), ps = EVOL.pesos(a);
    const km4 = U.soma(ult4, s => s.kmFeito), ad = ult4.filter(s => s.adesao != null), adMedia = ad.length ? Math.round(U.soma(ad, s => s.adesao) / ad.length) : null;
    const prox = PROVA.proximas(a.id), feitas = PROVA.feitas(a.id), alvo = PROVA.alvo(a.id), semRes = PROVA.doAluno(a.id).filter(p => p.data < U.hoje() && p.status !== 'concluida');
    const botaoProva = o.aluno ? '' : '<button type="button" class="btn sm pri" data-prova="marcar" data-aluno="' + U.esc(a.id) + '">+ Marcar prova</button>';
    return '<div class="kpis"><div class="kpi"><b>' + U.nf(km4, 1) + '</b><span>km nas últimas 4 semanas</span></div><div class="kpi"><b>' + U.nf(ult4.length ? km4 / ult4.length : 0, 1) + '</b><span>km por semana (média)</span></div>' +
      '<div class="kpi"><b>' + (adMedia == null ? '–' : adMedia + '%') + '</b><span>adesão (4 semanas)</span></div><div class="kpi"><b>' + (alvo ? PROVA.dias(alvo.data) : '–') + '</b><span>' + (alvo ? 'dias até ' + U.esc(alvo.nome) : 'sem prova marcada') + '</span></div></div>' +
      '<div class="grade-2"><section class="painel"><h2>Km por <em>semana</em></h2>' + EVOL.graficoKm(ss) + '</section>' +
      '<section class="painel"><div class="painel-topo"><h2>Peso</h2><button type="button" class="btn sm" data-evol="peso">Registrar peso</button></div>' + EVOL.graficoPeso(ps) + '</section></div>' +
      '<section class="painel"><div class="painel-topo"><h2>Provas</h2>' + botaoProva + '</div>' +
      (semRes.length ? '<h3 class="mes">Aguardando resultado</h3><ul class="provas">' + semRes.map(p => PROVA.htmlLinha(p, { editar: !o.aluno })).join('') + '</ul>' : '') +
      (prox.length ? '<h3 class="mes">Próximas</h3><ul class="provas">' + prox.map(p => PROVA.htmlLinha(p, { editar: !o.aluno, aviso: !o.aluno })).join('') + '</ul>' : '<p class="mudo">' + (o.aluno ? 'Nenhuma prova marcada ainda. Seu treinador marca a prova alvo com você.' : 'Nenhuma prova marcada.') + '</p>') +
      (feitas.length ? '<h3 class="mes">Já corridas</h3><ul class="provas">' + feitas.map(p => PROVA.htmlLinha(p, { editar: !o.aluno })).join('') + '</ul>' : '') + '</section>';
  },

  /* liga gráficos, botão de peso e botões de prova */
  eventos(el, a) {
    EVOL.ligar(el);
    PROVA.eventos(el);
    el.addEventListener('click', e => {
      if (!e.target.closest('[data-evol="peso"]')) return;
      const atual = DB.pega('alunos', a.id), defs = [{ k: 'kg', t: 'Peso (kg)', tipo: 'number', passo: '0.1', min: 0, req: true }, { k: 'data', t: 'Data', tipo: 'date' }];
      UI.janela('Registrar peso', UI.form(defs, { kg: atual.peso, data: U.hoje() }), {
        botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
        acoes: { ok: j => { const o = UI.lerForm(j.el, defs); if (!(o.kg > 20 && o.kg < 300)) return UI.aviso('Peso em kg, ex.: 68,5.', 'erro'); if (o.data && o.data > U.hoje()) return UI.aviso('A data não pode ser no futuro.', 'erro'); EVOL.registraPeso(atual, o.kg, o.data || U.hoje()); j.fechar(); UI.aviso('Peso registrado.'); Rotas.atualiza(); } }
      });
    });
  },

  /* tela do aluno */
  minha(el) {
    const a = MEU.aluno();
    const topo = UI.cabecalho('Minha', 'evolução', 'Seus km por semana, seu peso e suas provas.');
    if (!a) { el.innerHTML = topo + UI.vazio('Cadastro não encontrado', 'Fale com a TCRUN.'); return; }
    el.innerHTML = topo + EVOL.html(a, { aluno: true });
    EVOL.eventos(el, a);
  }
};

/* a rota "Minha evolução" é registrada em meu-treino.js, para ficar no menu entre o treino e a conta */
