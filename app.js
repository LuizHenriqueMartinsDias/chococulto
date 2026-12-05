(() => {
  const $ = (s) => document.querySelector(s);
  const STORE = 'chococulto:sorteio';

  const form = $('#form');
  const erro = $('#erro');

  // ---------- utilidades ----------
  const limparNome = (s) => s.trim().replace(/\s+/g, ' ');
  const parseNomes = (txt) => txt.split('\n').map(limparNome).filter(Boolean);
  const norm = (s) => s.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const chavePar = (a, b) => [norm(a), norm(b)].sort().join('\u0000');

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

  function mostrarErro(msg) {
    erro.textContent = msg || '';
    erro.hidden = !msg;
  }

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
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

  const salvar = (estado) => localStorage.setItem(STORE, JSON.stringify(estado));
  function carregar() {
    try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; }
  }

  function mensagem(evento, p) {
    return `🍫 Oi, ${p.nome}! O sorteio do ${evento} saiu.\n` +
      `Abra este link (só você!) para descobrir quem você tirou:\n${p.link}`;
  }

  // ---------- formulário ----------
  function atualizarContagem() {
    const n = parseNomes($('#nomes').value).length;
    $('#contagem').textContent = n === 1 ? '1 participante' : `${n} participantes`;
  }
  $('#nomes').addEventListener('input', atualizarContagem);

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    mostrarErro('');

    const evento = limparNome($('#evento').value) || 'Chococulto';
    const data = $('#data').value;
    const valor = limparNome($('#valor').value);
    const nomes = parseNomes($('#nomes').value);

    if (nomes.length < 3) return mostrarErro('Coloque pelo menos 3 participantes.');

    const vistos = new Map();
    for (const n of nomes) {
      if (vistos.has(norm(n))) return mostrarErro(`"${n}" aparece duas vezes. Use nomes diferentes (ex.: "Ana S." e "Ana P.").`);
      vistos.set(norm(n), n);
    }

    const proibidos = new Set();
    for (const linha of parseNomes($('#restricoes').value)) {
      // "Ana-Clara - Bruno" funciona: se houver hífen com espaços, só ele separa.
      const sep = /\s[-–—]\s/.test(linha) ? /\s+[-–—]\s+/ : /[-–—]/;
      const partes = linha.split(sep).map(limparNome).filter(Boolean);
      if (partes.length !== 2) return mostrarErro(`Não entendi a restrição "${linha}". Use o formato "Ana - Bruno".`);
      for (const p of partes) {
        if (!vistos.has(norm(p))) return mostrarErro(`A restrição "${linha}" cita "${p}", que não está na lista de participantes.`);
      }
      if (norm(partes[0]) === norm(partes[1])) return mostrarErro(`A restrição "${linha}" repete a mesma pessoa.`);
      proibidos.add(chavePar(partes[0], partes[1]));
    }

    const pares = sortear(nomes, proibidos);
    if (!pares) return mostrarErro('Não consegui sortear com essas restrições. Tente remover algumas.');

    const base = new URL('revelar.html', location.href).href;
    const estado = {
      evento,
      form: { evento, data, valor, nomes: $('#nomes').value, restricoes: $('#restricoes').value },
      participantes: pares.map(([de, para]) => ({
        nome: de,
        link: base + '#' + Codec.encode({ e: evento, n: de, a: para, d: data, v: valor }),
        enviado: false,
      })),
    };
    salvar(estado);
    renderResultado(estado);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ---------- resultado ----------
  function renderResultado(estado) {
    const ul = $('#links');
    ul.replaceChildren();

    estado.participantes.forEach((p) => {
      const li = document.createElement('li');
      li.className = 'link-item' + (p.enviado ? ' enviado' : '');

      const nome = document.createElement('span');
      nome.className = 'link-nome';
      nome.textContent = p.nome;

      const status = document.createElement('span');
      status.className = 'status';
      status.textContent = 'enviado ✓';

      const marcar = () => {
        p.enviado = true;
        li.classList.add('enviado');
        salvar(estado);
      };

      const btnCopiar = document.createElement('button');
      btnCopiar.type = 'button';
      btnCopiar.className = 'btn small';
      btnCopiar.textContent = 'Copiar';
      btnCopiar.title = 'Copiar mensagem com o link';
      btnCopiar.addEventListener('click', async () => {
        if (await copiar(mensagem(estado.evento, p))) {
          marcar();
          toast(`Mensagem de ${p.nome} copiada!`);
        } else {
          toast('Não consegui copiar 😕');
        }
      });

      const btnZap = document.createElement('a');
      btnZap.className = 'btn small zap';
      btnZap.textContent = 'WhatsApp';
      btnZap.href = 'https://wa.me/?text=' + encodeURIComponent(mensagem(estado.evento, p));
      btnZap.target = '_blank';
      btnZap.rel = 'noopener';
      btnZap.addEventListener('click', marcar);

      const botoes = document.createElement('div');
      botoes.className = 'link-botoes';
      botoes.append(btnCopiar, btnZap);

      li.append(nome, status, botoes);
      ul.append(li);
    });

    $('#setup').hidden = true;
    $('#resultado').hidden = false;
  }

  $('#refazer').addEventListener('click', () => {
    const ok = confirm('Fazer um novo sorteio apaga o atual.\nLinks que você já mandou vão mostrar o resultado antigo. Continuar?');
    if (!ok) return;
    const estado = carregar();
    localStorage.removeItem(STORE);
    if (estado?.form) preencher(estado.form);
    $('#resultado').hidden = true;
    $('#setup').hidden = false;
  });

  function preencher(f) {
    $('#evento').value = f.evento || 'Chococulto';
    $('#data').value = f.data || '';
    $('#valor').value = f.valor || '';
    $('#nomes').value = f.nomes || '';
    $('#restricoes').value = f.restricoes || '';
    if (f.restricoes) $('details').open = true;
    atualizarContagem();
  }

  // ---------- início ----------
  const salvo = carregar();
  if (salvo?.participantes?.length) {
    preencher(salvo.form || {});
    renderResultado(salvo);
  }
  atualizarContagem();
})();
