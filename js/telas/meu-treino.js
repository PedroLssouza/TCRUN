/* TCRUN — área do aluno: o treino de hoje em destaque, a semana, os ritmos e a conta.
   O aluno só consulta; quem monta e muda é o treinador. Minha conta serve a todos os perfis. */
'use strict';

const MEU = {
  st: { semanaId: null, planoId: null },

  aluno() { const u = CONTA.atual(); return u && DB.pega('alunos', u.alunoId); },
  primeiroNome(n) { return String(n || '').replace(/\(.*\)/, '').trim().split(/\s+/)[0] || ''; },
  saudacao() { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; },

  semTreinador(a) {
    return !a.treinadorId || !DB.pega('usuarios', a.treinadorId)
      ? '<div class="caixa info">Sua assinatura está ativa. A TCRUN está escolhendo o treinador que vai acompanhar você; a planilha aparece aqui assim que ele montar.</div>' : '';
  },

  /* ---------- meu treino ---------- */
  treino(el) {
    const a = MEU.aluno();
    if (!a) { el.innerHTML = UI.vazio('Cadastro não encontrado', 'Fale com a TCRUN para revisar seu acesso.'); return; }
    const semanas = SEMANA.semanasDo(a.id), atual = SEMANA.atualDo(a.id);
    const W = semanas.find(s => s.id === MEU.st.semanaId) || SEMANA.padraoDo(a.id);
    const hoje = TRE.hoje(), nomeHoje = TRE.DIAS.find(d => d[0] === hoje)[1];
    const sessHoje = atual ? ((atual.dias[hoje] || {}).sessoes || []) : [];
    const ico = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    const meta = (p, t) => '<span>' + ico(p) + U.esc(t) + '</span>';

    let hero;
    if (!atual) {
      hero = '<p class="hero-k">Treino de hoje</p><h1 class="hero-t">' + (semanas.length ? 'Sem planilha para esta semana' : 'Sua planilha está a caminho') + '</h1>' +
        '<p class="hero-m"><span>' + (semanas.length ? 'Seu treinador ainda não lançou a semana de ' + TRE.faixa(TRE.segunda()) + '.' : 'Assim que o treinador montar sua semana, o treino do dia aparece aqui.') + '</span></p>';
    } else if (!sessHoje.length) {
      hero = '<p class="hero-k">Hoje, ' + U.esc(nomeHoje.toLowerCase()) + '</p><h1 class="hero-t">Dia de descanso</h1><p class="hero-m"><span>Recuperar também é treino. Hidrate-se e durma bem.</span></p>';
    } else {
      hero = '<p class="hero-k">Treino de hoje · ' + U.esc(nomeHoje.toLowerCase()) + '</p>' + sessHoje.map(s => {
        const v = TRE.sessao(s), tipo = TRE.tipoDe(s.modalidade);
        const linhas = tipo === 'etapas'
          ? (s.etapas || []).map(e => '<li><b>' + U.esc(e.etapa) + '</b> ' + U.esc(TRE.textoEtapa(e)) + (e.obs ? ' · <em>' + U.esc(e.obs) + '</em>' : '') + '</li>')
          : (s.exercicios || []).map(x => '<li><b>' + U.esc(x.nome) + '</b> ' + U.esc([x.series && x.reps ? x.series + '×' + x.reps : '', x.carga, x.descanso ? 'descanso ' + x.descanso : ''].filter(Boolean).join(' · ')) + '</li>');
        return '<div class="hoje-sessao"><h1 class="hero-t">' + U.esc(s.titulo || s.modalidade) + '</h1>' +
          '<p class="hero-m">' + meta('<path d="M4 18l5-12 4 8 3-5 4 9"/>', s.modalidade) + (s.horario ? meta('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', s.horario) : '') +
          (v.km ? meta('<path d="M3 17l6-6 4 4 8-8"/>', U.nf(v.km, 1) + ' km') : '') + (v.seg ? meta('<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>', U.tempo(v.seg)) : '') + '</p>' +
          (linhas.length ? '<ol class="hoje-etapas">' + linhas.join('') + '</ol>' : '') +
          (s.obs ? '<p class="hoje-obs">' + U.esc(s.obs) + '</p>' : '') + MEU.htmlRegistroHoje(atual, s) + '</div>';
      }).join('');
    }

    let semana = '';
    if (W) {
      const t = TRE.semana(W), marcaHoje = !W.inicio || TRE.ehAtual(W.inicio) ? hoje : null, rg = REG.semana(W);
      semana = '<section class="painel painel-semana"><div class="painel-topo"><h2>Sua <em>semana</em></h2>' +
        (semanas.length > 1 ? '<div class="abas abas-compactas" role="tablist">' + semanas.map(s => '<button type="button" role="tab" class="aba' + (s.id === W.id ? ' ativa' : '') + '" aria-selected="' + (s.id === W.id) + '" data-a="semana" data-id="' + U.esc(s.id) + '">' + U.esc(s.inicio ? TRE.faixa(s.inicio) : s.nome) + (TRE.ehAtual(s.inicio) ? ' · atual' : '') + '</button>').join('') + '</div>' : '') + '</div>' +
        '<p class="mudo">' + U.esc(W.nome) + (W.inicio ? ' · ' + TRE.faixa(W.inicio) : '') + '</p>' +
        '<div class="kpis"><div class="kpi"><b>' + U.nf(t.km, 1) + '</b><span>km planejados</span></div><div class="kpi"><b>' + U.nf(rg.kmFeito, 1) + '</b><span>km que você fez</span></div>' +
        '<div class="kpi"><b>' + (rg.feitas + rg.parciais) + ' de ' + rg.sessoes + '</b><span>treinos feitos</span></div><div class="kpi"><b>' + t.descanso + '</b><span>dias de descanso</span></div></div>' +
        (rg.pendentes ? '<div class="caixa info">Você tem ' + rg.pendentes + ' treino(s) de dias anteriores sem registro. Toque no treino para contar ao treinador como foi.</div>' : '') +
        '<div class="semana">' + TRE.DIAS.map(([k, nome, curto]) => {
          const d = W.dias[k] || { sessoes: [] }, v = TRE.dia(d);
          return '<section class="dia' + (k === marcaHoje ? ' hoje' : '') + (d.sessoes.length ? '' : ' descanso') + '"><header><h3><span class="dia-longo">' + nome + '</span><span class="dia-curto">' + curto + '</span>' +
            (W.inicio ? ' <span class="dia-data">' + TRE.faixa(TRE.dataDoDia(W.inicio, k)).slice(0, 5) + '</span>' : '') + (k === marcaHoje ? ' <small>hoje</small>' : '') + '</h3>' +
            (v.km ? '<span class="dia-vol">' + U.nf(v.km, 1) + ' km</span>' : '') + '</header>' +
            (d.sessoes.length ? d.sessoes.map((s, i) => SEMANA.htmlSessao(s, i, 'aluno', W, k)).join('') : '<p class="dia-livre">Descanso</p>') + '</section>';
        }).join('') + '</div>' +
        (W.obs ? '<div class="caixa info"><b>Recado do treinador:</b> ' + U.esc(W.obs) + '</div>' : '') + '</section>';
    }

    /* contagem regressiva para a próxima prova marcada pelo treinador */
    const alvo = PROVA.alvo(a.id), nDias = alvo ? PROVA.dias(alvo.data) : null;
    const contagem = alvo ? '<a class="contagem" href="#minha-evolucao">' + PROVA.htmlData(alvo.data) + '<div><small>Sua próxima prova</small><b>' + U.esc(alvo.nome) + '</b><span>' + PROVA.km(alvo) + ' · ' + U.esc(PROVA.dataLonga(alvo.data)) + (alvo.meta ? ' · meta ' + U.esc(alvo.meta) : '') + '</span></div>' +
      '<strong>' + (nDias === 0 ? 'Hoje!' : nDias + '<small>' + (nDias === 1 ? 'dia' : 'dias') + '</small>') + '</strong></a>' : '';
    const ritmos = a.ritmos ? '<section class="painel"><h2>Seus <em>ritmos</em></h2><div class="zonas">' + Object.keys(TRE.ZONA_FATOR).map(z => '<div class="zona-c z-' + z.toLowerCase() + '"><b>' + z + '</b><strong>' + U.esc(a.ritmos[z] || '–') + '</strong><small>/km</small><span>' + U.esc(TRE.ZONA_USO[z]) + '</span></div>').join('') + '</div><p class="nota">Quando o treino pedir uma zona, use este ritmo como referência.</p></section>' : '';
    el.innerHTML = MEU.semTreinador(a) + '<section class="hero"><div class="hero-topo"><h1>' + MEU.saudacao() + ', <em>' + U.esc(MEU.primeiroNome(a.nome)) + '.</em></h1>' +
      '<p>' + U.esc(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })) + (alvo ? ' · Rumo a ' + U.esc(alvo.nome) : a.provaAlvo ? ' · Rumo a ' + U.esc(a.provaAlvo) : '') + '</p></div>' + hero + '</section>' + contagem + semana + ritmos;

    el.addEventListener('click', e => {
      const b = e.target.closest('[data-a="semana"]');
      if (b) { MEU.st.semanaId = b.dataset.id; Rotas.atualiza(); }
      const r = e.target.closest('[data-a="registrar"]');
      if (r) {
        const w = DB.pega('semanas', r.dataset.semana), s = w && ((w.dias[r.dataset.dia] || {}).sessoes || []).find(x => x.id === r.dataset.sessao);
        if (s) REG.abrir(w, r.dataset.dia, s, () => Rotas.atualiza());
      }
    });
  },

  /* no bloco amarelo: botão para registrar o treino de hoje, ou o que já foi registrado */
  htmlRegistroHoje(W, s) {
    const r = REG.de(W.id, s.id), dia = TRE.hoje();
    const botao = rot => '<button type="button" class="btn escuro hero-b" data-a="registrar" data-semana="' + U.esc(W.id) + '" data-dia="' + dia + '" data-sessao="' + U.esc(s.id) + '">' + rot + '</button>';
    if (!r) return botao('Registrar como foi');
    return '<p class="hoje-registro">' + REG.selo(r.status) + ' ' + U.esc(REG.texto(r) || '') + '</p>' + botao('Editar registro');
  },


  /* depoimento do aluno para o site: só aparece lá depois que a administração aprova */
  htmlDepoimento(a) {
    const d = DB.todos('depoimentos').find(x => x.alunoId === a.id), st = d && { pendente: 'aguardando aprovação', aprovado: 'publicado no site', oculto: 'não publicado' }[d.status];
    return '<section class="painel"><h2>Seu <em>depoimento</em></h2><p class="mudo">Conte em poucas frases como está sendo treinar com a TCRUN. Com a sua autorização, ele pode aparecer no site, com o seu primeiro nome e a inicial do sobrenome.</p>' +
      '<textarea class="entrada" name="depoimento" rows="3" maxlength="400" aria-label="Seu depoimento">' + U.esc(d ? d.texto : '') + '</textarea>' +
      '<div class="barra-acoes"><button type="button" class="btn pri" data-a="depoimento">' + (d ? 'Atualizar depoimento' : 'Enviar e autorizar no site') + '</button>' + (st ? '<span class="selo' + (d.status === 'aprovado' ? ' ok' : '') + '">' + st + '</span>' : '') + '</div></section>';
  },

  /* ---------- minha conta (todos os perfis) ---------- */
  conta(el) {
    const u = CONTA.atual(), a = u.papel === 'aluno' ? MEU.aluno() : null, as = a && a.assinatura;
    let assin = '';
    if (u.papel === 'aluno') {
      /* o aluno vê só as próprias cobranças */
      const minhas = a ? DB.todos('cobrancas').filter(c => c.alunoId === a.id && c.status === 'aberta').sort((x, y) => x.vencimento.localeCompare(y.vencimento)) : [];
      const atr = minhas.filter(c => c.vencimento < U.hoje()), prox = minhas.find(c => c.vencimento >= U.hoje());
      const valor = as ? Math.max(0, (+as.preco || 0) - (+as.desconto || 0)) : 0, br = d => TRE.data(d).toLocaleDateString('pt-BR');
      assin = '<section class="painel"><h2>Minha <em>assinatura</em></h2>' + (as
        ? '<dl class="dados"><dt>Plano</dt><dd>' + U.esc(as.nome) + '</dd><dt>Valor</dt><dd>' + DINHEIRO(valor) + ' /' + U.esc(as.periodo) + '</dd><dt>Pagamento</dt><dd>' + U.esc(as.forma || '–') + '</dd><dt>Situação</dt><dd><span class="selo ' + (as.status === 'Ativa' ? 'ok' : 'alerta') + '">' + U.esc(as.status) + '</span></dd>' +
          '<dt>Assinante desde</dt><dd>' + new Date(as.desde).toLocaleDateString('pt-BR') + '</dd><dt>Próxima mensalidade</dt><dd>' + (prox ? br(prox.vencimento) + ' · ' + DINHEIRO(prox.valor) : 'nenhuma em aberto') + '</dd></dl>' +
          (atr.length ? '<div class="caixa erro">Você tem ' + atr.length + ' mensalidade(s) em atraso (' + DINHEIRO(U.soma(atr, c => c.valor)) + '). Fale com a TCRUN para regularizar.</div>' : '') +
          '<p class="nota">Pagamento simulado neste protótipo: nada foi cobrado.</p>'
        : '<p class="mudo">Seu acesso foi criado pela equipe da TCRUN.</p>') + '</section>';
    }
    el.innerHTML = UI.cabecalho('Minha', 'conta', 'Seus dados de acesso.') + '<div class="grade-2">' +
      '<section class="painel"><h2>Dados de <em>acesso</em></h2><dl class="dados"><dt>Nome</dt><dd>' + U.esc(u.nome) + '</dd><dt>E-mail</dt><dd>' + U.esc(u.email) + '</dd><dt>Perfil</dt><dd>' + U.esc(CONTA.PAPEIS[u.papel]) + '</dd>' +
      (a ? '<dt>Treinador</dt><dd>' + U.esc(a.treinadorId && DB.pega('usuarios', a.treinadorId) ? ACESSO.nomeTreinador(a.treinadorId) : 'sendo escolhido pela TCRUN') + '</dd>' : '') + '</dl>' +
      '<hr><h3>Trocar senha</h3><div class="form"><label class="campo"><span>Senha atual</span><input class="entrada" type="password" name="atual" autocomplete="current-password"></label>' +
      '<label class="campo"><span>Nova senha</span><input class="entrada" type="password" name="nova" autocomplete="new-password" minlength="6"></label></div>' +
      '<div class="barra-acoes"><button type="button" class="btn pri" data-a="senha">Salvar nova senha</button><span class="espaco"></span><button type="button" class="btn" data-a="sair">Sair da conta</button></div></section>' +
      (assin || '<section class="painel"><h2>Sobre o <em>acesso</em></h2><p class="mudo">Protótipo: as contas ficam salvas neste navegador. Com o servidor de login ligado, o acesso passa a funcionar em qualquer aparelho.</p></section>') + '</div>' + (a ? MEU.htmlDepoimento(a) : '');
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      if (b.dataset.a === 'sair') App.sair();
      if (b.dataset.a === 'depoimento') {
        const texto = $('[name="depoimento"]', el).value.trim();
        if (texto.length < 20) return UI.aviso('Escreva pelo menos uma ou duas frases.', 'erro');
        const ant = DB.todos('depoimentos').find(d => d.alunoId === a.id), partes = a.nome.replace(/\(.*\)/, '').trim().split(/\s+/);
        const nome = partes[0] + (partes.length > 1 ? ' ' + partes[partes.length - 1][0] + '.' : '') + (a.exemplo ? ' (exemplo)' : '');
        DB.salva('depoimentos', { ...(ant || {}), alunoId: a.id, nome, texto: texto.slice(0, 400), desde: String((a.assinatura && a.assinatura.desde) || a.criadoEm || U.hoje()).slice(0, 4), status: 'pendente' });
        UI.aviso('Obrigado! Seu depoimento vai para a TCRUN aprovar antes de aparecer no site.'); Rotas.atualiza();
      }
      if (b.dataset.a === 'senha') {
        const atual = $('[name="atual"]', el).value, nova = $('[name="nova"]', el).value;
        if (u.senha !== await CONTA.resumo(u.email, atual)) return UI.aviso('A senha atual não confere.', 'erro');
        try { await CONTA.trocarSenha(u.id, nova); } catch (err) { return UI.aviso(err.message, 'erro'); }
        $('[name="atual"]', el).value = ''; $('[name="nova"]', el).value = '';
        UI.aviso('Senha alterada.');
      }
    });
  }
};

Rotas.registra('meu-treino', { titulo: 'Meu treino', icone: 'corrida', menu: true, papeis: ['aluno'], livre: true, desenha: el => MEU.treino(el) });
Rotas.registra('minha-evolucao', { titulo: 'Minha evolução', icone: 'grafico', menu: true, papeis: ['aluno'], desenha: el => EVOL.minha(el) });
Rotas.registra('minha-conta', { titulo: 'Minha conta', icone: 'conta', menu: true, menuPapeis: ['aluno'], papeis: ['aluno', 'treinador', 'admin'], desenha: el => MEU.conta(el) });
