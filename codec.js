// Tudo que o sorteio precisa vai dentro do link do grupo (depois do #).
// Os nomes ficam visíveis (cada um precisa achar o seu), mas quem cada
// pessoa tirou fica trancado com AES-GCM usando o PIN dela.
// Um PIN de 4 dígitos não é segurança de banco: serve para evitar
// espiadas, não para resistir a alguém determinado com conhecimento técnico.
const Codec = (() => {
  const enc = new TextEncoder();
  const dec = new TextDecoder('utf-8', { fatal: true });
  const VERSAO = '1';
  const ITERACOES = 150000;

  function b64(u8) {
    let s = '';
    for (const b of u8) s += String.fromCharCode(b);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function deB64(str) {
    let s = str.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  }

  async function chave(pin, sal, i) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
    const salPessoa = new Uint8Array(sal.length + 1);
    salPessoa.set(sal);
    salPessoa[sal.length] = i;
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: salPessoa, iterations: ITERACOES, hash: 'SHA-256' },
      base,
      { name: 'AES-GCM', length: 128 },
      false,
      ['encrypt', 'decrypt'],
    );
  }

  // Tranca o índice (na lista de nomes) de quem a pessoa i tirou.
  async function trancar(pin, sal, i, alvo) {
    const k = await chave(pin, sal, i);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new Uint8Array([alvo])));
    const caixa = new Uint8Array(iv.length + ct.length);
    caixa.set(iv);
    caixa.set(ct, iv.length);
    return b64(caixa);
  }

  // Devolve o índice de quem a pessoa tirou, ou null se o PIN estiver errado.
  async function destrancar(pin, sal, i, caixaB64) {
    try {
      const caixa = deB64(caixaB64);
      const k = await chave(pin, sal, i);
      const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: caixa.slice(0, 12) }, k, caixa.slice(12)));
      return pt.length === 1 ? pt[0] : null;
    } catch {
      return null;
    }
  }

  function empacotar(grupo) {
    return VERSAO + '.' + b64(enc.encode(JSON.stringify(grupo)));
  }

  function desempacotar(str) {
    try {
      const [versao, dados] = decodeURIComponent(str.trim()).split('.');
      if (versao !== VERSAO || !dados) return null;
      const g = JSON.parse(dec.decode(deB64(dados)));
      const ok = g && typeof g.s === 'string' && Array.isArray(g.p) && g.p.length >= 3 &&
        g.p.every((x) => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string');
      return ok ? { ...g, sal: deB64(g.s) } : null;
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

  return { b64, trancar, destrancar, empacotar, desempacotar, formatarData };
})();

if (typeof module !== 'undefined') module.exports = Codec;
