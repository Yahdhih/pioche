// Lire ce qui est tapé, sans piéger personne sur la forme.
const blancs = /[\s\u00a0\u202f]/g, HAUT = '⁰¹²³⁴⁵⁶⁷⁸⁹', PART = { '%': 100, '‰': 1000 };
const N = '(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?(?:\\^-?\\d+)?', FORME = new RegExp(`^[+-]?${N}(?:[*×·x/]${N})*$`, 'i');

// 0,5 ; 1/2 ; 2^10 ; 3·10⁸ ; « 50 % » ; « 96 ko » quand l'unité attendue est ko. Rend NaN si ce n'est pas un nombre.
export function lireReponse(t, unite = '') {
  let s = t.replace(blancs, '').replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, e => '^' + [...e].map(c => c === '⁻' ? '-' : HAUT.indexOf(c)).join('')).replace(/[−–]/g, '-').replace(/,/g, '.'), k = 1;
  const u = unite.replace(blancs, ''), fin = PART[s.slice(-1)];
  if (fin) { k = (PART[u] || 1) / fin; s = s.slice(0, -1); } else if (u && s.toLowerCase().endsWith(u.toLowerCase())) s = s.slice(0, -u.length);
  if (/^0x[\da-f]+$/i.test(s)) return Number(s);
  if (!FORME.test(s)) return NaN;
  const j = s.replace(/^[+-]/, '').split(/([*×·x/])/i), v = x => { const [b, p] = x.split('^'); return p === undefined ? Number(b) : Number(b) ** Number(p); };
  let r = v(j[0]);
  for (let i = 1; i < j.length; i += 2) r = j[i] === '/' ? r / v(j[i + 1]) : r * v(j[i + 1]);
  return Number.isFinite(r) ? (s[0] === '-' ? -r : r) * k : NaN;
}
export const bonNombre = (x, q) => Number.isFinite(x) && Math.abs(x - q.rep) <= Math.max(1e-9, Math.abs(q.rep) * (q.tol || 0) + (q.tol ? 1e-9 : 0));

const normaliser = t => t.toLowerCase().normalize('NFKC').replace(blancs, '').replace(/[’]/g, '\'').replace(/^["'`]|["'`]$/g, '');
export const bonTexte = (t, q) => q.acceptes.some(a => normaliser(a) === normaliser(t));
