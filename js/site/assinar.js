/* TCRUN — assinatura em três etapas: dados da conta, treino e saúde, pagamento.
   PAGAMENTO SIMULADO: nada é cobrado e os dados do cartão não são guardados nem enviados (só a forma escolhida).
   Ao aprovar, cria o aluno (sem treinador, esperando o admin escolher) e a conta dele, entra e abre o app.
   Para cobrar de verdade, a etapa 3 passa a chamar um servidor (ex.: Asaas ou Mercado Pago), que confirma
   o pagamento antes de criar a conta. */
'use strict';

(async () => {
  const OBJ = ['Começar a correr', 'Completar 5 km', 'Melhorar nos 10 km', 'Meia maratona (21 km)', 'Maratona (42 km)', 'Saúde e qualidade de vida', 'Voltar a treinar depois de uma pausa', 'Emagrecer correndo'];
  const NIV = ['Nunca corri', 'Iniciante', 'Intermediário', 'Avançado'];
  const PARQ = [
    'Algum médico já disse que você tem problema no coração ou de pressão alta?',
    'Você sente dor no peito quando faz atividade física?',
    'Você tem algum problema nos ossos ou nas articulações que piora com exercício?'
  ];
  const ETAPAS = ['Seus dados', 'Treino e saúde', 'Pagamento'];
  const box = $('#compra'), resumo = $('#resumo');
  const seta = '<svg class="seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  await CONTA.preparar();
  const params = new URLSearchParams(location.search);
  const st = { etapa: 0, plano: PLANOS.find(p => p.id === params.get('plano')) || PLANOS.find(p => p.destaque) || PLANOS[0], d: { sexo: 'F' }, forma: 'pix', enviando: false };

  /* ---------- peças ---------- */
  const campo = (k, rot, o = {}) => {
    const v = st.d[k] == null ? '' : st.d[k], id = 'c-' + k;
    let ent;
    if (o.opcoes) ent = '<select class="entrada" id="' + id + '" name="' + k + '"><option value="">Escolha…</option>' + o.opcoes.map(x => { const [val, r] = Array.isArray(x) ? x : [x, x]; return '<option value="' + U.esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + U.esc(r) + '</option>'; }).join('') + '</select>';
    else ent = '<input class="entrada" id="' + id + '" name="' + k + '" type="' + (o.tipo || 'text') + '" value="' + U.esc(v) + '"' + (o.auto ? ' autocomplete="' + o.auto + '"' : '') + (o.modo ? ' inputmode="' + o.modo + '"' : '') + (o.ph ? ' placeholder="' + U.esc(o.ph) + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + '>';
    return '<label class="campo' + (o.larga ? ' larga' : '') + '" for="' + id + '"><span>' + U.esc(rot) + (o.opc ? ' <i>(opcional)</i>' : '') + '</span>' + ent + '<p class="erro-campo" id="e-' + k + '"></p></label>';
  };
  const fone = v => { const d = String(v).replace(/\D/g, '').slice(0, 11); if (d.length <= 2) return d ? '(' + d : ''; if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2); if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6); return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7); };
  const luhn = n => { const d = n.replace(/\D/g, ''); if (d.length < 13) return false; let s = 0; for (let i = 0; i < d.length; i++) { let x = +d[d.length - 1 - i]; if (i % 2) { x *= 2; if (x > 9) x -= 9; } s += x; } return s % 10 === 0; };

  /* lê os campos da etapa aberta para st.d */
  const ler = () => {
    $$('input[name], select[name]', box).forEach(el => {
      if (el.type === 'radio') { if (el.checked) st.d[el.name] = el.value; }
      else if (el.type === 'checkbox') st.d[el.name] = el.checked;
      else if (!['cartao', 'validade', 'cvv', 'titular'].includes(el.name)) st.d[el.name] = el.value.trim ? el.value.trim() : el.value;
    });
  };

  const erros = lista => {
    $$('.erro-campo', box).forEach(p => { p.textContent = ''; });
    $$('[aria-invalid]', box).forEach(x => x.removeAttribute('aria-invalid'));
    $$('.sn.invalido', box).forEach(x => x.classList.remove('invalido'));
    for (const [k, m] of lista) {
      const p = $('#e-' + k, box); if (p) p.textContent = m;
      const el = $('[name="' + k + '"]', box); if (el) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'e-' + k); }
      const fs = el && el.closest('.sn'); if (fs) fs.classList.add('invalido');
    }
    if (lista.length) { const el = $('[name="' + lista[0][0] + '"]', box); if (el) el.focus(); }
    return !lista.length;
  };

  /* ---------- resumo do plano ---------- */
  const pintaResumo = () => {
    const p = st.plano;
    resumo.innerHTML = '<h2>Seu plano</h2><p class="nome-plano">' + U.esc(p.nome) + '</p><p class="s-preco">' + DINHEIRO(p.preco) + '<small> /' + U.esc(p.periodo) + '</small></p>' +
      '<ul>' + p.inclui.map(x => '<li>' + U.esc(x) + '</li>').join('') + '</ul>' +
      (st.etapa < 3 ? '<label class="campo"><span>Trocar de plano</span><select class="entrada" id="troca-plano">' + PLANOS.map(x => '<option value="' + U.esc(x.id) + '"' + (x.id === p.id ? ' selected' : '') + '>' + U.esc(x.nome) + ' · ' + DINHEIRO(x.preco) + '/' + U.esc(x.periodo) + '</option>').join('') + '</select></label>' : '');
    const t = $('#troca-plano');
    if (t) t.addEventListener('change', () => { st.plano = PLANO_DE(t.value); pintaResumo(); if (st.etapa === 2) pinta(); });
  };

  /* ---------- etapas ---------- */
  const cabecalho = () => '<ol class="etapas">' + ETAPAS.map((t, i) => '<li class="' + (i === st.etapa ? 'on' : i < st.etapa ? 'feito' : '') + '"' + (i === st.etapa ? ' aria-current="step"' : '') + '><span>' + (i < st.etapa ? '✓' : i + 1) + '</span>' + t + '</li>').join('') + '</ol>';

  const etapa0 = () => {
    const logado = CONTA.atual();
    return '<div class="etapa"><h2>Crie sua <span class="destaque">conta</span></h2>' +
      (logado ? '<p class="caixa-aviso"><span>Você está conectado como <b>' + U.esc(logado.nome) + '</b>. Ao concluir a assinatura, este navegador passa a usar a conta nova.</span></p>' : '') +
      '<div class="campos">' + campo('nome', 'Nome completo', { larga: true, auto: 'name' }) + campo('email', 'E-mail', { tipo: 'email', auto: 'email' }) +
      campo('celular', 'Celular (WhatsApp)', { tipo: 'tel', auto: 'tel', modo: 'tel', ph: '(98) 90000-0000' }) +
      campo('senha', 'Senha', { tipo: 'password', auto: 'new-password', ph: 'pelo menos 6 caracteres' }) + campo('senha2', 'Repita a senha', { tipo: 'password', auto: 'new-password' }) + '</div>' +
      '<div class="linha-acoes"><a class="lnk" href="index.html#planos">Voltar aos planos</a><button type="button" class="btn pri lg" data-a="avancar">Continuar ' + seta + '</button></div></div>';
  };
  const valida0 = () => {
    const d = st.d, l = [];
    if (d.nome.split(/\s+/).filter(Boolean).length < 2) l.push(['nome', 'Escreva nome e sobrenome.']);
    if (!CONTA.emailValido(d.email)) l.push(['email', 'Confira o e-mail.']);
    else if (CONTA.porEmail(d.email)) l.push(['email', 'Já existe uma conta com este e-mail. Use "Já sou aluno" para entrar.']);
    if (String(d.celular).replace(/\D/g, '').length < 10) l.push(['celular', 'Celular com DDD.']);
    if ((d.senha || '').length < 6) l.push(['senha', 'Pelo menos 6 caracteres.']);
    else if (d.senha !== d.senha2) l.push(['senha2', 'As senhas não são iguais.']);
    return erros(l);
  };

  const etapa1 = () => '<div class="etapa"><h2>Treino e <span class="destaque">saúde</span></h2><div class="campos">' +
    campo('nasc', 'Data de nascimento', { tipo: 'date' }) + campo('sexo', 'Sexo', { opcoes: [['F', 'Feminino'], ['M', 'Masculino']] }) +
    campo('peso', 'Peso (kg)', { modo: 'decimal', ph: 'ex.: 68', opc: true }) + campo('altura', 'Altura (cm)', { modo: 'numeric', ph: 'ex.: 170', opc: true }) +
    campo('objetivo', 'Seu objetivo', { opcoes: OBJ }) + campo('nivel', 'Experiência na corrida', { opcoes: NIV }) +
    campo('provaAlvo', 'Prova alvo', { larga: true, opc: true, ph: 'ex.: Meia de São Luís, em junho' }) + '</div>' +
    '<div><p class="mudo" style="margin-bottom:10px">Perguntas de saúde (PAR-Q). Responda com sinceridade: é para a sua segurança.</p><div class="form-col" style="gap:8px">' +
    PARQ.map((q, i) => '<fieldset class="sn"><legend>' + U.esc(q) + '</legend><div class="opcoes">' + ['Não', 'Sim'].map(r => '<label><input type="radio" name="q' + i + '" value="' + r + '"' + (st.d['q' + i] === r ? ' checked' : '') + '><span>' + r + '</span></label>').join('') + '</div><p class="erro-campo" id="e-q' + i + '" style="grid-column:1/-1"></p></fieldset>').join('') + '</div></div>' +
    '<label class="marcar"><input type="checkbox" name="termos"' + (st.d.termos ? ' checked' : '') + '><span>Li e aceito os termos de uso e a política de privacidade da TCRUN.</span></label><p class="erro-campo" id="e-termos"></p>' +
    '<div class="linha-acoes"><button type="button" class="btn" data-a="voltar">Voltar</button><button type="button" class="btn pri lg" data-a="avancar">Ir para o pagamento ' + seta + '</button></div></div>';
  const valida1 = () => {
    const d = st.d, l = [], idade = U.idade(d.nasc);
    if (!d.nasc || idade == null || idade < 12 || idade > 100) l.push(['nasc', 'Confira a data de nascimento.']);
    if (d.peso && !(U.num(d.peso) > 25 && U.num(d.peso) < 300)) l.push(['peso', 'Peso em kg, ex.: 68.']);
    if (d.altura && !(U.num(d.altura) > 100 && U.num(d.altura) < 240)) l.push(['altura', 'Altura em cm, ex.: 170.']);
    if (!d.objetivo) l.push(['objetivo', 'Escolha o objetivo.']);
    if (!d.nivel) l.push(['nivel', 'Escolha a experiência.']);
    PARQ.forEach((q, i) => { if (!d['q' + i]) l.push(['q' + i, 'Responda Sim ou Não.']); });
    if (!d.termos) l.push(['termos', 'É preciso aceitar os termos para continuar.']);
    return erros(l);
  };

  /* QR de enfeite para o Pix simulado */
  const qr = () => {
    const n = 25; let s = 7, r = '';
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const olho = (x, y, i, j) => { const a = i - x, b = j - y; return a >= 0 && a < 7 && b >= 0 && b < 7 ? (a === 0 || a === 6 || b === 0 || b === 6 || (a > 1 && a < 5 && b > 1 && b < 5)) : null; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const o = olho(0, 0, i, j) ?? olho(n - 7, 0, i, j) ?? olho(0, n - 7, i, j);
      if (o === true || (o === null && rnd() > .52)) r += '<rect x="' + i + '" y="' + j + '" width="1" height="1"/>';
    }
    return '<svg viewBox="0 0 ' + n + ' ' + n + '" role="img" aria-label="QR Code de exemplo (pagamento simulado)" shape-rendering="crispEdges"><g fill="#0a0a09">' + r + '</g></svg>';
  };

  const etapa2 = () => {
    const p = st.plano;
    return '<div class="etapa"><h2>Pagamento</h2>' +
      '<p class="caixa-aviso"><span><b>Pagamento simulado.</b> Este é um protótipo: nada é cobrado, e os dados do cartão não são guardados nem enviados.</span></p>' +
      '<div class="formas" role="radiogroup" aria-label="Forma de pagamento">' +
      '<label class="forma"><input type="radio" name="forma" value="pix"' + (st.forma === 'pix' ? ' checked' : '') + '><span><b>Pix</b><small>aprovação na hora</small></span></label>' +
      '<label class="forma"><input type="radio" name="forma" value="cartao"' + (st.forma === 'cartao' ? ' checked' : '') + '><span><b>Cartão de crédito</b><small>renova a cada ' + U.esc(p.periodo) + '</small></span></label></div>' +
      (st.forma === 'pix'
        ? '<div class="pix">' + qr() + '<div><p>Abra o app do banco, escolha <b>Pix › Ler QR Code</b> e pague <b>' + DINHEIRO(p.preco) + '</b>.</p><code>00020126580014BR.GOV.BCB.PIX0136tcrun-exemplo-pix-simulado5204000053039865802BR5905TCRUN6009SAO LUIS</code>' +
          '<button type="button" class="btn pri lg largo" data-a="pagar">Simular pagamento aprovado</button></div></div>'
        : '<div class="campos">' + campo('cartao', 'Número do cartão', { larga: true, modo: 'numeric', auto: 'off', ph: '4242 4242 4242 4242', max: 23 }) +
          campo('titular', 'Nome impresso no cartão', { larga: true, auto: 'off' }) + campo('validade', 'Validade', { modo: 'numeric', auto: 'off', ph: 'MM/AA', max: 5 }) + campo('cvv', 'Código de segurança', { modo: 'numeric', auto: 'off', ph: 'CVV', max: 4 }) + '</div>' +
          '<button type="button" class="btn pri lg largo" data-a="pagar">Pagar ' + DINHEIRO(p.preco) + ' (simulado)</button>') +
      '<div class="linha-acoes"><button type="button" class="btn" data-a="voltar">Voltar</button><span class="mudo" style="font-size:14px">Ao pagar, sua conta é criada e o app abre.</span></div></div>';
  };
  const valida2 = () => {
    if (st.forma === 'pix') return true;
    const v = k => ($('[name="' + k + '"]', box) || {}).value || '', l = [];
    if (!luhn(v('cartao'))) l.push(['cartao', 'Número de cartão inválido. Para testar, use 4242 4242 4242 4242.']);
    if (v('titular').trim().length < 3) l.push(['titular', 'Nome como está no cartão.']);
    const m = v('validade').match(/^(\d{2})\/(\d{2})$/), agora = new Date();
    if (!m || +m[1] < 1 || +m[1] > 12 || new Date(2000 + +m[2], +m[1], 0) < new Date(agora.getFullYear(), agora.getMonth(), 1)) l.push(['validade', 'Validade no formato MM/AA, ainda válida.']);
    if (!/^\d{3,4}$/.test(v('cvv'))) l.push(['cvv', '3 ou 4 números.']);
    return erros(l);
  };

  const pinta = () => {
    box.innerHTML = cabecalho() + [etapa0, etapa1, etapa2][st.etapa]();
    pintaResumo();
    const h = $('h2', box); if (h) { h.tabIndex = -1; }
  };

  /* ---------- concluir: cria aluno e conta, entra e abre o app ---------- */
  const NIVEL = n => n === 'Avançado' ? 'Avançado' : n === 'Intermediário' ? 'Intermediário' : 'Iniciante';

  const concluir = async () => {
    if (st.enviando) return;
    st.enviando = true;
    const d = st.d, p = st.plano;
    box.innerHTML = cabecalho() + '<div class="etapa"><p class="processando"><span class="giro" aria-hidden="true"></span>Confirmando o pagamento…</p></div>';
    await new Promise(r => setTimeout(r, 1400));
    DB.carregar(); /* outra aba pode ter mudado os dados */
    if (CONTA.porEmail(d.email)) { st.enviando = false; st.etapa = 0; pinta(); erros([['email', 'Já existe uma conta com este e-mail. Use "Já sou aluno" para entrar.']]); return; }
    const sim = PARQ.map((q, i) => d['q' + i] === 'Sim' ? q : null).filter(Boolean);
    const aluno = DB.salva('alunos', {
      nome: d.nome, email: CONTA.limpaEmail(d.email), celular: fone(d.celular), sexo: d.sexo || 'F', nasc: d.nasc,
      peso: U.num(d.peso), altura: U.num(d.altura), objetivoTexto: d.objetivo, nivel: NIVEL(d.nivel),
      provaAlvo: d.provaAlvo || '', treinadorId: '', origem: 'site',
      saude: { parq: PARQ.map((q, i) => [q, d['q' + i]]), precisaLiberacao: sim.length > 0 },
      obs: ['Objetivo: ' + d.objetivo + '. Experiência: ' + d.nivel + '.', sim.length ? 'ATENÇÃO, respondeu SIM no PAR-Q: ' + sim.join(' / ') + ' Pedir liberação médica antes de começar.' : 'PAR-Q: todas as respostas "Não".'].join('\n'),
      assinatura: { planoId: p.id, nome: p.nome, preco: p.preco, periodo: p.periodo, meses: p.meses || 1, vencDia: Math.min(28, new Date().getDate()), forma: st.forma === 'pix' ? 'Pix' : 'Cartão de crédito', status: 'Ativa', desde: new Date().toISOString(), simulado: true }
    });
    /* o primeiro pagamento entra no financeiro como recebido */
    const hoje = U.hoje();
    DB.salva('cobrancas', { alunoId: aluno.id, tipo: 'mensalidade', competencia: hoje.slice(0, 7), descricao: p.nome + ((p.meses || 1) > 1 ? ' (' + p.periodo + ')' : ''), valor: p.preco, vencimento: hoje, status: 'paga', pagoEm: hoje, forma: aluno.assinatura.forma, simulado: true });
    const u = await CONTA.criar({ nome: d.nome, email: d.email, senha: d.senha, papel: 'aluno', alunoId: aluno.id });
    CONTA.abrirSessao(u.id);
    st.etapa = 3;
    pintaResumo();
    box.innerHTML = '<div class="aprovado" role="status"><span class="ok-icone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg></span>' +
      '<h2>Bem-vindo à <span class="destaque">TCRUN!</span></h2><p>Pagamento aprovado (simulado) e conta criada. Um treinador vai montar sua planilha; ela aparece no app assim que estiver pronta.</p>' +
      '<a class="btn pri lg" href="app.html#meu-treino">Abrir meu app ' + seta + '</a><p class="mudo" style="font-size:14px">Abrindo o app em instantes…</p></div>';
    setTimeout(() => { location.href = 'app.html#meu-treino'; }, 3500);
  };

  /* ---------- eventos ---------- */
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'voltar') { ler(); st.etapa--; pinta(); $('h2', box).focus(); }
    if (a === 'avancar') {
      ler();
      if (!(st.etapa === 0 ? valida0() : valida1())) return;
      st.etapa++; pinta(); $('h2', box).focus(); scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (a === 'pagar') { if (valida2()) concluir(); }
  });
  box.addEventListener('change', e => {
    if (e.target.name === 'forma') { st.forma = e.target.value; pinta(); }
  });
  box.addEventListener('input', e => {
    const t = e.target;
    if (t.name === 'celular') t.value = fone(t.value);
    if (t.name === 'cartao') t.value = t.value.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
    if (t.name === 'validade') { const d = t.value.replace(/\D/g, '').slice(0, 4); t.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; }
    if (t.name === 'cvv') t.value = t.value.replace(/\D/g, '').slice(0, 4);
  });

  pinta();
})();
