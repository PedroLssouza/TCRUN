/* TCRUN — modelos de semana: uma biblioteca de semanas prontas ("Base 5 km · iniciante", "Pico 21 km"…)
   que a equipe inteira usa. Aplicar um modelo cria uma semana nova para cada aluno escolhido; as etapas
   com zona recebem o ritmo daquele aluno (Ritmos por zona, na ficha). Quem criou ou o admin pode editar. */
'use strict';

const MODELO = {
  NIVEIS: ['Iniciante', 'Intermediário', 'Avançado', 'Todos'],

  todos() { return DB.todos('modelos').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); },
  podeEditar(m) { const u = CONTA.atual(); return u.papel === 'admin' || m.autorId === u.id; },
  copiaDias(dias) { const c = U.copia(dias); for (const k in c) (c[k].sessoes || []).forEach(s => { s.id = U.id(); }); return c; },
  resumo(m) { const t = TRE.semana(m); return U.nf(t.km, 1) + ' km · ' + t.sessoes + ' sessões · ' + t.diasTreino + ' dias de treino'; },

  /* nome, descrição e nível */
  info(m, ok) {
    const defs = [{ k: 'nome', t: 'Nome do modelo', req: true, larga: true, ph: 'Ex.: Base 10 km · intermediário' }, { k: 'nivel', t: 'Nível', tipo: 'select', opcoes: MODELO.NIVEIS }, { k: 'descricao', t: 'Para quem é / objetivo', tipo: 'textarea', larga: true, linhas: 2 }];
    UI.janela(m.id ? 'Dados do modelo' : 'Novo modelo', UI.form(defs, m), {
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      acoes: { ok: j => { const o = UI.lerForm(j.el, defs); if (!o.nome) return UI.aviso('Dê um nome ao modelo.', 'erro'); j.fechar(); ok(o); } }
    });
  },

  novo() { MODELO.info({ nivel: 'Todos' }, o => { const m = DB.salva('modelos', { ...o, dias: TRE.semanaVazia(), obs: '', autorId: CONTA.atual().id }); Rotas.vai('modelo', m.id); }); },

  /* da semana de um aluno para a biblioteca (os ritmos ficam, mas são trocados pelos do aluno ao aplicar) */
  deSemana(W) {
    MODELO.info({ nome: W.nome, nivel: 'Todos' }, o => {
      const m = DB.salva('modelos', { ...o, dias: MODELO.copiaDias(W.dias), obs: W.obs || '', autorId: CONTA.atual().id });
      UI.aviso('Modelo "' + m.nome + '" salvo na biblioteca.');
    });
  },

  /* escolher um modelo para aplicar ao aluno aberto na tela de treino */
  escolher(alunoId) {
    const ms = MODELO.todos();
    if (!ms.length) return UI.aviso('Ainda não há modelos. Salve uma semana como modelo ou crie um em Modelos.', 'info');
    UI.janela('Usar um modelo', '<ul class="lista-modelos">' + ms.map(m => '<li><button type="button" class="modelo-opcao" data-j="pega" data-id="' + U.esc(m.id) + '"><b>' + U.esc(m.nome) + '</b><small>' + U.esc([m.nivel, MODELO.resumo(m)].filter(Boolean).join(' · ')) + '</small>' + (m.descricao ? '<span>' + U.esc(m.descricao) + '</span>' : '') + '</button></li>').join('') + '</ul>', {
      larga: true,
      acoes: { pega: (j, b) => { j.fechar(); MODELO.aplicar(DB.pega('modelos', b.dataset.id), [alunoId]); } }
    });
  },

  /* aplica a um ou mais alunos: cria uma semana nova para cada um */
  aplicar(m, preSel = []) {
    const alunos = ACESSO.alunos().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (!alunos.length) return UI.aviso('Cadastre um aluno primeiro.', 'info');
    const corpo = '<p>Cria a semana <b>' + U.esc(m.nome) + '</b> (' + U.esc(MODELO.resumo(m)) + ') para cada aluno marcado.</p>' +
      UI.checksAlunos(alunos, preSel, a => a.ritmos ? ' <small class="mudo">· com ritmos</small>' : '') +
      '<div class="form"><label class="campo larga"><span>Quando</span><select class="entrada" name="quando"><option value="proxima">Na próxima semana livre de cada aluno</option><option value="data">Numa semana escolhida</option></select></label>' +
      '<label class="campo" data-qual hidden><span>Semana de (segunda-feira)</span><input class="entrada" type="date" name="inicio" value="' + TRE.segunda() + '"></label></div>' +
      '<p class="nota">Etapas com zona recebem o ritmo de cada aluno, se ele tiver ritmos cadastrados na ficha.</p>';
    UI.janela('Aplicar modelo', corpo, {
      larga: true,
      botoes: [['Cancelar', 'fechar'], ['Criar semanas', 'ok', 'pri']],
      aoAbrir: j => j.el.addEventListener('change', e => { if (e.target.name === 'quando') $('[data-qual]', j.el).hidden = e.target.value !== 'data'; }),
      acoes: {
        ok: j => {
          const ids = $$('.checks-alunos input:checked', j.el).map(c => c.value), porData = $('[name="quando"]', j.el).value === 'data', ini = $('[name="inicio"]', j.el).value;
          if (!ids.length) return UI.aviso('Marque ao menos um aluno.', 'erro');
          if (porData && !ini) return UI.aviso('Escolha a semana.', 'erro');
          let ultima = null, comRitmo = 0;
          for (const id of ids) {
            const a = DB.pega('alunos', id), dias = MODELO.copiaDias(m.dias);
            if (TRE.aplicaRitmos(dias, a)) comRitmo++;
            ultima = DB.salva('semanas', { alunoId: id, nome: m.nome, inicio: porData ? TRE.segunda(ini) : SEMANA.proximoInicio(id), dias, obs: m.obs || '', modeloId: m.id });
          }
          j.fechar();
          UI.aviso('Semana criada para ' + ids.length + ' aluno(s)' + (comRitmo ? ', ' + comRitmo + ' com os ritmos de cada um' : '') + '.');
          if (ids.length === 1) { SEMANA.st.semanaId[ids[0]] = ultima.id; Rotas.vai('treino-semanal', ids[0]); } else Rotas.atualiza();
        }
      }
    });
  },

  /* abas da biblioteca: semanas prontas e treinos prontos (sessões soltas) */
  abas(atual) {
    return '<div class="abas biblioteca-abas" role="tablist"><a role="tab" class="aba' + (atual === 'semanas' ? ' ativa' : '') + '" aria-selected="' + (atual === 'semanas') + '" href="#modelos">Semanas prontas</a>' +
      '<a role="tab" class="aba' + (atual === 'treinos' ? ' ativa' : '') + '" aria-selected="' + (atual === 'treinos') + '" href="#treinos-prontos">Treinos prontos</a></div>';
  },

  /* ---------- biblioteca ---------- */
  lista(el) {
    const ms = MODELO.todos();
    el.innerHTML = UI.cabecalho('Modelos de', 'semana', 'Semanas prontas para aplicar a qualquer aluno. Toda a equipe usa a mesma biblioteca.', '<button type="button" class="btn pri" data-m="novo">+ Novo modelo</button>') + MODELO.abas('semanas') +
      (ms.length ? '<div class="grade-modelos">' + ms.map(m => {
        const t = TRE.semana(m);
        return '<article class="painel modelo-cartao"><div class="painel-topo"><h2>' + U.esc(m.nome) + '</h2>' + (m.nivel ? '<span class="selo">' + U.esc(m.nivel) + '</span>' : '') + '</div>' +
          (m.descricao ? '<p class="mudo">' + U.esc(m.descricao) + '</p>' : '') +
          '<div class="mini-semana" aria-label="Dias com treino">' + TRE.DIAS.map(([k, , c]) => { const n = ((m.dias[k] || {}).sessoes || []).length; return '<span class="' + (n ? 't' : '') + '" title="' + c + ': ' + n + ' sessão(ões)">' + c + '</span>'; }).join('') + '</div>' +
          '<p class="nota">' + U.nf(t.km, 1) + ' km · ' + U.tempo(t.seg) + ' · ' + t.sessoes + ' sessões · por ' + U.esc((DB.pega('usuarios', m.autorId) || { nome: '–' }).nome) + '</p>' +
          '<div class="barra-acoes"><button type="button" class="btn sm pri" data-m="aplicar" data-id="' + U.esc(m.id) + '">Aplicar a alunos</button><a class="btn sm" href="#modelo/' + encodeURIComponent(m.id) + '">' + (MODELO.podeEditar(m) ? 'Abrir e editar' : 'Ver') + '</a>' +
          '<button type="button" class="btn sm" data-m="duplicar" data-id="' + U.esc(m.id) + '">Duplicar</button></div></article>';
      }).join('') + '</div>'
        : UI.vazio('Nenhum modelo ainda', 'Crie um modelo do zero ou abra a semana de um aluno e use "Salvar como modelo".', '<button type="button" class="btn pri" data-m="novo">+ Novo modelo</button>'));
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      const m = DB.pega('modelos', b.dataset.id);
      if (b.dataset.m === 'novo') MODELO.novo();
      if (b.dataset.m === 'aplicar') MODELO.aplicar(m);
      if (b.dataset.m === 'duplicar') { const c = DB.salva('modelos', { nome: m.nome + ' (cópia)', nivel: m.nivel, descricao: m.descricao, dias: MODELO.copiaDias(m.dias), obs: m.obs, autorId: CONTA.atual().id }); UI.aviso('Modelo duplicado.'); Rotas.vai('modelo', c.id); }
    });
  },

  /* ---------- abrir um modelo: o mesmo editor da semana, sem aluno e sem datas ---------- */
  abrir(el, id) {
    const m = DB.pega('modelos', id);
    if (!m) { el.innerHTML = UI.vazio('Modelo não encontrado', 'Ele pode ter sido excluído.', '<a class="btn" href="#modelos">Ver modelos</a>'); return; }
    const pode = MODELO.podeEditar(m);
    SEMANA.el = el; SEMANA.col = 'modelos'; SEMANA.W = m;
    el.innerHTML = '<a class="voltar" href="#modelos">‹ Modelos</a>' +
      UI.cabecalho(m.nome, '', U.esc([m.nivel, m.descricao].filter(Boolean).join(' · ')) || 'Modelo de semana', '<button type="button" class="btn pri" data-m="aplicar">Aplicar a alunos</button>') +
      '<div class="barra-acoes nao-imprime">' + (pode ? '<button type="button" class="btn sm" data-m="info">Nome e descrição</button>' : '<span class="mudo">Só quem criou o modelo ou o admin pode editar. Duplique para ter a sua versão.</span>') +
      '<button type="button" class="btn sm" data-m="duplicar">Duplicar</button><button type="button" class="btn sm" ' + (pode ? 'data-a' : 'data-m') + '="imprimir">Imprimir / PDF</button><span class="espaco"></span>' +
      (pode ? '<button type="button" class="btn sm perigo-txt" data-m="excluir">Excluir modelo</button>' : '') + '</div>' +
      '<p class="nota">Dica: deixe o ritmo em branco e escolha só a zona. Ao aplicar, cada aluno recebe o próprio ritmo daquela zona.</p>' +
      '<div data-resumo></div><div class="semana' + (pode ? '' : ' so-ver') + '" data-dias></div>' +
      '<section class="painel"><h2>Observações da <em>semana</em></h2><textarea class="entrada" rows="3" data-campo="obs"' + (pode ? '' : ' readonly') + ' aria-label="Observações do modelo">' + U.esc(m.obs || '') + '</textarea></section>';
    SEMANA.pinta();
    if (pode) SEMANA.eventos(el);
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      const a = b.dataset.m;
      if (a === 'imprimir') window.print();
      if (a === 'aplicar') { if (pode) SEMANA.salvar(); MODELO.aplicar(SEMANA.W); }
      if (a === 'info') MODELO.info(SEMANA.W, o => { Object.assign(SEMANA.W, o); SEMANA.salvar(); Rotas.atualiza(); });
      if (a === 'duplicar') { const c = DB.salva('modelos', { nome: m.nome + ' (cópia)', nivel: m.nivel, descricao: m.descricao, dias: MODELO.copiaDias(SEMANA.W.dias), obs: SEMANA.W.obs, autorId: CONTA.atual().id }); UI.aviso('Modelo duplicado.'); Rotas.vai('modelo', c.id); }
      if (a === 'excluir' && await UI.confirma('Excluir o modelo "' + m.nome + '"? As semanas já criadas com ele continuam.', 'Excluir', true)) { DB.remove('modelos', m.id); UI.aviso('Modelo excluído.'); Rotas.vai('modelos'); }
    });
  }
};

Rotas.registra('modelos', { titulo: 'Modelos', icone: 'modelo', menu: true, desenha: el => MODELO.lista(el) });
Rotas.registra('modelo', { titulo: 'Modelo de semana', menuDe: 'modelos', desenha: (el, id) => MODELO.abrir(el, id) });
