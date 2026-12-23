/* TCRUN — treinos prontos: uma biblioteca de sessões (intervalado, longão, fortalecimento…) que o treinador
   coloca no dia de um aluno com um clique, além de montar a sessão à mão.
   Os treinos da TCRUN vêm no código e não mudam (dá para duplicar e editar a cópia); os da equipe ficam
   na coleção "treinos". As etapas guardam só a zona: ao usar, cada aluno recebe o próprio ritmo daquela zona. */
'use strict';

const PRONTO = {
  st: { nivel: '', grupo: '', busca: '' },
  GRUPOS: [['etapas', 'Corrida e cardio'], ['exercicios', 'Força e mobilidade']],

  /* ---------- biblioteca da TCRUN ---------- */
  PADRAO: (() => {
    const e = (etapa, o = {}) => ({ etapa, reps: 1, dist: '', tempo: '', ritmo: '', zona: '', obs: '', ...o });
    const x = (nome, series, reps, o = {}) => ({ nome, series, reps, carga: '', descanso: '45s', obs: '', ...o });
    const t = (id, nome, nivel, descricao, modalidade, titulo, itens, obs = '') => ({
      id: 'tcrun-' + id, padrao: true, nome, nivel, descricao,
      sessao: { modalidade, titulo, horario: '', obs, etapas: TRE.tipoDe(modalidade) === 'etapas' ? itens : [], exercicios: TRE.tipoDe(modalidade) === 'exercicios' ? itens : [] }
    });
    const aq = (o) => e('Aquecimento', { zona: 'Z1', ...o }), dq = (o) => e('Desaquecimento', { zona: 'Z1', ...o });
    return [
      /* iniciante */
      t('corre-caminha-20', 'Corre e caminha · 20 min', 'Iniciante', 'Primeiras semanas: 1 minuto correndo, 1 minuto e meio caminhando.', 'Corrida', 'Corre e caminha',
        [aq({ tempo: '5:00', obs: 'caminhada' }), e('Tiro', { reps: 8, tempo: '1:00', zona: 'Z2', obs: '1:30 caminhando entre as corridas' }), dq({ tempo: '5:00', obs: 'caminhada' })]),
      t('corre-caminha-30', 'Corre e caminha · 30 min', 'Iniciante', 'Evolução do corre e caminha: blocos de 3 minutos correndo.', 'Corrida', 'Corre e caminha',
        [aq({ tempo: '5:00', obs: 'caminhada' }), e('Tiro', { reps: 5, tempo: '3:00', zona: 'Z2', obs: '2:00 caminhando entre as corridas' }), dq({ tempo: '5:00', obs: 'caminhada' })]),
      t('rodagem-3', 'Rodagem leve · 3 km', 'Iniciante', 'Corrida contínua e confortável, dá para conversar.', 'Corrida', 'Rodagem leve',
        [e('Principal', { dist: '3', zona: 'Z2', obs: 'se cansar, caminhe 1 minuto e volte' })]),
      t('continua-25', 'Corrida contínua · 25 min', 'Iniciante', 'Primeira corrida sem pausas para caminhar.', 'Corrida', 'Rodagem leve',
        [e('Principal', { tempo: '25:00', zona: 'Z2' })]),
      t('caminhada-40', 'Caminhada ativa · 40 min', 'Iniciante', 'Dia leve ou de recuperação para quem está começando.', 'Caminhada', 'Regenerativo',
        [e('Principal', { tempo: '40:00', zona: 'Z1', obs: 'passo firme' })]),
      /* intermediário */
      t('rodagem-6', 'Rodagem leve · 6 km', 'Intermediário', 'Base aeróbica.', 'Corrida', 'Rodagem leve', [e('Principal', { dist: '6', zona: 'Z2' })]),
      t('rodagem-8', 'Rodagem · 8 km', 'Intermediário', 'Volume aeróbico do meio da semana.', 'Corrida', 'Rodagem leve', [e('Principal', { dist: '8', zona: 'Z2' })]),
      t('intervalado-800', 'Intervalado · 6 × 800 m', 'Intermediário', 'Velocidade e VO2: tiros de 800 m com recuperação trotando.', 'Corrida', 'Intervalado',
        [aq({ dist: '2' }), e('Tiro', { reps: 6, dist: '0.8', zona: 'Z5', obs: '2:00 trotando entre os tiros' }), dq({ dist: '1' })]),
      t('tempo-5', 'Tempo run · 5 km', 'Intermediário', 'Ritmo de limiar, forte mas sustentável.', 'Corrida', 'Tempo run',
        [aq({ dist: '2' }), e('Principal', { dist: '5', zona: 'Z4' }), dq({ dist: '1' })]),
      t('fartlek-10x1', 'Fartlek · 10 × 1 min', 'Intermediário', 'Variação de ritmo: 1 minuto forte, 1 minuto leve.', 'Corrida', 'Fartlek',
        [aq({ tempo: '10:00' }), e('Tiro', { reps: 10, tempo: '1:00', zona: 'Z4', obs: '1:00 leve entre os tiros' }), dq({ tempo: '10:00' })]),
      t('progressivo-8', 'Progressivo · 8 km', 'Intermediário', 'Começa leve e termina forte.', 'Corrida', 'Progressivo',
        [e('Principal', { dist: '3', zona: 'Z2' }), e('Principal', { dist: '3', zona: 'Z3' }), e('Principal', { dist: '2', zona: 'Z4' })]),
      t('longao-12', 'Longão · 12 km', 'Intermediário', 'Treino longo do fim de semana para 10 km e meia.', 'Corrida', 'Longão',
        [e('Principal', { dist: '12', zona: 'Z2', obs: 'hidratar a cada 20 minutos' })]),
      t('regenerativo-30', 'Regenerativo · 30 min', 'Intermediário', 'Dia seguinte a treino forte ou prova.', 'Corrida', 'Regenerativo', [e('Principal', { tempo: '30:00', zona: 'Z1' })]),
      /* avançado */
      t('intervalado-1k', 'Intervalado · 5 × 1 km', 'Avançado', 'Tiros de 1 km com 2 minutos de recuperação.', 'Corrida', 'Intervalado',
        [aq({ dist: '3' }), e('Tiro', { reps: 5, dist: '1', zona: 'Z5', obs: '2:00 trotando entre os tiros' }), dq({ dist: '2' })]),
      t('intervalado-400', 'Intervalado · 10 × 400 m', 'Avançado', 'Velocidade: tiros curtos com recuperação de 1:30.', 'Corrida', 'Intervalado',
        [aq({ dist: '3' }), e('Tiro', { reps: 10, dist: '0.4', zona: 'Z5', obs: '1:30 trotando entre os tiros' }), dq({ dist: '2' })]),
      t('tempo-8', 'Tempo run · 8 km', 'Avançado', 'Limiar longo para meia e maratona.', 'Corrida', 'Tempo run',
        [aq({ dist: '2' }), e('Principal', { dist: '8', zona: 'Z4' }), dq({ dist: '2' })]),
      t('subidas-8x200', 'Subidas · 8 × 200 m', 'Avançado', 'Força específica: subida forte, descida trotando.', 'Corrida', 'Subidas',
        [aq({ dist: '3' }), e('Tiro', { reps: 8, dist: '0.2', zona: 'Z5', obs: 'subida forte, desce trotando' }), dq({ dist: '2' })]),
      t('longao-18', 'Longão · 18 km com final forte', 'Avançado', 'Longão com os últimos 3 km em ritmo de prova.', 'Corrida', 'Longão',
        [e('Principal', { dist: '15', zona: 'Z2' }), e('Principal', { dist: '3', zona: 'Z3', obs: 'ritmo de prova' })], 'Levar gel e água.'),
      t('longao-25', 'Longão · 25 km', 'Avançado', 'Preparação para maratona.', 'Corrida', 'Longão',
        [e('Principal', { dist: '25', zona: 'Z2', obs: 'gel a cada 40 minutos' })]),
      /* força e mobilidade */
      t('forca-inferiores', 'Fortalecimento · membros inferiores', 'Todos', 'Prevenção de lesões: pernas, glúteos e panturrilhas.', 'Fortalecimento', 'Membros inferiores',
        [x('Agachamento livre', 3, 12), x('Afundo alternado', 3, '10 cada perna'), x('Ponte de glúteo', 3, 15), x('Panturrilha em pé', 3, 20), x('Prancha frontal', 3, '30s')]),
      t('core', 'Core para corredores', 'Todos', 'Abdômen e lombar fortes para manter a postura no fim da prova.', 'Fortalecimento', 'Core',
        [x('Prancha frontal', 3, '40s'), x('Prancha lateral', 3, '30s cada lado'), x('Dead bug', 3, 12), x('Bird dog', 3, '10 cada lado'), x('Abdominal infra', 3, 15)]),
      t('educativos', 'Educativos de corrida', 'Todos', 'Técnica de corrida: fazer antes do treino principal.', 'Fortalecimento', 'Educativos',
        [x('Skipping alto', 4, '20 m', { descanso: 'volta andando' }), x('Anfersen (calcanhar no glúteo)', 4, '20 m', { descanso: 'volta andando' }), x('Dribling', 4, '20 m', { descanso: 'volta andando' }), x('Hopserlauf', 4, '20 m', { descanso: 'volta andando' })]),
      t('mobilidade', 'Mobilidade pós-treino', 'Todos', 'Soltar quadril, posterior e panturrilha depois de correr.', 'Mobilidade', 'Mobilidade',
        [x('Rotação de quadril 90/90', 2, 10, { descanso: '20s' }), x('Alongamento de flexor de quadril', 2, '30s cada lado', { descanso: '20s' }), x('Panturrilha na parede', 2, '30s cada lado', { descanso: '20s' }), x('Gato-camelo', 2, 10, { descanso: '20s' }), x('Posterior de coxa', 2, '30s cada lado', { descanso: '20s' })])
    ];
  })(),

  todos() { return PRONTO.PADRAO.concat(DB.todos('treinos').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))); },
  pega(id) { return PRONTO.PADRAO.find(t => t.id === id) || DB.pega('treinos', id); },
  podeEditar(t) { return !t.padrao && (CONTA.papel() === 'admin' || t.autorId === CONTA.atual().id); },
  grupo(t) { return TRE.tipoDe(t.sessao.modalidade); },
  resumo(t) {
    const s = t.sessao, v = TRE.sessao(s);
    return [s.modalidade, v.km ? U.nf(v.km, 1) + ' km' : '', v.seg ? '~' + U.tempo(v.seg) : '', PRONTO.grupo(t) === 'exercicios' ? (s.exercicios || []).length + ' exercícios' : ''].filter(Boolean).join(' · ');
  },
  filtra(lista, st) {
    return lista.filter(t => (!st.nivel || t.nivel === st.nivel || t.nivel === 'Todos') && (!st.grupo || PRONTO.grupo(t) === st.grupo) &&
      (!st.busca || U.norm(t.nome + ' ' + (t.descricao || '') + ' ' + t.sessao.titulo).includes(U.norm(st.busca))));
  },

  /* cópia para colocar num dia: ids novos e o ritmo do aluno em cada etapa com zona */
  copia(sessao, aluno) {
    const s = U.copia(sessao);
    s.id = U.id();
    for (const e of s.etapas || []) { e.id = U.id(); const r = TRE.ritmoDaZona(aluno, e.zona); if (r) e.ritmo = r; }
    for (const x of s.exercicios || []) x.id = U.id();
    return s;
  },
  /* ao guardar na biblioteca, tira os ritmos das etapas com zona (cada aluno recebe o seu) */
  limpa(s) {
    const c = U.copia(s);
    delete c.id; c.horario = '';
    for (const e of c.etapas || []) { delete e.id; if (e.zona) e.ritmo = ''; }
    for (const x of c.exercicios || []) delete x.id;
    return c;
  },

  /* ---------- peças de tela ---------- */
  htmlFiltros(st) {
    const chip = (k, v, t) => '<button type="button" class="btn sm' + (st[k] === v ? ' pri' : '') + '" data-pf="' + k + '" data-v="' + U.esc(v) + '">' + U.esc(t) + '</button>';
    return '<div class="filtros pronto-filtros"><input class="entrada busca" type="search" placeholder="Buscar treino (ex.: intervalado, longão, core)" value="' + U.esc(st.busca) + '" data-pf-busca aria-label="Buscar treino pronto">' +
      '<div class="filtro-nivel" role="group" aria-label="Nível">' + chip('nivel', '', 'Todos os níveis') + UI.NIVEIS.map(n => chip('nivel', n, n)).join('') + '</div>' +
      '<div class="filtro-nivel" role="group" aria-label="Tipo">' + chip('grupo', '', 'Tudo') + PRONTO.GRUPOS.map(([v, t]) => chip('grupo', v, t)).join('') + '</div></div>';
  },

  htmlCartao(t, acoes) {
    return '<article class="painel pronto-cartao mod-' + U.esc(U.norm(t.sessao.modalidade)) + '" data-pronto="' + U.esc(t.id) + '"><div class="painel-topo"><h3>' + U.esc(t.nome) + '</h3>' + (t.nivel === 'Todos' ? '<span class="tag-nivel n-todos">Todos os níveis</span>' : UI.nivel(t.nivel)) + '</div>' +
      '<p class="pronto-resumo">' + U.esc(PRONTO.resumo(t)) + '</p>' + (t.descricao ? '<p class="mudo pronto-desc">' + U.esc(t.descricao) + '</p>' : '') +
      SEMANA.htmlSessao(t.sessao, 0, 'leitura') +
      '<p class="nota">' + (t.padrao ? 'Biblioteca TCRUN' : 'Criado por ' + U.esc((DB.pega('usuarios', t.autorId) || { nome: 'equipe' }).nome)) + '</p>' +
      '<div class="barra-acoes">' + acoes + '</div></article>';
  },

  /* ---------- no editor da semana: escolher um treino pronto para o dia ---------- */
  escolher(dia) {
    const W = SEMANA.W, aluno = SEMANA.ehModelo() ? null : DB.pega('alunos', W.alunoId);
    const st = { nivel: aluno && UI.NIVEIS.includes(aluno.nivel) ? aluno.nivel : '', grupo: '', busca: '' }, nomeDia = TRE.DIAS.find(d => d[0] === dia)[1];
    const noDia = (['sab', 'dom'].includes(dia) ? 'no ' : 'na ') + nomeDia.split('-')[0].toLowerCase();
    const corpo = () => {
      const lista = PRONTO.filtra(PRONTO.todos(), st);
      return (aluno ? '<p class="nota">' + U.esc(aluno.nome) + ' ' + UI.nivel(aluno.nivel) + (aluno.ritmos ? ' · as etapas com zona recebem os ritmos de ' + U.esc(aluno.nome.split(' ')[0]) : ' · sem ritmos cadastrados: as etapas ficam só com a zona') + '.</p>' : '') +
        PRONTO.htmlFiltros(st) +
        (lista.length ? '<div class="pronto-lista">' + lista.map(t => PRONTO.htmlCartao(t, '<button type="button" class="btn sm pri" data-j="usar" data-id="' + U.esc(t.id) + '">Colocar ' + U.esc(noDia) + '</button>')).join('') + '</div>'
          : '<p class="mudo">Nenhum treino com esses filtros.</p>');
    };
    UI.janela('Treino pronto · ' + nomeDia, corpo(), {
      larga: true,
      aoAbrir: j => {
        const repinta = () => { const y = $('.janela-corpo', j.el).scrollTop; $('.janela-corpo', j.el).innerHTML = corpo(); $('.janela-corpo', j.el).scrollTop = y; };
        j.el.addEventListener('click', e => { const b = e.target.closest('[data-pf]'); if (b) { st[b.dataset.pf] = b.dataset.v; repinta(); } });
        j.el.addEventListener('input', e => { if (e.target.matches('[data-pf-busca]')) { st.busca = e.target.value; const pos = e.target.selectionStart; repinta(); const c = $('[data-pf-busca]', j.el); c.focus(); c.setSelectionRange(pos, pos); } });
      },
      acoes: {
        usar: (j, b) => {
          const t = PRONTO.pega(b.dataset.id), s = PRONTO.copia(t.sessao, aluno);
          W.dias[dia].sessoes.push(s);
          W.dias[dia].sessoes.sort((a, c) => (a.horario || '99').localeCompare(c.horario || '99'));
          SEMANA.salvar(); j.fechar(); SEMANA.pinta();
          UI.aviso('"' + t.nome + '" colocado ' + noDia + (aluno && aluno.ritmos && (s.etapas || []).some(e => e.zona) ? ', com os ritmos de ' + aluno.nome.split(' ')[0] : '') + '. Toque na sessão para ajustar.');
        }
      }
    });
  },

  /* ---------- guardar uma sessão na biblioteca ---------- */
  info(t, ok) {
    const defs = [
      { k: 'nome', t: 'Nome do treino', req: true, larga: true, ph: 'Ex.: Intervalado 8 × 400 m' },
      { k: 'nivel', t: 'Nível', tipo: 'select', opcoes: ['Todos'].concat(UI.NIVEIS) },
      { k: 'descricao', t: 'Descrição curta', larga: true, ph: 'Para que serve, quando usar' }
    ];
    UI.janela(t.id ? 'Nome e nível do treino' : 'Salvar como treino pronto', UI.form(defs, t) + (t.id ? '' : '<p class="nota">Fica na biblioteca de toda a equipe. Os ritmos saem e ficam só as zonas: cada aluno recebe o próprio ritmo ao usar.</p>'), {
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      acoes: { ok: j => { const o = UI.lerForm(j.el, defs); if (!o.nome) return UI.aviso('Dê um nome ao treino.', 'erro'); j.fechar(); ok(o); } }
    });
  },

  deSessao(s, aluno, depois) {
    PRONTO.info({ nome: s.titulo || s.modalidade, nivel: aluno && UI.NIVEIS.includes(aluno.nivel) ? aluno.nivel : 'Todos', descricao: '' }, o => {
      DB.salva('treinos', { ...o, sessao: PRONTO.limpa(s), autorId: CONTA.atual().id });
      UI.aviso('Treino "' + o.nome + '" salvo na biblioteca.');
      if (depois) depois();
    });
  },

  duplicar(t) {
    const c = DB.salva('treinos', { nome: t.nome + ' (cópia)', nivel: t.nivel, descricao: t.descricao || '', sessao: PRONTO.limpa(t.sessao), autorId: CONTA.atual().id });
    UI.aviso('Cópia criada: agora é sua e pode ser editada.');
    return c;
  },

  editarSessao(t) {
    SEMANA.editar(null, null, { sessao: t.sessao, titulo: 'Editar treino · ' + t.nome, salvar: s => { DB.salva('treinos', { ...DB.pega('treinos', t.id), sessao: PRONTO.limpa(s) }); UI.aviso('Treino salvo.'); Rotas.atualiza(); } });
  },

  /* ---------- colocar direto em vários alunos (ex.: treino coletivo de sábado) ---------- */
  aplicar(t) {
    const alunos = ACESSO.alunos().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (!alunos.length) return UI.aviso('Cadastre um aluno primeiro.', 'info');
    const corpo = '<p>Coloca <b>' + U.esc(t.nome) + '</b> (' + U.esc(PRONTO.resumo(t)) + ') no dia escolhido de cada aluno marcado. Se o aluno não tiver semana nesse dia, ela é criada.</p>' +
      UI.checksAlunos(alunos, [], a => a.ritmos ? ' <small class="mudo">· com ritmos</small>' : '') +
      '<div class="form"><label class="campo"><span>Dia</span><input class="entrada" type="date" name="data" value="' + U.hoje() + '"></label>' +
      '<label class="campo"><span>Horário (opcional)</span><input class="entrada" type="time" name="horario"></label></div>';
    UI.janela('Colocar em alunos', corpo, {
      larga: true,
      botoes: [['Cancelar', 'fechar'], ['Colocar treino', 'ok', 'pri']],
      acoes: {
        ok: j => {
          const ids = $$('.checks-alunos input:checked', j.el).map(c => c.value), data = $('[name=data]', j.el).value, hora = $('[name=horario]', j.el).value;
          if (!ids.length) return UI.aviso('Marque ao menos um aluno.', 'erro');
          if (!data) return UI.aviso('Escolha o dia.', 'erro');
          const ini = TRE.segunda(data), dia = TRE.DIAS[(TRE.data(data).getDay() + 6) % 7][0];
          let criadas = 0;
          for (const id of ids) {
            const a = DB.pega('alunos', id);
            let W = SEMANA.semanasDo(id).find(w => w.inicio === ini);
            if (!W) { W = { alunoId: id, nome: 'Semana de ' + TRE.faixa(ini).slice(0, 5), inicio: ini, dias: TRE.semanaVazia(), obs: '' }; criadas++; }
            const s = PRONTO.copia(t.sessao, a);
            if (hora) s.horario = hora;
            W.dias[dia].sessoes.push(s);
            W.dias[dia].sessoes.sort((x, y) => (x.horario || '99').localeCompare(y.horario || '99'));
            DB.salva('semanas', W);
          }
          j.fechar();
          UI.aviso('"' + t.nome + '" colocado para ' + ids.length + ' aluno(s) em ' + TRE.data(data).toLocaleDateString('pt-BR') + (criadas ? ' (' + criadas + ' semana(s) nova(s))' : '') + '.');
        }
      }
    });
  },

  /* ---------- tela da biblioteca (aba de Modelos) ---------- */
  lista(el) {
    const st = PRONTO.st, todos = PRONTO.todos();
    el.innerHTML = UI.cabecalho('Treinos', 'prontos', 'Sessões prontas para colocar no dia de qualquer aluno. No Treino da semana, use "+ Treino pronto" em cada dia.', '<button type="button" class="btn pri" data-p="novo">+ Novo treino</button>') +
      MODELO.abas('treinos') + '<div data-filtros>' + PRONTO.htmlFiltros(st) + '</div><div data-lista></div>';
    const pinta = () => {
      const lista = PRONTO.filtra(todos, st);
      $('[data-lista]', el).innerHTML = lista.length ? '<div class="pronto-lista grande">' + lista.map(t => PRONTO.htmlCartao(t,
        '<button type="button" class="btn sm pri" data-p="aplicar">Colocar em alunos</button>' +
        (PRONTO.podeEditar(t) ? '<button type="button" class="btn sm" data-p="editar">Editar treino</button><button type="button" class="btn sm" data-p="info">Nome e nível</button><button type="button" class="btn sm perigo-txt" data-p="excluir">Excluir</button>'
          : '<button type="button" class="btn sm" data-p="duplicar">' + (t.padrao ? 'Duplicar e editar' : 'Duplicar') + '</button>'))).join('') + '</div>'
        : UI.vazio('Nenhum treino com esses filtros', 'Mude os filtros ou crie um treino novo.');
    };
    pinta();
    el.addEventListener('input', e => { if (e.target.matches('[data-pf-busca]')) { st.busca = e.target.value; pinta(); } });
    el.addEventListener('click', async e => {
      const f = e.target.closest('[data-pf]');
      if (f) { st[f.dataset.pf] = f.dataset.v; $('[data-filtros]', el).innerHTML = PRONTO.htmlFiltros(st); pinta(); return; }
      const b = e.target.closest('[data-p]');
      if (!b) return;
      const t = b.closest('[data-pronto]') && PRONTO.pega(b.closest('[data-pronto]').dataset.pronto), a = b.dataset.p;
      if (a === 'novo') SEMANA.editar(null, null, { titulo: 'Novo treino pronto', salvar: s => PRONTO.deSessao(s, null, () => Rotas.atualiza()) });
      else if (a === 'aplicar') PRONTO.aplicar(t);
      else if (a === 'duplicar') { const c = PRONTO.duplicar(t); Rotas.atualiza(); PRONTO.editarSessao(c); }
      else if (a === 'editar') PRONTO.editarSessao(t);
      else if (a === 'info') PRONTO.info(t, o => { DB.salva('treinos', { ...t, ...o }); UI.aviso('Treino salvo.'); Rotas.atualiza(); });
      else if (a === 'excluir' && await UI.confirma('Excluir o treino "' + t.nome + '" da biblioteca? Os treinos já colocados nos alunos continuam.', 'Excluir', true)) { DB.remove('treinos', t.id); UI.aviso('Treino excluído.'); Rotas.atualiza(); }
    });
  }
};

Rotas.registra('treinos-prontos', { titulo: 'Treinos prontos', menuDe: 'modelos', desenha: el => PRONTO.lista(el) });
