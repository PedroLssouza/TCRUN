/* TCRUN — dados de exemplo: um aluno fictício com semana de treino, ritmos, histórico e provas,
   criados só na primeira vez que o sistema abre, para mostrar como tudo funciona.
   Podem ser apagados em Dados › Apagar dados de exemplo. */
'use strict';

/* nome do mês por extenso ("novembro de 2026"), usado nas despesas de exemplo */
const FIN_MES = ym => { const [a, m] = ym.split('-').map(Number); return new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); };

const EXEMPLO = {
  criar() {
    const aluno = DB.salva('alunos', {
      nome: 'Marina Souza (exemplo)', sexo: 'F', nasc: '1992-05-14', peso: 62, altura: 166,
      email: '', celular: '', nivel: 'Intermediário', provaAlvo: '21 km · Meia de São Luís', obs: 'Aluno de exemplo.', exemplo: true
    });
    const dias = TRE.semanaVazia();
    const etapa = (etapa, o) => ({ id: U.id(), etapa, reps: 1, dist: '', tempo: '', ritmo: '', zona: '', obs: '', ...o });
    const ex = (nome, series, reps, carga = '', descanso = '60s') => ({ id: U.id(), nome, series, reps, carga, descanso, obs: '' });
    dias.seg.sessoes.push({ ...TRE.novaSessao('Corrida'), titulo: 'Rodagem leve', horario: '06:00', etapas: [etapa('Principal', { dist: '8', ritmo: '6:00', zona: 'Z2' })] });
    dias.seg.sessoes.push({ ...TRE.novaSessao('Fortalecimento'), titulo: 'Membros inferiores', horario: '18:00', exercicios: [ex('Agachamento búlgaro', 3, 10, 'halteres 8 kg'), ex('Ponte de glúteo unilateral', 3, 12), ex('Panturrilha em pé', 4, 15), ex('Prancha', 3, '40s')] });
    dias.ter.sessoes.push({ ...TRE.novaSessao('Corrida'), titulo: 'Intervalado', horario: '06:00', etapas: [etapa('Aquecimento', { tempo: '15:00', zona: 'Z1' }), etapa('Tiro', { reps: 6, dist: '1', ritmo: '4:50', zona: 'Z4' }), etapa('Recuperação', { reps: 6, tempo: '2:00', obs: 'trote leve' }), etapa('Desaquecimento', { tempo: '10:00', zona: 'Z1' })] });
    dias.qui.sessoes.push({ ...TRE.novaSessao('Corrida'), titulo: 'Tempo run', horario: '06:00', etapas: [etapa('Aquecimento', { dist: '2', ritmo: '6:15', zona: 'Z1' }), etapa('Principal', { dist: '5', ritmo: '5:15', zona: 'Z3' }), etapa('Desaquecimento', { dist: '1', ritmo: '6:30', zona: 'Z1' })] });
    dias.qui.sessoes.push({ ...TRE.novaSessao('Mobilidade'), titulo: 'Mobilidade de quadril', horario: '20:00', exercicios: [ex('Rotação de quadril 90/90', 2, 10, '', '30s'), ex('Alongamento de flexor de quadril', 2, '45s', '', '15s')] });
    dias.sab.sessoes.push({ ...TRE.novaSessao('Corrida'), titulo: 'Longão', horario: '05:30', etapas: [etapa('Principal', { dist: '16', ritmo: '6:05', zona: 'Z2', obs: 'gel no km 8' })] });
    dias.dom.sessoes.push({ ...TRE.novaSessao('Caminhada'), titulo: 'Regenerativo', horario: '07:00', etapas: [etapa('Principal', { tempo: '40:00', zona: 'Z1' })] });
    const W = DB.salva('semanas', { alunoId: aluno.id, nome: 'Semana base · 21 km', inicio: TRE.segunda(), dias, obs: 'Quarta, sexta: descanso. Hidratar bem antes do longão.', exemplo: true });

    /* registros dos dias desta semana que já passaram, para o treinador ver o retorno da aluna */
    if (typeof REG === 'undefined') return;
    const regs = {
      seg: [{ status: 'feito', km: '8,2', tempo: '49:30', esforco: 4, comentario: 'Tranquilo, ritmo bom.' }, { status: 'feito', esforco: 7 }],
      ter: [{ status: 'parcial', km: '9,5', tempo: '55:40', esforco: 8, dor: true, dorOnde: 'Panturrilha esquerda, no 5º tiro', comentario: 'Parei no 5º tiro por causa da panturrilha.' }],
      qui: [{ status: 'feito', km: '8', tempo: '44:20', esforco: 7 }, { status: 'nao', motivo: 'Cheguei tarde do trabalho' }],
      sab: [{ status: 'feito', km: '16,3', tempo: '1:39:10', esforco: 6, comentario: 'O gel no km 8 funcionou.' }],
      dom: [{ status: 'feito', tempo: '40:00', esforco: 2 }]
    };
    for (const dia in regs) {
      if (REG.data(W, dia) >= U.hoje()) continue;
      W.dias[dia].sessoes.forEach((s, i) => { if (regs[dia][i]) REG.salvar(W, s, { dor: false, dorOnde: '', comentario: '', motivo: '', ...regs[dia][i], registradoEm: new Date().toISOString() }); });
    }
  },

  /* exemplo, versão 2: ritmos, histórico de peso, provas, 6 semanas passadas com registros e 2 modelos.
     Roda uma vez, também em navegadores que já tinham o exemplo antigo. */
  atualizar() { EXEMPLO.v2(); EXEMPLO.financeiro(); EXEMPLO.depoimento(); EXEMPLO.turmas(); },

  /* turmas sugeridas, com a aluna de exemplo em Meia maratona; roda uma vez */
  turmas() {
    const a = DB.todos('alunos').find(x => x.exemplo);
    if (!a || a.exemploTurmas) return;
    DB.dados.alunos[a.id] = { ...a, exemploTurmas: true };
    const tr = CONTA.porEmail('treinador@tcrun.com.br'), por = tr ? tr.id : '';
    const tem = n => DB.todos('turmas').some(t => U.norm(t.nome) === U.norm(n));
    for (const [nome, descricao, ids] of [['Iniciante', 'Quem está começando a correr.', []], ['Online', 'Alunos que treinam de outras cidades.', []], ['Meia maratona', 'Ciclo de preparação para os 21 km.', [a.id]]])
      if (!tem(nome)) DB.salva('turmas', { nome, descricao, alunoIds: ids, criadoPor: por });
    DB.gravar();
  },

  /* um depoimento aprovado da aluna de exemplo, para a seção Histórias do site não ficar vazia na demonstração */
  depoimento() {
    const a = DB.todos('alunos').find(x => x.exemplo);
    if (!a || a.exemploDepo) return;
    DB.dados.alunos[a.id] = { ...a, exemploDepo: true };
    DB.salva('depoimentos', { alunoId: a.id, nome: 'Marina S. (exemplo)', texto: 'Comecei sem saber o meu ritmo e hoje sei exatamente o que fazer em cada treino. O app com o treino do dia e o retorno do treinador fizeram toda a diferença.', desde: String(a.criadoEm || U.hoje()).slice(0, 4), status: 'aprovado', exemplo: true });
  },

  v2() {
    const a = DB.todos('alunos').find(x => x.exemplo);
    if (!a || a.exemploV2 || typeof REG === 'undefined') return;
    const dia = n => TRE.somaDias(U.hoje(), n), tr = CONTA.porEmail('treinador@tcrun.com.br');
    const pesos = [[-120, 64.6], [-90, 64.1], [-60, 63.3], [-30, 62.7], [0, +a.peso || 62]].map(([d, kg]) => ({ data: dia(d), kg }));
    DB.dados.alunos[a.id] = { ...a, exemploV2: true, ritmos: TRE.ritmosDoTeste(5, 26 * 60 + 30), teste: { km: 5, tempo: '26:30', data: dia(-45) }, pesos, peso: pesos[pesos.length - 1].kg };
    DB.gravar();

    /* provas: uma já corrida e a prova alvo (o aviso aparece quando a aluna entrar) */
    DB.salva('provas', { alunoId: a.id, nome: 'Corrida do Centro Histórico', data: dia(-56), distancia: 10, prioridade: 'B', meta: '55:00', local: 'Praça Maria Aragão', status: 'concluida', visto: true, exemplo: true, resultado: { tempo: '54:20', colocacao: '38ª na categoria', comentario: 'Saí rápido demais nos 3 primeiros km.' } });
    DB.salva('provas', { alunoId: a.id, nome: 'Meia Maratona de São Luís', data: TRE.somaDias(TRE.segunda(), 7 * 11 + 6), distancia: 21.1, prioridade: 'A', meta: '2:05:00', largada: '05:30', local: 'Av. Litorânea', obs: 'Nosso foco do semestre! Vamos subir o volume com calma até lá.', status: 'marcada', visto: false, mudou: false, marcadaPor: tr ? tr.id : '', exemplo: true });

    /* 6 semanas antes da atual, com o volume subindo aos poucos, e o que a aluna registrou */
    const base = DB.todos('semanas').find(w => w.exemplo && w.alunoId === a.id && w.inicio);
    if (base) {
      const fmt = seg => { seg = Math.round(seg); const h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s = seg % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
      let k = 0;
      for (let i = 6; i >= 1; i--) {
        const f = [0.95, 0.9, 0.85, 0.8, 0.75, 0.7][i - 1], dias = U.copia(base.dias);
        for (const d in dias) dias[d].sessoes.forEach(s => { s.id = U.id(); (s.etapas || []).forEach(e => { if (e.dist) e.dist = String(Math.round(U.num(e.dist) * f * 10) / 10).replace('.', ','); }); });
        const W = DB.salva('semanas', { alunoId: a.id, nome: 'Base ' + (7 - i), inicio: TRE.somaDias(base.inicio, -7 * i), dias, obs: '', exemplo: true });
        for (const d in dias) for (const s of dias[d].sessoes) {
          k++;
          const v = TRE.sessao(s), corrida = TRE.tipoDe(s.modalidade) === 'etapas', q = 0.97 + (k % 5) * 0.015;
          let r;
          if (k % 9 === 4) r = { status: 'nao', motivo: ['Chuva forte', 'Plantão no trabalho', 'Viagem'][k % 3] };
          else if (k % 7 === 3) r = { status: 'parcial', km: corrida && v.km ? String(Math.round(v.km * 0.7 * 10) / 10).replace('.', ',') : '', tempo: corrida && v.seg ? fmt(v.seg * 0.7) : '', esforco: 7, comentario: 'Cansada, encurtei.' };
          else r = { status: 'feito', km: corrida && v.km ? String(Math.round(v.km * q * 10) / 10).replace('.', ',') : '', tempo: corrida && v.seg ? fmt(v.seg * q) : '', esforco: /Intervalado|Tempo/.test(s.titulo) ? 8 : corrida ? 5 : 6 };
          REG.salvar(W, s, { dor: false, dorOnde: '', comentario: '', motivo: '', ...r, registradoEm: REG.data(W, d) + 'T20:00:00.000Z' });
        }
      }
    }

    /* modelos de exemplo na biblioteca (só se ainda não houver nenhum) */
    if (!DB.todos('modelos').length) {
      const autor = tr ? tr.id : '';
      if (base) {
        const dias = U.copia(base.dias);
        for (const d in dias) dias[d].sessoes.forEach(s => { s.id = U.id(); (s.etapas || []).forEach(e => { if (e.zona) e.ritmo = ''; }); });
        DB.salva('modelos', { nome: 'Base 21 km · intermediário', nivel: 'Intermediário', descricao: 'Semana de base para meia maratona: rodagem, intervalado, tempo run e longão de 16 km.', dias, obs: 'Quarta e sexta: descanso. Hidratar bem antes do longão.', autorId: autor });
      }
      const dias = TRE.semanaVazia(), et = (etapa, o) => ({ id: U.id(), etapa, reps: 1, dist: '', tempo: '', ritmo: '', zona: '', obs: '', ...o });
      const ex = (nome, series, reps) => ({ id: U.id(), nome, series, reps, carga: '', descanso: '45s', obs: '' });
      dias.seg.sessoes.push({ ...TRE.novaSessao('Corrida'), titulo: 'Corre e caminha', etapas: [et('Aquecimento', { tempo: '5:00', zona: 'Z1', obs: 'caminhada' }), et('Principal', { reps: 8, tempo: '1:00', zona: 'Z2', obs: 'corrida leve' }), et('Recuperação', { reps: 8, tempo: '2:00', zona: 'Z1', obs: 'caminhada' })] });
      dias.qua.sessoes.push({ ...TRE.novaSessao('Corrida'), titulo: 'Corre e caminha', etapas: [et('Aquecimento', { tempo: '5:00', zona: 'Z1' }), et('Principal', { reps: 6, tempo: '2:00', zona: 'Z2' }), et('Recuperação', { reps: 6, tempo: '1:30', zona: 'Z1', obs: 'caminhada' })] });
      dias.sex.sessoes.push({ ...TRE.novaSessao('Fortalecimento'), titulo: 'Fortalecimento básico', exercicios: [ex('Agachamento livre', 3, 12), ex('Ponte de glúteo', 3, 15), ex('Panturrilha em pé', 3, 15), ex('Prancha', 3, '30s')] });
      dias.sab.sessoes.push({ ...TRE.novaSessao('Corrida'), titulo: 'Rodagem leve', etapas: [et('Principal', { dist: '3', zona: 'Z2', obs: 'pode caminhar se precisar' })] });
      DB.salva('modelos', { nome: 'Base 5 km · iniciante', nivel: 'Iniciante', descricao: 'Para quem está começando: corrida e caminhada intercaladas, 3 vezes por semana.', dias, obs: 'Ritmo de conversa: se não der para falar, diminua.', autorId: autor });
    }
  },

  /* exemplo do financeiro (roda uma vez): a aluna no plano Performance com 5 meses pagos e o mês atual em aberto,
     algumas despesas da assessoria e o treinador recebendo por aluno ativo. Tudo marcado como exemplo. */
  financeiro() {
    const a = DB.todos('alunos').find(x => x.exemplo);
    if (!a || a.exemploFin) return;
    const ym0 = U.hoje().slice(0, 7), mes = n => { const [y, m] = ym0.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
    const as = a.assinatura || { planoId: 'performance', nome: 'Performance', preco: 229, periodo: 'mês', meses: 1, desconto: 0, vencDia: 10, forma: 'Pix', status: 'Ativa', desde: mes(-5) + '-10T12:00:00' };
    DB.dados.alunos[a.id] = { ...a, exemploFin: true, assinatura: as };
    const tr = CONTA.porEmail('treinador@tcrun.com.br');
    if (tr && !tr.remun) DB.dados.usuarios[tr.id] = { ...tr, remun: { tipo: 'porAluno', valor: 80 } };
    DB.gravar();
    if (!a.assinatura) for (let i = -5; i <= 0; i++) {
      const m = mes(i), pago = i < 0;
      DB.salva('cobrancas', { alunoId: a.id, tipo: 'mensalidade', competencia: m, descricao: 'Performance', valor: 229, vencimento: m + '-10', status: pago ? 'paga' : 'aberta', pagoEm: pago ? m + '-' + ['08', '10', '12', '09', '10'][i + 5] : '', forma: pago ? 'Pix' : '', exemplo: true });
    }
    const d = (n, dia, descricao, categoria, valor, o = {}) => DB.salva('despesas', { data: mes(n) + '-' + dia, descricao, categoria, valor, status: 'paga', pagoEm: mes(n) + '-' + dia, forma: 'Pix', exemplo: true, ...o });
    for (let i = -5; i <= 0; i++) {
      d(i, '05', 'Aplicativo e planilhas', 'Software e assinaturas', 49, { recorrente: true, serie: 'exemplo-software', ...(i === 0 ? { status: 'aberta', pagoEm: '' } : {}) });
      if (i % 2 === 0) d(i, '15', 'Anúncios no Instagram', 'Marketing', 60);
      if (i < 0 && tr) d(i + 1, '05', 'Pagamento ' + tr.nome + ' · ' + FIN_MES(mes(i)), 'Equipe (treinadores)', 80, { treinadorId: tr.id, competencia: mes(i) });
    }
    d(-3, '20', 'Cones, elásticos e coletes', 'Equipamentos e material', 120);
    d(-1, '13', 'Hidratação no treino coletivo de sábado', 'Eventos e inscrições', 40);
  },

  apagar() {
    const ids = new Set(DB.todos('alunos').filter(a => a.exemplo).map(a => a.id));
    for (const r of DB.todos('registros')) if (ids.has(r.alunoId)) delete DB.dados.registros[r.id];
    for (const p of DB.todos('provas')) if (ids.has(p.alunoId)) delete DB.dados.provas[p.id];
    for (const c of DB.todos('cobrancas')) if (ids.has(c.alunoId)) delete DB.dados.cobrancas[c.id];
    for (const d of DB.todos('depoimentos')) if (ids.has(d.alunoId)) delete DB.dados.depoimentos[d.id];
    for (const t of DB.todos('turmas')) DB.dados.turmas[t.id] = { ...t, alunoIds: (t.alunoIds || []).filter(x => !ids.has(x)) };
    for (const c of ['alunos', 'semanas', 'despesas']) for (const r of DB.todos(c)) if (r.exemplo) delete DB.dados[c][r.id];
    DB.gravar();
  }
};
