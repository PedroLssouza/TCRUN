/* TCRUN — contas, login e quem pode ver o quê.
   Três perfis: admin (vê tudo e distribui alunos entre treinadores), treinador (vê e edita só os próprios alunos)
   e aluno (vê só o próprio treino, a evolução e as provas).

   PROTÓTIPO: as contas ficam salvas neste navegador, junto com os outros dados. A senha é guardada como resumo
   (SHA-256), nunca em texto, mas sem servidor isso NÃO é segurança de verdade: quem abre o navegador consegue
   mexer nos dados. Para valer, o login passa para um servidor (ex.: Supabase) e só este arquivo e o banco.js mudam. */
'use strict';

const CONTA = {
  CHAVE: 'tcrun.sessao.v1',
  PAPEIS: { admin: 'Administrador', treinador: 'Treinador', aluno: 'Aluno' },
  /* contas criadas na primeira vez, para testar cada perfil (troque as senhas ou exclua depois) */
  SENHA_DEMO: 'tcrun123',
  DEMO: [
    { nome: 'Administração TCRUN', email: 'admin@tcrun.com.br', papel: 'admin' },
    { nome: 'Treinador TCRUN (exemplo)', email: 'treinador@tcrun.com.br', papel: 'treinador' }
  ],
  EMAIL_ALUNO_DEMO: 'marina@exemplo.com',

  limpaEmail: e => String(e || '').trim().toLowerCase(),
  emailValido: e => /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(String(e || '').trim()),

  /* resumo da senha com o e-mail como sal */
  async resumo(email, senha) {
    const txt = 'tcrun:' + CONTA.limpaEmail(email) + ':' + senha;
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    /* navegador sem crypto.subtle: resumo simples (só acontece fora de https) */
    let h = 2166136261;
    for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'f' + (h >>> 0).toString(16);
  },

  porEmail(email) { const e = CONTA.limpaEmail(email); return DB.todos('usuarios').find(u => u.email === e) || null; },

  /* cria a conta; não entra nela */
  async criar({ nome, email, senha, papel, alunoId = null }) {
    if (!CONTA.emailValido(email)) throw new Error('E-mail inválido.');
    if (CONTA.porEmail(email)) throw new Error('Já existe uma conta com este e-mail.');
    if (!senha || senha.length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');
    return DB.salva('usuarios', { nome: String(nome || '').trim(), email: CONTA.limpaEmail(email), senha: await CONTA.resumo(email, senha), papel, alunoId, ativo: true });
  },

  async trocarSenha(id, senha) {
    const u = DB.pega('usuarios', id);
    if (!u) throw new Error('Conta não encontrada.');
    if (!senha || senha.length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');
    DB.salva('usuarios', { ...u, senha: await CONTA.resumo(u.email, senha) });
  },

  async entrar(email, senha) {
    const u = CONTA.porEmail(email);
    if (!u || u.senha !== await CONTA.resumo(email, senha)) throw new Error('E-mail ou senha incorretos.');
    if (u.ativo === false) throw new Error('Esta conta está desativada. Fale com a TCRUN.');
    CONTA.abrirSessao(u.id);
    return u;
  },

  abrirSessao(id) { try { localStorage.setItem(CONTA.CHAVE, id); } catch { /* sem armazenamento */ } },
  sair() { try { localStorage.removeItem(CONTA.CHAVE); } catch { /* idem */ } },

  atual() {
    let id = null;
    try { id = localStorage.getItem(CONTA.CHAVE); } catch { id = null; }
    const u = DB.pega('usuarios', id);
    return u && u.ativo !== false ? u : null;
  },
  papel() { const u = CONTA.atual(); return u ? u.papel : null; },

  /* primeira vez (ou dados antigos, de antes das contas): cria as contas de teste
     e entrega ao treinador de exemplo os alunos que a equipe já tinha cadastrado.
     Quem comprou pelo site fica sem treinador, esperando o admin escolher. */
  async garantir() {
    if (DB.todos('usuarios').some(u => u.papel === 'admin')) return;
    const contas = {};
    for (const d of CONTA.DEMO) contas[d.papel] = CONTA.porEmail(d.email) || await CONTA.criar({ ...d, senha: CONTA.SENHA_DEMO });
    for (const a of DB.todos('alunos')) if (!a.treinadorId && !a.assinatura) DB.dados.alunos[a.id] = { ...a, treinadorId: contas.treinador.id };
    DB.gravar();
    const ex = DB.todos('alunos').find(a => a.exemplo);
    if (ex && !ACESSO.contaDoAluno(ex.id) && !CONTA.porEmail(CONTA.EMAIL_ALUNO_DEMO)) await CONTA.criar({ nome: ex.nome, email: CONTA.EMAIL_ALUNO_DEMO, senha: CONTA.SENHA_DEMO, papel: 'aluno', alunoId: ex.id });
  },

  /* toda página chama isto ao abrir: carrega os dados e, na primeira vez, cria o exemplo e as contas de teste */
  async preparar() {
    const tinha = DB.carregar();
    if (!tinha && typeof EXEMPLO !== 'undefined') EXEMPLO.criar();
    await CONTA.garantir();
    if (typeof EXEMPLO !== 'undefined') EXEMPLO.atualizar();
  }
};

/* quem pode ver o quê: todas as telas pegam alunos, planos e semanas por aqui */
const ACESSO = {
  alunos() {
    const u = CONTA.atual();
    if (!u) return [];
    const todos = DB.todos('alunos');
    if (u.papel === 'admin') return todos;
    if (u.papel === 'treinador') return todos.filter(a => a.treinadorId === u.id);
    return todos.filter(a => a.id === u.alunoId);
  },
  podeVer(alunoId) { return !!alunoId && ACESSO.alunos().some(a => a.id === alunoId); },
  ids() { return new Set(ACESSO.alunos().map(a => a.id)); },
  semanas() { const s = ACESSO.ids(); return DB.todos('semanas').filter(w => s.has(w.alunoId)); },
  registros() { const s = ACESSO.ids(); return DB.todos('registros').filter(r => s.has(r.alunoId)); },
  provas() { const s = ACESSO.ids(); return DB.todos('provas').filter(p => s.has(p.alunoId)); },
  editaTreino() { return ['admin', 'treinador'].includes(CONTA.papel()); },

  treinadores(soAtivos = true) {
    return DB.todos('usuarios').filter(u => u.papel === 'treinador' && (!soAtivos || u.ativo !== false)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  },
  nomeTreinador(id) { const t = DB.pega('usuarios', id); return t ? t.nome : 'Sem treinador'; },
  contaDoAluno(alunoId) { return DB.todos('usuarios').find(u => u.alunoId === alunoId) || null; }
};
