// Entrada animada: a fachada da escola à noite, a porta abre,
// a câmera entra por ela e o site aparece. Uma vez por aba.
//
// No celular (tela em pé) a escola começa centrada na porta e a câmera
// primeiro se aproxima da porta; no computador ela já começa grande.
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

  // No celular a fachada inteira fica pequena demais: começa 1,6x mais perto,
  // centrada na porta (placa inteira e ~3 janelas e meia; as pontas ficam fora).
  if (innerWidth < innerHeight) {
    el.querySelector('svg').setAttribute('viewBox', '121.5 -72 875 494');
  }

  // Quebra os títulos em letras para eles se escreverem uma a uma.
  el.querySelectorAll('.escrever').forEach((alvo) => {
    const svgNS = alvo instanceof SVGElement ? 'http://www.w3.org/2000/svg' : null;
    const letras = [...alvo.textContent];
    alvo.textContent = '';
    letras.forEach((ch, i) => {
      const l = svgNS ? document.createElementNS(svgNS, 'tspan') : document.createElement('span');
      l.setAttribute('class', 'letra');
      l.style.setProperty('--i', i);
      l.textContent = ch;
      alvo.append(l);
    });
  });

  const timers = [];
  const depois = (s, fn) => timers.push(setTimeout(fn, s * 1000));
  const camera = el.querySelector('.camera');
  const svg = el.querySelector('svg');

  function terminar(rapido) {
    timers.forEach(clearTimeout);
    raiz.classList.remove('entrando');
    raiz.style.removeProperty('--entra-site');
    if (!rapido) return el.remove();
    el.classList.add('saindo');
    setTimeout(() => el.remove(), 300);
  }

  // Congela o pisca-pisca enquanto a câmera se move: o navegador só
  // amplia a imagem pronta em vez de redesenhar tudo a cada quadro.
  function congelar(sim) {
    el.classList.toggle('zoom', sim);
    if (sim) svg.pauseAnimations?.();
    else svg.unpauseAnimations?.();
  }

  const mover = (de, para, inicio, duracao, curva) =>
    camera.animate([{ transform: de }, { transform: para }], {
      duration: duracao * 1000,
      delay: inicio * 1000,
      easing: curva,
      fill: 'forwards',
    });

  function comecar() {
    const W = innerWidth;
    const H = innerHeight;
    const r = svg.querySelector('.porta').getBoundingClientRect();
    const c = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const celular = W < H;

    // Posição da câmera: leva o centro da porta até o ponto `alvo`, ampliado `s` vezes.
    const posicao = (s, alvo) => `translate(${alvo.x - s * c.x}px, ${alvo.y - s * c.y}px) scale(${s})`;
    const inicio = posicao(1, c);

    let t;
    if (celular) {
      // Aproxima até a porta ocupar ~32% da largura da tela, um pouco abaixo do meio.
      const s1 = (0.32 * W) / r.width;
      const alvo = { x: W / 2, y: H * 0.56 };
      const ctm = svg.getScreenCTM();
      const t0 = performance.now();
      t = { aproxima: 3.7, abre: 5, zoom: 6, titulo: 3.8, sai: 6.8 };
      const anda = mover(inicio, posicao(s1, alvo), t.aproxima, 1.2, 'cubic-bezier(.45, 0, .25, 1)');
      // No celular as luzes ficam acesas paradas: piscar a fachada inteira pesa demais.
      congelar(true);
      anda.finished.then(() => {
        // Chegou perto: em vez de manter a imagem ampliada (pesada para o
        // celular redesenhar), redesenha só o pedaço visível no tamanho da tela.
        const tx = alvo.x - s1 * c.x;
        const ty = alvo.y - s1 * c.y;
        const k = s1 * ctm.a;
        svg.setAttribute('viewBox', `${(-tx / s1 - ctm.e) / ctm.a} ${(-ty / s1 - ctm.f) / ctm.d} ${W / k} ${H / k}`);
        anda.cancel();
        const r2 = svg.querySelector('.porta').getBoundingClientRect();
        const c2 = { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 };
        const falta = Math.max(0, t.zoom - (performance.now() - t0) / 1000);
        mover('translate(0px, 0px) scale(1)', `translate(${-8 * c2.x}px, ${-8 * c2.y}px) scale(9)`, falta, 1.1, 'cubic-bezier(.6, 0, .9, .4)');
      }).catch(() => { /* pulou antes */ });
    } else {
      t = { abre: 4.1, zoom: 5.1, titulo: 3.8, sai: 5.9 };
      mover(inicio, posicao(9, c), t.zoom, 1.1, 'cubic-bezier(.6, 0, .9, .4)');
    }

    el.style.setProperty('--abre', t.abre + 's');
    el.style.setProperty('--titulo', t.titulo + 's');
    el.style.setProperty('--sai', t.sai + 's');
    raiz.style.setProperty('--entra-site', t.sai - 0.1 + 's');
    el.classList.add('rodando');
    depois(t.zoom - 0.05, () => congelar(true));
    depois(t.sai + 0.9, () => terminar(false));
  }

  document.getElementById('pular').addEventListener('click', () => terminar(true));
  requestAnimationFrame(() => requestAnimationFrame(comecar));
})();
