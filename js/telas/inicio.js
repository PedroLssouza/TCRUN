/* TCRUN — início: o próximo treino do dia em destaque, atalhos, o que falta montar e os treinos de hoje de todos os alunos. */
'use strict';

Rotas.registra('inicio', {
  titulo: 'Início', icone: 'casa', menu: true,
  desenha(el) {
    const agora = new Date(), h = agora.getHours(), saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    const alunos = ALUNOS.ordenados(), hoje = TRE.hoje(), nomeHoje = TRE.DIAS.find(d => d[0] === hoje)[1];
    /* só a semana que vale hoje (pela data de início) entra nos treinos de hoje e no total de km */
    const ultimaSemana = id => SEMANA.atualDo(id);
    const deHoje = [];
    for (const a of alunos) { const w = ultimaSemana(a.id); if (!w) continue; for (const s of (w.dias[hoje] || { sessoes: [] }).sessoes) deHoje.push({ a, s, w }); }
    deHoje.sort((x, y) => (x.s.horario || '99').localeCompare(y.s.horario || '99'));
    const em30 = TRE.somaDias(U.hoje(), 30), provas30 = ACESSO.provas().filter(p => p.status !== 'concluida' && p.data >= U.hoje() && p.data <= em30), semTreino = alunos.filter(a => !SEMANA.atualDo(a.id));
    const admin = CONTA.papel() === 'admin', semTreinador = admin ? alunos.filter(a => !a.treinadorId || !DB.pega('usuarios', a.treinadorId)) : [];
    const kmTotal = U.soma(alunos, a => { const w = ultimaSemana(a.id); return w ? TRE.semana(w).km : 0; });
    const lnk = (rota, id) => '#' + rota + (id ? '/' + encodeURIComponent(id) : '');
    const seta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    const ico = {
      cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
      rel: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      pessoa: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5"/>',
      km: '<path d="M4 18l5-12 4 8 3-5 4 9"/>'
    };
    const meta = (i, t) => '<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ico[i] + '</svg>' + t + '</span>';

    /* próximo treino de hoje: o primeiro que ainda não passou; se todos passaram, o último */
    const hhmm = String(h).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');
    const prox = deHoje.find(x => !x.s.horario || x.s.horario >= hhmm) || deHoje[deHoje.length - 1];
    let hero;
    if (prox) {
      const v = TRE.sessao(prox.s), passou = prox.s.horario && prox.s.horario < hhmm;
      hero = '<p class="hero-k">' + (passou ? 'Último treino de hoje' : 'Próximo treino') + '</p>' +
        '<h1 class="hero-t">' + U.esc(prox.s.titulo || prox.s.modalidade) + '</h1>' +
        '<p class="hero-m">' + meta('cal', 'Hoje, ' + U.esc(nomeHoje.toLowerCase())) + (prox.s.horario ? meta('rel', U.esc(prox.s.horario)) : '') +
        meta('pessoa', U.esc(prox.a.nome)) + (v.km ? meta('km', U.nf(v.km, 1) + ' km') : '') + '</p>' +
        '<a class="btn escuro hero-b" href="' + lnk('treino-semanal', prox.a.id) + '">Abrir treino da semana ' + seta + '</a>';
    } else {
      hero = '<p class="hero-k">Hoje</p><h1 class="hero-t">Plataforma TCRUN</h1>' +
        '<p class="hero-m"><span>Treino organizado por dia da semana, com o registro de cada aluno, ritmos por zona e calendário de provas.</span></p>' +
        '<a class="btn escuro hero-b" href="#treino-semanal">Montar treino da semana ' + seta + '</a>';
    }

    const atalhos = Rotas.ordem.filter(id => id !== 'inicio' && App.noMenu(id))
      .map(id => '<a href="#' + id + '">' + icone(Rotas.telas[id].icone) + '<span>' + U.esc(Rotas.telas[id].titulo) + '</span></a>').join('');

    const numero = (n, titulo, sub, rota, botao, alerta) => '<section class="numero"><b class="' + (alerta && n ? 'alerta' : '') + '">' + n + '</b><h2>' + titulo + '</h2><p>' + sub + '</p>' +
      (botao ? '<a class="btn pri" href="#' + rota + '">' + botao + ' ' + seta + '</a>' : '') + '</section>';

    const pessoa = (a, linha, href, botao) => '<li><span class="avatar">' + U.esc(U.iniciais(a.nome)) + '</span><div><a href="' + href + '">' + U.esc(a.nome) + '</a> ' + UI.nivel(a.nivel) + '<small>' + linha + '</small></div>' +
      '<a class="btn sm" href="' + href + '">' + botao + ' ' + seta + '</a></li>';

    /* ---------- retorno dos alunos ---------- */
    const seteDias = TRE.somaDias(U.hoje(), -6), nomeDe = id => (alunos.find(a => a.id === id) || {}).nome || '';
    const regs = ACESSO.registros();
    const atencao = [];
    for (const a of alunos) {
      const motivos = [], meus = regs.filter(r => r.alunoId === a.id && (r.data || r.registradoEm.slice(0, 10)) >= seteDias);
      const dores = meus.filter(r => r.dor);
      if (dores.length) motivos.push(['dor', 'Dor: ' + dores.map(r => r.dorOnde || r.titulo).join('; ')]);
      const w = ultimaSemana(a.id);
      if (w) {
        const rg = REG.semana(w);
        if (rg.naoFeitas) motivos.push(['falta', rg.naoFeitas + ' treino(s) não feito(s) nesta semana']);
        if (rg.pendentes) motivos.push(['pendente', rg.pendentes + ' treino(s) sem registro nesta semana']);
      }
      const pesado = meus.filter(r => +r.esforco >= 9);
      if (pesado.length) motivos.push(['esforco', 'Esforço ' + pesado.map(r => r.esforco).join(', ') + ' em ' + pesado.map(r => r.titulo).join(', ')]);
      if (motivos.length) atencao.push({ a, motivos, peso: motivos.some(m => m[0] === 'dor') ? 0 : motivos.some(m => m[0] === 'falta') ? 1 : 2 });
    }
    atencao.sort((x, y) => x.peso - y.peso || x.a.nome.localeCompare(y.a.nome, 'pt-BR'));
    const ultimos = regs.slice().sort((x, y) => (y.registradoEm || '').localeCompare(x.registradoEm || '')).slice(0, 8);
    const feitosHoje = deHoje.filter(x => { const r = REG.de(x.w.id, x.s.id); return r && r.status !== 'nao'; }).length;
    const quando = iso => { const d = iso.slice(0, 10), h = U.hoje(); return d === h ? 'hoje' : d === TRE.somaDias(h, -1) ? 'ontem' : new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };

    const faltas = semTreino.map(a => [a, 'Sem treino nesta semana', lnk('treino-semanal', a.id), 'Montar treino']);

    const primeiro = (CONTA.atual().nome || '').replace(/\(.*\)/, '').trim().split(/\s+/)[0] || 'TCRUN';
    /* administração: aviso de mensalidades em atraso (o financeiro só ela vê) */
    const atrasos = admin && typeof FIN !== 'undefined' ? (FIN.preparar(), FIN.atrasadas()) : [];
    el.innerHTML = (atrasos.length ? '<div class="caixa erro faixa-aviso"><span><b>' + atrasos.length + ' mensalidade(s) em atraso</b>, somando ' + DINHEIRO(U.soma(atrasos, c => c.valor)) + '.</span> <a class="btn sm" href="#financeiro">Abrir financeiro</a></div>' : '') +
      (semTreinador.length ? '<div class="caixa info faixa-aviso"><b>' + semTreinador.length + ' aluno(s) novo(s) sem treinador.</b> Escolha quem vai treinar cada um. <a class="btn sm" href="#equipe">Distribuir alunos</a></div>' : '') +
      '<section class="hero"><div class="hero-topo"><h1>' + saud + ', <em>' + U.esc(primeiro) + '.</em></h1>' +
      '<p>' + U.esc(agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + ' · Assessoria de corrida</p></div>' + hero + '</section>' +
      '<nav class="atalhos" aria-label="Atalhos">' + atalhos + '</nav>' +
      '<div class="numeros">' +
      numero(semTreino.length, 'Alunos sem treino nesta semana', 'não têm semana de treino com a data de hoje', 'treino-semanal', 'Montar treinos', true) +
      numero(feitosHoje + '<small> de ' + deHoje.length + '</small>', 'Treinos de hoje registrados', 'alunos que já contaram como foi o treino de hoje') +
      numero(atencao.length, 'Alunos precisam de atenção', 'dor, faltas ou treinos sem registro (lista abaixo)', null, null, true) +
      numero(provas30.length, 'Provas nos próximos 30 dias', provas30.length ? 'a mais perto: ' + U.esc(provas30.sort((x, y) => x.data.localeCompare(y.data))[0].nome) : 'nenhuma prova marcada para este mês', 'provas', 'Ver provas') +
      '</div>' +
      '<p class="contagens"><span><b>' + alunos.length + '</b> alunos</span><span><b>' + ACESSO.semanas().length + '</b> semanas de treino</span><span><b>' + U.nf(kmTotal, 0) + '</b> km prescritos nesta semana</span><span><b>' + deHoje.length + '</b> treinos hoje</span></p>' +
      '<div class="grade-inicio">' +
      '<section class="painel"><h2>Treinos de <em>hoje</em></h2>' +
      (deHoje.length ? '<ul class="pessoas">' + deHoje.map(({ a, s, w }) => {
        const v = TRE.sessao(s), r = REG.de(w.id, s.id), e = REG.estado(w, hoje, s);
        const linha = U.esc([s.horario, s.titulo || s.modalidade, v.km ? U.nf(v.km, 1) + ' km' : ''].filter(Boolean).join(' · ')) +
          '<span class="linha-reg">' + (r ? REG.selo(e) + ' ' + U.esc(REG.texto(r)) + (r.dor ? ' <span class="reg-selo reg-dor">dor</span>' : '') : '<span class="reg-selo reg-hoje">Aguardando registro</span>') + '</span>';
        return pessoa(a, linha, lnk('treino-semanal', a.id), 'Abrir');
      }).join('') + '</ul>'
        : '<p class="mudo">Nenhum treino marcado para ' + nomeHoje.toLowerCase() + '.</p>') + '</section>' +
      '<section class="painel"><h2>Falta <em>montar</em></h2>' +
      (!alunos.length ? '<p class="mudo">Cadastre o primeiro aluno para começar.</p><a class="btn pri" href="#alunos">+ Cadastrar aluno</a>'
        : (faltas.length ? '<ul class="pessoas">' + faltas.map(f => pessoa(f[0], f[1], f[2], f[3])).join('') + '</ul>'
          : '<p class="mudo">Todos os alunos têm treino nesta semana.</p>')) + '</section></div>' +
      '<div class="grade-inicio">' +
      '<section class="painel" id="atencao"><h2>Precisam de <em>atenção</em></h2>' + (atencao.length
        ? '<ul class="pessoas">' + atencao.map(({ a, motivos }) => '<li><span class="avatar">' + U.esc(U.iniciais(a.nome)) + '</span><div><a href="' + lnk('treino-semanal', a.id) + '">' + U.esc(a.nome) + '</a> ' + UI.nivel(a.nivel) +
          motivos.map(m => '<small class="motivo motivo-' + m[0] + '">' + U.esc(m[1]) + '</small>').join('') + '</div><a class="btn sm" href="' + lnk('treino-semanal', a.id) + '">Ver semana ' + seta + '</a></li>').join('') + '</ul>'
        : '<p class="mudo">Ninguém com dor, falta ou treino sem registro nos últimos dias.</p>') + '</section>' +
      '<section class="painel"><h2>Últimos <em>registros</em></h2>' + (ultimos.length
        ? '<ul class="pessoas">' + ultimos.map(r => { return '<li><span class="avatar">' + U.esc(U.iniciais(nomeDe(r.alunoId))) + '</span><div><a href="' + lnk('treino-semanal', r.alunoId) + '">' + U.esc(nomeDe(r.alunoId)) + '</a>' +
          '<small>' + U.esc(r.titulo || '') + ' · ' + quando(r.data ? r.data + 'T12:00' : r.registradoEm) + '</small><span class="linha-reg">' + REG.selo(r.status) + ' ' + U.esc(REG.texto(r)) + (r.dor ? ' <span class="reg-selo reg-dor">dor</span>' : '') + '</span>' +
          (r.comentario ? '<small class="coment">“' + U.esc(r.comentario) + '”</small>' : '') + '</div></li>'; }).join('') + '</ul>'
        : '<p class="mudo">Quando os alunos registrarem os treinos, eles aparecem aqui.</p>') + '</section></div>';
  }
});
