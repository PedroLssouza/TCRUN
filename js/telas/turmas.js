/* TCRUN — turmas: grupos de alunos criados pela equipe (ex.: Iniciante, Online, TAF, Meia maratona).
   Um aluno pode estar em várias turmas. Só treinador e administração veem; o aluno não vê as turmas.
   A administração vê todos os alunos de cada turma; o treinador vê e mexe só nos alunos dele.
   Nas listas de "colocar em alunos" (semana pronta, treino pronto, prova) há um botão por turma para marcar todos de uma vez. */
'use strict';

const TURMA = {
  SUGESTOES: [['Iniciante', 'Quem está começando a correr.'], ['Online', 'Alunos que treinam de outras cidades.'], ['TAF', 'Preparação para teste de aptidão física.'], ['Meia maratona', 'Ciclo de preparação para os 21 km.']],

  todas() { return DB.todos('turmas').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); },
  pega(id) { return DB.pega('turmas', id); },
  /* alunos da turma que quem está logado pode ver */
  membros(t) { const ids = new Set(t.alunoIds || []); return ACESSO.alunos().filter(a => ids.has(a.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); },
  doAluno(alunoId) { return TURMA.todas().filter(t => (t.alunoIds || []).includes(alunoId)); },
  /* quem criou a turma, ou a administração, pode renomear e excluir; qualquer treinador pode pôr e tirar os próprios alunos */
  podeEditar(t) { const u = CONTA.atual(); return !!u && (u.papel === 'admin' || t.criadoPor === u.id); },
  tag(t) { return '<span class="tag-turma">' + U.esc(t.nome) + '</span>'; },
  tags(alunoId) { return TURMA.doAluno(alunoId).map(TURMA.tag).join(''); },

  /* troca os alunos visíveis da turma pelos marcados, sem mexer nos alunos de outros treinadores */
  defineMembros(t, idsMarcados) {
    const visiveis = ACESSO.ids(), outros = (t.alunoIds || []).filter(id => !visiveis.has(id));
    return DB.salva('turmas', { ...t, alunoIds: [...new Set(outros.concat(idsMarcados))] });
  },

  CAMPOS: [{ k: 'nome', t: 'Nome da turma', req: true, larga: true, ph: 'Ex.: Meia maratona, Online, TAF' }, { k: 'descricao', t: 'Descrição (opcional)', larga: true, ph: 'Para que serve esta turma' }],

  editar(id, base = {}) {
    const atual = id ? TURMA.pega(id) : base;
    UI.janela(id ? 'Editar turma' : 'Nova turma', UI.form(TURMA.CAMPOS, atual), {
      botoes: [['Cancelar', 'fechar'], [id ? 'Salvar' : 'Criar e escolher alunos', 'ok', 'pri']],
      acoes: {
        ok: j => {
          const o = UI.lerForm(j.el, TURMA.CAMPOS);
          if (!o.nome) return UI.aviso('Dê um nome para a turma.', 'erro');
          const igual = TURMA.todas().find(t => t.id !== id && U.norm(t.nome) === U.norm(o.nome));
          if (igual) return UI.aviso('Já existe a turma "' + igual.nome + '".', 'erro');
          const t = DB.salva('turmas', id ? { ...atual, ...o } : { ...o, alunoIds: [], criadoPor: CONTA.atual().id });
          j.fechar();
          if (id) { UI.aviso('Turma salva.'); Rotas.atualiza(); } else { Rotas.atualiza(); TURMA.escolherAlunos(t); }
        }
      }
    });
  },

  escolherAlunos(t) {
    const alunos = ALUNOS.ordenados();
    if (!alunos.length) return UI.aviso('Cadastre um aluno primeiro.', 'info');
    UI.janela('Alunos da turma ' + t.nome, '<p class="mudo">Marque quem faz parte da turma. Um aluno pode estar em várias turmas.</p>' + UI.checksAlunos(alunos, TURMA.membros(t).map(a => a.id)), {
      larga: true,
      botoes: [['Cancelar', 'fechar'], ['Salvar alunos', 'ok', 'pri']],
      acoes: {
        ok: j => {
          const ids = $$('.checks-alunos input:checked', j.el).map(c => c.value);
          TURMA.defineMembros(TURMA.pega(t.id), ids);
          j.fechar(); UI.aviso('Turma ' + t.nome + ': ' + ids.length + ' aluno(s).'); Rotas.atualiza();
        }
      }
    });
  },

  /* na ficha do aluno: em quais turmas ele está */
  turmasDoAluno(a) {
    const ts = TURMA.todas();
    if (!ts.length) return UI.janela('Turmas', UI.vazio('Nenhuma turma criada', 'Crie turmas como Iniciante, Online ou Meia maratona para organizar os alunos.', '<a class="btn pri" href="#turmas">Criar turmas</a>'), { botoes: [['Fechar', 'fechar']] });
    const dele = new Set(TURMA.doAluno(a.id).map(t => t.id));
    UI.janela('Turmas de ' + a.nome, '<div class="checks checks-turmas">' + ts.map(t => '<label><input type="checkbox" value="' + U.esc(t.id) + '"' + (dele.has(t.id) ? ' checked' : '') + '> <span>' + U.esc(t.nome) + (t.descricao ? ' <small class="mudo">· ' + U.esc(t.descricao) + '</small>' : '') + '</span></label>').join('') + '</div>', {
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      acoes: {
        ok: j => {
          const marc = new Set($$('.checks-turmas input:checked', j.el).map(c => c.value));
          for (const t of ts) {
            const tem = (t.alunoIds || []).includes(a.id);
            if (marc.has(t.id) !== tem) DB.salva('turmas', { ...t, alunoIds: marc.has(t.id) ? (t.alunoIds || []).concat(a.id) : t.alunoIds.filter(x => x !== a.id) });
          }
          j.fechar(); UI.aviso('Turmas atualizadas.'); Rotas.atualiza();
        }
      }
    });
  },

  /* aluno excluído sai de todas as turmas */
  tiraAluno(alunoId) {
    for (const t of DB.todos('turmas')) if ((t.alunoIds || []).includes(alunoId)) DB.dados.turmas[t.id] = { ...t, alunoIds: t.alunoIds.filter(x => x !== alunoId) };
  },

  cartao(t) {
    const m = TURMA.membros(t), edita = TURMA.podeEditar(t), mostra = 8;
    return '<article class="turma-cartao painel" data-turma="' + U.esc(t.id) + '"><div class="turma-topo"><div><h3>' + U.esc(t.nome) + '</h3>' + (t.descricao ? '<p class="mudo">' + U.esc(t.descricao) + '</p>' : '') + '</div>' +
      '<span class="turma-num"><b>' + m.length + '</b> aluno' + (m.length === 1 ? '' : 's') + '</span></div>' +
      (m.length ? '<ul class="turma-membros">' + m.slice(0, mostra).map(a => '<li><a href="#aluno/' + encodeURIComponent(a.id) + '"><span class="avatar mini">' + U.esc(U.iniciais(a.nome)) + '</span>' + U.esc(a.nome) + '</a>' + UI.nivel(a.nivel) + '</li>').join('') +
        (m.length > mostra ? '<li class="mudo">e mais ' + (m.length - mostra) + '</li>' : '') + '</ul>' : '<p class="mudo">Nenhum aluno ainda.</p>') +
      '<div class="barra-acoes"><button type="button" class="btn sm pri" data-t="alunos">' + (m.length ? 'Alunos da turma' : '+ Adicionar alunos') + '</button>' +
      (m.length ? '<a class="btn sm" href="#alunos" data-t="ver">Ver na lista</a>' : '') +
      (edita ? '<button type="button" class="btn sm" data-t="editar">Renomear</button><button type="button" class="btn sm perigo-txt" data-t="excluir">Excluir</button>' : '') + '</div></article>';
  },

  lista(el) {
    const ts = TURMA.todas(), existe = new Set(ts.map(t => U.norm(t.nome)));
    const sugere = TURMA.SUGESTOES.filter(([n]) => !existe.has(U.norm(n)));
    el.innerHTML = UI.cabecalho('Turmas', 'de alunos', 'Agrupe os alunos para organizar a equipe e mandar o mesmo treino para todos de uma vez. O aluno não vê as turmas.', '<button type="button" class="btn pri" data-t="nova">+ Nova turma</button>') +
      (sugere.length ? '<div class="turma-sugestoes"><span class="mudo">Criar rápido:</span>' + sugere.map(([n, d]) => '<button type="button" class="btn sm" data-t="sugestao" data-nome="' + U.esc(n) + '" data-desc="' + U.esc(d) + '">+ ' + U.esc(n) + '</button>').join('') + '</div>' : '') +
      (ts.length ? '<div class="grade-turmas">' + ts.map(TURMA.cartao).join('') + '</div>' +
        '<p class="nota">Para mandar treino para uma turma: em Modelos (semana pronta ou treino pronto) ou em Provas, use "Colocar em alunos" e toque no nome da turma para marcar todos.</p>'
        : UI.vazio('Nenhuma turma ainda', 'Crie turmas como Iniciante, Online, TAF ou Meia maratona.', '<button type="button" class="btn pri" data-t="nova">+ Criar turma</button>'));
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-t]');
      if (!b) return;
      const t = b.closest('[data-turma]') && TURMA.pega(b.closest('[data-turma]').dataset.turma), a = b.dataset.t;
      if (a === 'nova') TURMA.editar(null);
      else if (a === 'sugestao') TURMA.editar(null, { nome: b.dataset.nome, descricao: b.dataset.desc });
      else if (a === 'alunos') TURMA.escolherAlunos(t);
      else if (a === 'ver') { ALUNOS.st = { ...(ALUNOS.st || { busca: '', nivel: '' }), turma: t.id }; }
      else if (a === 'editar') TURMA.editar(t.id);
      else if (a === 'excluir' && await UI.confirma('Excluir a turma "' + t.nome + '"? Os alunos continuam cadastrados, só saem da turma.', 'Excluir', true)) { DB.remove('turmas', t.id); UI.aviso('Turma excluída.'); Rotas.atualiza(); }
    });
  }
};

Rotas.registra('turmas', { titulo: 'Turmas', icone: 'turma', menu: true, desenha: el => TURMA.lista(el) });
