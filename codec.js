// Codifica o resultado de cada pessoa dentro do próprio link (depois do #).
// Não é criptografia forte: só embaralha o texto para ninguém ver o nome
// do amigo oculto "sem querer" olhando o link. Tudo fica no navegador.
const Codec = (() => {
  const VERSAO = 1;
  const CHAVE = new TextEncoder().encode('chococulto\u{1F36B}segredo');

  const mascarar = (bytes, sal) =>
    bytes.map((b, i) => b ^ CHAVE[i % CHAVE.length] ^ sal[i % sal.length] ^ ((i * 73 + 41) & 255));

  function paraBase64url(u8) {
    let s = '';
    for (const b of u8) s += String.fromCharCode(b);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function deBase64url(str) {
    let s = str.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  }

  function encode(obj) {
    const sal = crypto.getRandomValues(new Uint8Array(4));
    const dados = mascarar(new TextEncoder().encode(JSON.stringify(obj)), sal);
    const out = new Uint8Array(5 + dados.length);
    out[0] = VERSAO;
    out.set(sal, 1);
    out.set(dados, 5);
    return paraBase64url(out);
  }

  function decode(str) {
    try {
      const u = deBase64url(decodeURIComponent(str.trim()));
      if (u.length < 6 || u[0] !== VERSAO) return null;
      const json = new TextDecoder('utf-8', { fatal: true }).decode(mascarar(u.slice(5), u.slice(1, 5)));
      const o = JSON.parse(json);
      return o && typeof o.n === 'string' && typeof o.a === 'string' ? o : null;
    } catch {
      return null;
    }
  }

  function formatarData(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00');
    if (isNaN(d)) return '';
    return d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  return { encode, decode, formatarData };
})();

if (typeof module !== 'undefined') module.exports = Codec;
