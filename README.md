# TCRUN · Plataforma da assessoria de corrida

Site público (porta de entrada), compra do plano e um app com três perfis: **aluno**, **treinador** e **administração**.

> **Protótipo.** O login e o pagamento são simulados. Todos os dados, inclusive as contas, ficam salvos **no navegador de quem usa**. Ainda não há servidor: veja [O que falta fazer](#o-que-falta-fazer).

## Como abrir
Abra `index.html` no navegador. Não precisa instalar nada.

Para testar com tudo funcionando (login, compra, app), sirva a pasta por um servidor local, por exemplo:

```
python -m http.server 8000
```

Depois abra `http://localhost:8000`. A pasta também pode ser publicada como está num serviço de site estático, como o Netlify.

### Contas de teste
Elas são criadas na primeira vez que o sistema abre. A senha de todas é `tcrun123`.

| Perfil | E-mail |
|---|---|
| Administração | `admin@tcrun.com.br` |
| Treinador | `treinador@tcrun.com.br` |
| Aluna de exemplo | `marina@exemplo.com` |

Antes de usar de verdade, troque essas senhas (em Minha conta) ou desative as contas (em Equipe).

## O que o sistema faz

### Caminho do cliente
1. **`index.html`**: a porta de entrada, com como funciona, o app, os planos e as perguntas frequentes.
2. **`assinar.html?plano=…`**: compra em 3 etapas:
   - dados da conta;
   - treino e saúde, com o questionário PAR-Q;
   - pagamento por Pix ou cartão, **simulado**. Os dados do cartão não são guardados.
3. Com o pagamento aprovado, o sistema cria o aluno e a conta, e o app abre em **Meu treino**.
4. O aluno novo fica **sem treinador** até a administração escolher um em **Equipe**.

Os planos e os preços ficam em `js/dados/planos.js`. **Os valores atuais são exemplos: troque pelos reais.**

### Perfis
- **Aluno** só consulta. Ele vê:
  - Meu treino: o treino de hoje em destaque, a semana, os ritmos e a contagem para a próxima prova;
  - Minha evolução;
  - Minha conta.
- **Treinador** trabalha só com os **próprios** alunos, em Início, Alunos, Treino da semana, Modelos e Provas. Na ficha de cada aluno, ele cria ou redefine o login do aluno.
- **Administração / supervisor** vê tudo e tem três telas a mais:
  - **Equipe**: cadastra treinadores e supervisores e distribui os alunos;
  - **Financeiro** (veja abaixo);
  - **Dados e backup**.

### Treino da semana
- Cada semana começa numa segunda-feira (campo **Semana de**).
- Cada dia pode ter uma ou mais sessões:
  - corrida, caminhada, ciclismo e natação têm etapas (repetições, distância, tempo, ritmo e zona);
  - fortalecimento, musculação e mobilidade têm exercícios (séries, repetições, carga e descanso).
- A semana mostra os km e o tempo totais. Dá para copiar dias, duplicar semanas, copiar para outro aluno e imprimir ou salvar em PDF.
- Cada dia tem **+ Sessão** (montar à mão) e **+ Treino pronto** (escolher da biblioteca).

### Treinos prontos
- Biblioteca de sessões em Modelos › Treinos prontos, com 23 treinos da TCRUN:
  - corre e caminha, rodagens, intervalados, tempo run, fartlek, progressivo, subidas e longões;
  - fortalecimento, core, educativos e mobilidade.
- Filtros por nível (iniciante, intermediário, avançado), por tipo (corrida e cardio, força e mobilidade) e busca por nome.
- **+ Treino pronto** no dia do aluno abre a biblioteca já filtrada no nível dele. As etapas guardam só a zona, e cada aluno recebe o próprio ritmo.
- **Colocar em alunos**: põe o mesmo treino no dia escolhido de vários alunos de uma vez (ex.: treino coletivo de sábado). Se o aluno não tiver semana nesse dia, ela é criada.
- **Salvar como treino pronto**, no editor de qualquer sessão, guarda o treino na biblioteca da equipe.
- Os treinos da TCRUN não mudam: use "Duplicar e editar" para ter uma versão sua. Os treinos da equipe só podem ser editados por quem os criou ou pela administração.

### Níveis dos alunos
- Cada aluno tem um nível: **Iniciante**, **Intermediário** ou **Avançado**, mostrado como etiqueta colorida para o treinador e a administração.
- **O aluno não vê o próprio nível** em nenhuma tela.
- Onde aparece:
  - na lista de alunos, com filtro por nível;
  - na ficha, onde o nível pode ser trocado na hora;
  - no Início e na Equipe;
  - no seletor de aluno, agrupado por nível.
- Ao aplicar um modelo, colocar um treino pronto ou marcar uma prova, os botões "Marcar: Iniciantes / Intermediários / Avançados" selecionam um grupo inteiro de uma vez.

### Turmas
Treinador e administração criam turmas (ex.: Iniciante, Online, TAF, Meia maratona) e colocam os alunos nelas. Um aluno pode estar em várias turmas, e **o aluno não vê as turmas**.
- Tela **Turmas** no menu, com botões para criar as turmas mais comuns num toque.
- Colocar alunos pela turma ou pela ficha do aluno (campo *Turmas*).
- Filtro por turma na lista de alunos.
- Em "Colocar em alunos" (semana pronta, treino pronto e provas), um botão por turma marca todos os alunos dela.
- O treinador vê e mexe só nos próprios alunos dentro de cada turma. Renomear e excluir: quem criou a turma ou a administração.

### Registro do treino (planejado x realizado)
- **O aluno** toca no treino de hoje, ou de um dia que já passou, e conta como foi:
  - Feito, Parcial ou Não fiz;
  - a distância e o tempo reais (o ritmo médio é calculado sozinho);
  - o esforço, de 1 a 10;
  - se teve dor, e onde;
  - um comentário para o treinador.
- **O treinador** vê os registros no Início:
  - o estado de cada treino de hoje;
  - **Precisam de atenção**: dor nos últimos 7 dias, faltas, treinos sem registro e esforço 9 ou 10;
  - **Últimos registros**, com os comentários.
- Na semana do aluno, cada sessão mostra o realizado embaixo do planejado, com a adesão da semana.

### Modelos de semana
- São semanas prontas que toda a equipe usa.
- Para criar, comece do zero ou use "Salvar como modelo" numa semana de aluno.
- **Aplicar a alunos** cria a semana para cada aluno escolhido, na próxima semana livre ou numa data escolhida.
- Só quem criou o modelo, ou a administração, pode editá-lo. Os outros podem duplicar.

### Ritmos por zona
- Ficam na ficha do aluno e vêm de um teste (por exemplo, 5 km em 26:30) ou são digitados zona a zona (Z1 a Z5).
- Ao escolher a zona de uma etapa, o ritmo do aluno é preenchido sozinho.
- Ao aplicar um modelo, cada aluno recebe os próprios ritmos.

### Histórico e evolução
- Aparece na ficha do aluno e, para o aluno, em Minha evolução.
- Mostra:
  - km planejados x realizados por semana;
  - adesão;
  - o peso ao longo do tempo (cada mudança de peso fica registrada);
  - as provas já corridas.
- Os gráficos mostram os valores ao passar o mouse e também numa tabela.

### Calendário de provas
- O treinador marca a prova para um ou mais alunos: nome, data, distância, meta e prioridade.
- Na próxima vez que o aluno abre o app, aparece um **aviso (pop-up)** com a prova e a contagem de dias.
- O aviso aparece de novo se a prova mudar de nome, de data ou de distância.
- Depois da prova, o treinador ou o aluno registra o resultado.

### Financeiro (só a administração)
Treinadores e alunos não abrem esta área nem veem valores. Na ficha do aluno, o quadro Assinatura só aparece para a administração. O aluno vê apenas a própria assinatura e a próxima mensalidade em Minha conta.

- **Visão geral do mês:**
  - recebido, despesas pagas, resultado e a receber;
  - em atraso, receita recorrente por mês, assinaturas ativas, ticket médio e inadimplência;
  - gráfico de receitas e despesas dos últimos 6 meses e despesas por categoria;
  - listas "Em atraso" e "Vencem nos próximos 7 dias", com botão **Receber** e mensagem de cobrança pronta no WhatsApp.
- **Mensalidades:**
  - criadas sozinhas todo mês para as assinaturas ativas (planos trimestrais a cada 3 meses);
  - receber (data, forma e valor), desfazer, editar e cancelar;
  - cobranças avulsas, como inscrição de prova ou camiseta;
  - filtros: todas, em aberto, pagas e em atraso.
- **Assinaturas:** plano, preço, desconto, dia do vencimento, forma de pagamento e situação (ativa, pausada ou cancelada). Ao pausar ou cancelar, oferece cancelar as mensalidades que ainda vão vencer.
- **Despesas:**
  - lançamento por categoria (equipe, aluguel, material, eventos, marketing, impostos, taxas, software…), pagas ou em aberto;
  - despesas fixas que se repetem no mês seguinte com um clique.
- **Pagamento da equipe:**
  - regra por treinador (valor por aluno ativo, % do que os alunos dele pagaram ou valor fixo);
  - cálculo do mês e lançamento em Despesas.
- **Planos e preços:** edita os planos do site (nome, preço, período, itens, destaque, à venda ou não). O site e a compra passam a mostrar os novos valores; as assinaturas existentes mantêm o valor combinado.
- **Exportar CSV** do mês, para o contador (abre no Excel).
- A compra pelo site já entra como primeira mensalidade paga.

### Página inicial (branch `layout-novo`)
Nova página inicial com as cores e a logo da TCRUN, organizada em seções longas e títulos grandes: abertura, para quem é, como funciona, o app, dia da prova, **onde a gente treina**, **histórias de alunos**, indicação de plano pelo momento do corredor, planos com preço mensal em destaque, dúvidas e rodapé completo. O menu vira gaveta no celular.
- **Locais e horários**: ficam em `js/dados/locais.js`. Os pontos de hoje são **exemplos**. Troque pelos reais e mude `EXEMPLO` para `false`, para tirar o aviso do site.
- **Treino online para todo o Brasil**: aba própria na seção de locais.
- **Histórias**: o aluno escreve o depoimento em *Minha conta* e autoriza o uso. Ele só aparece no site depois que a administração aprova em *Equipe*, com o primeiro nome e a inicial do sobrenome. Nada é inventado: sem depoimento aprovado, a seção fica escondida.
- **Tema claro e escuro**: botão de sol/lua no topo de todas as telas (site, entrar, compra e o app inteiro, para aluno, treinador e administração). A escolha vale para todas as páginas. O escuro é o padrão da marca; a escolha do visitante fica salva no navegador (`js/site/tema.js`).
- **Fotos**: os blocos gráficos (chevrons, números de prova, rota) podem ser trocados por fotos reais dos treinos.

### Dados de exemplo
Na primeira vez que o sistema abre, ele cria a aluna Marina Souza com:
- semanas de treino e o histórico de 6 semanas;
- registros, ritmos e 2 provas;
- 2 modelos de semana;
- financeiro de exemplo: plano Performance com 5 meses pagos e o mês atual em aberto, algumas despesas e o treinador recebendo R$ 80 por aluno ativo.

Esses dados podem ser apagados em **Dados e backup**.

## O que falta fazer

### Essencial para usar de verdade
- [ ] **Servidor e banco de dados.** Hoje tudo fica no navegador, então o aluno no celular e o treinador no computador não veem os mesmos dados. Sugestão: Supabase (banco, login e arquivos). Só `js/nucleo/banco.js` e `js/nucleo/sessao.js` precisam mudar.
- [ ] **Login de verdade.** Hoje a senha é guardada como um resumo SHA-256 no próprio navegador. É preciso:
  - login no servidor;
  - "esqueci minha senha" por e-mail;
  - sessão que expira.
- [ ] **Regras de acesso no servidor.** Hoje quem vê o quê é decidido no navegador. O servidor precisa garantir que o treinador só leia os próprios alunos e o aluno só os próprios dados.
- [ ] **Pagamento real.** Ligar o checkout a um meio de pagamento (Mercado Pago, Pagar.me, Asaas ou Stripe), com:
  - Pix e cartão;
  - renovação automática;
  - aviso de pagamento atrasado;
  - cancelamento.
- [ ] **Preços e planos reais** em `js/dados/planos.js`.
- [ ] **Locais e horários reais** em `js/dados/locais.js` e fotos dos treinos na página inicial.
- [ ] **Termos de uso e política de privacidade** revisados (LGPD), já que o sistema guarda dados de saúde (PAR-Q, dor, peso).
- [ ] **Trocar as senhas das contas de teste** e desligar os dados de exemplo antes de abrir ao público.

### Melhorias de funcionalidade
- [ ] **Avisos fora do app**: notificação no celular (PWA) ou WhatsApp quando o treinador marca uma prova ou publica a semana, e lembrete do treino do dia.
- [ ] **Instalar como app** no celular (PWA), com o treino da semana disponível sem internet.
- [ ] **Importar treinos do relógio** (Strava, Garmin), preenchendo o registro sozinho com distância, tempo e frequência cardíaca.
- [ ] **Mensagens** entre aluno e treinador dentro do app, além do comentário do registro.
- [ ] **Periodização**: planejar vários blocos de semanas até a prova (base, construção, polimento) e aplicar de uma vez.
- [ ] **Biblioteca de exercícios** com vídeo ou foto para fortalecimento e mobilidade.
- [ ] **Testes periódicos**: lembrar o treinador de refazer o teste de ritmo a cada X semanas e mostrar a evolução dos ritmos.
- [ ] **Relatórios anuais**: receita e resultado por ano, crescimento de alunos e motivos de cancelamento.
- [ ] **Recibo e nota fiscal**: emitir recibo em PDF para o aluno e integrar a emissão de nota fiscal de serviço (NFS-e).
- [ ] **Cobrança automática**: com o pagamento real ligado, dar baixa sozinha nas mensalidades e enviar o lembrete de vencimento sem o admin precisar abrir o WhatsApp.
- [ ] **Exportar a planilha** do aluno em PDF com a marca da assessoria, para enviar por WhatsApp.

### Melhorias de usabilidade
- [ ] Arrastar e soltar sessões entre os dias da semana.
- [ ] Busca e filtros na lista de alunos por treinador, nível, prova alvo e situação da assinatura.
- [ ] Desfazer depois de excluir (semana, prova, modelo).
- [ ] Modo claro opcional e revisão de acessibilidade com leitor de tela.
- [ ] Testes automáticos no repositório, rodando a cada mudança.

## Organização do código
```
index.html · entrar.html · assinar.html   páginas públicas (visual em css/site.css, código em js/site/)
app.html      o app
css/          base.css (marca e estrutura) · componentes.css · aurum.css (visual) · perfis.css · impressao.css · site.css
js/nucleo/    util.js · banco.js (onde os dados são salvos) · sessao.js (contas, login e quem vê o quê) · ui.js · rotas.js
js/dados/     exemplo.js (aluna de exemplo) · planos.js (planos padrão; os editados ficam no banco)
js/calculos/  treino.js (volume, datas e ritmos por zona) · registro.js (treino feito)
js/telas/     inicio · alunos · treino-semanal · modelos · treinos (treinos prontos) · provas · evolucao · equipe · financeiro · dados · meu-treino (área do aluno)
js/app.js     menu e inicialização
```
Os cálculos ficam separados das telas. Quando chegar a hora do servidor, só `banco.js` e `sessao.js` precisam mudar.
