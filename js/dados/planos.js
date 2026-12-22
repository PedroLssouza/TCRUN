/* TCRUN — planos de assinatura mostrados na página inicial e na compra.
   ATENÇÃO: nomes, preços e itens abaixo são EXEMPLOS. Troque pelos valores reais da TCRUN antes de divulgar. */
'use strict';

const PLANOS = [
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

const PLANO_DE = id => PLANOS.find(p => p.id === id) || null;
const DINHEIRO = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
