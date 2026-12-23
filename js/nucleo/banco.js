/* TCRUN — banco de dados local.
   Os dados ficam salvos neste navegador (localStorage). Para levar a outro computador,
   use Dados › Exportar cópia e depois Importar cópia. Quando houver servidor, só este arquivo muda:
   as telas usam apenas DB.todos, DB.pega, DB.salva e DB.remove. */
'use strict';

const DB = {
  CHAVE: 'tcrun.dados.v1',
  COLECOES: ['alunos', 'semanas', 'usuarios', 'registros', 'provas', 'modelos', 'cobrancas', 'despesas', 'precos', 'treinos', 'depoimentos', 'turmas'],
  dados: {},
  ouvintes: new Set(),

  carregar() {
    let bruto = null;
    try { bruto = JSON.parse(localStorage.getItem(DB.CHAVE) || 'null'); } catch { bruto = null; }
    DB.dados = {};
    for (const c of DB.COLECOES) DB.dados[c] = (bruto && bruto[c]) || {};
    return !!bruto;
  },

  gravar() {
    try {
      localStorage.setItem(DB.CHAVE, JSON.stringify(DB.dados));
    } catch (e) {
      if (typeof UI !== 'undefined') UI.aviso('Não foi possível salvar neste navegador (espaço cheio ou bloqueado).', 'erro');
      else console.error(e);
    }
    DB.ouvintes.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  },

  todos(col) { return Object.values(DB.dados[col] || {}); },
  pega(col, id) { return (id && DB.dados[col] && DB.dados[col][id]) || null; },

  salva(col, reg) {
    const r = { ...reg };
    if (!r.id) { r.id = U.id(); r.criadoEm = new Date().toISOString(); }
    r.alteradoEm = new Date().toISOString();
    DB.dados[col][r.id] = r;
    DB.gravar();
    return r;
  },

  remove(col, id) { delete DB.dados[col][id]; DB.gravar(); },

  ao(f) { DB.ouvintes.add(f); },

  exporta() { return { sistema: 'TCRUN', versao: 1, exportadoEm: new Date().toISOString(), ...DB.dados }; },

  importa(obj) {
    if (!obj || obj.sistema !== 'TCRUN') throw new Error('Este arquivo não é uma cópia da TCRUN.');
    /* cópias antigas, de antes das contas, não trazem usuários: mantém as contas atuais para ninguém ficar sem acesso */
    for (const c of DB.COLECOES) DB.dados[c] = c === 'usuarios' && !obj.usuarios ? DB.dados.usuarios : (obj[c] || {});
    DB.gravar();
  },

  /* apaga alunos, semanas, registros, provas, modelos e o financeiro; as contas de treinador e admin continuam (senão ninguém entra) */
  limpa() {
    for (const c of DB.COLECOES) if (c !== 'usuarios') DB.dados[c] = {};
    for (const u of DB.todos('usuarios')) if (u.papel === 'aluno') delete DB.dados.usuarios[u.id];
    DB.gravar();
  }
};

/* outra aba (a página de compra, por exemplo) mudou os dados: recarrega para não sobrescrever o que ela salvou */
window.addEventListener('storage', e => {
  if (e.key !== DB.CHAVE) return;
  DB.carregar();
  window.dispatchEvent(new Event('tcrun-dados-externos'));
});
