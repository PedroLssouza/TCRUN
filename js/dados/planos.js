/* TCRUN — planos de assinatura mostrados na página inicial e na compra.
   Os planos abaixo são o PADRÃO (preços de EXEMPLO). Depois que a administração edita os planos em
   Financeiro › Planos e preços, valem os que estão salvos no banco (coleção "precos"). */
'use strict';

const PLANOS_PADRAO = [
  {
    id: 'essencial', nome: 'Essencial', preco: 149, periodo: 'mês', meses: 1,
    inclui: ['Planilha de corrida individual', 'Treino organizado por dia da semana', 'Ajuste da planilha a cada mês', 'Acesso ao app com o treino do dia']
  },
  {
    id: 'performance', nome: 'Performance', preco: 229, periodo: 'mês', meses: 1, destaque: true,
    inclui: ['Tudo do Essencial', 'Ritmos por zona calculados para você', 'Fortalecimento e mobilidade', 'Ajuste da planilha toda semana']
  },
  {
    id: 'trimestral', nome: 'Performance trimestral', preco: 597, periodo: 'trimestre', meses: 3,
    inclui: ['Tudo do Performance', '3 meses pelo preço de 2,6', 'Preparação para prova alvo']
  }
];

/* PLANOS: os que estão à venda (site e compra). PLANOS_TODOS: também os tirados do site, para quem já assina. */
const PLANOS = [], PLANOS_TODOS = [];
function PLANOS_CARREGA(dados) {
  let lista = null;
  try {
    const d = dados || JSON.parse(localStorage.getItem('tcrun.dados.v1') || 'null');
    const p = d && d.precos && Object.values(d.precos);
    if (p && p.length) lista = p.slice().sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  } catch { lista = null; }
  lista = lista || PLANOS_PADRAO;
  PLANOS_TODOS.splice(0, PLANOS_TODOS.length, ...lista);
  PLANOS.splice(0, PLANOS.length, ...lista.filter(p => p.ativo !== false));
}
PLANOS_CARREGA();

const PLANO_DE = id => PLANOS_TODOS.find(p => p.id === id) || null;
const DINHEIRO = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
