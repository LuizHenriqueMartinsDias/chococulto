// Luzes de Natal: pisca-pisca colorido em volta das "janelas" (cartões)
// e cascata de luzes pendurada no telhado, como na fachada da escola.
(() => {
  const CORES = ['#ff3fb4', '#35e07a', '#3fb6ff', '#ffe53f', '#ff4b4b', '#b26bff'];
  const ESPACO = 26;

  function piscaPisca(card) {
    const caixa = document.createElement('div');
    caixa.className = 'luzes';
    caixa.setAttribute('aria-hidden', 'true');
    card.prepend(caixa);

    const desenhar = () => {
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      if (!w || !h) return;
      const d = 6; // meio da moldura azul
      const lw = w - 2 * d;
      const lh = h - 2 * d;
      const perimetro = 2 * (lw + lh);
      const n = Math.max(8, Math.round(perimetro / ESPACO));
      const frag = document.createDocumentFragment();
      for (let k = 0; k < n; k++) {
        let t = (k * perimetro) / n;
        let x, y;
        if (t < lw) { x = d + t; y = d; }
        else if ((t -= lw) < lh) { x = d + lw; y = d + t; }
        else if ((t -= lh) < lw) { x = d + lw - t; y = d + lh; }
        else { t -= lw; x = d; y = d + lh - t; }
        const b = document.createElement('i');
        b.style.left = x + 'px';
        b.style.top = y + 'px';
        b.style.setProperty('--cor', CORES[k % CORES.length]);
        b.style.animationDelay = -(Math.random() * 2.4).toFixed(2) + 's';
        b.style.animationDuration = (1.6 + Math.random() * 1.6).toFixed(2) + 's';
        frag.append(b);
      }
      caixa.replaceChildren(frag);
    };

    new ResizeObserver(desenhar).observe(card);
  }

  function cascata() {
    const alvo = document.getElementById('pingentes');
    if (!alvo) return;
    const desenhar = () => {
      const n = Math.floor((alvo.offsetWidth - 16) / 22);
      const frag = document.createDocumentFragment();
      for (let i = 0; i < n; i++) {
        const s = document.createElement('i');
        s.style.left = i * 22 + 6 + Math.random() * 8 + 'px';
        s.style.height = 26 + Math.round(Math.random() * 46) + 'px';
        s.style.animationDelay = -(Math.random() * 3).toFixed(2) + 's';
        s.style.animationDuration = (2 + Math.random() * 2).toFixed(2) + 's';
        frag.append(s);
      }
      alvo.replaceChildren(frag);
    };
    let ultimaLargura = 0;
    new ResizeObserver(() => {
      if (alvo.offsetWidth === ultimaLargura) return;
      ultimaLargura = alvo.offsetWidth;
      desenhar();
    }).observe(alvo);
  }

  document.querySelectorAll('.card').forEach(piscaPisca);
  cascata();
})();
