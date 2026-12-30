// Outils communs aux générateurs d'exercices. Chaque générateur reçoit « r », un hasard à graine :
// la même graine redonne le même exercice. r.dur vaut vrai quand la notion est déjà bien sue.

export function alea(graine, dur = false) {
  let a = graine >>> 0;
  const r = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.dur = dur;
  r.ent = (min, max) => min + Math.floor(r() * (max - min + 1));
  r.un = t => t[Math.floor(r() * t.length)];
  r.oui = (p = 0.5) => r() < p;
  r.melange = t => { const c = [...t]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
  r.parmi = (t, k) => r.melange(t).slice(0, k);
  return r;
}

// 12345.678 -> « 12 346 », 0.0833 -> « 0,0833 »
export function nb(x, chiffres = 3) {
  if (!Number.isFinite(x)) return '∞';
  if (Number.isInteger(x)) { const s = String(Math.abs(x)); return (x < 0 ? '−' : '') + (s.length > 4 ? s.replace(/\B(?=(\d{3})+$)/g, '\u202f') : s); }
  const abs = Math.abs(x);
  if (abs !== 0 && (abs < 1e-3 || abs >= 1e7)) {
    const e = Math.floor(Math.log10(abs)), m = (abs / 10 ** e).toPrecision(chiffres).replace(/\.?0+$/, '');
    return `${x < 0 ? '−' : ''}${m.replace('.', ',')}·10${[...String(e)].map(c => c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')}`;
  }
  let s = abs >= 10 ** chiffres ? String(Math.round(abs)) : abs.toPrecision(chiffres);
  if (s.includes('.')) s = s.replace(/\.?0+$/, '');
  const [ent, dec] = s.split('.');
  const e = ent.length > 4 ? ent.replace(/\B(?=(\d{3})+$)/g, '\u202f') : ent;
  return (x < 0 ? '−' : '') + e + (dec ? ',' + dec : '');
}
export const tex = (x, c = 3) => nb(x, c).replace(',', '{,}').replace(/\u202f/g, '\\,').replace('−', '-');

// Quatre propositions au plus, toutes différentes à l'affichage.
export function qcm(bon, faux, fmt = nb, max = 4) {
  const vus = new Set([fmt(bon)]), o = [{ ok: true, t: fmt(bon) }];
  for (const f of faux) {
    if (o.length >= max) break;
    if (f === undefined || f === null || Number.isNaN(f)) continue;
    const t = fmt(f);
    if (vus.has(t)) continue;
    vus.add(t); o.push({ ok: false, t });
  }
  return o;
}

// Un résultat chiffré : propositions au début, réponse à taper quand la notion est sue.
export function calcul(r, { q, rep, u = '', faux = [], e, fig, tol, fmt = nb }) {
  if (r.dur) return { type: 'nombre', q, rep, u: u || undefined, tol: tol ?? (Number.isInteger(rep) ? 0 : 0.03), e, fig };
  // Quand l'exercice n'a pas assez de fausses réponses à lui : des voisins pour un petit compte, des multiples pour le reste.
  const entier = Number.isInteger(rep), autres = entier && Math.abs(rep) <= 20 ? [rep + 1, rep - 1, rep + 2, rep * 2] : [rep * 2, rep / 2, rep * 1.5, rep * 4];
  const reserve = autres.filter(x => x > 0 && (!entier || Number.isInteger(x)) && (u !== '%' || x <= 100 || rep > 100));
  const suffixe = u ? (u === '%' ? '\u202f%' : '\u00a0' + u) : '';
  // Une fausse réponse presque égale à la bonne serait injuste, sauf pour un compte exact.
  const loin = x => !(tol || !entier) || Math.abs(x - rep) > Math.max(tol ?? 0, 0.05) * Math.abs(rep);
  return { type: 'choix', q, options: qcm(rep, [...r.melange(faux), ...r.melange(reserve)].filter(loin), x => fmt(x) + suffixe), e, fig };
}
export const choix = (q, bon, faux, e, fig) => ({ type: 'choix', q, options: qcm(bon, faux, x => x), e, fig });

// --- figures : elles héritent de l'encre de la carte (currentColor) ---
export function graphe({ n, aretes, noms, oriente = false, valeurs, l = 260, h = 170, pos }) {
  const P = pos || Array.from({ length: n }, (_, i) => [l / 2 + Math.cos(-Math.PI / 2 + 2 * Math.PI * i / n) * (l / 2 - 46), h / 2 + Math.sin(-Math.PI / 2 + 2 * Math.PI * i / n) * (h / 2 - 20)]);
  const t = aretes.map(([a, b]) => {
    const [x1, y1] = P[a], [x2, y2] = P[b], d = Math.hypot(x2 - x1, y2 - y1), k = 15 / d;
    return `<line x1="${(x1 + (x2 - x1) * k).toFixed(1)}" y1="${(y1 + (y2 - y1) * k).toFixed(1)}" x2="${(x2 - (x2 - x1) * k).toFixed(1)}" y2="${(y2 - (y2 - y1) * k).toFixed(1)}"${oriente ? ' marker-end="url(#fleche)"' : ''}/>`;
  }).join('');
  const s = P.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14"/><text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}">${noms ? noms[i] : i + 1}</text>${valeurs ? `<text class="val" x="${(x + (x < l / 2 - 5 ? -28 : 28)).toFixed(1)}" y="${(y + 4.5).toFixed(1)}">${valeurs[i]}</text>` : ''}`).join('');
  return `<svg class="fig fig-graphe" viewBox="0 0 ${l} ${h}" role="img" aria-label="graphe à ${n} sommets : ${aretes.map(([a, b]) => `${noms ? noms[a] : a + 1}${oriente ? '→' : '–'}${noms ? noms[b] : b + 1}`).join(', ')}"><defs><marker id="fleche" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8z"/></marker></defs>${t}${s}</svg>`;
}
export const matriceTex = M => `$$\\begin{pmatrix}${M.map(l => l.join(' & ')).join(' \\\\ ')}\\end{pmatrix}$$`;
export const table = (entete, lignes, cl = '') => `<div class="t-cadre"><table class="t ${cl}"><thead><tr>${entete.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${lignes.map(l => `<tr>${l.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
