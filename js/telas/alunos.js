/* TCRUN — alunos: cadastro, lista e ficha (corpo, treino, ritmos, evolução e acesso ao app). */
'use strict';

const ALUNOS = {
  CAMPOS: [
    { k: 'nome', t: 'Nome completo', req: true, larga: true },
    { k: 'sexo', t: 'Sexo', tipo: 'select', opcoes: [['F', 'Feminino'], ['M', 'Masculino']] },
    { k: 'nasc', t: 'Data de nascimento', tipo: 'date' },
    { k: 'peso', t: 'Peso (kg)', tipo: 'number', passo: '0.1', min: 0 },
    { k: 'altura', t: 'Altura (cm)', tipo: 'number', passo: '1', min: 0 },
    { k: 'nivel', t: 'Nível na corrida', tipo: 'select', opcoes: UI.NIVEIS, dica: 'Organiza os alunos para a equipe. O aluno não vê o próprio nível.' },
    { k: 'provaAlvo', t: 'Prova alvo', ph: 'Ex.: 21 km · Meia de São Luís', larga: true },
    { k: 'email', t: 'E-mail', tipo: 'email' },
    { k: 'celular', t: 'Celular', tipo: 'tel' },
    { k: 'obs', t: 'Observações (lesões, restrições, histórico)', tipo: 'textarea', larga: true }
  ],

  ordenados() { return ACESSO.alunos().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); },

  /* o admin escolhe o treinador do aluno; o treinador cadastra sempre para si mesmo */
  campos() {
    if (CONTA.papel() !== 'admin') return ALUNOS.CAMPOS;
    const tr = { k: 'treinadorId', t: 'Treinador', tipo: 'select', larga: true, opcoes: [['', 'Sem treinador (escolher depois)']].concat(ACESSO.treinadores().map(t => [t.id, t.nome])) };
    return [ALUNOS.CAMPOS[0], tr, ...ALUNOS.CAMPOS.slice(1)];
  },

  editar(id, depois) {
    const u = CONTA.atual();
    const atual = id ? DB.pega('alunos', id) : { sexo: 'F', nivel: 'Iniciante', treinadorId: u.papel === 'treinador' ? u.id : '' };
    const campos = ALUNOS.campos();
    UI.janela(id ? 'Editar aluno' : 'Novo aluno', UI.form(campos, atual), {
      larga: true,
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'salvar', 'pri']],
      acoes: {
        salvar: j => {
          const o = UI.lerForm(j.el, campos);
          if (!o.nome) return UI.aviso('Preencha o nome do aluno.', 'erro');
          if (u.papel === 'treinador') o.treinadorId = atual.treinadorId || u.id;
          let r = DB.salva('alunos', { ...(atual || {}), ...o });
          /* peso mudou: entra no histórico (gráfico de evolução) */
          if (o.peso && +o.peso !== +(id ? atual.peso : 0)) r = EVOL.registraPeso(r, +o.peso);
          j.fechar();
          UI.aviso(id ? 'Aluno atualizado.' : 'Aluno cadastrado.');
          if (depois) depois(r); else Rotas.atualiza();
        }
      }
    });
  },

  async excluir(id) {
    const a = ACESSO.podeVer(id) ? DB.pega('alunos', id) : null;
    if (!a) return;
    const semanas = DB.todos('semanas').filter(s => s.alunoId === id);
    const extra = semanas.length ? ' Também serão apagadas ' + semanas.length + ' semana(s) de treino, os registros e as provas.' : '';
    if (!(await UI.confirma('Excluir ' + a.nome + '?' + extra, 'Excluir', true))) return;
    for (const s of semanas) delete DB.dados.semanas[s.id];
    for (const r of REG.doAluno(id)) delete DB.dados.registros[r.id];
    for (const p of PROVA.doAluno(id)) delete DB.dados.provas[p.id];
    const conta = ACESSO.contaDoAluno(id);
    if (conta) delete DB.dados.usuarios[conta.id];
    DB.remove('alunos', id);
    TURMA.tiraAluno(id);
    DB.gravar();
    UI.aviso('Aluno excluído.');
    Rotas.vai('alunos');
  },

  /* ---------- lista ---------- */
  lista(el) {
    const st = ALUNOS.st || (ALUNOS.st = { busca: '', nivel: '', turma: '' });
    const todos = ALUNOS.ordenados(), turmas = TURMA.todas();
    if (st.turma && !TURMA.pega(st.turma)) st.turma = '';
    el.innerHTML = UI.cabecalho('Alunos', 'da assessoria', U.nf(todos.length) + ' cadastrado(s)', '<button type="button" class="btn pri" data-a="novo">+ Novo aluno</button>') +
      (todos.length ? '<div class="filtros"><input class="entrada busca" type="search" placeholder="Buscar aluno pelo nome" value="' + U.esc(st.busca) + '" data-busca aria-label="Buscar aluno">' +
        '<div class="filtro-nivel" role="group" aria-label="Filtrar por nível">' + [['', 'Todos', todos.length]].concat(UI.NIVEIS.map(n => [n, n, todos.filter(a => a.nivel === n).length]), [['sem', 'Sem nível', todos.filter(a => !UI.NIVEIS.includes(a.nivel)).length]])
          .filter(([v, , n]) => v !== 'sem' || n).map(([v, t, n]) => '<button type="button" class="btn sm' + (st.nivel === v ? ' pri' : '') + '" data-nivel-filtro="' + U.esc(v) + '">' + U.esc(t) + ' <small>' + n + '</small></button>').join('') + '</div>' +
        (turmas.length ? '<div class="filtro-nivel filtro-turma" role="group" aria-label="Filtrar por turma"><span class="mudo">Turma:</span>' + [{ id: '', nome: 'Todas' }].concat(turmas).map(t => '<button type="button" class="btn sm' + (st.turma === t.id ? ' pri' : '') + '" data-turma-filtro="' + U.esc(t.id) + '">' + U.esc(t.nome) + (t.id ? ' <small>' + TURMA.membros(t).length + '</small>' : '') + '</button>').join('') + '</div>' : '') +
        '</div><div class="grade-alunos" data-lista></div>'
        : UI.vazio('Nenhum aluno ainda', 'Cadastre o primeiro aluno para montar o treino da semana.', '<button type="button" class="btn pri" data-a="novo">+ Cadastrar aluno</button>'));
    const pinta = () => {
      const box = $('[data-lista]', el);
      if (!box) return;
      const lista = todos.filter(a => U.norm(a.nome).includes(U.norm(st.busca)) && (!st.nivel || (st.nivel === 'sem' ? !UI.NIVEIS.includes(a.nivel) : a.nivel === st.nivel)) && (!st.turma || (TURMA.pega(st.turma).alunoIds || []).includes(a.id)));
      box.innerHTML = lista.length ? lista.map(ALUNOS.cartao).join('') : '<p class="mudo">Nenhum aluno encontrado.</p>';
    };
    pinta();
    el.addEventListener('input', e => { if (e.target.matches('[data-busca]')) { st.busca = e.target.value; pinta(); } });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (b && b.dataset.a === 'novo') ALUNOS.editar(null, r => Rotas.vai('aluno', r.id));
      const f = e.target.closest('[data-nivel-filtro]');
      if (f) { st.nivel = f.dataset.nivelFiltro; Rotas.atualiza(); }
      const ft = e.target.closest('[data-turma-filtro]');
      if (ft) { st.turma = ft.dataset.turmaFiltro; Rotas.atualiza(); }
    });
  },

  cartao(a) {
    const semanas = DB.todos('semanas').filter(s => s.alunoId === a.id).length;
    const id = U.idade(a.nasc), admin = CONTA.papel() === 'admin', semTr = !a.treinadorId || !DB.pega('usuarios', a.treinadorId);
    return '<a class="cartao-aluno" href="#aluno/' + encodeURIComponent(a.id) + '"><span class="avatar">' + U.esc(U.iniciais(a.nome)) + '</span><div><b>' + U.esc(a.nome) + '</b>' +
      '<small>' + [id != null ? id + ' anos' : '', a.peso ? U.nf(a.peso, 1) + ' kg' : '', a.provaAlvo || ''].filter(Boolean).map(U.esc).join(' · ') + '</small>' +
      '<span class="selos">' + UI.nivel(a.nivel) + TURMA.tags(a.id) + '<span class="selo ' + (semanas ? 'ok' : '') + '">' + semanas + ' semana(s)</span>' +
      (admin ? '<span class="selo' + (semTr ? ' alerta' : '') + '">' + U.esc(semTr ? 'sem treinador' : ACESSO.nomeTreinador(a.treinadorId)) + '</span>' : '') + '</span></div></a>';
  },

  /* ---------- ficha ---------- */
  /* título da ficha: o sobrenome vai em serifa itálica; o que estiver entre parênteses fica como está */
  tituloNome(nome) {
    const n = String(nome || '').trim(), m = n.match(/^(.*\S)\s+(\p{L}[\p{L}'-]*)((?:\s*\([^)]*\))*)$/u);
    return m ? [m[1], m[2] + m[3]] : [n, ''];
  },

  ficha(el, id) {
    const a = ACESSO.podeVer(id) ? DB.pega('alunos', id) : null;
    if (!a) { el.innerHTML = UI.vazio('Aluno não encontrado', 'Ele pode ter sido excluído.', '<a class="btn" href="#alunos">Ver alunos</a>'); return; }
    const id_ = U.idade(a.nasc);
    const semanas = DB.todos('semanas').filter(s => s.alunoId === id);
    const imc = a.peso && a.altura ? a.peso / Math.pow(a.altura / 100, 2) : null;
    el.innerHTML = '<a class="voltar" href="#alunos">‹ Alunos</a>' +
      UI.cabecalho(...ALUNOS.tituloNome(a.nome), [id_ != null ? id_ + ' anos' : '', a.sexo === 'M' ? 'Masculino' : 'Feminino', a.provaAlvo, CONTA.papel() === 'admin' ? 'Treinador: ' + ACESSO.nomeTreinador(a.treinadorId) : ''].filter(Boolean).map(U.esc).join(' · ') + ' ' + UI.nivel(a.nivel),
        '<button type="button" class="btn" data-a="editar">Editar</button><button type="button" class="btn perigo-txt" data-a="excluir">Excluir</button>') +
      '<div class="grade-2">' +
      '<section class="painel"><h2>Dados do <em>corredor</em></h2><dl class="dados">' +
      '<dt>Peso</dt><dd>' + (a.peso ? U.nf(a.peso, 1) + ' kg' : '–') + '</dd><dt>Altura</dt><dd>' + (a.altura ? U.nf(a.altura) + ' cm' : '–') + '</dd>' +
      '<dt>IMC</dt><dd>' + (imc ? U.nf(imc, 1) : '–') + '</dd><dt>Nível</dt><dd><select class="entrada seletor-nivel ' + UI.classeNivel(a.nivel) + '" data-trocar-nivel aria-label="Nível do aluno">' + (UI.NIVEIS.includes(a.nivel) ? '' : '<option value="">Sem nível</option>') + UI.NIVEIS.map(n => '<option' + (n === a.nivel ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></dd><dt>Turmas</dt><dd class="dd-turmas">' + (TURMA.tags(a.id) || '<span class="mudo">Nenhuma</span>') + ' <button type="button" class="btn sm" data-a="turmas">' + (TURMA.doAluno(a.id).length ? 'Mudar' : 'Colocar em turma') + '</button></dd><dt>Prova alvo</dt><dd>' + U.esc(a.provaAlvo || '–') + '</dd>' +
      '<dt>Contato</dt><dd>' + U.esc([a.celular, a.email].filter(Boolean).join(' · ') || '–') + '</dd></dl></section>' +
      '<section class="painel"><div class="painel-topo"><h2>Treino da <em>semana</em></h2><a class="btn sm" href="#treino-semanal/' + encodeURIComponent(id) + '">Abrir</a></div>' +
      (semanas.length ? '<ul class="lista-simples">' + SEMANA.semanasDo(id).slice(-5).reverse().map(s => { const t = TRE.semana(s); return '<li><a href="#treino-semanal/' + encodeURIComponent(id) + '">' + U.esc(s.nome) + '</a><span>' + (s.inicio ? TRE.faixa(s.inicio) + ' · ' : '') + U.nf(t.km, 1) + ' km · ' + t.diasTreino + ' dias de treino</span></li>'; }).join('') + '</ul>' : '<p class="mudo">Nenhuma semana ainda.</p>') + '</section>' +
      '</div>' + ALUNOS.htmlRitmos(a) +
      '<h2 class="secao-ficha">Histórico e <em>evolução</em></h2>' + EVOL.html(a) + ALUNOS.htmlAcesso(a) + (a.obs ? '<section class="painel"><h2>Observações</h2><p class="pre">' + U.esc(a.obs) + '</p></section>' : '');
    EVOL.eventos(el, a);
    el.addEventListener('change', e => {
      if (!e.target.matches('[data-trocar-nivel]')) return;
      DB.salva('alunos', { ...DB.pega('alunos', a.id), nivel: e.target.value });
      UI.aviso(a.nome + ' agora está como ' + e.target.value + '.'); Rotas.atualiza();
    });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      if (b.dataset.a === 'editar') ALUNOS.editar(id);
      if (b.dataset.a === 'excluir') ALUNOS.excluir(id);
      if (b.dataset.a === 'criar-acesso') ALUNOS.criarAcesso(a);
      if (b.dataset.a === 'ritmos') ALUNOS.editarRitmos(a);
      if (b.dataset.a === 'turmas') TURMA.turmasDoAluno(a);
      if (b.dataset.a === 'senha-aluno') ALUNOS.novaSenha(a);
      if (b.dataset.a === 'ativar-aluno') { const c = ACESSO.contaDoAluno(a.id); DB.salva('usuarios', { ...c, ativo: c.ativo === false }); UI.aviso(c.ativo === false ? 'Acesso reativado.' : 'Acesso desativado.'); Rotas.atualiza(); }
    });
  },

  /* ---------- ritmos por zona ---------- */
  htmlRitmos(a) {
    const r = a.ritmos || {}, t = a.teste;
    return '<section class="painel"><div class="painel-topo"><h2>Ritmos por <em>zona</em></h2><button type="button" class="btn sm' + (a.ritmos ? '' : ' pri') + '" data-a="ritmos">' + (a.ritmos ? 'Editar ritmos' : 'Definir ritmos') + '</button></div>' +
      (a.ritmos ? '<div class="zonas">' + Object.keys(TRE.ZONA_FATOR).map(z => '<div class="zona-c z-' + z.toLowerCase() + '"><b>' + z + '</b><strong>' + U.esc(r[z] || '–') + '</strong><small>/km</small><span>' + U.esc(TRE.ZONA_USO[z]) + '</span></div>').join('') + '</div>' +
        (t ? '<p class="nota">Pelo teste de ' + U.nf(t.km, t.km % 1 ? 1 : 0) + ' km em ' + U.esc(t.tempo) + (t.data ? ' (' + TRE.data(t.data).toLocaleDateString('pt-BR') + ')' : '') + '. Ao escolher a zona de uma etapa, o ritmo é preenchido sozinho.</p>' : '<p class="nota">Ao escolher a zona de uma etapa, o ritmo é preenchido sozinho.</p>')
        : '<p class="mudo">Cadastre os ritmos de Z1 a Z5, à mão ou calculados por um teste (ex.: 5 km na pista). Depois, ao escolher a zona de uma etapa, o ritmo do aluno já aparece.</p>') + '</section>';
  },

  editarRitmos(a) {
    const r = a.ritmos || {}, t = a.teste || { km: 5, tempo: '', data: U.hoje() }, zonas = Object.keys(TRE.ZONA_FATOR);
    const corpo = '<h3 class="rotulo-campos">Calcular por um teste</h3><div class="form">' +
      UI.campo({ k: 'km', t: 'Distância do teste (km)', ph: 'ex.: 5' }, String(t.km || '').replace('.', ',')) + UI.campo({ k: 'tempo', t: 'Tempo do teste', ph: 'mm:ss ou h:mm:ss' }, t.tempo) +
      UI.campo({ k: 'data', t: 'Data do teste', tipo: 'date' }, t.data) + '<div class="campo"><span>&nbsp;</span><button type="button" class="btn" data-j="calcular">Calcular as zonas</button></div></div>' +
      '<h3 class="rotulo-campos">Ritmo de cada zona (min/km)</h3><div class="form form-zonas">' + zonas.map(z => UI.campo({ k: 'z' + z, t: z + ' · ' + TRE.ZONA_USO[z], ph: 'm:ss' }, r[z])).join('') + '</div>' +
      '<p class="nota">O cálculo estima o tempo de 5 km pelo teste e tira cada zona como uma fração dessa velocidade (Z1 75 %, Z2 82 %, Z3 90 %, Z4 95 %, Z5 103 %). Ajuste à mão se quiser.</p>';
    UI.janela('Ritmos de ' + a.nome, corpo, {
      larga: true,
      botoes: (a.ritmos ? [['Apagar ritmos', 'apagar', 'perigo-txt']] : []).concat([['Cancelar', 'fechar'], ['Salvar ritmos', 'ok', 'pri']]),
      acoes: {
        calcular: j => {
          const km = U.num($('[name="km"]', j.el).value), seg = U.seg($('[name="tempo"]', j.el).value), z = TRE.ritmosDoTeste(km, seg);
          if (!z) return UI.aviso('Preencha a distância e o tempo do teste.', 'erro');
          for (const k in z) $('[name="z' + k + '"]', j.el).value = z[k];
          UI.aviso('Zonas calculadas. Confira e salve.', 'info');
        },
        ok: j => {
          const v = k => $('[name="' + k + '"]', j.el).value.trim(), ritmos = {};
          for (const z of zonas) { const x = v('z' + z); if (!x) continue; if (!/^\d{1,2}:\d{2}$/.test(x)) return UI.aviso('Ritmo de ' + z + ' no formato m:ss, ex.: 6:05.', 'erro'); ritmos[z] = x; }
          if (!Object.keys(ritmos).length) return UI.aviso('Preencha ao menos uma zona, ou calcule pelo teste.', 'erro');
          const km = U.num(v('km')), tempo = v('tempo');
          DB.salva('alunos', { ...DB.pega('alunos', a.id), ritmos, teste: km && U.seg(tempo) ? { km, tempo, data: v('data') } : null });
          j.fechar(); UI.aviso('Ritmos salvos.'); Rotas.atualiza();
        },
        apagar: j => { const c = { ...DB.pega('alunos', a.id) }; delete c.ritmos; delete c.teste; DB.salva('alunos', c); j.fechar(); Rotas.atualiza(); }
      }
    });
  },

  /* ---------- acesso do aluno ao app ---------- */
  htmlAcesso(a) {
    const c = ACESSO.contaDoAluno(a.id);
    const acesso = '<section class="painel"><h2>Acesso ao <em>app</em></h2>' +
      (c ? '<p>O aluno entra com <b>' + U.esc(c.email) + '</b> e vê o treino do dia, a semana, a evolução e as provas.' + (c.ativo === false ? ' <span class="selo alerta">acesso desativado</span>' : ' <span class="selo ok">ativo</span>') + '</p>' +
        '<div class="barra-acoes"><button type="button" class="btn sm" data-a="senha-aluno">Definir nova senha</button><button type="button" class="btn sm" data-a="ativar-aluno">' + (c.ativo === false ? 'Reativar acesso' : 'Desativar acesso') + '</button></div>'
        : '<p class="mudo">Este aluno ainda não tem login. Crie um para ele ver o treino no celular.</p><button type="button" class="btn pri" data-a="criar-acesso">Criar acesso do aluno</button>') + '</section>';
    /* valores e pagamentos: só a administração vê */
    if (CONTA.papel() !== 'admin') return acesso;
    const as = a.assinatura, cs = DB.todos('cobrancas').filter(x => x.alunoId === a.id);
    const atr = cs.filter(FIN.atrasada), prox = cs.filter(x => x.status === 'aberta' && !FIN.atrasada(x)).sort((x, y) => x.vencimento.localeCompare(y.vencimento))[0];
    const ult = cs.filter(x => x.status === 'paga').sort((x, y) => (y.pagoEm || '').localeCompare(x.pagoEm || ''))[0];
    const assin = as ? '<dl class="dados curto"><dt>Plano</dt><dd>' + U.esc(as.nome) + '</dd><dt>Valor</dt><dd>' + DINHEIRO(FIN.valor(as)) + ' /' + U.esc(as.periodo) + (+as.desconto ? ' <small class="mudo">(desconto ' + DINHEIRO(as.desconto) + ')</small>' : '') + '</dd>' +
      '<dt>Pagamento</dt><dd>' + U.esc(as.forma || '–') + ' · vence dia ' + FIN.vencDia(as) + '</dd><dt>Situação</dt><dd>' + U.esc(as.status) + '</dd>' +
      '<dt>Último pagamento</dt><dd>' + (ult ? FIN.dataBr(ult.pagoEm) + ' · ' + DINHEIRO(ult.valor) : '–') + '</dd><dt>Próxima cobrança</dt><dd>' + (prox ? FIN.dataBr(prox.vencimento) + ' · ' + DINHEIRO(prox.valor) : '–') + '</dd></dl>' +
      (atr.length ? '<div class="caixa erro">' + atr.length + ' mensalidade(s) em atraso: ' + DINHEIRO(U.soma(atr, x => x.valor)) + '.</div>' : '') : '<p class="mudo">Sem plano definido. Defina o plano para o financeiro gerar as mensalidades.</p>';
    return '<div class="grade-2">' + acesso + '<section class="painel"><div class="painel-topo"><h2>Assinatura</h2><a class="btn sm" href="#financeiro/assinaturas">Financeiro</a></div>' + assin + '</section></div>';
  },

  criarAcesso(a) {
    const defs = [{ k: 'email', t: 'E-mail de login', tipo: 'email', req: true, larga: true }, { k: 'senha', t: 'Senha inicial', tipo: 'text', req: true, larga: true, dica: 'Pelo menos 6 caracteres. Passe para o aluno; ele pode trocar em Minha conta.' }];
    UI.janela('Criar acesso de ' + a.nome, UI.form(defs, { email: a.email || '' }), {
      botoes: [['Cancelar', 'fechar'], ['Criar acesso', 'ok', 'pri']],
      acoes: {
        ok: async j => {
          const o = UI.lerForm(j.el, defs);
          try { await CONTA.criar({ nome: a.nome, email: o.email, senha: o.senha, papel: 'aluno', alunoId: a.id }); }
          catch (e) { return UI.aviso(e.message, 'erro'); }
          if (!a.email) DB.salva('alunos', { ...a, email: CONTA.limpaEmail(o.email) });
          j.fechar(); UI.aviso('Acesso criado.'); Rotas.atualiza();
        }
      }
    });
  },

  novaSenha(a) {
    const c = ACESSO.contaDoAluno(a.id), defs = [{ k: 'senha', t: 'Nova senha', tipo: 'text', req: true, larga: true, dica: 'Pelo menos 6 caracteres.' }];
    UI.janela('Nova senha de ' + a.nome, UI.form(defs), {
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      acoes: { ok: async j => { try { await CONTA.trocarSenha(c.id, UI.lerForm(j.el, defs).senha); } catch (e) { return UI.aviso(e.message, 'erro'); } j.fechar(); UI.aviso('Senha alterada.'); } }
    });
  }
};

Rotas.registra('alunos', { titulo: 'Alunos', icone: 'alunos', menu: true, desenha: el => ALUNOS.lista(el) });
Rotas.registra('aluno', { titulo: 'Aluno', desenha: (el, id) => ALUNOS.ficha(el, id), menuDe: 'alunos' });
