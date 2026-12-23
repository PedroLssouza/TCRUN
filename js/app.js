/* TCRUN — casca do sistema: menu do topo, ícones e inicialização. */
'use strict';

const ICONES = {
  casa: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  alunos: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.5 3.5 5.2"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7.5 14h2M11 14h2M14.5 14h2M7.5 17.5h2M11 17.5h2"/>',
  corrida: '<circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l3.5-6.5L14 17v4M6 12.5l3-3.5 4 1 3 4h3M10.5 9.5 9 14"/>',
  dinheiro: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
  equipe: '<circle cx="12" cy="7" r="3"/><circle cx="5" cy="10" r="2.3"/><circle cx="19" cy="10" r="2.3"/><path d="M6.5 20c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M1.5 19c.4-2 1.6-3.3 3.3-3.6M22.5 19c-.4-2-1.6-3.3-3.3-3.6"/>',
  turma: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="9.5" r="2.6"/><path d="M7.3 17.8c.9-2.4 2.7-3.7 4.7-3.7s3.8 1.3 4.7 3.7"/>',
  conta: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6.5 8-6.5s7 2.5 8 6.5"/>',
  sair: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
  trofeu: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a2 2 0 0 0 2 4h1M16 6h3a2 2 0 0 1-2 4h-1M12 13v4M8 21h8M9 17h6v4H9z"/>',
  modelo: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 13h3M8 16h6M14.5 13h2"/>',
  grafico: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  banco: '<ellipse cx="12" cy="5.5" rx="8" ry="2.5"/><path d="M4 5.5v13c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-13M4 12c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5"/>'
};
const icone = n => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONES[n] || '') + '</svg>';

const App = {
  /* a tela aparece no menu de quem está usando? */
  noMenu(id) { const t = Rotas.telas[id]; return !!t.menu && Rotas.permite(id) && (t.menuPapeis || t.papeis).includes(CONTA.papel()); },

  /* menu horizontal no topo (no celular abre como lista abaixo do topo) */
  menu() {
    $('#barra').innerHTML = '<div class="barra-in"><ul>' + Rotas.ordem.filter(App.noMenu).map(id => {
      const t = Rotas.telas[id];
      return '<li><a href="#' + id + '" data-menu="' + id + '">' + icone(t.icone) + '<span>' + U.esc(t.titulo) + '</span></a></li>';
    }).join('') + '</ul><a class="barra-casa" href="#' + Rotas.inicial() + '" title="Início" aria-label="Início">' + icone('casa') + '</a></div>';
  },

  /* quem está usando, com o perfil e o botão de sair */
  topo() {
    const u = CONTA.atual(), hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    $('#topo-info').innerHTML = '<span class="topo-data">' + U.esc(hoje) + '</span>' +
      '<a class="topo-usuario" href="#minha-conta" title="Minha conta"><span class="avatar">' + U.esc(U.iniciais(u.nome)) + '</span><span class="topo-nome"><b>' + U.esc(u.nome) + '</b><small>' + U.esc(CONTA.PAPEIS[u.papel]) + '</small></span></a>' +
      '<button type="button" class="btn-tema" data-tema-btn aria-pressed="false" aria-label="Usar tema claro"><svg class="lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg><svg class="sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>' +
      '<button type="button" class="btn-sair" data-acao="sair" title="Sair">' + icone('sair') + '<span>Sair</span></button>';
    $('.marca').setAttribute('href', '#' + Rotas.inicial());
    if (window.TEMA) TEMA.atualizaBotoes();
  },

  sair() { CONTA.sair(); location.replace('entrar.html'); },

  marcaMenu(id) {
    const alvo = Rotas.telas[id].menuDe || id;
    $$('#barra [data-menu]').forEach(a => { const on = a.dataset.menu === alvo; a.classList.toggle('ativo', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  },

  fechaMenu() { document.body.classList.remove('menu-aberto'); $('.menu-mobile').setAttribute('aria-expanded', 'false'); },

  async iniciar() {
    /* primeira vez: cria o aluno de exemplo e as contas de teste para mostrar o sistema funcionando */
    await CONTA.preparar();
    if (!CONTA.atual()) { location.replace('entrar.html'); return; }
    App.menu();
    App.topo();
    $('#topo-info').addEventListener('click', e => { if (e.target.closest('[data-acao="sair"]')) App.sair(); });
    /* outra aba mudou os dados (uma compra, por exemplo): atualiza a tela se não houver janela aberta */
    window.addEventListener('tcrun-dados-externos', () => {
      if (!CONTA.atual()) return App.sair();
      if (!$('#modais').children.length) { App.menu(); Rotas.atualiza(); PROVA.avisar(); }
    });
    $('.menu-mobile').addEventListener('click', () => { const on = document.body.classList.toggle('menu-aberto'); $('.menu-mobile').setAttribute('aria-expanded', String(on)); });
    $('#barra').addEventListener('click', e => { if (e.target.closest('a')) App.fechaMenu(); });
    window.addEventListener('hashchange', () => Rotas.desenha());
    window.addEventListener('tcrun-tema', () => { if (!$('#modais').children.length) Rotas.atualiza(); });
    Rotas.desenha();
    /* aluno: aviso das provas que o treinador marcou ou mudou */
    PROVA.avisar();
  }
};

App.iniciar();
