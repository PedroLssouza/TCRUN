/* TCRUN — dados: cópia de segurança (exportar/importar) e limpeza. */
'use strict';

Rotas.registra('dados', {
  titulo: 'Dados e backup', icone: 'banco', menu: true, papeis: ['admin'],
  desenha(el) {
    const n = c => DB.todos(c).length, temExemplo = ['alunos', 'semanas'].some(c => DB.todos(c).some(r => r.exemplo));
    el.innerHTML = UI.cabecalho('Dados e', 'backup', 'Os dados ficam salvos neste navegador, neste computador.') +
      '<div class="kpis"><div class="kpi"><b>' + n('alunos') + '</b><span>alunos</span></div><div class="kpi"><b>' + n('semanas') + '</b><span>semanas</span></div><div class="kpi"><b>' + n('registros') + '</b><span>treinos registrados</span></div><div class="kpi"><b>' + n('provas') + '</b><span>provas</span></div></div>' +
      '<div class="grade-2"><section class="painel"><h2>Cópia de <em>segurança</em></h2><p>Baixe um arquivo com todos os dados. Use para guardar um backup ou para abrir os mesmos dados em outro computador ou navegador.</p>' +
      '<div class="barra-acoes"><button type="button" class="btn pri" data-a="exportar">Exportar cópia</button><label class="btn">Importar cópia<input type="file" accept=".json,application/json" data-importar hidden></label></div>' +
      '<p class="nota">Importar substitui todos os dados atuais pelos do arquivo.</p></section>' +
      '<section class="painel"><h2>Limpar</h2>' + (temExemplo ? '<p>Apague o aluno de exemplo (Marina Souza) com as semanas, os registros, as provas e o financeiro de exemplo.</p><button type="button" class="btn" data-a="exemplo">Apagar dados de exemplo</button>' : '<p class="mudo">Não há dados de exemplo.</p>') +
      '<hr><p>Apaga todos os alunos, semanas, registros, provas e modelos deste navegador.</p><button type="button" class="btn perigo" data-a="tudo">Apagar tudo</button></section></div>';

    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      if (b.dataset.a === 'exportar') {
        const blob = new Blob([JSON.stringify(DB.exporta(), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'tcrun-backup-' + U.hoje() + '.json';
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        UI.aviso('Cópia exportada.');
      }
      if (b.dataset.a === 'exemplo' && await UI.confirma('Apagar os dados de exemplo?', 'Apagar', true)) { EXEMPLO.apagar(); UI.aviso('Dados de exemplo apagados.'); Rotas.atualiza(); }
      if (b.dataset.a === 'tudo' && await UI.confirma('Apagar TODOS os dados deste navegador? Exporte uma cópia antes se quiser guardar.', 'Apagar tudo', true)) { DB.limpa(); UI.aviso('Todos os dados foram apagados.'); Rotas.atualiza(); }
    });
    el.addEventListener('change', async e => {
      if (!e.target.matches('[data-importar]')) return;
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const obj = JSON.parse(await f.text());
        if (!(await UI.confirma('Substituir os dados atuais pelos do arquivo "' + f.name + '"?', 'Importar', true))) return;
        DB.importa(obj); UI.aviso('Cópia importada.'); Rotas.atualiza();
      } catch (err) { UI.aviso(err.message && err.message.includes('TCRUN') ? err.message : 'Não foi possível ler este arquivo.', 'erro'); }
    });
  }
});
