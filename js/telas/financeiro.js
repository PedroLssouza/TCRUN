/* TCRUN — financeiro (só administração): mensalidades, assinaturas, despesas, pagamento da equipe,
   planos e preços, e a visão geral do mês com receita, despesas, resultado e inadimplência.
   Treinadores e alunos não abrem esta tela; o aluno vê só a própria assinatura em Minha conta.
   Coleções: cobrancas (o que os alunos pagam), despesas (o que a assessoria paga) e precos (planos do site). */
'use strict';

const FIN = {
  FORMAS: ['Pix', 'Cartão de crédito', 'Boleto', 'Dinheiro', 'Transferência'],
  CATEGORIAS: ['Equipe (treinadores)', 'Aluguel e espaço', 'Equipamentos e material', 'Eventos e inscrições', 'Marketing', 'Impostos', 'Taxas de pagamento', 'Software e assinaturas', 'Transporte', 'Outros'],
  STATUS_ASSIN: ['Ativa', 'Pausada', 'Cancelada'],
  REMUN: [['nenhum', 'Não calcular'], ['porAluno', 'Valor por aluno ativo'], ['percentual', '% do que os alunos dele pagaram no mês'], ['fixo', 'Valor fixo por mês']],
  ABAS: [['geral', 'Visão geral'], ['mensalidades', 'Mensalidades'], ['assinaturas', 'Assinaturas'], ['despesas', 'Despesas'], ['equipe', 'Pagamento da equipe'], ['planos', 'Planos e preços']],
  COR: { receita: '#fdfd00', despesa: '#5b8def' },
  st: { mes: null, filtro: 'todas' },

  /* ---------- meses (AAAA-MM) ---------- */
  mesAtual() { return U.hoje().slice(0, 7); },
  mesSoma(ym, n) { const [a, m] = ym.split('-').map(Number), d = new Date(a, m - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); },
  mesesEntre(a, b) { const [a1, m1] = a.split('-').map(Number), [a2, m2] = b.split('-').map(Number); return (a2 - a1) * 12 + (m2 - m1); },
  mesNome(ym) { const [a, m] = ym.split('-').map(Number); return new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); },
  mesCurto(ym) { const [a, m] = ym.split('-').map(Number); return new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') + '/' + String(a).slice(2); },
  dataBr(iso) { return iso ? TRE.data(iso.slice(0, 10)).toLocaleDateString('pt-BR') : '–'; },

  /* ---------- assinaturas ---------- */
  meses(as) {
    if (!as) return 1;
    if (+as.meses) return +as.meses;
    const p = PLANO_DE(as.planoId);
    if (p && p.meses) return p.meses;
    return { trimestre: 3, semestre: 6, ano: 12 }[as.periodo] || 1;
  },
  valor(as) { return as ? Math.max(0, (+as.preco || 0) - (+as.desconto || 0)) : 0; },
  mensal(as) { return FIN.valor(as) / FIN.meses(as); },
  ativos() { return DB.todos('alunos').filter(a => a.assinatura && a.assinatura.status === 'Ativa'); },
  mrr() { return U.soma(FIN.ativos(), a => FIN.mensal(a.assinatura)); },
  vencDia(as) { return Math.min(28, +as.vencDia || +String(as.desde || U.hoje()).slice(8, 10) || 10); },

  /* ---------- cobranças ---------- */
  cobrancas() { return DB.todos('cobrancas'); },
  atrasada(c) { return c.status === 'aberta' && c.vencimento < U.hoje(); },
  estado(c) { return c.status === 'paga' ? 'paga' : c.status === 'cancelada' ? 'cancelada' : FIN.atrasada(c) ? 'atrasada' : 'aberta'; },
  selo(c) { const e = FIN.estado(c); return '<span class="fin-selo fin-' + e + '">' + { paga: 'Paga', cancelada: 'Cancelada', atrasada: 'Em atraso', aberta: 'Em aberto' }[e] + '</span>'; },
  atrasadas() { return FIN.cobrancas().filter(FIN.atrasada).sort((a, b) => a.vencimento.localeCompare(b.vencimento)); },
  aluno(id) { return DB.pega('alunos', id) || { nome: 'Aluno removido' }; },

  /* cria as mensalidades do mês para as assinaturas ativas (não repete: uma por aluno e competência) */
  gerar(ym) {
    let n = 0;
    for (const a of FIN.ativos()) {
      const as = a.assinatura, inicio = String(as.desde || U.hoje()).slice(0, 7), m = FIN.meses(as);
      if (ym < inicio || FIN.mesesEntre(inicio, ym) % m) continue;
      if (FIN.cobrancas().some(c => c.alunoId === a.id && c.tipo === 'mensalidade' && c.competencia === ym)) continue;
      const id = U.id();
      DB.dados.cobrancas[id] = { id, criadoEm: new Date().toISOString(), alunoId: a.id, tipo: 'mensalidade', competencia: ym, descricao: as.nome + (m > 1 ? ' (' + as.periodo + ')' : ''), valor: FIN.valor(as),
        vencimento: ym + '-' + String(FIN.vencDia(as)).padStart(2, '0'), status: 'aberta', exemplo: a.exemplo || undefined };
      n++;
    }
    if (n) DB.gravar();
    return n;
  },

  /* primeira vez: quem comprou pelo site antes do financeiro existir já pagou a primeira mensalidade */
  preparar() {
    let mudou = false;
    for (const a of DB.todos('alunos')) {
      const as = a.assinatura;
      if (!as || !as.simulado || FIN.cobrancas().some(c => c.alunoId === a.id)) continue;
      const d = String(as.desde).slice(0, 10), id = U.id();
      DB.dados.cobrancas[id] = { id, criadoEm: new Date().toISOString(), alunoId: a.id, tipo: 'mensalidade', competencia: d.slice(0, 7), descricao: as.nome, valor: FIN.valor(as), vencimento: d, status: 'paga', pagoEm: d, forma: as.forma, simulado: true };
      mudou = true;
    }
    if (mudou) DB.gravar();
    FIN.gerar(FIN.mesAtual());
  },

  /* ---------- despesas ---------- */
  despesas() { return DB.todos('despesas'); },
  doMes(ym) { return FIN.despesas().filter(d => (d.data || '').slice(0, 7) === ym).sort((a, b) => (a.data || '').localeCompare(b.data || '')); },

  /* ---------- pagamento da equipe ---------- */
  alunosDe(t) { return FIN.ativos().filter(a => a.treinadorId === t.id); },
  recebidoDe(t, ym) { const ids = new Set(DB.todos('alunos').filter(a => a.treinadorId === t.id).map(a => a.id)); return U.soma(FIN.cobrancas().filter(c => c.status === 'paga' && ids.has(c.alunoId) && (c.pagoEm || '').slice(0, 7) === ym), c => c.valor); },
  repasse(t, ym) {
    const r = t.remun || { tipo: 'nenhum' };
    if (r.tipo === 'porAluno') return FIN.alunosDe(t).length * (+r.valor || 0);
    if (r.tipo === 'percentual') return FIN.recebidoDe(t, ym) * (+r.valor || 0) / 100;
    if (r.tipo === 'fixo') return +r.valor || 0;
    return null;
  },
  regra(t) {
    const r = t.remun || { tipo: 'nenhum' };
    return r.tipo === 'porAluno' ? DINHEIRO(r.valor) + ' por aluno ativo' : r.tipo === 'percentual' ? U.nf(r.valor, 1) + '% do recebido' : r.tipo === 'fixo' ? DINHEIRO(r.valor) + ' fixo' : 'sem regra';
  },

  /* ---------- números do mês ---------- */
  resumo(ym) {
    const cs = FIN.cobrancas(), hoje = U.hoje(), pagoNo = c => (c.pagoEm || '').slice(0, 7) === ym;
    const recebido = U.soma(cs.filter(c => c.status === 'paga' && pagoNo(c)), c => c.valor);
    const aReceber = U.soma(cs.filter(c => c.status === 'aberta' && c.competencia === ym && c.vencimento >= hoje), c => c.valor);
    const atr = FIN.atrasadas(), atraso = U.soma(atr, c => c.valor);
    const ds = FIN.despesas();
    const pagas = U.soma(ds.filter(d => d.status === 'paga' && (d.pagoEm || d.data || '').slice(0, 7) === ym), d => d.valor);
    const abertas = U.soma(ds.filter(d => d.status !== 'paga' && (d.data || '').slice(0, 7) === ym), d => d.valor);
    const ativos = FIN.ativos(), mrr = FIN.mrr();
    const devedores = new Set(atr.map(c => c.alunoId));
    const cancel = DB.todos('alunos').filter(a => a.assinatura && a.assinatura.status === 'Cancelada' && (a.assinatura.canceladaEm || '').slice(0, 7) === ym).length;
    return { recebido, aReceber, atraso, nAtraso: atr.length, pagas, abertas, resultado: recebido - pagas, mrr, ativos: ativos.length, ticket: ativos.length ? mrr / ativos.length : 0,
      inadimplencia: ativos.length ? Math.round(ativos.filter(a => devedores.has(a.id)).length / ativos.length * 100) : 0, cancel };
  },

  /* ---------- tela ---------- */
  desenha(el, aba) {
    aba = FIN.ABAS.some(x => x[0] === aba) ? aba : 'geral';
    FIN.st.mes = FIN.st.mes || FIN.mesAtual();
    FIN.preparar();
    const ym = FIN.st.mes, comMes = !['assinaturas', 'planos'].includes(aba);
    el.innerHTML = UI.cabecalho('Financeiro', '', 'Mensalidades, despesas e resultado da assessoria. Só a administração vê esta área.',
      comMes ? '<div class="fin-mes"><button type="button" class="btn-icone" data-f="mes-ant" aria-label="Mês anterior">‹</button><b>' + U.esc(FIN.mesNome(ym).replace(/^./, c => c.toUpperCase())) + '</b><button type="button" class="btn-icone" data-f="mes-prox" aria-label="Próximo mês">›</button></div>' +
        '<button type="button" class="btn" data-f="csv">Exportar CSV</button>' : '') +
      '<div class="abas fin-abas" role="tablist">' + FIN.ABAS.map(([id, t]) => '<a role="tab" class="aba' + (id === aba ? ' ativa' : '') + '" aria-selected="' + (id === aba) + '" href="#financeiro/' + id + '">' + t + '</a>').join('') + '</div>' +
      '<div data-fin></div>';
    const box = $('[data-fin]', el);
    FIN['aba_' + aba](box, ym);
    if (aba === 'geral') { Object.assign(EVOL.COR, FIN.COR); EVOL.ligar(box); }
    FIN.eventos(el, aba);
  },

  aba_geral(box, ym) {
    const r = FIN.resumo(ym), kpi = (v, t, cls) => '<div class="kpi"><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b><span>' + t + '</span></div>';
    const atr = FIN.atrasadas(), hoje = U.hoje(), em7 = TRE.somaDias(hoje, 7);
    const vencem = FIN.cobrancas().filter(c => c.status === 'aberta' && c.vencimento >= hoje && c.vencimento <= em7).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
    box.innerHTML =
      '<div class="kpis">' + kpi(DINHEIRO(r.recebido), 'recebido em ' + FIN.mesCurto(ym)) + kpi(DINHEIRO(r.pagas), 'despesas pagas') +
        kpi(DINHEIRO(r.resultado), 'resultado do mês', r.resultado < 0 ? 'alerta' : '') + kpi(DINHEIRO(r.aReceber), 'a receber no mês') + '</div>' +
      '<div class="kpis">' + kpi(DINHEIRO(r.atraso) + (r.nAtraso ? '<small> · ' + r.nAtraso + '</small>' : ''), 'em atraso (todos os meses)', r.nAtraso ? 'alerta' : '') +
        kpi(DINHEIRO(r.mrr), 'receita recorrente por mês') + kpi(r.ativos + '<small> · ' + DINHEIRO(r.ticket) + '</small>', 'assinaturas ativas · ticket médio') +
        kpi(r.inadimplencia + '%' + (r.cancel ? '<small> · ' + r.cancel + ' cancel.</small>' : ''), 'inadimplência' + (r.cancel ? ' · cancelamentos' : ''), r.inadimplencia >= 10 ? 'alerta' : '') + '</div>' +
      '<div class="grade-2">' +
        '<section class="painel"><h2>Receitas e <em>despesas</em></h2>' + FIN.graficoMeses(ym) + '</section>' +
        '<section class="painel"><h2>Despesas por <em>categoria</em></h2>' + FIN.graficoCategorias(ym) + '</section>' +
      '</div>' +
      '<div class="grade-2">' +
        '<section class="painel"><div class="painel-topo"><h2>Em <em>atraso</em></h2>' + (atr.length ? '<a class="btn sm" href="#financeiro/mensalidades" data-f="filtro-atraso">Ver todas</a>' : '') + '</div>' +
          (atr.length ? '<ul class="pessoas">' + atr.slice(0, 8).map(c => FIN.htmlPessoa(c, true)).join('') + '</ul>' : '<p class="mudo">Nenhuma mensalidade em atraso.</p>') + '</section>' +
        '<section class="painel"><h2>Vencem nos próximos <em>7 dias</em></h2>' +
          (vencem.length ? '<ul class="pessoas">' + vencem.slice(0, 8).map(c => FIN.htmlPessoa(c, false)).join('') + '</ul>' : '<p class="mudo">Nada vence nos próximos 7 dias.</p>') + '</section>' +
      '</div>';
  },

  htmlPessoa(c, atrasada) {
    const a = FIN.aluno(c.alunoId), dias = Math.round((TRE.data(U.hoje()) - TRE.data(c.vencimento)) / 864e5);
    return '<li data-cob="' + U.esc(c.id) + '"><span class="avatar">' + U.esc(U.iniciais(a.nome)) + '</span><div><a href="#aluno/' + encodeURIComponent(c.alunoId) + '">' + U.esc(a.nome) + '</a>' +
      '<small>' + U.esc(c.descricao) + ' · ' + DINHEIRO(c.valor) + ' · ' + (atrasada ? '<span class="fin-txt-atraso">venceu há ' + dias + ' dia(s)</span>' : 'vence ' + FIN.dataBr(c.vencimento)) + '</small></div>' +
      '<span class="linha-botoes">' + FIN.linkWhats(a, c) + '<button type="button" class="btn sm pri" data-f="receber">Receber</button></span></li>';
  },

  /* link de WhatsApp com a mensagem de cobrança pronta (abre o WhatsApp do admin; nada é enviado sozinho) */
  linkWhats(a, c) {
    let n = String(a.celular || '').replace(/\D/g, '');
    if (!n) return '';
    if (n.length <= 11) n = '55' + n;
    const primeiro = String(a.nome).replace(/\(.*\)/, '').trim().split(/\s+/)[0];
    const txt = 'Olá, ' + primeiro + '! Tudo bem? Passando para lembrar da sua mensalidade da TCRUN (' + c.descricao + '), no valor de ' + DINHEIRO(c.valor) + ', com vencimento em ' + FIN.dataBr(c.vencimento) + '. Qualquer dúvida, é só chamar.';
    return '<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/' + n + '?text=' + encodeURIComponent(txt) + '">WhatsApp</a>';
  },

  /* ---------- gráficos ---------- */
  graficoMeses(ym) {
    const ms = Array.from({ length: 6 }, (_, i) => FIN.mesSoma(ym, i - 5));
    const dados = ms.map(m => ({
      m,
      rec: U.soma(FIN.cobrancas().filter(c => c.status === 'paga' && (c.pagoEm || '').slice(0, 7) === m), c => c.valor),
      des: U.soma(FIN.despesas().filter(d => d.status === 'paga' && (d.pagoEm || d.data || '').slice(0, 7) === m), d => d.valor)
    }));
    if (!dados.some(d => d.rec || d.des)) return '<p class="mudo">Ainda não há receitas nem despesas pagas nos últimos 6 meses.</p>';
    const L = 56, R = 8, T = 14, B = 30, W = 720, H = 230, pw = W - L - R, ph = H - T - B, max = EVOL.teto(Math.max(...dados.map(d => Math.max(d.rec, d.des)), 1));
    const y = v => T + ph - v / max * ph, gw = pw / ms.length, bw = Math.max(6, Math.min(26, (gw - 14) / 2)), C = FIN.COR, G = EVOL.COR;
    let g = '';
    for (const v of [0, max / 2, max]) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + G.grade + '"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" fill="' + G.texto + '" font-size="11">' + (v >= 1000 ? U.nf(v / 1000, v % 1000 ? 1 : 0) + ' mil' : U.nf(v)) + '</text>';
    const barras = dados.map((d, i) => {
      const cx = L + gw * i + gw / 2, atual = d.m === ym;
      return EVOL.barra(cx - bw - 1, y(d.rec), bw, T + ph - y(d.rec), C.receita) + EVOL.barra(cx + 1, y(d.des), bw, T + ph - y(d.des), C.despesa) +
        '<text x="' + cx + '" y="' + (H - 10) + '" text-anchor="middle" fill="' + G.texto + '" font-size="11"' + (atual ? ' font-weight="700"' : '') + '>' + FIN.mesCurto(d.m) + '</text>' +
        '<rect class="alvo" x="' + (L + gw * i) + '" y="' + T + '" width="' + gw + '" height="' + ph + '" fill="transparent" tabindex="0" data-dica="' + U.esc(JSON.stringify([FIN.mesNome(d.m), [['Receitas', DINHEIRO(d.rec), 'receita'], ['Despesas', DINHEIRO(d.des), 'despesa'], ['Resultado', DINHEIRO(d.rec - d.des), '']]])) + '" aria-label="' + U.esc(FIN.mesNome(d.m) + ': receitas ' + DINHEIRO(d.rec) + ', despesas ' + DINHEIRO(d.des)) + '"/>';
    }).join('');
    return '<div class="grafico"><div class="legenda-g"><span><i style="background:' + C.receita + '"></i>Receitas</span><span><i style="background:' + C.despesa + '"></i>Despesas</span><small>pagas em cada mês</small></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Receitas e despesas pagas nos últimos 6 meses" font-family="inherit">' + g + barras + '</svg><div class="dica" hidden></div></div>' +
      '<details class="tabela-g"><summary>Ver tabela</summary><div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Mês</th><th class="num">Receitas</th><th class="num">Despesas</th><th class="num">Resultado</th></tr></thead><tbody>' +
      dados.slice().reverse().map(d => '<tr><td>' + U.esc(FIN.mesNome(d.m)) + '</td><td class="num">' + DINHEIRO(d.rec) + '</td><td class="num">' + DINHEIRO(d.des) + '</td><td class="num">' + DINHEIRO(d.rec - d.des) + '</td></tr>').join('') + '</tbody></table></div></details>';
  },

  graficoCategorias(ym) {
    const porCat = {};
    for (const d of FIN.doMes(ym)) porCat[d.categoria || 'Outros'] = (porCat[d.categoria || 'Outros'] || 0) + (+d.valor || 0);
    const lista = Object.entries(porCat).sort((a, b) => b[1] - a[1]);
    if (!lista.length) return '<p class="mudo">Nenhuma despesa lançada em ' + U.esc(FIN.mesNome(ym)) + '.</p>';
    const total = U.soma(lista, x => x[1]), max = lista[0][1];
    return '<ul class="fin-cats">' + lista.map(([c, v]) => '<li><span>' + U.esc(c) + '</span><div class="fin-cat-barra"><i style="width:' + Math.max(1, v / max * 100) + '%"></i></div><b>' + DINHEIRO(v) + '</b><small>' + Math.round(v / total * 100) + '%</small></li>').join('') + '</ul>' +
      '<p class="nota">Total lançado no mês: ' + DINHEIRO(total) + ' (pagas e em aberto).</p>';
  },

  /* ---------- mensalidades ---------- */
  aba_mensalidades(box, ym) {
    const f = FIN.st.filtro, cs = FIN.cobrancas();
    let lista = f === 'atraso' ? FIN.atrasadas() : cs.filter(c => c.competencia === ym);
    if (f === 'abertas') lista = lista.filter(c => c.status === 'aberta');
    if (f === 'pagas') lista = lista.filter(c => c.status === 'paga');
    lista.sort((a, b) => a.vencimento.localeCompare(b.vencimento) || FIN.aluno(a.alunoId).nome.localeCompare(FIN.aluno(b.alunoId).nome, 'pt-BR'));
    const doMes = cs.filter(c => c.competencia === ym && c.status !== 'cancelada');
    const fat = U.soma(doMes, c => c.valor), pg = U.soma(doMes.filter(c => c.status === 'paga'), c => c.valor);
    const filtros = [['todas', 'Todas do mês'], ['abertas', 'Em aberto'], ['pagas', 'Pagas'], ['atraso', 'Em atraso (todos os meses)']];
    box.innerHTML =
      '<div class="barra-acoes"><div class="fin-filtros" role="group" aria-label="Filtrar mensalidades">' + filtros.map(([id, t]) => '<button type="button" class="btn sm' + (id === f ? ' pri' : '') + '" data-f="filtro" data-v="' + id + '">' + t + '</button>').join('') + '</div>' +
      '<span class="espaco"></span><button type="button" class="btn sm" data-f="gerar">Gerar mensalidades do mês</button><button type="button" class="btn sm pri" data-f="nova-cob">+ Cobrança avulsa</button></div>' +
      '<p class="nota">Faturado em ' + U.esc(FIN.mesNome(ym)) + ': <b>' + DINHEIRO(fat) + '</b> · recebido: <b>' + DINHEIRO(pg) + '</b>' + (fat ? ' (' + Math.round(pg / fat * 100) + '%)' : '') + '. As mensalidades do mês atual são criadas sozinhas para as assinaturas ativas.</p>' +
      (lista.length ? '<div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Aluno</th><th>Descrição</th><th>Vencimento</th><th class="num">Valor</th><th>Situação</th><th></th></tr></thead><tbody>' +
        lista.map(c => { const a = FIN.aluno(c.alunoId), e = FIN.estado(c);
          return '<tr data-cob="' + U.esc(c.id) + '"><td><a href="#aluno/' + encodeURIComponent(c.alunoId) + '">' + U.esc(a.nome) + '</a></td><td>' + U.esc(c.descricao) + (c.tipo === 'avulsa' ? ' <small class="mudo">avulsa</small>' : '') + (f === 'atraso' ? ' <small class="mudo">' + FIN.mesCurto(c.competencia) + '</small>' : '') + '</td>' +
            '<td>' + FIN.dataBr(c.vencimento) + '</td><td class="num">' + DINHEIRO(c.valor) + '</td><td>' + FIN.selo(c) + (e === 'paga' ? '<small class="mudo"> ' + FIN.dataBr(c.pagoEm) + ' · ' + U.esc(c.forma || '') + '</small>' : '') + '</td>' +
            '<td class="linha-botoes">' + (e === 'aberta' || e === 'atrasada' ? FIN.linkWhats(a, c) + '<button type="button" class="btn sm pri" data-f="receber">Receber</button>' : '') +
            (e === 'paga' ? '<button type="button" class="btn sm" data-f="desfazer">Desfazer</button>' : '') +
            '<button type="button" class="btn sm" data-f="editar-cob">Editar</button></td></tr>'; }).join('') + '</tbody></table></div>'
        : UI.vazio('Nada por aqui', f === 'atraso' ? 'Nenhuma mensalidade em atraso.' : 'Nenhuma cobrança neste mês com esse filtro.'));
  },

  receber(c) {
    const a = FIN.aluno(c.alunoId), defs = [
      { k: 'pagoEm', t: 'Data do pagamento', tipo: 'date', req: true },
      { k: 'forma', t: 'Forma', tipo: 'select', opcoes: FIN.FORMAS },
      { k: 'valor', t: 'Valor recebido (R$)', tipo: 'number', passo: '0.01', min: 0, larga: true, dica: 'Se o aluno pagou com desconto ou multa, ajuste aqui.' },
      { k: 'obs', t: 'Observação', larga: true }
    ];
    UI.janela('Receber de ' + a.nome, '<p>' + U.esc(c.descricao) + ' · vencimento ' + FIN.dataBr(c.vencimento) + '</p>' + UI.form(defs, { pagoEm: U.hoje(), forma: (a.assinatura && a.assinatura.forma) || 'Pix', valor: c.valor, obs: c.obs || '' }), {
      botoes: [['Cancelar', 'fechar'], ['Confirmar recebimento', 'ok', 'pri']],
      acoes: { ok: j => { const o = UI.lerForm(j.el, defs); if (!o.pagoEm) return UI.aviso('Informe a data do pagamento.', 'erro');
        DB.salva('cobrancas', { ...c, ...o, valor: +o.valor || c.valor, status: 'paga' }); j.fechar(); UI.aviso('Pagamento registrado.'); Rotas.atualiza(); } }
    });
  },

  editarCob(c) {
    const novo = !c, alunos = DB.todos('alunos').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (novo && !alunos.length) return UI.aviso('Cadastre um aluno primeiro.', 'erro');
    const defs = [
      ...(novo ? [{ k: 'alunoId', t: 'Aluno', tipo: 'select', larga: true, opcoes: alunos.map(a => [a.id, a.nome]) }] : []),
      { k: 'descricao', t: 'Descrição', req: true, larga: true, ph: 'Ex.: inscrição da Meia de São Luís, camiseta, avaliação' },
      { k: 'valor', t: 'Valor (R$)', tipo: 'number', passo: '0.01', min: 0, req: true },
      { k: 'vencimento', t: 'Vencimento', tipo: 'date', req: true },
      { k: 'obs', t: 'Observação', larga: true }
    ];
    const atual = c || { vencimento: U.hoje(), descricao: '' };
    UI.janela(novo ? 'Nova cobrança avulsa' : 'Editar cobrança', UI.form(defs, atual), {
      botoes: novo ? [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']] : [['Excluir', 'excluir', 'perigo-txt'], [c.status === 'cancelada' ? 'Reabrir' : 'Cancelar cobrança', 'cancelar'], ['Salvar', 'ok', 'pri']],
      acoes: {
        ok: j => {
          const o = UI.lerForm(j.el, defs);
          if (!o.descricao || !o.valor || !o.vencimento) return UI.aviso('Preencha descrição, valor e vencimento.', 'erro');
          DB.salva('cobrancas', novo ? { ...o, tipo: 'avulsa', competencia: o.vencimento.slice(0, 7), status: 'aberta' } : { ...c, ...o });
          j.fechar(); UI.aviso(novo ? 'Cobrança criada.' : 'Cobrança salva.'); Rotas.atualiza();
        },
        cancelar: j => { DB.salva('cobrancas', { ...c, status: c.status === 'cancelada' ? 'aberta' : 'cancelada' }); j.fechar(); UI.aviso(c.status === 'cancelada' ? 'Cobrança reaberta.' : 'Cobrança cancelada.'); Rotas.atualiza(); },
        excluir: async j => { j.fechar(); if (await UI.confirma('Excluir a cobrança "' + c.descricao + '" de ' + FIN.aluno(c.alunoId).nome + '? Para manter o histórico, prefira cancelar.', 'Excluir', true)) { DB.remove('cobrancas', c.id); UI.aviso('Cobrança excluída.'); Rotas.atualiza(); } }
      }
    });
  },

  /* ---------- assinaturas ---------- */
  aba_assinaturas(box) {
    const alunos = DB.todos('alunos').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const n = s => alunos.filter(a => a.assinatura && a.assinatura.status === s).length, sem = alunos.filter(a => !a.assinatura).length;
    box.innerHTML = '<div class="kpis"><div class="kpi"><b>' + n('Ativa') + '</b><span>ativas</span></div><div class="kpi"><b>' + n('Pausada') + '</b><span>pausadas</span></div><div class="kpi"><b>' + n('Cancelada') + '</b><span>canceladas</span></div><div class="kpi"><b' + (sem ? ' class="alerta"' : '') + '>' + sem + '</b><span>alunos sem plano</span></div></div>' +
      (alunos.length ? '<div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Aluno</th><th>Treinador</th><th>Plano</th><th class="num">Valor</th><th>Vence dia</th><th>Forma</th><th>Situação</th><th></th></tr></thead><tbody>' +
        alunos.map(a => { const as = a.assinatura;
          return '<tr data-aluno="' + U.esc(a.id) + '"><td><a href="#aluno/' + encodeURIComponent(a.id) + '">' + U.esc(a.nome) + '</a>' + (a.origem === 'site' ? ' <small class="mudo">site</small>' : '') + '</td><td>' + U.esc(ACESSO.nomeTreinador(a.treinadorId)) + '</td>' +
            (as ? '<td>' + U.esc(as.nome) + '</td><td class="num">' + DINHEIRO(FIN.valor(as)) + '<small class="mudo">/' + U.esc(as.periodo) + '</small>' + (+as.desconto ? '<br><small class="mudo">desconto ' + DINHEIRO(as.desconto) + '</small>' : '') + '</td><td>' + FIN.vencDia(as) + '</td><td>' + U.esc(as.forma || '–') + '</td>' +
              '<td><span class="fin-selo fin-' + U.norm(as.status) + '">' + U.esc(as.status) + '</span></td>'
              : '<td colspan="5" class="mudo">Sem plano definido</td>') +
            '<td class="linha-botoes"><button type="button" class="btn sm' + (as ? '' : ' pri') + '" data-f="assin">' + (as ? 'Editar' : 'Definir plano') + '</button></td></tr>'; }).join('') + '</tbody></table></div>'
        : UI.vazio('Nenhum aluno ainda', 'Os alunos que comprarem pelo site aparecem aqui com o plano escolhido.'));
  },

  editarAssin(a) {
    const as = a.assinatura || {}, planos = PLANOS_TODOS;
    const defs = [
      { k: 'planoId', t: 'Plano', tipo: 'select', larga: true, opcoes: planos.map(p => [p.id, p.nome + ' · ' + DINHEIRO(p.preco) + '/' + p.periodo + (p.ativo === false ? ' (fora do site)' : '')]) },
      { k: 'preco', t: 'Preço do período (R$)', tipo: 'number', passo: '0.01', min: 0, dica: 'Muda sozinho ao trocar o plano. Pode ajustar.' },
      { k: 'desconto', t: 'Desconto por período (R$)', tipo: 'number', passo: '0.01', min: 0 },
      { k: 'vencDia', t: 'Dia do vencimento', tipo: 'number', passo: '1', min: 1, dica: 'De 1 a 28.' },
      { k: 'forma', t: 'Forma de pagamento', tipo: 'select', opcoes: FIN.FORMAS },
      { k: 'status', t: 'Situação', tipo: 'select', opcoes: FIN.STATUS_ASSIN },
      { k: 'desde', t: 'Assinante desde', tipo: 'date' },
      { k: 'obs', t: 'Observação', larga: true, ph: 'Ex.: desconto de família, bolsa, combinado de pagamento' }
    ];
    const p0 = PLANO_DE(as.planoId) || planos[0];
    const atual = { planoId: p0 && p0.id, preco: as.preco != null ? as.preco : p0 && p0.preco, desconto: as.desconto || 0, vencDia: as.planoId ? FIN.vencDia(as) : Math.min(28, new Date().getDate()), forma: as.forma || 'Pix', status: as.status || 'Ativa', desde: String(as.desde || U.hoje()).slice(0, 10), obs: as.obs || '' };
    UI.janela((a.assinatura ? 'Assinatura de ' : 'Definir plano de ') + a.nome, UI.form(defs, atual), {
      larga: true,
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      aoAbrir: j => $('[name=planoId]', j.el).addEventListener('change', e => { const p = PLANO_DE(e.target.value); if (p) $('[name=preco]', j.el).value = p.preco; }),
      acoes: {
        ok: async j => {
          const o = UI.lerForm(j.el, defs), p = PLANO_DE(o.planoId);
          if (!p) return UI.aviso('Escolha um plano.', 'erro');
          const novo = { ...as, planoId: p.id, nome: p.nome, periodo: p.periodo, meses: p.meses, preco: +o.preco || 0, desconto: +o.desconto || 0, vencDia: U.limita(Math.round(+o.vencDia || 10), 1, 28),
            forma: o.forma, status: o.status, desde: o.desde ? o.desde + 'T12:00:00' : (as.desde || new Date().toISOString()), obs: o.obs };
          if (o.status === 'Cancelada' && as.status !== 'Cancelada') novo.canceladaEm = U.hoje();
          if (o.status !== 'Cancelada') delete novo.canceladaEm;
          const futuras = FIN.cobrancas().filter(c => c.alunoId === a.id && c.status === 'aberta' && c.vencimento >= U.hoje());
          if (o.status !== 'Ativa' && futuras.length && await UI.confirma('Cancelar também ' + futuras.length + ' mensalidade(s) em aberto que ainda vão vencer?', 'Cancelar mensalidades')) for (const c of futuras) DB.dados.cobrancas[c.id] = { ...c, status: 'cancelada' };
          DB.salva('alunos', { ...DB.pega('alunos', a.id), assinatura: novo });
          if (o.status === 'Ativa') FIN.gerar(FIN.mesAtual());
          j.fechar(); UI.aviso('Assinatura salva.'); Rotas.atualiza();
        }
      }
    });
  },

  /* ---------- despesas ---------- */
  aba_despesas(box, ym) {
    const ds = FIN.doMes(ym), total = U.soma(ds, d => d.valor), pagas = U.soma(ds.filter(d => d.status === 'paga'), d => d.valor);
    const fixasAnt = FIN.doMes(FIN.mesSoma(ym, -1)).filter(d => d.recorrente && !ds.some(x => x.serie === (d.serie || d.id)));
    box.innerHTML = '<div class="barra-acoes"><span class="mudo">Total do mês: <b>' + DINHEIRO(total) + '</b> · pago: <b>' + DINHEIRO(pagas) + '</b> · em aberto: <b>' + DINHEIRO(total - pagas) + '</b></span><span class="espaco"></span>' +
      (fixasAnt.length ? '<button type="button" class="btn sm" data-f="repetir">Repetir ' + fixasAnt.length + ' despesa(s) fixa(s) do mês anterior</button>' : '') +
      '<button type="button" class="btn sm pri" data-f="nova-desp">+ Nova despesa</button></div>' +
      (ds.length ? '<div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="num">Valor</th><th>Situação</th><th></th></tr></thead><tbody>' +
        ds.map(d => '<tr data-desp="' + U.esc(d.id) + '"><td>' + FIN.dataBr(d.data) + '</td><td>' + U.esc(d.descricao) + (d.recorrente ? ' <small class="mudo">fixa</small>' : '') + '</td><td>' + U.esc(d.categoria || 'Outros') + '</td><td class="num">' + DINHEIRO(d.valor) + '</td>' +
          '<td>' + (d.status === 'paga' ? '<span class="fin-selo fin-paga">Paga</span><small class="mudo"> ' + FIN.dataBr(d.pagoEm || d.data) + '</small>' : '<span class="fin-selo fin-' + (d.data < U.hoje() ? 'atrasada">Vencida' : 'aberta">Em aberto') + '</span>') + '</td>' +
          '<td class="linha-botoes">' + (d.status !== 'paga' ? '<button type="button" class="btn sm pri" data-f="pagar">Marcar paga</button>' : '') + '<button type="button" class="btn sm" data-f="editar-desp">Editar</button></td></tr>').join('') + '</tbody></table></div>'
        : UI.vazio('Nenhuma despesa em ' + FIN.mesNome(ym), 'Lance aluguel, material, inscrições, marketing, impostos e o pagamento da equipe para ver o resultado do mês.', '<button type="button" class="btn pri" data-f="nova-desp">+ Nova despesa</button>'));
  },

  editarDesp(d) {
    const novo = !d, defs = [
      { k: 'descricao', t: 'Descrição', req: true, larga: true, ph: 'Ex.: aluguel da pista, cones e elásticos, anúncio no Instagram' },
      { k: 'categoria', t: 'Categoria', tipo: 'select', opcoes: FIN.CATEGORIAS },
      { k: 'valor', t: 'Valor (R$)', tipo: 'number', passo: '0.01', min: 0, req: true },
      { k: 'data', t: 'Data ou vencimento', tipo: 'date', req: true },
      { k: 'status', t: 'Situação', tipo: 'select', opcoes: [['paga', 'Paga'], ['aberta', 'Em aberto']] },
      { k: 'forma', t: 'Forma', tipo: 'select', opcoes: FIN.FORMAS },
      { k: 'recorrente', t: 'Repete todo mês?', tipo: 'select', opcoes: [['', 'Não'], ['sim', 'Sim, é uma despesa fixa']] },
      { k: 'obs', t: 'Observação', larga: true }
    ];
    const atual = d ? { ...d, recorrente: d.recorrente ? 'sim' : '' } : { data: FIN.st.mes === FIN.mesAtual() ? U.hoje() : FIN.st.mes + '-01', status: 'paga', forma: 'Pix', categoria: 'Outros' };
    UI.janela(novo ? 'Nova despesa' : 'Editar despesa', UI.form(defs, atual), {
      larga: true,
      botoes: novo ? [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']] : [['Excluir', 'excluir', 'perigo-txt'], ['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      acoes: {
        ok: j => {
          const o = UI.lerForm(j.el, defs);
          if (!o.descricao || !o.valor || !o.data) return UI.aviso('Preencha descrição, valor e data.', 'erro');
          const r = { ...(d || {}), ...o, recorrente: o.recorrente === 'sim', pagoEm: o.status === 'paga' ? (d && d.pagoEm) || o.data : '' };
          const s = DB.salva('despesas', r);
          if (s.recorrente && !s.serie) DB.salva('despesas', { ...s, serie: s.id });
          j.fechar(); UI.aviso('Despesa salva.'); Rotas.atualiza();
        },
        excluir: async j => { j.fechar(); if (await UI.confirma('Excluir a despesa "' + d.descricao + '"?', 'Excluir', true)) { DB.remove('despesas', d.id); UI.aviso('Despesa excluída.'); Rotas.atualiza(); } }
      }
    });
  },

  repetirFixas(ym) {
    const ant = FIN.doMes(FIN.mesSoma(ym, -1)).filter(d => d.recorrente), atuais = FIN.doMes(ym);
    let n = 0;
    for (const d of ant) {
      const serie = d.serie || d.id;
      if (atuais.some(x => x.serie === serie)) continue;
      const dia = Math.min(28, +d.data.slice(8, 10));
      const c = { ...d, data: ym + '-' + String(dia).padStart(2, '0'), status: 'aberta', pagoEm: '', serie };
      delete c.id; delete c.criadoEm; delete c.alteradoEm;
      DB.salva('despesas', c); n++;
    }
    UI.aviso(n + ' despesa(s) fixa(s) lançada(s) em ' + FIN.mesNome(ym) + '.');
    Rotas.atualiza();
  },

  /* ---------- pagamento da equipe ---------- */
  aba_equipe(box, ym) {
    const ts = DB.todos('usuarios').filter(u => u.papel === 'treinador').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const lanc = t => FIN.despesas().find(d => d.treinadorId === t.id && d.competencia === ym);
    const total = U.soma(ts, t => FIN.repasse(t, ym) || 0);
    box.innerHTML = '<p class="nota">Defina como cada treinador recebe. O valor do mês é calculado com as assinaturas ativas e os pagamentos dos alunos dele; "Lançar" cria a despesa em Despesas, na categoria Equipe. Total calculado para ' + U.esc(FIN.mesNome(ym)) + ': <b>' + DINHEIRO(total) + '</b>.</p>' +
      (ts.length ? '<div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Treinador</th><th class="num">Alunos ativos</th><th class="num">Recebido dos alunos</th><th>Regra</th><th class="num">A pagar</th><th>Lançamento</th><th></th></tr></thead><tbody>' +
        ts.map(t => { const v = FIN.repasse(t, ym), l = lanc(t);
          return '<tr data-tr="' + U.esc(t.id) + '"><td><b>' + U.esc(t.nome) + '</b>' + (t.ativo === false ? ' <span class="selo alerta">desativado</span>' : '') + '</td><td class="num">' + FIN.alunosDe(t).length + '</td><td class="num">' + DINHEIRO(FIN.recebidoDe(t, ym)) + '</td>' +
            '<td>' + U.esc(FIN.regra(t)) + '</td><td class="num"><b>' + (v == null ? '–' : DINHEIRO(v)) + '</b></td>' +
            '<td>' + (l ? (l.status === 'paga' ? '<span class="fin-selo fin-paga">Pago ' + FIN.dataBr(l.pagoEm) + '</span>' : '<span class="fin-selo fin-aberta">Lançado · ' + DINHEIRO(l.valor) + '</span>') : '<span class="mudo">não lançado</span>') + '</td>' +
            '<td class="linha-botoes"><button type="button" class="btn sm" data-f="regra">Regra</button>' +
            (l ? (l.status !== 'paga' ? '<button type="button" class="btn sm pri" data-f="pagar-tr">Marcar pago</button>' : '') : (v ? '<button type="button" class="btn sm pri" data-f="lancar">Lançar</button>' : '')) + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : UI.vazio('Nenhum treinador', 'Cadastre treinadores em Equipe.', '<a class="btn" href="#equipe">Abrir Equipe</a>'));
  },

  editarRegra(t) {
    const defs = [{ k: 'tipo', t: 'Como calcular', tipo: 'select', larga: true, opcoes: FIN.REMUN }, { k: 'valor', t: 'Valor (R$ ou %)', tipo: 'number', passo: '0.01', min: 0, larga: true, dica: 'Ex.: 80 (R$ por aluno), 40 (% do recebido) ou 2500 (fixo).' }];
    UI.janela('Remuneração de ' + t.nome, UI.form(defs, t.remun || { tipo: 'porAluno', valor: '' }), {
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      acoes: { ok: j => { DB.salva('usuarios', { ...t, remun: UI.lerForm(j.el, defs) }); j.fechar(); UI.aviso('Regra salva.'); Rotas.atualiza(); } }
    });
  },

  lancar(t, ym) {
    const v = FIN.repasse(t, ym);
    const dia = FIN.mesSoma(ym, 1) + '-05';
    DB.salva('despesas', { descricao: 'Pagamento ' + t.nome + ' · ' + FIN.mesNome(ym), categoria: 'Equipe (treinadores)', valor: Math.round(v * 100) / 100, data: dia, status: 'aberta', forma: 'Pix', treinadorId: t.id, competencia: ym,
      obs: FIN.regra(t) + ' · ' + FIN.alunosDe(t).length + ' aluno(s) ativo(s)' });
    UI.aviso('Pagamento lançado em Despesas, com vencimento em ' + FIN.dataBr(dia) + '.');
    Rotas.atualiza();
  },

  /* ---------- planos e preços (os mesmos do site) ---------- */
  aba_planos(box) {
    const ps = PLANOS_TODOS;
    box.innerHTML = '<p class="nota">Estes são os planos mostrados no site e na compra. Mudar um preço vale para as próximas vendas; as assinaturas que já existem mantêm o valor combinado (edite em Assinaturas).</p>' +
      '<div class="barra-acoes"><span class="espaco"></span><button type="button" class="btn sm pri" data-f="novo-plano">+ Novo plano</button></div>' +
      '<div class="fin-planos">' + ps.map(p => { const n = DB.todos('alunos').filter(a => a.assinatura && a.assinatura.planoId === p.id && a.assinatura.status === 'Ativa').length;
        return '<section class="painel fin-plano' + (p.ativo === false ? ' fora' : '') + '" data-plano="' + U.esc(p.id) + '"><div class="painel-topo"><h2>' + U.esc(p.nome) + '</h2>' + (p.destaque ? '<span class="selo ok">destaque</span>' : '') + (p.ativo === false ? '<span class="selo">fora do site</span>' : '') + '</div>' +
          '<p class="fin-preco"><b>' + DINHEIRO(p.preco) + '</b><span>/' + U.esc(p.periodo) + (p.meses > 1 ? ' · ' + DINHEIRO(p.preco / p.meses) + ' por mês' : '') + '</span></p>' +
          '<ul class="fin-inclui">' + (p.inclui || []).map(i => '<li>' + U.esc(i) + '</li>').join('') + '</ul>' +
          '<p class="nota">' + n + ' assinatura(s) ativa(s)</p><div class="barra-acoes"><button type="button" class="btn sm" data-f="editar-plano">Editar</button></div></section>'; }).join('') + '</div>';
  },

  editarPlano(p) {
    const novo = !p, defs = [
      { k: 'nome', t: 'Nome', req: true, larga: true },
      { k: 'preco', t: 'Preço (R$)', tipo: 'number', passo: '0.01', min: 0, req: true },
      { k: 'meses', t: 'Cobrado a cada', tipo: 'select', opcoes: [['1', '1 mês'], ['3', '3 meses (trimestre)'], ['6', '6 meses (semestre)'], ['12', '12 meses (ano)']] },
      { k: 'inclui', t: 'O que inclui (um item por linha)', tipo: 'textarea', larga: true, linhas: 5 },
      { k: 'destaque', t: 'Destacar no site?', tipo: 'select', opcoes: [['', 'Não'], ['sim', 'Sim (o mais recomendado)']] },
      { k: 'ativo', t: 'Mostrar no site?', tipo: 'select', opcoes: [['sim', 'Sim, à venda'], ['', 'Não, só para quem já assina']] }
    ];
    const atual = p ? { ...p, meses: String(p.meses || 1), inclui: (p.inclui || []).join('\n'), destaque: p.destaque ? 'sim' : '', ativo: p.ativo === false ? '' : 'sim' } : { meses: '1', ativo: 'sim' };
    UI.janela(novo ? 'Novo plano' : 'Editar ' + p.nome, UI.form(defs, atual), {
      larga: true,
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      acoes: {
        ok: j => {
          const o = UI.lerForm(j.el, defs);
          if (!o.nome || !o.preco) return UI.aviso('Preencha nome e preço.', 'erro');
          FIN.salvaPlanos(); /* garante que os planos atuais estão no banco antes de mudar um deles */
          const meses = +o.meses || 1, periodo = { 1: 'mês', 3: 'trimestre', 6: 'semestre', 12: 'ano' }[meses];
          const id = p ? p.id : U.norm(o.nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + U.id().slice(-4);
          if (o.destaque === 'sim') for (const x of DB.todos('precos')) if (x.id !== id && x.destaque) DB.dados.precos[x.id] = { ...x, destaque: false };
          DB.salva('precos', { ...(p || { ordem: PLANOS_TODOS.length }), id, nome: o.nome, preco: +o.preco, meses, periodo, inclui: o.inclui.split('\n').map(s => s.trim()).filter(Boolean), destaque: o.destaque === 'sim', ativo: o.ativo === 'sim' });
          PLANOS_CARREGA(DB.dados);
          j.fechar(); UI.aviso('Plano salvo. O site já mostra a mudança.'); Rotas.atualiza();
        }
      }
    });
  },

  /* na primeira edição, copia os planos padrão (de js/dados/planos.js) para o banco */
  salvaPlanos() {
    if (DB.todos('precos').length) return;
    PLANOS_TODOS.forEach((p, i) => { DB.dados.precos[p.id] = { ...p, ordem: i, ativo: p.ativo !== false }; });
    DB.gravar();
  },

  /* ---------- exportar ---------- */
  csv(ym) {
    const n = v => String((+v || 0).toFixed(2)).replace('.', ','), q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"';
    const linhas = [['Tipo', 'Data', 'Descrição', 'Categoria', 'Aluno / treinador', 'Valor', 'Situação', 'Pago em', 'Forma']];
    for (const c of FIN.cobrancas().filter(c => c.competencia === ym || (c.pagoEm || '').slice(0, 7) === ym))
      linhas.push(['Receita', c.vencimento, c.descricao, c.tipo === 'avulsa' ? 'Cobrança avulsa' : 'Mensalidade', FIN.aluno(c.alunoId).nome, n(c.valor), FIN.estado(c), c.pagoEm || '', c.forma || '']);
    for (const d of FIN.doMes(ym))
      linhas.push(['Despesa', d.data, d.descricao, d.categoria || 'Outros', d.treinadorId ? ACESSO.nomeTreinador(d.treinadorId) : '', n(-d.valor), d.status, d.pagoEm || '', d.forma || '']);
    const txt = '\ufeff' + linhas.map(l => l.map(q).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = 'tcrun-financeiro-' + ym + '.csv';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    UI.aviso('Planilha do mês exportada (abre no Excel).');
  },

  /* ---------- eventos ---------- */
  eventos(el, aba) {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-f]');
      if (!b) return;
      const f = b.dataset.f, ym = FIN.st.mes;
      const cob = b.closest('[data-cob]') && DB.pega('cobrancas', b.closest('[data-cob]').dataset.cob);
      const desp = b.closest('[data-desp]') && DB.pega('despesas', b.closest('[data-desp]').dataset.desp);
      const tr = b.closest('[data-tr]') && DB.pega('usuarios', b.closest('[data-tr]').dataset.tr);
      if (f === 'mes-ant' || f === 'mes-prox') { FIN.st.mes = FIN.mesSoma(ym, f === 'mes-ant' ? -1 : 1); Rotas.atualiza(); }
      else if (f === 'csv') FIN.csv(ym);
      else if (f === 'filtro') { FIN.st.filtro = b.dataset.v; Rotas.atualiza(); }
      else if (f === 'filtro-atraso') FIN.st.filtro = 'atraso';
      else if (f === 'gerar') { const n = FIN.gerar(ym); UI.aviso(n ? n + ' mensalidade(s) criada(s) em ' + FIN.mesNome(ym) + '.' : 'Todas as mensalidades deste mês já existem.', n ? 'ok' : 'info'); Rotas.atualiza(); }
      else if (f === 'nova-cob') FIN.editarCob(null);
      else if (f === 'receber') FIN.receber(cob);
      else if (f === 'desfazer') { DB.salva('cobrancas', { ...cob, status: 'aberta', pagoEm: '' }); UI.aviso('Recebimento desfeito.'); Rotas.atualiza(); }
      else if (f === 'editar-cob') FIN.editarCob(cob);
      else if (f === 'assin') FIN.editarAssin(DB.pega('alunos', b.closest('[data-aluno]').dataset.aluno));
      else if (f === 'nova-desp') FIN.editarDesp(null);
      else if (f === 'editar-desp') FIN.editarDesp(desp);
      else if (f === 'pagar') { DB.salva('despesas', { ...desp, status: 'paga', pagoEm: U.hoje() }); UI.aviso('Despesa marcada como paga.'); Rotas.atualiza(); }
      else if (f === 'repetir') FIN.repetirFixas(ym);
      else if (f === 'regra') FIN.editarRegra(tr);
      else if (f === 'lancar') FIN.lancar(tr, ym);
      else if (f === 'pagar-tr') { const l = FIN.despesas().find(d => d.treinadorId === tr.id && d.competencia === ym); DB.salva('despesas', { ...l, status: 'paga', pagoEm: U.hoje() }); UI.aviso('Pagamento marcado como feito.'); Rotas.atualiza(); }
      else if (f === 'novo-plano') FIN.editarPlano(null);
      else if (f === 'editar-plano') FIN.editarPlano(PLANO_DE(b.closest('[data-plano]').dataset.plano));
    });
  }
};

Rotas.registra('financeiro', { titulo: 'Financeiro', icone: 'dinheiro', menu: true, papeis: ['admin'], desenha: (el, aba) => FIN.desenha(el, aba) });
