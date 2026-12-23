/* TCRUN — treino semanal: a semana do aluno organizada de segunda a domingo.
   Cada dia tem uma ou mais sessões (corrida, fortalecimento…). Sessões de corrida têm etapas
   (distância, tempo, ritmo, zona); as de fortalecimento têm exercícios (séries, repetições, carga). */
'use strict';

const SEMANA = {
  st: { alunoId: null, semanaId: {} },
  W: null, /* semana aberta */
  el: null,
  /* o mesmo editor serve para a semana de um aluno ('semanas') e para um modelo da biblioteca ('modelos') */
  col: 'semanas',
  ehModelo() { return SEMANA.col === 'modelos'; },

  salvar() { const r = DB.salva(SEMANA.col, SEMANA.W); SEMANA.W = r; if (!SEMANA.ehModelo()) SEMANA.st.semanaId[r.alunoId] = r.id; },
  salvarDepois: (() => { let t; return () => { clearTimeout(t); t = setTimeout(SEMANA.salvar, 300); }; })(),

  /* semanas do aluno em ordem de data (as antigas, sem data, ficam antes, na ordem em que foram criadas) */
  semanasDo(alunoId) {
    return DB.todos('semanas').filter(s => s.alunoId === alunoId)
      .sort((a, b) => (a.inicio || '').localeCompare(b.inicio || '') || (a.criadoEm || '').localeCompare(b.criadoEm || ''));
  },

  /* a semana que vale hoje. Se o aluno só tem semanas antigas, sem data, vale a última criada. */
  atualDo(alunoId) {
    const ss = SEMANA.semanasDo(alunoId);
    if (ss.length && !ss.some(s => s.inicio)) return ss.reduce((x, y) => (y.criadoEm || '') > (x.criadoEm || '') ? y : x);
    return ss.find(s => TRE.ehAtual(s.inicio)) || null;
  },

  /* a semana que abre primeiro: a de hoje; senão a próxima; senão a mais recente */
  padraoDo(alunoId) {
    const ss = SEMANA.semanasDo(alunoId), h = U.hoje();
    return SEMANA.atualDo(alunoId) || ss.find(s => s.inicio && s.inicio > h) || ss[ss.length - 1] || null;
  },

  /* início sugerido para uma semana nova: a segunda depois da última semana com data, ou a segunda desta semana */
  proximoInicio(alunoId) {
    const datadas = SEMANA.semanasDo(alunoId).filter(s => s.inicio), ult = datadas[datadas.length - 1], esta = TRE.segunda();
    if (!ult) return esta;
    const prox = TRE.somaDias(ult.inicio, 7);
    return prox > esta ? prox : esta;
  },

  nova(alunoId, nome) {
    const s = DB.salva('semanas', { alunoId, nome: nome || 'Semana 1', inicio: SEMANA.proximoInicio(alunoId), dias: TRE.semanaVazia(), obs: '' });
    SEMANA.st.semanaId[alunoId] = s.id;
    return s;
  },

  /* ---------- tela ---------- */
  desenha(el, alunoId) {
    SEMANA.el = el;
    SEMANA.col = 'semanas';
    if (alunoId) SEMANA.st.alunoId = alunoId;
    const aluno = ACESSO.podeVer(SEMANA.st.alunoId) ? DB.pega('alunos', SEMANA.st.alunoId) : null;
    if (!aluno) SEMANA.st.alunoId = null;
    const topo = UI.cabecalho('Treino', 'da semana', 'Organize os treinos de segunda a domingo.', UI.seletorAluno(SEMANA.st.alunoId));
    if (!ACESSO.alunos().length) { el.innerHTML = topo + UI.vazio('Cadastre um aluno primeiro', 'O treino da semana é montado para cada aluno.', '<a class="btn pri" href="#alunos">Ir para Alunos</a>'); SEMANA.eventos(el); return; }
    if (!aluno) { el.innerHTML = topo + UI.vazio('Escolha um aluno', 'Selecione o aluno no campo acima para ver ou montar a semana de treino dele.'); SEMANA.eventos(el); return; }
    const semanas = SEMANA.semanasDo(aluno.id);
    if (!semanas.length) {
      el.innerHTML = topo + UI.vazio('Nenhuma semana para ' + aluno.nome, 'Crie a semana e preencha cada dia com as sessões de treino, ou comece de um modelo pronto.', '<button type="button" class="btn pri" data-a="nova">+ Criar semana de treino</button> <button type="button" class="btn" data-a="usar-modelo">Usar um modelo</button>');
      SEMANA.eventos(el); return;
    }
    SEMANA.W = semanas.find(s => s.id === SEMANA.st.semanaId[aluno.id]) || SEMANA.padraoDo(aluno.id);
    SEMANA.st.semanaId[aluno.id] = SEMANA.W.id;
    const W = SEMANA.W;

    el.innerHTML = topo +
      '<div class="abas" role="tablist">' + semanas.map(s => '<button type="button" role="tab" class="aba' + (s.id === W.id ? ' ativa' : '') + '" aria-selected="' + (s.id === W.id) + '" data-a="aba" data-id="' + U.esc(s.id) + '">' + U.esc(s.nome) + (s.inicio ? ' <small class="aba-data">' + TRE.faixa(s.inicio) + (TRE.ehAtual(s.inicio) ? ' · atual' : '') + '</small>' : '') + '</button>').join('') +
      '<button type="button" class="aba nova" data-a="nova">+ Nova semana</button><button type="button" class="aba nova" data-a="usar-modelo">+ De um modelo</button></div>' +
      '<div class="plano-cab so-impressao"><h2>' + U.esc(aluno.nome) + ' · ' + U.esc(W.nome) + (W.inicio ? ' · ' + TRE.faixa(W.inicio) : '') + '</h2></div>' +
      '<div class="barra-acoes nao-imprime"><label class="campo-data"><span>Semana de</span><input class="entrada" type="date" data-inicio value="' + U.esc(W.inicio || '') + '" aria-label="Data de início da semana (segunda-feira)"></label>' +
      (W.inicio ? '' : '<span class="selo alerta">sem data: escolha a segunda-feira</span>') +
      '<button type="button" class="btn sm" data-a="renomear">Renomear</button><button type="button" class="btn sm" data-a="duplicar">Duplicar semana</button>' +
      '<button type="button" class="btn sm" data-a="copiar-aluno">Copiar para outro aluno</button><button type="button" class="btn sm" data-a="salvar-modelo">Salvar como modelo</button><button type="button" class="btn sm" data-a="imprimir">Imprimir / PDF</button>' +
      '<span class="espaco"></span><button type="button" class="btn sm perigo-txt" data-a="excluir">Excluir semana</button></div>' +
      '<div data-resumo></div><div class="semana" data-dias></div>' +
      '<section class="painel"><h2>Observações da <em>semana</em></h2><textarea class="entrada" rows="3" data-campo="obs" placeholder="Foco da semana, cuidados, prova próxima…" aria-label="Observações da semana">' + U.esc(W.obs || '') + '</textarea></section>';
    SEMANA.pinta();
    SEMANA.eventos(el);
  },

  pinta() {
    const W = SEMANA.W, t = TRE.semana(W), modelo = SEMANA.ehModelo(), hoje = !modelo && (!W.inicio || TRE.ehAtual(W.inicio)) ? TRE.hoje() : null, rg = modelo ? null : REG.semana(W);
    /* planejado x realizado: o que o aluno registrou nesta semana (num modelo, só o planejado) */
    $('[data-resumo]', SEMANA.el).innerHTML = modelo ? '<div class="kpis"><div class="kpi"><b>' + U.nf(t.km, 1) + '</b><span>km na semana</span></div><div class="kpi"><b>' + U.tempo(t.seg) + '</b><span>tempo estimado</span></div>' +
      '<div class="kpi"><b>' + t.sessoes + '</b><span>sessões</span></div><div class="kpi"><b>' + t.diasTreino + '</b><span>dias de treino</span></div><div class="kpi"><b>' + t.descanso + '</b><span>dias de descanso</span></div></div>' : ((rg.dor ? '<div class="caixa erro">O aluno relatou dor em ' + rg.dor + ' treino(s) desta semana. Veja os detalhes nas sessões marcadas.</div>' : '') +
      '<div class="kpis">' +
      '<div class="kpi"><b>' + U.nf(t.km, 1) + '</b><span>km planejados</span></div>' +
      '<div class="kpi"><b>' + U.nf(rg.kmFeito, 1) + '</b><span>km realizados</span></div>' +
      '<div class="kpi"><b>' + U.tempo(t.seg) + '</b><span>tempo estimado</span></div>' +
      '<div class="kpi"><b>' + (rg.feitas + rg.parciais) + ' de ' + rg.ateHoje + '</b><span>treinos feitos até hoje</span></div>' +
      '<div class="kpi"><b' + (rg.adesao != null && rg.adesao < 70 ? ' class="alerta"' : '') + '>' + (rg.adesao == null ? '–' : rg.adesao + '%') + '</b><span>adesão</span></div>' +
      '<div class="kpi"><b>' + t.descanso + '</b><span>dias de descanso</span></div></div>');
    $('[data-dias]', SEMANA.el).innerHTML = TRE.DIAS.map(([k, nome, curto]) => {
      const d = W.dias[k] || { sessoes: [] }, v = TRE.dia(d);
      return '<section class="dia' + (k === hoje ? ' hoje' : '') + (d.sessoes.length ? '' : ' descanso') + '" data-dia="' + k + '">' +
        '<header><h3><span class="dia-longo">' + nome + '</span><span class="dia-curto">' + curto + '</span>' + (W.inicio ? ' <span class="dia-data">' + TRE.faixa(TRE.dataDoDia(W.inicio, k)).slice(0, 5) + '</span>' : '') + (k === hoje ? ' <small>hoje</small>' : '') + '</h3>' +
        (v.km ? '<span class="dia-vol">' + U.nf(v.km, 1) + ' km</span>' : '') + '</header>' +
        (d.sessoes.length ? d.sessoes.map((s, i) => SEMANA.htmlSessao(s, i, null, modelo ? null : W, k)).join('') : '<p class="dia-livre">Descanso</p>') +
        '<div class="dia-acoes nao-imprime"><button type="button" class="btn sm" data-a="add-sessao">+ Sessão</button><button type="button" class="btn sm" data-a="add-pronto" title="Escolher da biblioteca de treinos prontos">+ Treino pronto</button>' +
        (d.sessoes.length ? '<button type="button" class="btn sm" data-a="copiar-dia" title="Copiar as sessões deste dia para outros dias">Copiar dia</button>' : '') + '</div></section>';
    }).join('');
  },

  /* modo: sem modo = editor do treinador; 'aluno' = o aluno toca para registrar como foi.
     Com W e dia, mostra embaixo do planejado o que o aluno registrou (planejado x realizado). */
  htmlSessao(s, i, modo, W, dia) {
    const tipo = TRE.tipoDe(s.modalidade), v = TRE.sessao(s), aluno = modo === 'aluno';
    const linhas = tipo === 'etapas'
      ? (s.etapas || []).map(e => '<li><span class="etapa-nome">' + U.esc(e.etapa) + '</span> ' + U.esc(TRE.textoEtapa(e)) + (e.obs ? ' <em>' + U.esc(e.obs) + '</em>' : '') + '</li>').join('')
      : (s.exercicios || []).map(x => '<li><span class="etapa-nome">' + U.esc(x.nome) + '</span> ' + U.esc([x.series && x.reps ? x.series + '×' + x.reps : '', x.carga, x.descanso ? 'desc. ' + x.descanso : ''].filter(Boolean).join(' · ')) + '</li>').join('');
    const e = W ? REG.estado(W, dia, s) : '', r = W ? REG.de(W.id, s.id) : null;
    const pode = aluno && W && REG.podeRegistrar(W, dia);
    const real = !W ? '' : r
      ? '<span class="sessao-real reg-' + e + '">' + REG.selo(e) + (REG.texto(r) ? ' <span>' + U.esc(REG.texto(r)) + '</span>' : '') + '</span>' +
        (r.dor ? '<span class="sessao-dor">Dor: ' + U.esc(r.dorOnde || 'relatada') + '</span>' : '') +
        (r.comentario ? '<span class="sessao-coment">“' + U.esc(r.comentario) + '”</span>' : '')
      : (e === 'pendente' || e === 'hoje') ? '<span class="sessao-real reg-' + e + '">' + REG.selo(e) + (aluno ? ' <span>' + (e === 'hoje' ? 'toque para registrar como foi' : 'toque para registrar') + '</span>' : (e === 'hoje' ? ' <span>aguardando registro</span>' : '')) + '</span>' : '';
    const cls = 'sessao mod-' + U.esc(U.norm(s.modalidade)) + (r ? ' com-registro' : '');
    const abre = aluno ? (pode ? '<button type="button" class="' + cls + '" data-a="registrar" data-semana="' + U.esc(W.id) + '" data-dia="' + dia + '" data-sessao="' + U.esc(s.id) + '" aria-label="Registrar como foi: ' + U.esc(s.titulo || s.modalidade) + '">' : '<div class="' + cls + ' leitura">')
      : modo === 'leitura' ? '<div class="' + cls + ' leitura">' : '<button type="button" class="' + cls + '" data-a="sessao" data-i="' + i + '">';
    const fecha = abre.startsWith('<div') ? '</div>' : '</button>';
    return abre +
      '<span class="sessao-topo"><b>' + U.esc(s.titulo || s.modalidade) + '</b>' + (s.horario ? '<span>' + U.esc(s.horario) + '</span>' : '') + '</span>' +
      '<span class="sessao-mod">' + U.esc(s.modalidade) + (v.km ? ' · ' + U.nf(v.km, 1) + ' km' : '') + (v.seg ? ' · ' + U.tempo(v.seg) : '') + '</span>' +
      (linhas ? '<ul>' + linhas + '</ul>' : (modo ? '' : '<span class="mudo">Toque para detalhar</span>')) +
      (s.obs ? '<span class="sessao-obs">' + U.esc(s.obs) + '</span>' : '') + real + fecha;
  },

  /* ---------- editor de sessão ----------
     opc (biblioteca de treinos prontos): { sessao, titulo, salvar(s) } — edita uma sessão solta, sem semana nem dia. */
  editar(dia, idx, opc) {
    const W = SEMANA.W, nova = opc ? !opc.sessao : idx == null;
    const s = opc ? (opc.sessao ? U.copia(opc.sessao) : TRE.novaSessao('Corrida')) : nova ? TRE.novaSessao('Corrida') : U.copia(W.dias[dia].sessoes[idx]);
    if (nova) s.etapas.push({ id: U.id(), etapa: 'Principal', reps: 1, dist: '', tempo: '', ritmo: '', zona: 'Z2', obs: '' });
    let diaAlvo = dia;
    const reg = opc || nova || SEMANA.ehModelo() ? null : REG.de(W.id, s.id), alunoDaSemana = opc || SEMANA.ehModelo() ? null : DB.pega('alunos', W.alunoId);
    const ritmosTxt = alunoDaSemana && alunoDaSemana.ritmos ? 'Ritmos de ' + U.esc(alunoDaSemana.nome.split(' ')[0]) + ': ' + Object.entries(alunoDaSemana.ritmos).filter(x => x[1]).map(([z, r]) => z + ' ' + r).join(' · ') + '. Ao escolher a zona, o ritmo é preenchido.' : '';
    const corpo = () => {
      const tipo = TRE.tipoDe(s.modalidade), v = TRE.sessao(s);
      return (reg ? '<div class="caixa ' + (reg.dor ? 'erro' : 'info') + ' reg-caixa"><b>O aluno registrou: ' + REG.STATUS[reg.status] + '</b>' + (REG.texto(reg) ? ' · ' + U.esc(REG.texto(reg)) : '') +
        (reg.dor ? '<br>Dor: ' + U.esc(reg.dorOnde) : '') + (reg.comentario ? '<br>“' + U.esc(reg.comentario) + '”' : '') + '</div>' : '') +
        '<div class="form">' +
        UI.campo({ k: 'modalidade', t: 'Modalidade', tipo: 'select', opcoes: TRE.MODALIDADES.map(m => m[0]) }, s.modalidade) +
        '<label class="campo"><span>Tipo de treino / título</span><input class="entrada" name="titulo" list="tipos-treino" value="' + U.esc(s.titulo) + '" placeholder="Ex.: Intervalado"></label>' +
        '<datalist id="tipos-treino">' + TRE.TIPOS_CORRIDA.map(t => '<option value="' + U.esc(t) + '">').join('') + '</datalist>' +
        UI.campo({ k: 'horario', t: 'Horário', tipo: 'time' }, s.horario) +
        (opc ? '' : UI.campo({ k: 'dia', t: 'Dia', tipo: 'select', opcoes: TRE.DIAS.map(d => [d[0], d[1]]) }, diaAlvo)) + '</div>' +
        (tipo === 'etapas' ? SEMANA.htmlEtapas(s) : SEMANA.htmlExercicios(s)) +
        (tipo === 'etapas' && ritmosTxt ? '<p class="nota nota-ritmos">' + ritmosTxt + '</p>' : '') +
        (tipo === 'etapas' ? '<p class="nota" data-vol>Volume da sessão: <b>' + U.nf(v.km, 2) + ' km</b> · <b>' + U.tempo(v.seg) + '</b>. Preencha distância ou tempo; com o ritmo, o outro é estimado.</p>' : '') +
        UI.campo({ k: 'obs', t: 'Observações para o aluno', tipo: 'textarea', larga: true, linhas: 2 }, s.obs);
    };
    const lerTopo = j => { for (const k of ['titulo', 'horario', 'obs']) { const c = $('[name="' + k + '"]', j.el); if (c) s[k] = c.value; } const d = $('[name="dia"]', j.el); if (d) diaAlvo = d.value; };
    const redesenha = j => { lerTopo(j); $('.janela-corpo', j.el).innerHTML = corpo(); };

    UI.janela(opc ? opc.titulo : nova ? 'Nova sessão · ' + TRE.DIAS.find(d => d[0] === dia)[1] : 'Editar sessão', corpo(), {
      larga: true,
      botoes: opc ? [['Cancelar', 'fechar'], ['Salvar treino', 'salvar', 'pri']]
        : (nova ? [] : [['Excluir sessão', 'excluir', 'perigo-txt'], ['Duplicar', 'duplicar'], ['Salvar como treino pronto', 'pronto']]).concat([['Cancelar', 'fechar'], ['Salvar sessão', 'salvar', 'pri']]),
      aoAbrir: j => {
        j.el.addEventListener('change', e => {
          /* zona escolhida: preenche o ritmo do aluno para aquela zona */
          if (e.target.dataset.k === 'zona') {
            const tr = e.target.closest('[data-linha]'), item = s.etapas[+tr.dataset.linha], r = TRE.ritmoDaZona(alunoDaSemana, e.target.value);
            item.zona = e.target.value;
            if (r) { item.ritmo = r; $('[data-k="ritmo"]', tr).value = r; $('[data-k="ritmo"]', tr).dispatchEvent(new Event('input', { bubbles: true })); }
            return;
          }
          if (e.target.name === 'modalidade') {
            s.modalidade = e.target.value;
            const tipo = TRE.tipoDe(s.modalidade);
            if (tipo === 'etapas' && !s.etapas.length) s.etapas.push({ id: U.id(), etapa: 'Principal', reps: 1, dist: '', tempo: '', ritmo: '', zona: '', obs: '' });
            if (tipo === 'exercicios' && !s.exercicios.length) s.exercicios.push({ id: U.id(), nome: '', series: 3, reps: 10, carga: '', descanso: '60s', obs: '' });
            redesenha(j);
          }
        });
        j.el.addEventListener('input', e => {
          const tr = e.target.closest('[data-linha]');
          if (!tr) return;
          const lista = tr.dataset.lista === 'etapas' ? s.etapas : s.exercicios, item = lista[+tr.dataset.linha];
          item[e.target.dataset.k] = e.target.value;
          const vol = $('[data-vol]', j.el);
          if (vol) { const v = TRE.sessao(s); vol.innerHTML = 'Volume da sessão: <b>' + U.nf(v.km, 2) + ' km</b> · <b>' + U.tempo(v.seg) + '</b>. Preencha distância ou tempo; com o ritmo, o outro é estimado.'; }
        });
        j.el.addEventListener('click', e => {
          const b = e.target.closest('[data-l]');
          if (!b) return;
          const tipo = TRE.tipoDe(s.modalidade), lista = tipo === 'etapas' ? s.etapas : s.exercicios, i = b.closest('[data-linha]') ? +b.closest('[data-linha]').dataset.linha : -1;
          if (b.dataset.l === 'add') lista.push(tipo === 'etapas' ? { id: U.id(), etapa: lista.length ? 'Principal' : 'Aquecimento', reps: 1, dist: '', tempo: '', ritmo: '', zona: '', obs: '' } : { id: U.id(), nome: '', series: 3, reps: 10, carga: '', descanso: '60s', obs: '' });
          else if (b.dataset.l === 'del') lista.splice(i, 1);
          else if (b.dataset.l === 'sobe' && i > 0) [lista[i - 1], lista[i]] = [lista[i], lista[i - 1]];
          redesenha(j);
          if (b.dataset.l === 'add') { const ult = $$('[data-linha]', j.el).pop(); if (ult) $('input, select', ult).focus(); }
        });
      },
      acoes: {
        salvar: j => {
          lerTopo(j);
          s.titulo = s.titulo.trim();
          if (opc) { j.fechar(); opc.salvar(s); return; }
          const lista = W.dias[dia].sessoes;
          if (!nova) lista.splice(idx, 1);
          const destino = W.dias[diaAlvo].sessoes;
          if (!nova && diaAlvo === dia) destino.splice(idx, 0, s); else destino.push(s);
          destino.sort((a, b) => (a.horario || '99').localeCompare(b.horario || '99'));
          SEMANA.salvar(); j.fechar(); SEMANA.pinta(); UI.aviso('Sessão salva.');
        },
        pronto: j => { lerTopo(j); PRONTO.deSessao(U.copia(s), alunoDaSemana); },
        duplicar: j => { lerTopo(j); const c = U.copia(s); c.id = U.id(); W.dias[diaAlvo].sessoes.push(c); SEMANA.salvar(); j.fechar(); SEMANA.pinta(); UI.aviso('Sessão duplicada.'); },
        excluir: async j => { const reg = REG.de(W.id, s.id); if (!(await UI.confirma('Excluir esta sessão?' + (reg ? ' O aluno já registrou este treino; o registro também será apagado.' : ''), 'Excluir', true))) return; if (reg) DB.remove('registros', reg.id); W.dias[dia].sessoes.splice(idx, 1); SEMANA.salvar(); j.fechar(); SEMANA.pinta(); UI.aviso('Sessão excluída.'); }
      }
    });
  },

  htmlEtapas(s) {
    return '<div class="tabela-rolagem"><table class="tabela editavel"><thead><tr><th>Etapa</th><th>Repetições</th><th>Distância (km)</th><th>Tempo (mm:ss)</th><th>Ritmo (min/km)</th><th>Zona</th><th>Observação</th><th></th></tr></thead><tbody>' +
      s.etapas.map((e, i) => '<tr data-linha="' + i + '" data-lista="etapas">' +
        '<td><select class="entrada" data-k="etapa" aria-label="Etapa">' + TRE.ETAPAS.map(x => '<option' + (x === e.etapa ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></td>' +
        '<td><input class="entrada curta" data-k="reps" inputmode="numeric" value="' + U.esc(e.reps) + '" aria-label="Repetições"></td>' +
        '<td><input class="entrada curta" data-k="dist" inputmode="decimal" value="' + U.esc(e.dist) + '" placeholder="ex.: 5" aria-label="Distância em km"></td>' +
        '<td><input class="entrada curta" data-k="tempo" value="' + U.esc(e.tempo) + '" placeholder="ex.: 20:00" aria-label="Tempo"></td>' +
        '<td><input class="entrada curta" data-k="ritmo" value="' + U.esc(e.ritmo) + '" placeholder="ex.: 5:30" aria-label="Ritmo"></td>' +
        '<td><select class="entrada zona" data-k="zona" aria-label="Zona">' + TRE.ZONAS.map(z => '<option value="' + z[0] + '"' + (z[0] === (e.zona || '') ? ' selected' : '') + '>' + z[1] + '</option>').join('') + '</select></td>' +
        '<td><input class="entrada" data-k="obs" value="' + U.esc(e.obs) + '" aria-label="Observação"></td>' +
        '<td class="linha-botoes"><button type="button" class="btn-icone" data-l="sobe" aria-label="Subir"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="btn-icone" data-l="del" aria-label="Remover etapa">✕</button></td></tr>').join('') +
      '</tbody></table></div><button type="button" class="btn sm" data-l="add">+ Etapa</button>';
  },

  htmlExercicios(s) {
    return '<div class="tabela-rolagem"><table class="tabela editavel"><thead><tr><th>Exercício</th><th>Séries</th><th>Repetições</th><th>Carga</th><th>Descanso</th><th>Observação</th><th></th></tr></thead><tbody>' +
      s.exercicios.map((x, i) => '<tr data-linha="' + i + '" data-lista="exercicios">' +
        '<td><input class="entrada" data-k="nome" value="' + U.esc(x.nome) + '" placeholder="ex.: Agachamento" aria-label="Exercício"></td>' +
        '<td><input class="entrada curta" data-k="series" inputmode="numeric" value="' + U.esc(x.series) + '" aria-label="Séries"></td>' +
        '<td><input class="entrada curta" data-k="reps" value="' + U.esc(x.reps) + '" placeholder="10 ou 30s" aria-label="Repetições"></td>' +
        '<td><input class="entrada curta" data-k="carga" value="' + U.esc(x.carga) + '" placeholder="ex.: 10 kg" aria-label="Carga"></td>' +
        '<td><input class="entrada curta" data-k="descanso" value="' + U.esc(x.descanso) + '" aria-label="Descanso"></td>' +
        '<td><input class="entrada" data-k="obs" value="' + U.esc(x.obs) + '" aria-label="Observação"></td>' +
        '<td class="linha-botoes"><button type="button" class="btn-icone" data-l="sobe" aria-label="Subir"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="btn-icone" data-l="del" aria-label="Remover exercício">✕</button></td></tr>').join('') +
      '</tbody></table></div><button type="button" class="btn sm" data-l="add">+ Exercício</button>';
  },

  copiarDia(dia) {
    const W = SEMANA.W, nome = TRE.DIAS.find(d => d[0] === dia)[1];
    UI.janela('Copiar ' + nome, '<p>Copiar as ' + W.dias[dia].sessoes.length + ' sessão(ões) de ' + nome.toLowerCase() + ' para:</p><div class="checks">' +
      TRE.DIAS.filter(d => d[0] !== dia).map(d => '<label><input type="checkbox" value="' + d[0] + '"> ' + d[1] + '</label>').join('') + '</div>', {
      botoes: [['Cancelar', 'fechar'], ['Copiar', 'ok', 'pri']],
      acoes: {
        ok: j => {
          const alvos = $$('input:checked', j.el).map(c => c.value);
          if (!alvos.length) return UI.aviso('Marque ao menos um dia.', 'erro');
          for (const k of alvos) for (const s of W.dias[dia].sessoes) { const c = U.copia(s); c.id = U.id(); W.dias[k].sessoes.push(c); }
          SEMANA.salvar(); j.fechar(); SEMANA.pinta(); UI.aviso('Copiado para ' + alvos.length + ' dia(s).');
        }
      }
    });
  },

  copiarParaAluno() {
    const W = SEMANA.W, outros = ACESSO.alunos().filter(a => a.id !== W.alunoId).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (!outros.length) return UI.aviso('Cadastre outro aluno para copiar a semana.', 'info');
    UI.janela('Copiar semana para outro aluno', '<p>A semana "' + U.esc(W.nome) + '" será copiada. Depois ajuste os ritmos de cada aluno.</p><div class="checks">' +
      outros.map(a => '<label><input type="checkbox" value="' + U.esc(a.id) + '"> ' + U.esc(a.nome) + '</label>').join('') + '</div>', {
      botoes: [['Cancelar', 'fechar'], ['Copiar', 'ok', 'pri']],
      acoes: {
        ok: j => {
          const ids = $$('input:checked', j.el).map(c => c.value);
          if (!ids.length) return UI.aviso('Marque ao menos um aluno.', 'erro');
          for (const id of ids) { const c = U.copia(W); delete c.id; delete c.criadoEm; c.alunoId = id; c.exemplo = false; if (!c.inicio) c.inicio = SEMANA.proximoInicio(id); DB.salva('semanas', c); }
          j.fechar(); UI.aviso('Semana copiada para ' + ids.length + ' aluno(s).');
        }
      }
    });
  },

  pedeNome(titulo, atual, ok) {
    UI.janela(titulo, UI.form([{ k: 'nome', t: 'Nome da semana', ph: 'Ex.: Semana 3 · Base', larga: true }], { nome: atual }), {
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      acoes: { ok: j => { const n = $('[name="nome"]', j.el).value.trim(); if (!n) return UI.aviso('Dê um nome à semana.', 'erro'); j.fechar(); ok(n); } }
    });
  },

  eventos(el) {
    el.addEventListener('change', e => {
      if (e.target.dataset.mudar === 'trocar-aluno') Rotas.vai('treino-semanal', e.target.value);
      if (e.target.matches('[data-inicio]') && SEMANA.W) {
        /* qualquer dia escolhido vira a segunda-feira daquela semana */
        const v = e.target.value;
        SEMANA.W.inicio = v ? TRE.segunda(v) : '';
        SEMANA.salvar(); Rotas.atualiza();
        if (v && SEMANA.W.inicio !== v) UI.aviso('A semana começa na segunda: ' + TRE.faixa(SEMANA.W.inicio) + '.', 'info');
      }
    });
    el.addEventListener('input', e => { if (e.target.dataset.campo && SEMANA.W) { SEMANA.W[e.target.dataset.campo] = e.target.value; SEMANA.salvarDepois(); } });
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const a = b.dataset.a, W = SEMANA.W, dia = b.closest('[data-dia]') && b.closest('[data-dia]').dataset.dia;
      if (a === 'nova') {
        const n = SEMANA.semanasDo(SEMANA.st.alunoId).length;
        if (!n) { SEMANA.nova(SEMANA.st.alunoId, 'Semana 1'); Rotas.atualiza(); return; }
        SEMANA.pedeNome('Nova semana', 'Semana ' + (n + 1), nome => { SEMANA.nova(SEMANA.st.alunoId, nome); Rotas.atualiza(); });
      }
      else if (a === 'aba') { SEMANA.salvar(); SEMANA.st.semanaId[SEMANA.st.alunoId] = b.dataset.id; Rotas.atualiza(); }
      else if (a === 'renomear') SEMANA.pedeNome('Renomear semana', W.nome, n => { W.nome = n; SEMANA.salvar(); Rotas.atualiza(); });
      else if (a === 'duplicar') SEMANA.pedeNome('Duplicar semana', 'Semana ' + (SEMANA.semanasDo(W.alunoId).length + 1), n => {
        const c = U.copia(W); delete c.id; delete c.criadoEm; c.nome = n; c.exemplo = false; c.inicio = SEMANA.proximoInicio(W.alunoId);
        for (const k in c.dias) c.dias[k].sessoes.forEach(s => { s.id = U.id(); });
        const r = DB.salva('semanas', c); SEMANA.st.semanaId[W.alunoId] = r.id; Rotas.atualiza(); UI.aviso('Semana duplicada.');
      });
      else if (a === 'copiar-aluno') SEMANA.copiarParaAluno();
      else if (a === 'salvar-modelo') { SEMANA.salvar(); MODELO.deSemana(W); }
      else if (a === 'usar-modelo') MODELO.escolher(SEMANA.st.alunoId);
      else if (a === 'imprimir') { SEMANA.salvar(); window.print(); }
      else if (a === 'excluir') { if (await UI.confirma('Excluir a semana "' + W.nome + '"?', 'Excluir', true)) { for (const r of REG.daSemana(W.id)) delete DB.dados.registros[r.id]; DB.remove('semanas', W.id); delete SEMANA.st.semanaId[W.alunoId]; Rotas.atualiza(); UI.aviso('Semana excluída.'); } }
      else if (a === 'add-sessao') SEMANA.editar(dia, null);
      else if (a === 'add-pronto') PRONTO.escolher(dia);
      else if (a === 'sessao') SEMANA.editar(dia, +b.dataset.i);
      else if (a === 'copiar-dia') SEMANA.copiarDia(dia);
    });
  }
};

Rotas.registra('treino-semanal', { titulo: 'Treino da semana', icone: 'calendario', menu: true, desenha: (el, id) => SEMANA.desenha(el, id) });
