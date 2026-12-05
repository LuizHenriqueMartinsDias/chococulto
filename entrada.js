// Entrada animada: a fachada da escola à noite, a porta abre,
// a câmera entra por ela e o site aparece. Uma vez por aba.
(() => {
  const el = document.getElementById('entrada');
  if (!el) return;

  const raiz = document.documentElement;
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let jaViu = false;
  try {
    jaViu = sessionStorage.getItem('chococulto:entrada') === '1';
    sessionStorage.setItem('chococulto:entrada', '1');
  } catch { /* navegação privada sem storage: mostra sempre */ }

  // Se o estilo novo ainda não chegou (cache antigo), a animação ficaria
  // quebrada: melhor pular direto para o site.
  const semEstilo = getComputedStyle(el).position !== 'fixed';

  if (reduzir || jaViu || semEstilo) {
    el.remove();
    return;
  }

  raiz.classList.add('entrando');
  let fim;

  function terminar(rapido) {
    clearTimeout(fim);
    raiz.classList.remove('entrando');
    if (!rapido) return el.remove();
    el.classList.add('saindo');
    setTimeout(() => el.remove(), 300);
  }

  function comecar() {
    // A câmera dá zoom exatamente na porta do desenho que está na tela.
    const svg = [...el.querySelectorAll('svg')].find((s) => s.getBoundingClientRect().width > 0);
    const porta = svg && svg.querySelector('.porta');
    if (porta) {
      const r = porta.getBoundingClientRect();
      el.querySelector('.camera').style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
    }
    el.classList.add('rodando');
    // Na hora do zoom o desenho para de piscar: assim o navegador só
    // amplia a imagem pronta em vez de redesenhar tudo a cada quadro.
    setTimeout(() => {
      el.classList.add('zoom');
      el.querySelectorAll('svg').forEach((s) => s.pauseAnimations && s.pauseAnimations());
    }, 2050);
    fim = setTimeout(() => terminar(false), 3800);
  }

  document.getElementById('pular').addEventListener('click', () => terminar(true));
  requestAnimationFrame(() => requestAnimationFrame(comecar));
})();
