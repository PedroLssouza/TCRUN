/* TCRUN — equipe (só admin): treinadores, supervisores e a distribuição dos alunos entre os treinadores.
   Quem compra pelo site entra aqui, em "Alunos sem treinador", até o admin escolher quem vai treinar cada um. */
'use strict';

const EQUIPE = {
  semTreinador: a => !a.treinadorId || !DB.pega('usuarios', a.treinadorId),

  opcoesTreinador(sel) {
    return '<option value="">Escolha o treinador…</option>' + ACESSO.treinadores().map(t => '<option value="' + U.esc(t.id) + '"' + (t.id === sel ? ' selected' : '') + '>' + U.esc(t.nome) + '</option>').join('');
  },

  desenha(el) {
    const alunos = DB.todos('alunos').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const membros = DB.todos('usuarios').filter(u => u.papel !== 'aluno').sort((a, b) => (a.papel === b.papel ? 0 : a.papel === 'admin' ? -1 : 1) || a.nome.localeCompare(b.nome, 'pt-BR'));
    const fila = alunos.filter(EQUIPE.semTreinador), ativos = alunos.filter(a => a.assinatura && a.assinatura.status === 'Ativa');
    const receita = FIN.mrr();
    const eu = CONTA.atual();

    el.innerHTML = UI.cabecalho('Equipe', 'e alunos', 'Treinadores, supervisores e quem treina cada aluno.', '<button type="button" class="btn pri" data-a="novo-membro">+ Novo treinador</button>') +
      '<div class="kpis"><div class="kpi"><b>' + ACESSO.treinadores().length + '</b><span>treinadores ativos</span></div><div class="kpi"><b>' + alunos.length + '</b><span>alunos</span></div>' +
      '<div class="kpi"><b' + (fila.length ? ' class="alerta"' : '') + '>' + fila.length + '</b><span>sem treinador</span></div><div class="kpi"><b>' + ativos.length + '</b><span>assinaturas ativas</span></div>' +
      '<a class="kpi kpi-link" href="#financeiro"><b>' + DINHEIRO(receita) + '</b><span>receita recorrente por mês · ver financeiro</span></a></div>' +

      '<section class="painel"><h2>Alunos sem <em>treinador</em></h2>' + (fila.length
        ? '<p class="mudo">Compraram pelo site ou foram cadastrados sem treinador. Escolha quem vai acompanhar cada um.</p><ul class="pessoas">' + fila.map(a => '<li><span class="avatar">' + U.esc(U.iniciais(a.nome)) + '</span><div><a href="#aluno/' + encodeURIComponent(a.id) + '">' + U.esc(a.nome) + '</a><small>' +
          U.esc([a.assinatura ? a.assinatura.nome + ' · desde ' + new Date(a.assinatura.desde).toLocaleDateString('pt-BR') : 'cadastro da equipe', a.objetivoTexto || ''].filter(Boolean).join(' · ')) + ' ' + UI.nivel(a.nivel) + '</small></div>' +
          '<select class="entrada seletor-curto" data-atribuir="' + U.esc(a.id) + '" aria-label="Treinador de ' + U.esc(a.nome) + '">' + EQUIPE.opcoesTreinador('') + '</select></li>').join('') + '</ul>'
        : '<p class="mudo">Todos os alunos têm treinador.</p>') + '</section>' +

      EQUIPE.htmlDepoimentos() +
      '<section class="painel"><div class="painel-topo"><h2>Treinadores e <em>supervisores</em></h2></div><div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Nome</th><th>Perfil</th><th>E-mail</th><th class="num">Alunos</th><th>Situação</th><th></th></tr></thead><tbody>' +
      membros.map(m => {
        const n = alunos.filter(a => a.treinadorId === m.id).length;
        return '<tr data-membro="' + U.esc(m.id) + '"><td><b>' + U.esc(m.nome) + '</b>' + (m.id === eu.id ? ' <small>(você)</small>' : '') + '</td><td>' + U.esc(CONTA.PAPEIS[m.papel]) + '</td><td>' + U.esc(m.email) + '</td>' +
          '<td class="num">' + (m.papel === 'treinador' ? n : '–') + '</td><td><span class="selo ' + (m.ativo === false ? 'alerta' : 'ok') + '">' + (m.ativo === false ? 'desativado' : 'ativo') + '</span></td>' +
          '<td class="linha-botoes"><button type="button" class="btn sm" data-a="editar-membro">Editar</button><button type="button" class="btn sm" data-a="senha-membro">Senha</button>' +
          (m.id !== eu.id ? '<button type="button" class="btn sm' + (m.ativo === false ? '' : ' perigo-txt') + '" data-a="ativar-membro">' + (m.ativo === false ? 'Reativar' : 'Desativar') + '</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="nota">Ao desativar um treinador, os alunos dele voltam para "Alunos sem treinador".</p></section>' +

      '<section class="painel"><h2>Todos os <em>alunos</em></h2>' + (alunos.length ? '<div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Aluno</th><th>Nível</th><th>Treinador</th><th>Plano</th><th>Acesso ao app</th></tr></thead><tbody>' +
        alunos.map(a => { const c = ACESSO.contaDoAluno(a.id); return '<tr><td><a href="#aluno/' + encodeURIComponent(a.id) + '">' + U.esc(a.nome) + '</a></td><td>' + UI.nivel(a.nivel) + '</td>' +
          '<td><select class="entrada seletor-curto" data-atribuir="' + U.esc(a.id) + '" aria-label="Treinador de ' + U.esc(a.nome) + '">' + EQUIPE.opcoesTreinador(EQUIPE.semTreinador(a) ? '' : a.treinadorId) + '</select></td>' +
          '<td>' + (a.assinatura ? U.esc(a.assinatura.nome) + ' <small>' + DINHEIRO(FIN.valor(a.assinatura)) + '/' + U.esc(a.assinatura.periodo) + (a.assinatura.status !== 'Ativa' ? ' · ' + U.esc(a.assinatura.status) : '') + '</small>' : '<span class="mudo">–</span>') + '</td>' +
          '<td>' + (c ? (c.ativo === false ? '<span class="selo alerta">desativado</span>' : '<span class="selo ok">' + U.esc(c.email) + '</span>') : '<span class="mudo">sem login</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<p class="mudo">Nenhum aluno ainda.</p>') + '</section>';

    el.addEventListener('change', e => {
      const s = e.target.closest('[data-atribuir]');
      if (!s || !s.value) return;
      const a = DB.pega('alunos', s.dataset.atribuir);
      DB.salva('alunos', { ...a, treinadorId: s.value });
      UI.aviso(a.nome + ' agora treina com ' + ACESSO.nomeTreinador(s.value) + '.');
      Rotas.atualiza();
    });
    el.addEventListener('click', async e => {
      const dp = e.target.closest('[data-depo]');
      if (dp) {
        const d = DB.pega('depoimentos', dp.closest('[data-depo-id]').dataset.depoId);
        if (dp.dataset.depo === 'excluir') { if (await UI.confirma('Excluir o depoimento de ' + d.nome + '?', 'Excluir', true)) DB.remove('depoimentos', d.id); }
        else DB.salva('depoimentos', { ...d, status: dp.dataset.depo });
        UI.aviso(dp.dataset.depo === 'aprovado' ? 'Depoimento publicado no site.' : dp.dataset.depo === 'oculto' ? 'Depoimento tirado do site.' : 'Depoimento excluído.');
        Rotas.atualiza(); return;
      }
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const id = b.closest('[data-membro]') && b.closest('[data-membro]').dataset.membro, m = id && DB.pega('usuarios', id);
      if (b.dataset.a === 'novo-membro') EQUIPE.editar(null);
      if (b.dataset.a === 'editar-membro') EQUIPE.editar(m);
      if (b.dataset.a === 'senha-membro') EQUIPE.senha(m);
      if (b.dataset.a === 'ativar-membro') {
        const desativar = m.ativo !== false;
        const seus = DB.todos('alunos').filter(a => a.treinadorId === m.id);
        if (desativar && !(await UI.confirma('Desativar ' + m.nome + '?' + (seus.length ? ' Os ' + seus.length + ' aluno(s) dele ficarão sem treinador.' : ''), 'Desativar', true))) return;
        if (desativar) for (const a of seus) DB.dados.alunos[a.id] = { ...a, treinadorId: '' };
        DB.salva('usuarios', { ...m, ativo: !desativar });
        UI.aviso(desativar ? 'Conta desativada.' : 'Conta reativada.');
        Rotas.atualiza();
      }
    });
  },

  /* depoimentos que os alunos enviaram em Minha conta: a administração decide o que vai para o site */
  htmlDepoimentos() {
    const ds = DB.todos('depoimentos').sort((a, b) => (a.status === 'pendente' ? 0 : 1) - (b.status === 'pendente' ? 0 : 1) || (b.alteradoEm || '').localeCompare(a.alteradoEm || ''));
    const pend = ds.filter(d => d.status === 'pendente').length, rot = { pendente: ['aguardando', 'alerta'], aprovado: ['no site', 'ok'], oculto: ['fora do site', ''] };
    return '<section class="painel"><div class="painel-topo"><h2>Depoimentos para o <em>site</em></h2>' + (pend ? '<span class="selo alerta">' + pend + ' aguardando</span>' : '') + '</div>' +
      (ds.length ? '<ul class="lista-depos">' + ds.map(d => '<li data-depo-id="' + U.esc(d.id) + '"><div><b>' + U.esc(d.nome) + '</b> <span class="selo ' + rot[d.status][1] + '">' + rot[d.status][0] + '</span><p>“' + U.esc(d.texto) + '”</p></div>' +
        '<span class="linha-botoes">' + (d.status !== 'aprovado' ? '<button type="button" class="btn sm pri" data-depo="aprovado">Publicar</button>' : '<button type="button" class="btn sm" data-depo="oculto">Tirar do site</button>') +
        '<button type="button" class="btn sm perigo-txt" data-depo="excluir">Excluir</button></span></li>').join('') + '</ul>'
        : '<p class="mudo">Quando os alunos enviarem depoimentos em Minha conta, eles aparecem aqui para você publicar na seção Histórias do site.</p>') + '</section>';
  },

  editar(m) {
    const defs = [
      { k: 'nome', t: 'Nome', req: true, larga: true },
      { k: 'email', t: 'E-mail de login', tipo: 'email', req: true, larga: true },
      { k: 'papel', t: 'Perfil', tipo: 'select', larga: true, opcoes: [['treinador', 'Treinador: vê e edita só os próprios alunos'], ['admin', 'Administrador / supervisor: vê tudo e distribui alunos']] }
    ].concat(m ? [] : [{ k: 'senha', t: 'Senha inicial', req: true, larga: true, dica: 'Pelo menos 6 caracteres. A pessoa pode trocar em Minha conta.' }]);
    UI.janela(m ? 'Editar ' + m.nome : 'Novo membro da equipe', UI.form(defs, m || { papel: 'treinador' }), {
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      acoes: {
        ok: async j => {
          const o = UI.lerForm(j.el, defs);
          if (!o.nome) return UI.aviso('Preencha o nome.', 'erro');
          try {
            if (m) {
              const outro = CONTA.porEmail(o.email);
              if (!CONTA.emailValido(o.email)) throw new Error('E-mail inválido.');
              if (outro && outro.id !== m.id) throw new Error('Já existe uma conta com este e-mail.');
              if (m.id === CONTA.atual().id && o.papel !== 'admin') throw new Error('Você não pode tirar o seu próprio perfil de administrador.');
              /* o resumo da senha usa o e-mail: ao trocar o e-mail, peça uma senha nova */
              if (CONTA.limpaEmail(o.email) !== m.email) throw new Error('Para trocar o e-mail, crie uma conta nova e desative esta.');
              DB.salva('usuarios', { ...m, nome: o.nome, papel: o.papel });
            } else await CONTA.criar(o);
          } catch (err) { return UI.aviso(err.message, 'erro'); }
          j.fechar(); UI.aviso(m ? 'Dados salvos.' : 'Conta criada.'); App.topo(); Rotas.atualiza();
        }
      }
    });
  },

  senha(m) {
    const defs = [{ k: 'senha', t: 'Nova senha', req: true, larga: true, dica: 'Pelo menos 6 caracteres.' }];
    UI.janela('Nova senha de ' + m.nome, UI.form(defs), {
      botoes: [['Cancelar', 'fechar'], ['Salvar', 'ok', 'pri']],
      acoes: { ok: async j => { try { await CONTA.trocarSenha(m.id, UI.lerForm(j.el, defs).senha); } catch (err) { return UI.aviso(err.message, 'erro'); } j.fechar(); UI.aviso('Senha alterada.'); } }
    });
  }
};

Rotas.registra('equipe', { titulo: 'Equipe', icone: 'equipe', menu: true, papeis: ['admin'], desenha: el => EQUIPE.desenha(el) });
