/* TCRUN — registro do treino feito: o aluno conta como foi cada sessão (feito, parcial ou não fiz,
   distância e tempo reais, esforço de 1 a 10, dor e comentário) e o treinador compara com o planejado.
   Os registros ficam numa coleção própria ("registros"), ligados à semana e à sessão, sem mexer na planilha:
   no servidor, o aluno só precisa poder gravar os próprios registros. */
'use strict';

const REG = {
  STATUS: { feito: 'Feito', parcial: 'Parcial', nao: 'Não fiz' },
  /* estado de uma sessão na semana: registrado (feito/parcial/nao), sem registro depois do dia (pendente), hoje ou futuro */
  ROTULO: { feito: 'Feito', parcial: 'Parcial', nao: 'Não fez', pendente: 'Sem registro', hoje: 'Hoje', futuro: '' },

  todos() { return DB.todos('registros'); },
  de(semanaId, sessaoId) { return REG.todos().find(r => r.semanaId === semanaId && r.sessaoId === sessaoId) || null; },
  doAluno(alunoId) { return REG.todos().filter(r => r.alunoId === alunoId); },
  daSemana(semanaId) { return REG.todos().filter(r => r.semanaId === semanaId); },

  /* dia (seg…dom) em que a sessão está agora: o treinador pode ter mudado a sessão de dia */
  diaDa(W, sessaoId) { for (const [k] of TRE.DIAS) if (((W.dias[k] || {}).sessoes || []).some(s => s.id === sessaoId)) return k; return null; },

  /* data ("AAAA-MM-DD") da sessão; semanas antigas sem data não têm */
  data(W, dia) { return W.inicio ? TRE.dataDoDia(W.inicio, dia) : ''; },

  /* pode registrar: hoje ou dia que já passou (nunca dia futuro) */
  podeRegistrar(W, dia) { const d = REG.data(W, dia); return !d ? (W.inicio ? false : true) : d <= U.hoje(); },

  estado(W, dia, s) {
    const r = REG.de(W.id, s.id);
    if (r) return r.status;
    const d = REG.data(W, dia), h = U.hoje();
    if (!d) return 'futuro';
    if (d < h) return 'pendente';
    if (d === h) return 'hoje';
    return 'futuro';
  },

  /* volume realizado de um registro (para "Não fiz", zero) */
  volume(r) {
    if (!r || r.status === 'nao') return { km: 0, seg: 0 };
    return { km: U.num(r.km) || 0, seg: U.seg(r.tempo) || 0 };
  },

  /* ritmo médio "5:03/km" a partir de km e tempo */
  ritmo(km, seg) { return km > 0 && seg > 0 ? U.mmss(seg / km) + '/km' : ''; },

  /* resumo da semana: planejado x realizado */
  semana(W) {
    const r = { sessoes: 0, feitas: 0, parciais: 0, naoFeitas: 0, pendentes: 0, ateHoje: 0, kmPlan: 0, kmFeito: 0, segFeito: 0, dor: 0 };
    for (const [k] of TRE.DIAS) for (const s of ((W.dias[k] || {}).sessoes || [])) {
      const e = REG.estado(W, k, s), reg = REG.de(W.id, s.id), v = REG.volume(reg);
      r.sessoes++; r.kmPlan += TRE.sessao(s).km; r.kmFeito += v.km; r.segFeito += v.seg;
      if (e === 'feito') r.feitas++; else if (e === 'parcial') r.parciais++; else if (e === 'nao') r.naoFeitas++; else if (e === 'pendente') r.pendentes++;
      if (e !== 'futuro' && e !== 'hoje') r.ateHoje++;
      if (reg && reg.dor) r.dor++;
    }
    /* adesão: feitas valem 1, parciais meio, sobre as sessões que já deviam ter acontecido */
    r.adesao = r.ateHoje ? Math.round((r.feitas + r.parciais * 0.5) / r.ateHoje * 100) : null;
    return r;
  },

  /* texto curto do que foi feito: "7,8 km · 47:10 · 6:02/km · esforço 6" */
  texto(r) {
    if (!r) return '';
    if (r.status === 'nao') return r.motivo || '';
    const v = REG.volume(r), p = [];
    if (v.km) p.push(U.nf(v.km, 2).replace(/,?0+$/, '') + ' km');
    if (v.seg) p.push(U.tempo(v.seg).includes('h') ? U.tempo(v.seg) : U.mmss(v.seg));
    const rt = REG.ritmo(v.km, v.seg); if (rt) p.push(rt);
    if (r.esforco) p.push('esforço ' + r.esforco);
    return p.join(' · ');
  },

  /* selo do estado */
  selo(e) { return REG.ROTULO[e] ? '<span class="reg-selo reg-' + e + '">' + REG.ROTULO[e] + '</span>' : ''; },

  salvar(W, s, dados) {
    const atual = REG.de(W.id, s.id);
    return DB.salva('registros', { ...(atual || {}), ...dados, alunoId: W.alunoId, semanaId: W.id, sessaoId: s.id, dia: REG.diaDa(W, s.id), data: REG.data(W, REG.diaDa(W, s.id)), titulo: s.titulo || s.modalidade, modalidade: s.modalidade });
  },
  remover(W, s) { const r = REG.de(W.id, s.id); if (r) DB.remove('registros', r.id); },

  /* ---------- janela de registro (aluno) ---------- */
  abrir(W, dia, s, depois) {
    const atual = REG.de(W.id, s.id), etapas = TRE.tipoDe(s.modalidade) === 'etapas', plan = TRE.sessao(s);
    const st = atual ? U.copia(atual) : { status: 'feito', km: plan.km ? U.nf(plan.km, 2).replace(/,?0+$/, '') : '', tempo: plan.seg ? (plan.seg >= 3600 ? U.tempo(plan.seg).replace('h', ':') + ':00' : U.mmss(plan.seg)) : '', esforco: null, dor: false, dorOnde: '', comentario: '', motivo: '' };
    const nomeDia = TRE.DIAS.find(d => d[0] === dia)[1];
    const corpo = () => {
      const nao = st.status === 'nao', v = { km: U.num(st.km) || 0, seg: U.seg(st.tempo) || 0 };
      return '<p class="mudo">' + U.esc(nomeDia) + (REG.data(W, dia) ? ', ' + TRE.faixa(REG.data(W, dia)).slice(0, 5) : '') + ' · planejado: ' +
        U.esc([plan.km ? U.nf(plan.km, 1) + ' km' : '', plan.seg ? U.tempo(plan.seg) : '', etapas ? '' : (s.exercicios || []).length + ' exercício(s)'].filter(Boolean).join(' · ') || s.modalidade) + '</p>' +
        '<div class="reg-grupo" role="radiogroup" aria-label="Como foi">' + Object.entries(REG.STATUS).map(([k, t]) =>
          '<label class="reg-opcao reg-' + k + '"><input type="radio" name="status" value="' + k + '"' + (st.status === k ? ' checked' : '') + '><span>' + t + '</span></label>').join('') + '</div>' +
        (nao
          ? UI.campo({ k: 'motivo', t: 'O que aconteceu?', ph: 'Ex.: chuva, trabalho, dor…', larga: true }, st.motivo)
          : (etapas ? '<div class="form">' + UI.campo({ k: 'km', t: 'Distância feita (km)', ph: 'ex.: 7,8' }, st.km) + UI.campo({ k: 'tempo', t: 'Tempo total', ph: 'mm:ss ou h:mm:ss' }, st.tempo) + '</div>' +
              '<p class="nota" data-ritmo>' + (REG.ritmo(v.km, v.seg) ? 'Ritmo médio: <b>' + REG.ritmo(v.km, v.seg) + '</b>' : 'Com distância e tempo, o ritmo médio aparece aqui.') + '</p>' : '') +
            '<fieldset class="reg-esforco"><legend>Esforço percebido <small>1 = muito leve · 10 = máximo</small></legend><div>' +
            Array.from({ length: 10 }, (_, i) => i + 1).map(n => '<label><input type="radio" name="esforco" value="' + n + '"' + (+st.esforco === n ? ' checked' : '') + '><span>' + n + '</span></label>').join('') + '</div></fieldset>') +
        '<label class="reg-marca-dor"><input type="checkbox" name="dor"' + (st.dor ? ' checked' : '') + '> <span>Senti dor ou desconforto</span></label>' +
        (st.dor ? UI.campo({ k: 'dorOnde', t: 'Onde e como foi a dor?', ph: 'Ex.: joelho direito, no fim do treino', larga: true }, st.dorOnde) : '') +
        UI.campo({ k: 'comentario', t: 'Comentário para o treinador', tipo: 'textarea', linhas: 2, larga: true }, st.comentario);
    };
    const ler = j => {
      for (const k of ['km', 'tempo', 'motivo', 'dorOnde', 'comentario']) { const c = $('[name="' + k + '"]', j.el); if (c) st[k] = c.value.trim(); }
      const e = $('[name="esforco"]:checked', j.el); st.esforco = e ? +e.value : (st.status === 'nao' ? null : st.esforco);
      const d = $('[name="dor"]', j.el); if (d) st.dor = d.checked;
      const s0 = $('[name="status"]:checked', j.el); if (s0) st.status = s0.value;
    };
    UI.janela('Como foi: ' + (s.titulo || s.modalidade), corpo(), {
      botoes: (atual ? [['Apagar registro', 'apagar', 'perigo-txt']] : []).concat([['Cancelar', 'fechar'], ['Salvar registro', 'salvar', 'pri']]),
      aoAbrir: j => {
        j.el.addEventListener('change', e => {
          if (['status', 'dor'].includes(e.target.name)) { ler(j); $('.janela-corpo', j.el).innerHTML = corpo(); }
        });
        j.el.addEventListener('input', e => {
          if (!['km', 'tempo'].includes(e.target.name)) return;
          const km = U.num($('[name="km"]', j.el).value) || 0, seg = U.seg($('[name="tempo"]', j.el).value) || 0, p = $('[data-ritmo]', j.el);
          if (p) p.innerHTML = REG.ritmo(km, seg) ? 'Ritmo médio: <b>' + REG.ritmo(km, seg) + '</b>' : 'Com distância e tempo, o ritmo médio aparece aqui.';
        });
      },
      acoes: {
        salvar: j => {
          ler(j);
          if (st.status !== 'nao') {
            if (etapas && st.km && U.num(st.km) == null) return UI.aviso('Distância em km, ex.: 7,8.', 'erro');
            if (etapas && st.tempo && U.seg(st.tempo) == null) return UI.aviso('Tempo no formato mm:ss ou h:mm:ss.', 'erro');
            if (!st.esforco) return UI.aviso('Marque o esforço de 1 a 10.', 'erro');
          }
          if (st.dor && !st.dorOnde) return UI.aviso('Conte onde foi a dor, para o treinador ajustar.', 'erro');
          const limpo = { status: st.status, km: st.status === 'nao' ? '' : st.km, tempo: st.status === 'nao' ? '' : st.tempo, esforco: st.status === 'nao' ? null : st.esforco, dor: st.dor, dorOnde: st.dor ? st.dorOnde : '', comentario: st.comentario, motivo: st.status === 'nao' ? st.motivo : '', registradoEm: new Date().toISOString() };
          REG.salvar(W, s, limpo);
          j.fechar(); UI.aviso(st.status === 'nao' ? 'Registrado. O treinador vai ver.' : 'Treino registrado. Bom trabalho!');
          if (depois) depois();
        },
        apagar: async j => { if (!(await UI.confirma('Apagar o registro deste treino?', 'Apagar', true))) return; REG.remover(W, s); j.fechar(); UI.aviso('Registro apagado.'); if (depois) depois(); }
      }
    });
  }
};
