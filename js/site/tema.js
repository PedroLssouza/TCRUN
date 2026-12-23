/* TCRUN — tema claro ou escuro das páginas públicas. Carregado no <head>, antes do CSS desenhar, para não piscar.
   Escuro é o padrão da marca; a escolha do visitante fica salva neste navegador. */
(function () {
  const CHAVE = 'tcrun.tema';
  let salvo = null;
  try { salvo = localStorage.getItem(CHAVE); } catch (e) {}
  const raiz = document.documentElement;
  const aplica = t => {
    if (t === 'claro') raiz.dataset.tema = 'claro'; else delete raiz.dataset.tema;
    document.querySelectorAll('[data-tema-btn]').forEach(b => {
      b.setAttribute('aria-pressed', t === 'claro');
      b.setAttribute('aria-label', t === 'claro' ? 'Usar tema escuro' : 'Usar tema claro');
      b.title = b.getAttribute('aria-label');
    });
  };
  aplica(salvo === 'claro' ? 'claro' : 'escuro');
  window.TEMA = { atualizaBotoes: () => aplica(raiz.dataset.tema === 'claro' ? 'claro' : 'escuro') };
  document.addEventListener('DOMContentLoaded', () => {
    aplica(raiz.dataset.tema === 'claro' ? 'claro' : 'escuro');
    document.addEventListener('click', e => {
      if (!e.target.closest('[data-tema-btn]')) return;
      const novo = raiz.dataset.tema === 'claro' ? 'escuro' : 'claro';
      try { localStorage.setItem(CHAVE, novo); } catch (err) {}
      aplica(novo);
      window.dispatchEvent(new Event('tcrun-tema'));
    });
  });
})();
