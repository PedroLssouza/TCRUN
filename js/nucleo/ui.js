/* TCRUN — componentes de interface: avisos, janelas, formulários e peças visuais repetidas. */
'use strict';

const UI = {
  /* aviso rápido no canto da tela. tipo: ok | erro | info */
  aviso(texto, tipo = 'ok') {
    const el = document.createElement('div');
    el.className = 'aviso ' + tipo;
    el.textContent = texto;
    $('#avisos').append(el);
    setTimeout(() => { el.classList.add('sai'); setTimeout(() => el.remove(), 300); }, 3200);
  },

  /* janela sobre a tela. botoes: [[rótulo, ação, classe]]; acoes: { ação: fn(janela) } */
  janela(titulo, corpo, o = {}) {
    const fundo = document.createElement('div');
    fundo.className = 'janela-fundo';
    fundo.innerHTML = '<div class="janela ' + (o.larga ? 'larga' : '') + '" role="dialog" aria-modal="true" aria-label="' + U.esc(titulo) + '">' +
      '<div class="janela-topo"><h2>' + U.esc(titulo) + '</h2><button type="button" class="btn-icone" data-j="fechar" aria-label="Fechar">✕</button></div>' +
      '<div class="janela-corpo">' + corpo + '</div>' +
      '<div class="janela-pe">' + (o.botoes || [['Fechar', 'fechar']]).map(b => '<button type="button" class="btn ' + (b[2] || '') + '" data-j="' + b[1] + '">' + U.esc(b[0]) + '</button>').join('') + '</div></div>';
    $('#modais').append(fundo);
    const j = {
      el: fundo,
      fechar() { fundo.remove(); document.removeEventListener('keydown', tecla); if (o.aoFechar) o.aoFechar(); }
    };
    const tecla = e => { if (e.key === 'Escape' && $('#modais').lastElementChild === fundo) j.fechar(); };
    document.addEventListener('keydown', tecla);
    fundo.addEventListener('click', e => {
      if (e.target === fundo) return j.fechar();
      const b = e.target.closest('[data-j]');
      if (!b) return;
      const a = b.dataset.j;
      if (a === 'fechar') j.fechar();
      else if (o.acoes && o.acoes[a]) o.acoes[a](j, b);
    });
    if (o.aoAbrir) o.aoAbrir(j);
    const foco = $('input, select, textarea', fundo);
    if (foco) foco.focus();
    return j;
  },

  /* pergunta de confirmação sem usar o confirm() do navegador */
  confirma(texto, rotuloOk = 'Confirmar', perigo = false) {
    return new Promise(res => {
      let respondeu = false;
      UI.janela('Confirmar', '<p>' + U.esc(texto) + '</p>', {
        botoes: [['Cancelar', 'fechar'], [rotuloOk, 'ok', perigo ? 'perigo' : 'pri']],
        acoes: { ok: j => { respondeu = true; j.fechar(); res(true); } },
        aoFechar: () => { if (!respondeu) res(false); }
      });
    });
  },

  /* campo de formulário. def: { k, t (rótulo), tipo, opcoes, passo, dica, larga, req } */
  campo(def, valor) {
    const v = valor == null ? '' : valor, nome = 'f-' + def.k;
    let entrada;
    if (def.tipo === 'select') {
      entrada = '<select class="entrada" id="' + nome + '" name="' + def.k + '">' + def.opcoes.map(op => {
        const [val, rot] = Array.isArray(op) ? op : [op, op];
        return '<option value="' + U.esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + U.esc(rot) + '</option>';
      }).join('') + '</select>';
    } else if (def.tipo === 'textarea') {
      entrada = '<textarea class="entrada" id="' + nome + '" name="' + def.k + '" rows="' + (def.linhas || 3) + '">' + U.esc(v) + '</textarea>';
    } else {
      entrada = '<input class="entrada" id="' + nome + '" name="' + def.k + '" type="' + (def.tipo || 'text') + '"' +
        (def.passo ? ' step="' + def.passo + '"' : '') + (def.min != null ? ' min="' + def.min + '"' : '') +
        (def.ph ? ' placeholder="' + U.esc(def.ph) + '"' : '') + ' value="' + U.esc(v) + '"' + (def.req ? ' required' : '') + '>';
    }
    return '<label class="campo' + (def.larga ? ' larga' : '') + '" for="' + nome + '"><span>' + U.esc(def.t) + (def.req ? ' *' : '') + '</span>' + entrada +
      (def.dica ? '<small>' + U.esc(def.dica) + '</small>' : '') + '</label>';
  },

  form(defs, reg = {}) { return '<div class="form">' + defs.map(d => UI.campo(d, reg[d.k])).join('') + '</div>'; },

  /* lê os campos de um formulário; números viram número */
  lerForm(raiz, defs) {
    const o = {};
    for (const d of defs) {
      const el = $('[name="' + d.k + '"]', raiz);
      if (!el) continue;
      o[d.k] = d.tipo === 'number' ? U.num(el.value) : el.value.trim();
    }
    return o;
  },

  /* cabeçalho de tela */
  cabecalho(titulo, destaque, sub, acoes = '') {
    const t = Rotas.telas[Rotas.atual] || {}, secao = Rotas.telas[t.menuDe] || t;
    return '<header class="tela-topo"><div>' + (secao.titulo ? '<p class="rotulo">' + U.esc(secao.titulo) + '</p>' : '') + '<h1>' + U.esc(titulo) + (destaque ? ' <em>' + U.esc(destaque) + '</em>' : '') + '</h1>' +
      (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="tela-acoes">' + acoes + '</div></header>';
  },

  vazio(titulo, texto, acao = '') {
    return '<div class="vazio"><div class="vazio-cubo"><img src="img/tcrun-cubo.png" alt=""></div><h3>' + U.esc(titulo) + '</h3><p>' + texto + '</p>' + acao + '</div>';
  },

  /* ---------- níveis dos alunos (só treinador e administração veem; o aluno nunca vê o próprio nível) ---------- */
  NIVEIS: ['Iniciante', 'Intermediário', 'Avançado'],
  classeNivel(n) { return 'n-' + (U.norm(n).replace(/[^a-z]/g, '') || 'sem'); },
  nivel(n) { return '<span class="tag-nivel ' + UI.classeNivel(n) + '">' + U.esc(n || 'Sem nível') + '</span>'; },

  /* lista de alunos com caixas de marcar e botões para marcar um nível inteiro de uma vez */
  checksAlunos(alunos, marcados = [], extra = () => '') {
    const niveis = UI.NIVEIS.filter(n => alunos.some(a => a.nivel === n));
    /* turmas com algum desses alunos: um botão para marcar a turma inteira */
    const turmas = DB.todos('turmas').filter(t => alunos.some(a => (t.alunoIds || []).includes(a.id))).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const daTurma = a => turmas.filter(t => t.alunoIds.includes(a.id)).map(t => t.id).join(' ');
    return '<div class="checks-wrap">' + (turmas.length ? '<div class="checks-rapido checks-turma"><span>Turma:</span>' + turmas.map(t => '<button type="button" class="btn sm" data-sel-turma="' + U.esc(t.id) + '">' + U.esc(t.nome) + '</button>').join('') + '</div>' : '') +
      (niveis.length > 1 || alunos.length > 3 ? '<div class="checks-rapido"><span>Marcar:</span>' +
      niveis.map(n => '<button type="button" class="btn sm" data-sel-nivel="' + U.esc(n) + '">' + U.esc(n) + 's</button>').join('') +
      '<button type="button" class="btn sm" data-sel-nivel="*">Todos</button><button type="button" class="btn sm" data-sel-nivel="-">Nenhum</button></div>' : '') +
      '<div class="checks checks-alunos">' + alunos.map(a => '<label><input type="checkbox" value="' + U.esc(a.id) + '" data-nivel="' + U.esc(a.nivel || '') + '" data-turmas="' + U.esc(daTurma(a)) + '"' + (marcados.includes(a.id) ? ' checked' : '') + '> <span class="checks-nome">' + U.esc(a.nome) + extra(a) + '</span>' + UI.nivel(a.nivel) + '</label>').join('') + '</div></div>';
  },

  /* seletor de aluno, com os alunos agrupados por nível */
  seletorAluno(idAtual, acao = 'trocar-aluno') {
    const alunos = ACESSO.alunos().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const op = a => '<option value="' + U.esc(a.id) + '"' + (a.id === idAtual ? ' selected' : '') + '>' + U.esc(a.nome) + '</option>';
    const grupos = UI.NIVEIS.map(n => [n, alunos.filter(a => a.nivel === n)]).concat([['Sem nível', alunos.filter(a => !UI.NIVEIS.includes(a.nivel))]]).filter(g => g[1].length);
    return '<label class="campo seletor-aluno"><span>Aluno</span><select class="entrada" data-mudar="' + acao + '">' +
      '<option value="">Escolha um aluno…</option>' +
      (grupos.length > 1 ? grupos.map(([n, l]) => '<optgroup label="' + U.esc(n) + '">' + l.map(op).join('') + '</optgroup>').join('') : alunos.map(op).join('')) +
      '</select></label>';
  }

};

/* botões "Marcar: Iniciantes / Intermediários / Avançados / Todos / Nenhum" das listas de alunos */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sel-nivel]');
  if (!b) return;
  const n = b.dataset.selNivel, caixas = $$('.checks-alunos input', b.closest('.checks-wrap'));
  for (const c of caixas) c.checked = n === '*' ? true : n === '-' ? false : c.dataset.nivel === n ? true : c.checked;
});
/* botão de turma: marca os alunos da turma (os outros marcados continuam) */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sel-turma]');
  if (!b) return;
  for (const c of $$('.checks-alunos input', b.closest('.checks-wrap'))) if ((c.dataset.turmas || '').split(' ').includes(b.dataset.selTurma)) c.checked = true;
});
