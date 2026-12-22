/* TCRUN — calendário de provas: o treinador marca a prova de um ou mais alunos, com data, distância e meta.
   Quando o treinador marca ou muda uma prova, o aluno vê um aviso (janela) na próxima vez que abrir o app.
   Depois da prova, o treinador ou o aluno registra o resultado, que entra no histórico. */
'use strict';

const PROVA = {
  DISTANCIAS: [['5', '5 km'], ['10', '10 km'], ['15', '15 km'], ['21.1', 'Meia maratona (21,1 km)'], ['42.2', 'Maratona (42,2 km)'], ['outra', 'Outra distância']],
  PRIORIDADES: [['A', 'Prova principal'], ['B', 'Preparatória'], ['C', 'Treino / participação']],

  doAluno(alunoId) { return DB.todos('provas').filter(p => p.alunoId === alunoId).sort((a, b) => a.data.localeCompare(b.data)); },
  proximas(alunoId) { const h = U.hoje(); return PROVA.doAluno(alunoId).filter(p => p.data >= h && p.status !== 'concluida'); },
  feitas(alunoId) { return PROVA.doAluno(alunoId).filter(p => p.status === 'concluida').reverse(); },
  /* a próxima prova que importa: a principal mais próxima; se não houver, a mais próxima */
  alvo(alunoId) { const ps = PROVA.proximas(alunoId); return ps.find(p => p.prioridade === 'A') || ps[0] || null; },

  dias(data) { return Math.round((TRE.data(data) - TRE.data(U.hoje())) / 864e5); },
  quando(data) { const n = PROVA.dias(data); return n === 0 ? 'é hoje!' : n === 1 ? 'é amanhã' : n > 0 ? 'faltam ' + n + ' dias' : 'há ' + -n + ' dias'; },
  dataLonga(data) { return TRE.data(data).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); },
  km(p) { return U.nf(+p.distancia, +p.distancia % 1 ? 1 : 0) + ' km'; },
  ritmo(p, tempo) { const s = U.seg(tempo); return s && +p.distancia ? U.mmss(s / +p.distancia) + '/km' : ''; },

  /* ---------- marcar ou editar ---------- */
  editar(prova, alunoFixo) {
    const u = CONTA.atual(), nova = !prova, alunos = ACESSO.alunos().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (nova && !alunos.length) return UI.aviso('Cadastre um aluno primeiro.', 'info');
    const p = prova ? U.copia(prova) : { nome: '', data: '', distancia: '10', local: '', largada: '', meta: '', prioridade: 'A', obs: '' };
    const distOutra = !PROVA.DISTANCIAS.some(d => d[0] === String(p.distancia));
    const corpo = '<div class="form">' +
      UI.campo({ k: 'nome', t: 'Nome da prova', req: true, larga: true, ph: 'Ex.: Meia Maratona de São Luís' }, p.nome) +
      UI.campo({ k: 'data', t: 'Data', tipo: 'date', req: true }, p.data) +
      UI.campo({ k: 'largada', t: 'Horário da largada', tipo: 'time' }, p.largada) +
      UI.campo({ k: 'dist', t: 'Distância', tipo: 'select', opcoes: PROVA.DISTANCIAS }, distOutra ? 'outra' : String(p.distancia)) +
      '<label class="campo" data-outra' + (distOutra ? '' : ' hidden') + '><span>Distância (km)</span><input class="entrada" name="distOutra" inputmode="decimal" value="' + U.esc(distOutra ? String(p.distancia).replace('.', ',') : '') + '" placeholder="ex.: 7,5"></label>' +
      UI.campo({ k: 'prioridade', t: 'Importância', tipo: 'select', opcoes: PROVA.PRIORIDADES }, p.prioridade) +
      UI.campo({ k: 'meta', t: 'Tempo alvo', ph: 'ex.: 1:55:00 (opcional)' }, p.meta) +
      UI.campo({ k: 'local', t: 'Local / largada', larga: true, ph: 'ex.: Av. Litorânea' }, p.local) +
      UI.campo({ k: 'obs', t: 'Recado para o aluno', tipo: 'textarea', larga: true, linhas: 2, ph: 'Estratégia, retirada do kit, alimentação no dia…' }, p.obs) + '</div>' +
      (nova ? '<h3 class="rotulo-campos">Para quais alunos?</h3><div class="checks checks-alunos">' + alunos.map(a => '<label><input type="checkbox" value="' + U.esc(a.id) + '"' + (a.id === alunoFixo ? ' checked' : '') + '> ' + U.esc(a.nome) + '</label>').join('') + '</div>' +
        '<p class="nota">Cada aluno marcado recebe um aviso no app na próxima vez que entrar.</p>' : '<p class="nota">Se mudar a data, o nome ou a distância, o aluno recebe um aviso no app.</p>');
    UI.janela(nova ? 'Marcar prova' : 'Editar prova', corpo, {
      larga: true,
      botoes: (nova ? [] : [['Excluir prova', 'excluir', 'perigo-txt']]).concat([['Cancelar', 'fechar'], [nova ? 'Marcar prova' : 'Salvar', 'ok', 'pri']]),
      aoAbrir: j => j.el.addEventListener('change', e => { if (e.target.name === 'dist') $('[data-outra]', j.el).hidden = e.target.value !== 'outra'; }),
      acoes: {
        ok: j => {
          const v = k => ($('[name="' + k + '"]', j.el) || {}).value || '';
          const dist = v('dist') === 'outra' ? U.num(v('distOutra')) : +v('dist');
          if (!v('nome').trim()) return UI.aviso('Dê um nome à prova.', 'erro');
          if (!v('data')) return UI.aviso('Escolha a data da prova.', 'erro');
          if (!(dist > 0)) return UI.aviso('Informe a distância em km.', 'erro');
          if (v('meta') && U.seg(v('meta')) == null) return UI.aviso('Tempo alvo no formato h:mm:ss ou mm:ss.', 'erro');
          const dados = { nome: v('nome').trim(), data: v('data'), largada: v('largada'), distancia: dist, prioridade: v('prioridade'), meta: v('meta').trim(), local: v('local').trim(), obs: v('obs').trim() };
          if (nova) {
            const ids = $$('.checks-alunos input:checked', j.el).map(c => c.value);
            if (!ids.length) return UI.aviso('Marque ao menos um aluno.', 'erro');
            for (const id of ids) DB.salva('provas', { ...dados, alunoId: id, status: 'marcada', marcadaPor: u.id, visto: false, mudou: false });
            j.fechar(); UI.aviso('Prova marcada para ' + ids.length + ' aluno(s). Eles vão ver o aviso no app.');
          } else {
            const mudou = ['nome', 'data', 'distancia'].some(k => String(dados[k]) !== String(prova[k]));
            DB.salva('provas', { ...prova, ...dados, ...(mudou ? { visto: false, mudou: true } : {}) });
            j.fechar(); UI.aviso(mudou ? 'Prova alterada. O aluno vai ver o aviso.' : 'Prova salva.');
          }
          Rotas.atualiza();
        },
        excluir: async j => { if (!(await UI.confirma('Excluir a prova "' + prova.nome + '" deste aluno?', 'Excluir', true))) return; DB.remove('provas', prova.id); j.fechar(); UI.aviso('Prova excluída.'); Rotas.atualiza(); }
      }
    });
  },

  /* ---------- resultado (treinador ou aluno) ---------- */
  resultado(prova) {
    const r = prova.resultado || {};
    const defs = [{ k: 'tempo', t: 'Tempo final', req: true, ph: 'h:mm:ss ou mm:ss' }, { k: 'colocacao', t: 'Colocação (opcional)', ph: 'ex.: 12º na categoria' }, { k: 'comentario', t: 'Como foi a prova?', tipo: 'textarea', larga: true, linhas: 3 }];
    UI.janela('Resultado: ' + prova.nome, '<p class="mudo">' + U.esc(PROVA.dataLonga(prova.data)) + ' · ' + PROVA.km(prova) + (prova.meta ? ' · meta ' + U.esc(prova.meta) : '') + '</p>' + UI.form(defs, r), {
      botoes: (prova.resultado ? [['Apagar resultado', 'apagar', 'perigo-txt']] : []).concat([['Cancelar', 'fechar'], ['Salvar resultado', 'ok', 'pri']]),
      acoes: {
        ok: j => {
          const o = UI.lerForm(j.el, defs);
          if (U.seg(o.tempo) == null) return UI.aviso('Tempo no formato h:mm:ss ou mm:ss.', 'erro');
          DB.salva('provas', { ...prova, status: 'concluida', resultado: { ...o, registradoPor: CONTA.atual().id, em: new Date().toISOString() }, visto: true });
          j.fechar(); UI.aviso('Resultado salvo. Parabéns pela prova!'); Rotas.atualiza();
        },
        apagar: j => { const c = { ...prova, status: 'marcada' }; delete c.resultado; DB.salva('provas', c); j.fechar(); Rotas.atualiza(); }
      }
    });
  },

  /* ---------- peças de tela ---------- */
  htmlData(data) {
    const d = TRE.data(data);
    return '<span class="prova-data"><b>' + String(d.getDate()).padStart(2, '0') + '</b><small>' + d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') + '</small></span>';
  },
  htmlLinha(p, o = {}) {
    const res = p.resultado, aluno = o.comAluno ? DB.pega('alunos', p.alunoId) : null, passou = p.data < U.hoje();
    return '<li class="prova-linha' + (p.prioridade === 'A' ? ' principal' : '') + '">' + PROVA.htmlData(p.data) + '<div><b>' + U.esc(p.nome) + '</b>' +
      '<small>' + U.esc([PROVA.km(p), p.largada ? 'largada ' + p.largada : '', p.local, (PROVA.PRIORIDADES.find(x => x[0] === p.prioridade) || [])[1]].filter(Boolean).join(' · ')) + '</small>' +
      (aluno ? '<small><a href="#aluno/' + encodeURIComponent(aluno.id) + '">' + U.esc(aluno.nome) + '</a></small>' : '') +
      (res ? '<span class="prova-res">' + U.esc(res.tempo) + (PROVA.ritmo(p, res.tempo) ? ' · ' + PROVA.ritmo(p, res.tempo) : '') + (p.meta ? ' · meta ' + U.esc(p.meta) : '') + (res.colocacao ? ' · ' + U.esc(res.colocacao) : '') + '</span>'
        : '<span class="prova-quando' + (passou ? ' passou' : '') + '">' + (passou ? 'aguardando resultado' : PROVA.quando(p.data)) + (p.meta ? ' · meta ' + U.esc(p.meta) : '') + '</span>') +
      (o.aviso && p.visto === false ? ' <span class="selo">aviso ainda não visto</span>' : '') + '</div>' +
      '<span class="prova-acoes">' + (o.editar ? '<button type="button" class="btn sm" data-prova="editar" data-id="' + U.esc(p.id) + '">Editar</button>' : '') +
      (passou || res ? '<button type="button" class="btn sm' + (res ? '' : ' pri') + '" data-prova="resultado" data-id="' + U.esc(p.id) + '">' + (res ? 'Resultado' : 'Registrar resultado') + '</button>' : '') + '</span></li>';
  },

  /* liga os botões das linhas de prova numa tela */
  eventos(el) {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-prova]');
      if (!b) return;
      const p = DB.pega('provas', b.dataset.id);
      if (b.dataset.prova === 'marcar') PROVA.editar(null, b.dataset.aluno || null);
      if (p && b.dataset.prova === 'editar') PROVA.editar(p);
      if (p && b.dataset.prova === 'resultado') PROVA.resultado(p);
    });
  },

  /* ---------- tela do treinador: calendário de todos os alunos ---------- */
  tela(el) {
    const todas = ACESSO.provas().sort((a, b) => a.data.localeCompare(b.data)), h = U.hoje();
    const prox = todas.filter(p => p.data >= h && p.status !== 'concluida'), semRes = todas.filter(p => p.data < h && p.status !== 'concluida'), feitas = todas.filter(p => p.status === 'concluida').reverse();
    const meses = {};
    for (const p of prox) { const m = TRE.data(p.data).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); (meses[m] = meses[m] || []).push(p); }
    el.innerHTML = UI.cabecalho('Calendário de', 'provas', 'As provas dos seus alunos. Ao marcar uma prova, o aluno recebe um aviso no app.', '<button type="button" class="btn pri" data-prova="marcar">+ Marcar prova</button>') +
      '<div class="kpis"><div class="kpi"><b>' + prox.length + '</b><span>provas marcadas</span></div><div class="kpi"><b>' + (prox[0] ? PROVA.dias(prox[0].data) : '–') + '</b><span>dias até a próxima</span></div>' +
      '<div class="kpi"><b' + (semRes.length ? ' class="alerta"' : '') + '>' + semRes.length + '</b><span>sem resultado</span></div><div class="kpi"><b>' + feitas.length + '</b><span>provas concluídas</span></div></div>' +
      (semRes.length ? '<section class="painel"><h2>Aguardando <em>resultado</em></h2><ul class="provas">' + semRes.map(p => PROVA.htmlLinha(p, { comAluno: true, editar: true })).join('') + '</ul></section>' : '') +
      '<section class="painel"><h2>Próximas <em>provas</em></h2>' + (prox.length ? Object.entries(meses).map(([m, ps]) => '<h3 class="mes">' + U.esc(m) + '</h3><ul class="provas">' + ps.map(p => PROVA.htmlLinha(p, { comAluno: true, editar: true, aviso: true })).join('') + '</ul>').join('')
        : UI.vazio('Nenhuma prova marcada', 'Marque a prova alvo dos seus alunos. Eles veem a contagem regressiva no app.', '<button type="button" class="btn pri" data-prova="marcar">+ Marcar prova</button>')) + '</section>' +
      (feitas.length ? '<section class="painel"><h2>Provas <em>concluídas</em></h2><ul class="provas">' + feitas.map(p => PROVA.htmlLinha(p, { comAluno: true, editar: true })).join('') + '</ul></section>' : '');
    PROVA.eventos(el);
  },

  /* ---------- aviso para o aluno ---------- */
  /* chamado ao abrir o app: mostra numa janela as provas que o treinador marcou ou mudou e o aluno ainda não viu */
  avisar() {
    const u = CONTA.atual();
    if (!u || u.papel !== 'aluno' || $('#modais').children.length) return;
    const novas = PROVA.doAluno(u.alunoId).filter(p => p.visto === false && p.status !== 'concluida');
    if (!novas.length) return;
    const marcar = () => { for (const p of novas) { const atual = DB.pega('provas', p.id); if (atual) DB.dados.provas[p.id] = { ...atual, visto: true, vistoEm: new Date().toISOString() }; } DB.gravar(); };
    const um = novas.length === 1, quem = ACESSO.nomeTreinador((DB.pega('alunos', u.alunoId) || {}).treinadorId);
    const corpo = '<div class="aviso-prova">' + novas.map(p => '<div class="aviso-prova-item">' + PROVA.htmlData(p.data) + '<div>' +
      '<small class="aviso-tipo">' + (p.mudou ? 'Prova alterada' : 'Nova prova') + '</small><h3>' + U.esc(p.nome) + '</h3>' +
      '<p>' + U.esc(PROVA.dataLonga(p.data)) + (p.largada ? ', largada às ' + U.esc(p.largada) : '') + '<br>' + PROVA.km(p) + (p.local ? ' · ' + U.esc(p.local) : '') + (p.meta ? ' · meta ' + U.esc(p.meta) : '') + '</p>' +
      '<p class="aviso-conta"><b>' + PROVA.dias(p.data) + '</b> ' + (PROVA.dias(p.data) === 1 ? 'dia' : 'dias') + ' para a largada</p>' +
      (p.obs ? '<p class="aviso-recado">“' + U.esc(p.obs) + '”</p>' : '') + '</div></div>').join('') +
      '<p class="mudo">Seu treinador' + (quem && quem !== 'Sem treinador' ? ', ' + U.esc(quem) + ',' : '') + ' ' + (novas.some(p => p.mudou) && um ? 'mudou esta prova' : um ? 'marcou esta prova' : 'marcou ou mudou estas provas') + ' no seu calendário. A planilha vai sendo ajustada para você chegar bem no dia.</p></div>';
    UI.janela(um ? (novas[0].mudou ? 'Sua prova mudou' : 'Nova prova no seu calendário!') : novas.length + ' provas no seu calendário', corpo, {
      botoes: [['Ver minhas provas', 'ver'], ['Bora!', 'fechar', 'pri']],
      aoFechar: marcar,
      acoes: { ver: j => { j.fechar(); Rotas.vai('minha-evolucao'); } }
    });
  }
};

Rotas.registra('provas', { titulo: 'Provas', icone: 'trofeu', menu: true, desenha: el => PROVA.tela(el) });
