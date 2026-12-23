/* TCRUN — onde a gente treina: locais e horários mostrados na página inicial.
   ATENÇÃO: os locais e horários abaixo são EXEMPLOS. Troque pelos pontos de treino reais da TCRUN
   e mude EXEMPLO para false; enquanto for true, o site avisa que os horários são de exemplo. */
'use strict';

const LOCAIS = {
  EXEMPLO: true,
  cidade: 'São Luís — MA',
  pontos: [
    {
      id: 'litoranea', nome: 'Av. Litorânea', bairro: 'Calhau', tipo: 'Rua · orla',
      horarios: [['Terça e quinta', '05:30', 'Intervalado e tempo run'], ['Sábado', '06:00', 'Longão coletivo']]
    },
    {
      id: 'jansen', nome: 'Lagoa da Jansen', bairro: 'Ponta d\'Areia', tipo: 'Circuito plano',
      horarios: [['Segunda e quarta', '18:30', 'Rodagem e educativos'], ['Sexta', '18:30', 'Fartlek']]
    },
    {
      id: 'bom-menino', nome: 'Parque do Bom Menino', bairro: 'Centro', tipo: 'Parque',
      horarios: [['Terça e quinta', '18:00', 'Iniciantes: corre e caminha'], ['Domingo', '06:30', 'Regenerativo']]
    }
  ]
};
