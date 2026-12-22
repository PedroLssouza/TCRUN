/* TCRUN — entrar: confere e-mail e senha e abre o app na tela do perfil (o aluno cai no treino de hoje). */
'use strict';

(async () => {
  const form = $('#form-entrar'), erro = $('#erro'), botao = $('button[type="submit"]', form);
  await CONTA.preparar();
  if (CONTA.atual()) { location.replace('app.html'); return; }

  const mostraErro = m => { erro.textContent = m; erro.hidden = !m; };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = form.email.value.trim(), senha = form.senha.value;
    if (!email || !senha) return mostraErro('Preencha o e-mail e a senha.');
    botao.disabled = true;
    try {
      await CONTA.entrar(email, senha);
      location.replace('app.html');
    } catch (err) {
      mostraErro(err.message);
      botao.disabled = false;
      form.senha.select();
    }
  });

  $('#esqueci').addEventListener('click', () => { $('#esqueci-txt').hidden = false; });
  $$('[data-demo]').forEach(b => b.addEventListener('click', () => {
    form.email.value = b.dataset.demo; form.senha.value = CONTA.SENHA_DEMO; mostraErro(''); botao.focus();
  }));
})();
