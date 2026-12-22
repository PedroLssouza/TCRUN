/* TCRUN — rotas: cada tela se registra aqui e abre pelo endereço (#tela/parâmetro). */
'use strict';

const Rotas = {
  telas: {},
  ordem: [],
  atual: null,

  /* t: { titulo, icone, menu (aparece no menu do topo), papeis (quem pode abrir; padrão: admin e treinador), desenha(el, param) } */
  registra(id, t) { Rotas.telas[id] = { papeis: ['admin', 'treinador'], ...t }; Rotas.ordem.push(id); },

  permite(id) { const t = Rotas.telas[id]; return !!t && t.papeis.includes(CONTA.papel()); },

  /* tela que abre ao entrar: o aluno cai direto no treino dele */
  inicial() { return CONTA.papel() === 'aluno' ? 'meu-treino' : 'inicio'; },

  vai(id, param) {
    const h = id + (param ? '/' + encodeURIComponent(param) : '');
    if (location.hash.slice(1) === h) Rotas.desenha(); else location.hash = h;
  },

  /* redesenha a tela atual (depois de salvar algo, por exemplo) */
  atualiza() { Rotas.desenha(true); },

  desenha(manterRolagem) {
    if (!CONTA.atual()) { location.replace('entrar.html'); return; }
    const [id0, p] = location.hash.slice(1).split('/');
    const id = Rotas.permite(id0) ? id0 : Rotas.inicial();
    /* tela proibida para o perfil (ou endereço vazio): mostra a tela inicial e acerta o endereço */
    if (id !== id0) history.replaceState(null, '', '#' + id);
    const tela = Rotas.telas[id], el = $('#conteudo'), y = window.scrollY;
    Rotas.atual = id;
    document.title = tela.titulo + ' · TCRUN';
    App.marcaMenu(id);
    el.innerHTML = '';
    const box = document.createElement('div');
    /* livre: sem o painel branco em volta (como o Início) */
    box.className = 'tela tela-' + id + (tela.livre ? ' tela-inicio' : '');
    el.append(box);
    try {
      tela.desenha(box, p ? decodeURIComponent(p) : null);
    } catch (e) {
      console.error(e);
      box.innerHTML = '<div class="caixa erro">Esta tela encontrou um erro ao abrir. Recarregue a página e tente de novo.</div>';
    }
    window.scrollTo(0, manterRolagem ? y : 0);
    App.fechaMenu();
  }
};
