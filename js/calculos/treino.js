/* TCRUN — regras do treino semanal: dias, modalidades, zonas e o cálculo de volume (km e tempo). */
'use strict';

const TRE = {
  DIAS: [['seg', 'Segunda-feira', 'Seg'], ['ter', 'Terça-feira', 'Ter'], ['qua', 'Quarta-feira', 'Qua'], ['qui', 'Quinta-feira', 'Qui'], ['sex', 'Sexta-feira', 'Sex'], ['sab', 'Sábado', 'Sáb'], ['dom', 'Domingo', 'Dom']],

  /* modalidades com etapas (distância/tempo/ritmo) e com exercícios (séries/repetições) */
  MODALIDADES: [
    ['Corrida', 'etapas'], ['Caminhada', 'etapas'], ['Ciclismo', 'etapas'], ['Natação', 'etapas'],
    ['Fortalecimento', 'exercicios'], ['Musculação', 'exercicios'], ['Mobilidade', 'exercicios']
  ],
  TIPOS_CORRIDA: ['Rodagem leve', 'Regenerativo', 'Longão', 'Intervalado', 'Fartlek', 'Tempo run', 'Progressivo', 'Subidas', 'Teste', 'Prova'],
  ETAPAS: ['Aquecimento', 'Principal', 'Tiro', 'Recuperação', 'Desaquecimento'],
  ZONAS: [['', '–'], ['Z1', 'Z1 · Muito leve'], ['Z2', 'Z2 · Leve'], ['Z3', 'Z3 · Moderado'], ['Z4', 'Z4 · Forte'], ['Z5', 'Z5 · Muito forte']],

  tipoDe(modalidade) { const m = TRE.MODALIDADES.find(x => x[0] === modalidade); return m ? m[1] : 'etapas'; },

  semanaVazia() { const d = {}; for (const [k] of TRE.DIAS) d[k] = { sessoes: [] }; return d; },

  novaSessao(modalidade = 'Corrida') {
    return { id: U.id(), modalidade, titulo: '', horario: '', etapas: [], exercicios: [], obs: '' };
  },

  /* volume de uma etapa: usa a distância quando houver; se não, estima pelo tempo e pelo ritmo */
  etapa(e) {
    const reps = Math.max(1, +e.reps || 1), dist = U.num(e.dist), t = U.seg(e.tempo), r = U.seg(e.ritmo);
    let km = dist != null ? dist : (t && r ? t / r : 0);
    let seg = t != null ? t : (dist && r ? dist * r : 0);
    return { km: km * reps, seg: seg * reps };
  },

  sessao(s) {
    if (TRE.tipoDe(s.modalidade) !== 'etapas') return { km: 0, seg: 0 };
    let km = 0, seg = 0;
    for (const e of s.etapas || []) { const v = TRE.etapa(e); km += v.km; seg += v.seg; }
    return { km, seg };
  },

  dia(d) {
    let km = 0, seg = 0;
    for (const s of (d && d.sessoes) || []) { const v = TRE.sessao(s); km += v.km; seg += v.seg; }
    return { km, seg, n: ((d && d.sessoes) || []).length };
  },

  semana(w) {
    const r = { km: 0, seg: 0, sessoes: 0, diasTreino: 0, porModalidade: {} };
    for (const [k] of TRE.DIAS) {
      const d = (w.dias || {})[k];
      const v = TRE.dia(d);
      r.km += v.km; r.seg += v.seg; r.sessoes += v.n;
      if (v.n) r.diasTreino++;
      for (const s of (d && d.sessoes) || []) r.porModalidade[s.modalidade] = (r.porModalidade[s.modalidade] || 0) + 1;
    }
    r.descanso = 7 - r.diasTreino;
    return r;
  },

  /* texto curto de uma etapa, ex.: "6× 1 km · 4:30/km · Z4" */
  textoEtapa(e) {
    const p = [];
    const reps = +e.reps > 1 ? e.reps + '× ' : '';
    if (e.dist) p.push(reps + U.nf(U.num(e.dist), 2).replace(/,00$/, '') + ' km');
    else if (e.tempo) p.push(reps + e.tempo);
    else if (reps) p.push(reps.trim());
    if (e.ritmo) p.push(e.ritmo + '/km');
    if (e.zona) p.push(e.zona);
    return p.join(' · ');
  },

  /* ---------- ritmos por zona ----------
     A partir de um teste (qualquer distância), estima o tempo de 5 km pela fórmula de Riegel (t2 = t1 × (d2/d1)^1,06)
     e tira o ritmo de cada zona como fração da velocidade dos 5 km. Z1 regenerativo … Z5 tiros. O treinador pode ajustar à mão. */
  ZONA_FATOR: { Z1: 0.75, Z2: 0.82, Z3: 0.90, Z4: 0.95, Z5: 1.03 },
  ZONA_USO: { Z1: 'regenerativo, aquecimento', Z2: 'rodagem leve, longão', Z3: 'ritmo de maratona, progressivo', Z4: 'limiar, tempo run', Z5: 'tiros, intervalado' },
  ritmosDoTeste(distKm, tempoSeg) {
    if (!(distKm > 0) || !(tempoSeg > 0)) return null;
    const t5 = tempoSeg * Math.pow(5 / distKm, 1.06), ritmo5 = t5 / 5, r = {};
    for (const z in TRE.ZONA_FATOR) r[z] = U.mmss(ritmo5 / TRE.ZONA_FATOR[z]);
    return r;
  },
  /* ritmo do aluno para uma zona ("Z2" → "6:06"), se ele tiver ritmos cadastrados */
  ritmoDaZona(aluno, zona) { return (aluno && aluno.ritmos && zona && aluno.ritmos[zona]) || ''; },
  /* preenche o ritmo das etapas que têm zona com os ritmos do aluno (ao aplicar um modelo) */
  aplicaRitmos(dias, aluno) {
    if (!aluno || !aluno.ritmos) return 0;
    let n = 0;
    for (const k in dias) for (const s of dias[k].sessoes || []) for (const e of s.etapas || []) { const r = TRE.ritmoDaZona(aluno, e.zona); if (r) { e.ritmo = r; n++; } }
    return n;
  },

  /* dia da semana de hoje no formato seg…dom */
  hoje() { return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date().getDay()]; },

  /* ---------- datas da semana (a semana começa na segunda) ---------- */
  iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  data(iso) { return new Date(iso + 'T12:00'); },
  /* segunda-feira da semana de uma data ("AAAA-MM-DD"); sem data, a desta semana */
  segunda(iso) { const d = iso ? TRE.data(iso) : new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return TRE.iso(d); },
  somaDias(iso, n) { const d = TRE.data(iso); d.setDate(d.getDate() + n); return TRE.iso(d); },
  /* a semana que começa em "inicio" inclui a data de hoje? */
  ehAtual(inicio) { const h = U.hoje(); return !!inicio && inicio <= h && h < TRE.somaDias(inicio, 7); },
  /* "22/12 a 28/12" */
  faixa(inicio) {
    if (!inicio) return '';
    const f = iso => { const d = TRE.data(iso); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
    return f(inicio) + ' a ' + f(TRE.somaDias(inicio, 6));
  },
  /* data de um dia (seg…dom) dentro da semana que começa em "inicio" */
  dataDoDia(inicio, dia) { return inicio ? TRE.somaDias(inicio, TRE.DIAS.findIndex(d => d[0] === dia)) : ''; }
};
