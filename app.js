(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const STORE = 'chococulto:sorteio:v2';

  // ---------- utilidades ----------
  const limparNome = (s) => s.trim().replace(/\s+/g, ' ');
  const parseNomes = (txt) => txt.split('\n').map(limparNome).filter(Boolean);
  const norm = (s) => s.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const chavePar = (a, b) => [norm(a), norm(b)].sort().join('\u0000');
  const el = (tag, cls, texto) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texto != null) e.textContent = texto;
    return e;
  };

  function randInt(n) {
    const b = new Uint32Array(1);
    const limite = Math.floor(0x100000000 / n) * n;
    do crypto.getRandomValues(b); while (b[0] >= limite);
    return b[0] % n;
  }

  function embaralhar(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const pinAleatorio = () => String(randInt(10000)).padStart(4, '0');

  // Monta uma roda única (A→B→C→…→A): ninguém tira a si mesmo
  // e ninguém fica em "troca de par" (A tira B e B tira A).
  function sortear(nomes, proibidos) {
    for (let t = 0; t < 20000; t++) {
      const roda = embaralhar(nomes.slice());
      const ok = roda.every((a, i) => !proibidos.has(chavePar(a, roda[(i + 1) % roda.length])));
      if (ok) return roda.map((a, i) => [a, roda[(i + 1) % roda.length]]);
    }
    return null;
  }

  function mostrarErro(alvo, msg) {
    alvo.textContent = msg || '';
    alvo.hidden = !msg;
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = texto;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  }

  const linkZap = (msg) => 'https://wa.me/?text=' + encodeURIComponent(msg);

  function mostrar(...ids) {
    for (const s of $$('main > section')) s.hidden = !ids.includes(s.id);
    // Nas telas do PIN e do resultado o logo fica menor, como no canvas.
    document.body.classList.toggle('compacto', ids.includes('palco'));
  }

  window.addEventListener('hashchange', () => location.reload());

  const hash = location.hash.slice(1);
  if (hash) participante(hash);
  else organizador();

  // =====================================================
  // ORGANIZADOR
  // =====================================================
  function organizador() {
    $('#tagline').hidden = false;

    const salvar = (estado) => localStorage.setItem(STORE, JSON.stringify(estado));
    const carregar = () => {
      try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; }
    };

    let rascunho = null; // { evento, data, valor, nomes, proibidos, textos }
    let pinsPorNome = {};

    function atualizarContagem() {
      const n = parseNomes($('#nomes').value).length;
      $('#contagem').textContent = n === 1 ? '1 participante' : `${n} participantes`;
    }
    $('#nomes').addEventListener('input', atualizarContagem);

    // ---- passo 1: dados ----
    $('#form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const erro = $('#erro');
      mostrarErro(erro, '');

      const evento = limparNome($('#evento').value) || 'Chococulto';
      const data = $('#data').value;
      const valor = limparNome($('#valor').value);
      const nomes = parseNomes($('#nomes').value);

      if (nomes.length < 3) return mostrarErro(erro, 'Coloque pelo menos 3 participantes.');
      if (nomes.length > 200) return mostrarErro(erro, 'Máximo de 200 participantes.');

      const vistos = new Set();
      for (const n of nomes) {
        if (vistos.has(norm(n))) return mostrarErro(erro, `"${n}" aparece duas vezes. Use nomes diferentes (ex.: "Ana S." e "Ana P.").`);
        vistos.add(norm(n));
      }

      const proibidos = new Set();
      for (const linha of parseNomes($('#restricoes').value)) {
        // "Ana-Clara - Bruno" funciona: se houver hífen com espaços, só ele separa.
        const sep = /\s[-–—]\s/.test(linha) ? /\s+[-–—]\s+/ : /[-–—]/;
        const partes = linha.split(sep).map(limparNome).filter(Boolean);
        if (partes.length !== 2) return mostrarErro(erro, `Não entendi a restrição "${linha}". Use o formato "Ana - Bruno".`);
        for (const p of partes) {
          if (!vistos.has(norm(p))) return mostrarErro(erro, `A restrição "${linha}" cita "${p}", que não está na lista de participantes.`);
        }
        if (norm(partes[0]) === norm(partes[1])) return mostrarErro(erro, `A restrição "${linha}" repete a mesma pessoa.`);
        proibidos.add(chavePar(partes[0], partes[1]));
      }

      rascunho = {
        evento, data, valor, nomes, proibidos,
        textos: { evento, data, valor, nomes: $('#nomes').value, restricoes: $('#restricoes').value },
      };
      renderPins(nomes);
      mostrar('pins');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // ---- passo 2: PINs ----
    function renderPins(nomes) {
      const ul = $('#pinLista');
      ul.replaceChildren();
      mostrarErro($('#erroPins'), '');
      for (const nome of nomes) {
        const chave = norm(nome);
        pinsPorNome[chave] ??= pinAleatorio();
        const li = el('li', 'link-item');
        const input = el('input', 'pin pin-mini');
        Object.assign(input, { type: 'text', inputMode: 'numeric', maxLength: 4, value: pinsPorNome[chave], autocomplete: 'off' });
        input.setAttribute('aria-label', `PIN de ${nome}`);
        input.addEventListener('input', () => {
          input.value = input.value.replace(/\D/g, '').slice(0, 4);
          pinsPorNome[chave] = input.value;
        });
        li.append(el('span', 'link-nome', nome), input);
        ul.append(li);
      }
    }

    $('#voltar').addEventListener('click', () => mostrar('setup'));

    $('#formPins').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const erro = $('#erroPins');
      const { evento, data, valor, nomes, proibidos, textos } = rascunho;

      const semPin = nomes.filter((n) => !/^\d{4}$/.test(pinsPorNome[norm(n)] || ''));
      if (semPin.length) return mostrarErro(erro, `O PIN precisa ter 4 números. Confira: ${semPin.join(', ')}.`);

      const pares = sortear(nomes, proibidos);
      if (!pares) {
        mostrar('setup');
        return mostrarErro($('#erro'), 'Não consegui sortear com essas restrições. Tente remover algumas.');
      }

      const botao = $('#sortear');
      botao.disabled = true;
      botao.textContent = 'Embrulhando os chocolates…';

      try {
        // A lista vai em ordem alfabética, nunca na ordem da roda.
        const ordem = nomes.slice().sort((a, b) => a.localeCompare(b, 'pt-BR'));
        const indice = new Map(ordem.map((n, i) => [n, i]));
        const alvo = new Map(pares);
        const sal = crypto.getRandomValues(new Uint8Array(16));
        const p = await Promise.all(ordem.map(async (n, i) =>
          [n, await Codec.trancar(pinsPorNome[norm(n)], sal, i, indice.get(alvo.get(n)))]));

        const grupo = { e: evento, s: Codec.b64(sal), p };
        if (data) grupo.d = data;
        if (valor) grupo.v = valor;

        const base = location.origin + location.pathname;
        const estado = {
          evento,
          textos,
          pins: pinsPorNome,
          link: base + '#' + Codec.empacotar(grupo),
          participantes: ordem.map((nome) => ({ nome, pin: pinsPorNome[norm(nome)], enviado: false })),
        };
        salvar(estado);
        renderResultado(estado);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (e) {
        mostrarErro(erro, 'Algo deu errado ao sortear: ' + e.message);
      } finally {
        botao.disabled = false;
        botao.textContent = 'Sortear 🍫';
      }
    });

    // ---- passo 3: resultado ----
    function renderResultado(estado) {
      const msgGrupo = `🍫 O sorteio do ${estado.evento} saiu!\n` +
        `Abra o link, toque no seu nome e digite seu PIN para ver quem você tirou:\n${estado.link}`;

      $('#linkGrupo').value = estado.link;
      $('#zapGrupo').href = linkZap(msgGrupo);
      $('#copiarGrupo').onclick = async () => toast((await copiar(msgGrupo)) ? 'Mensagem do grupo copiada!' : 'Não consegui copiar 😕');

      const ul = $('#pinsEnvio');
      ul.replaceChildren();
      for (const p of estado.participantes) {
        const li = el('li', 'link-item' + (p.enviado ? ' enviado' : ''));
        const msg = `🔐 Oi, ${p.nome}! Seu PIN do ${estado.evento} é *${p.pin}*.\n` +
          `Não mostre pra ninguém! O link do sorteio está no grupo.`;
        const marcar = () => {
          p.enviado = true;
          li.classList.add('enviado');
          salvar(estado);
        };

        const btnCopiar = el('button', 'btn small', 'Copiar');
        btnCopiar.type = 'button';
        btnCopiar.addEventListener('click', async () => {
          if (await copiar(msg)) { marcar(); toast(`PIN de ${p.nome} copiado!`); } else toast('Não consegui copiar 😕');
        });

        const btnZap = el('a', 'btn small zap', 'WhatsApp');
        Object.assign(btnZap, { href: linkZap(msg), target: '_blank', rel: 'noopener' });
        btnZap.addEventListener('click', marcar);

        const botoes = el('div', 'link-botoes');
        botoes.append(btnCopiar, btnZap);
        li.append(el('span', 'link-nome', p.nome), el('code', 'pin-ver', p.pin), el('span', 'status', 'enviado ✓'), botoes);
        ul.append(li);
      }
      mostrar('resultado');
    }

    $('#refazer').addEventListener('click', () => {
      const ok = confirm('Fazer um novo sorteio apaga o atual.\nO link que você já mandou vai continuar mostrando o resultado antigo. Continuar?');
      if (!ok) return;
      localStorage.removeItem(STORE);
      mostrar('setup');
    });

    function preencher(t) {
      $('#evento').value = t.evento || 'Chococulto Planeta EASY';
      $('#data').value = t.data || '';
      $('#valor').value = t.valor || '';
      $('#nomes').value = t.nomes || '';
      $('#restricoes').value = t.restricoes || '';
      if (t.restricoes) $('details').open = true;
      atualizarContagem();
    }

    const salvo = carregar();
    if (salvo?.participantes?.length) {
      preencher(salvo.textos || {});
      pinsPorNome = salvo.pins || {};
      renderResultado(salvo);
    } else {
      mostrar('setup');
    }
    atualizarContagem();
  }

  // =====================================================
  // PARTICIPANTE
  // =====================================================
  function participante(hash) {
    const g = Codec.desempacotar(hash);
    if (!g) return mostrar('invalido');

    $('#rodape').replaceChildren('Feito com 🍫 · ', Object.assign(el('a', null, 'organizar outro sorteio'), { href: location.pathname }));
    document.title = `${g.e || 'Chococulto'} 🍫`;
    $$('.evento').forEach((e) => (e.textContent = g.e || 'Chococulto'));

    const infos = [];
    const data = Codec.formatarData(g.d);
    if (data) infos.push('📅 Troca: ' + data);
    if (g.v) infos.push('💰 Valor: ' + g.v);
    $$('.infos').forEach((ul) => ul.replaceChildren(...infos.map((t) => el('li', null, t))));

    const grade = $('#gradeNomes');
    g.p.forEach(([nome], i) => {
      const b = el('button', 'btn nome-btn', nome);
      b.type = 'button';
      b.addEventListener('click', () => escolher(i));
      grade.append(b);
    });

    let atual = null;
    let erros = 0;
    let bloqueadoAte = 0;
    const semAnimacao = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pin = $('#pin');
    const pinErro = $('#pinErro');
    const caixas = [...$$('.pin-caixas span')];

    // As 4 caixinhas só mostram o que está no campo de verdade (invisível por cima).
    function pintarPin() {
      const v = pin.value;
      const focado = document.activeElement === pin;
      caixas.forEach((c, i) => {
        c.textContent = v[i] || '';
        c.classList.toggle('ativa', focado && i === Math.min(v.length, 3));
      });
    }
    pin.addEventListener('focus', pintarPin);
    pin.addEventListener('blur', pintarPin);

    function escolher(i) {
      atual = i;
      erros = 0;
      $$('.nome-dono').forEach((e) => (e.textContent = g.p[i][0]));
      $('#choco').classList.remove('aberto');
      $('#antes').hidden = false;
      $('#depois').hidden = true;
      $('#abrir').disabled = false;
      pin.value = '';
      pintarPin();
      mostrarErro(pinErro, '');
      mostrar('palco');
      window.scrollTo({ top: 0 });
      setTimeout(() => pin.focus(), 50);
    }

    function voltarLista() {
      atual = null;
      pin.value = '';
      $('#amigo').textContent = '';
      mostrar('escolher');
    }

    $('#naoSouEu').addEventListener('click', voltarLista);
    $('#sair').addEventListener('click', voltarLista);

    pin.addEventListener('input', () => {
      pin.value = pin.value.replace(/\D/g, '').slice(0, 4);
      pintarPin();
      if (pin.value.length === 4) $('#formPin').requestSubmit();
    });

    $('#formPin').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (atual == null || $('#abrir').disabled) return;
      mostrarErro(pinErro, '');

      const espera = Math.ceil((bloqueadoAte - Date.now()) / 1000);
      if (espera > 0) return mostrarErro(pinErro, `Muitas tentativas. Espere ${espera}s.`);
      if (!/^\d{4}$/.test(pin.value)) return mostrarErro(pinErro, 'O PIN tem 4 números.');

      const botao = $('#abrir');
      botao.disabled = true;
      botao.textContent = 'Conferindo…';
      const pessoa = atual;
      const alvo = await Codec.destrancar(pin.value, g.sal, pessoa, g.p[pessoa][1]);
      botao.textContent = 'Desembrulhar 🍫';
      if (pessoa !== atual) return;

      if (alvo == null || alvo >= g.p.length) {
        botao.disabled = false;
        erros++;
        if (erros >= 3) bloqueadoAte = Date.now() + 5000 * (erros - 2);
        pin.value = '';
        pintarPin();
        mostrarErro(pinErro, 'PIN errado. Confira com quem organizou.');
        const form = $('#formPin');
        form.classList.remove('tremer');
        void form.offsetWidth;
        form.classList.add('tremer');
        pin.focus();
        return;
      }

      pin.blur();
      $('#amigo').textContent = g.p[alvo][0];
      $('#choco').classList.add('aberto');
      setTimeout(() => {
        if (pessoa !== atual) return;
        $('#antes').hidden = true;
        $('#depois').hidden = false;
        if (!semAnimacao) confete();
      }, semAnimacao ? 0 : 1100);
    });

    mostrar('escolher');
  }

  function confete() {
    const caixa = $('#confete');
    const itens = ['🍫', '🍫', '🍬', '✨', '🎁', '🤎'];
    for (let i = 0; i < 40; i++) {
      const s = el('span', null, itens[i % itens.length]);
      s.style.left = Math.random() * 100 + 'vw';
      s.style.fontSize = 16 + Math.random() * 22 + 'px';
      s.style.animationDuration = 2.6 + Math.random() * 2.4 + 's';
      s.style.animationDelay = Math.random() * 0.8 + 's';
      s.style.setProperty('--giro', Math.random() * 720 - 360 + 'deg');
      caixa.append(s);
    }
    setTimeout(() => caixa.replaceChildren(), 6500);
  }
})();
