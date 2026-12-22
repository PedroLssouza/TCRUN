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
- **Administração / supervisor** vê tudo e tem duas telas a mais:
  - **Equipe**: cadastra treinadores e supervisores, distribui os alunos, acompanha as assinaturas e a receita simulada;
  - **Dados e backup**.

### Treino da semana
- Cada semana começa numa segunda-feira (campo **Semana de**).
- Cada dia pode ter uma ou mais sessões:
  - corrida, caminhada, ciclismo e natação têm etapas (repetições, distância, tempo, ritmo e zona);
  - fortalecimento, musculação e mobilidade têm exercícios (séries, repetições, carga e descanso).
- A semana mostra os km e o tempo totais. Dá para copiar dias, duplicar semanas, copiar para outro aluno e imprimir ou salvar em PDF.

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

### Dados de exemplo
Na primeira vez que o sistema abre, ele cria a aluna Marina Souza com:
- semanas de treino e o histórico de 6 semanas;
- registros, ritmos e 2 provas;
- 2 modelos de semana.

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
- [ ] **Relatórios para a administração**: alunos ativos, cancelamentos, receita por mês e carga de alunos por treinador.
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
js/dados/     exemplo.js (aluna de exemplo) · planos.js (planos e preços)
js/calculos/  treino.js (volume, datas e ritmos por zona) · registro.js (treino feito)
js/telas/     inicio · alunos · treino-semanal · modelos · provas · evolucao · equipe · dados · meu-treino (área do aluno)
js/app.js     menu e inicialização
```
Os cálculos ficam separados das telas. Quando chegar a hora do servidor, só `banco.js` e `sessao.js` precisam mudar.
