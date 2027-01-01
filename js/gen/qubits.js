// Exercices du cours « Introduction à l'informatique quantique ».
// Convention du cours : la ligne du haut d'un circuit est le premier bit, donc celui de gauche.
import { calcul, choix, graphe, matriceTex, nb, qcm, table, tex } from './outils.js';

// --- petits outils -----------------------------------------------------------------------
const R2 = Math.SQRT1_2, somme = t => t.reduce((a, b) => a + b, 0);
const bitsDe = (x, n) => Array.from({ length: n }, (_, i) => (x >> (n - 1 - i)) & 1);
const mot = b => b.join(''), ket = s => `\\ket{${s}}`, K = s => `$${ket(s)}$`;
const pgcd = (a, b) => b ? pgcd(b, a % b) : a;
const puis = (a, k, n) => { let v = 1 % n; for (let i = 0; i < k; i++) v = v * a % n; return v; };
const pointe = (a, b) => somme(a.map((x, i) => x * b[i])) % 2;
const pc = x => +(100 * x).toFixed(1);
const signe = x => x < 0 ? '-' : '+';
const tousMots = n => Array.from({ length: 1 << n }, (_, i) => mot(bitsDe(i, n)));
// 2a + b - 3c : « termes » est une liste de [coefficient, nom]
const lineaire = termes => termes.filter(([c]) => c).map(([c, t], i) => `${c < 0 ? (i ? ' - ' : '-') : i ? ' + ' : ''}${Math.abs(c) === 1 && t ? '' : tex(Math.abs(c))}${t}`).join('') || '0';

// Un circuit : portes = [nom, fil, fil…]. H, X… = une case ; cx contrôle cible ; ccx ; cz ; swap ; cswap ;
// M = mesure ; boite haut bas texte.
export function dessin(n, portes, noms = []) {
  const dx = 40, dy = 38, x0 = noms.length ? 46 : 14, y = q => 22 + q * dy;
  let x = x0 + 22, s = '';
  const croix = (q, c = 6) => `<line x1="${x - c}" y1="${y(q) - c}" x2="${x + c}" y2="${y(q) + c}"/><line x1="${x - c}" y1="${y(q) + c}" x2="${x + c}" y2="${y(q) - c}"/>`;
  const point = q => `<circle class="plein" cx="${x}" cy="${y(q)}" r="4.5"/>`;
  const oplus = q => `<circle cx="${x}" cy="${y(q)}" r="11"/><line x1="${x - 11}" y1="${y(q)}" x2="${x + 11}" y2="${y(q)}"/><line x1="${x}" y1="${y(q) - 11}" x2="${x}" y2="${y(q) + 11}"/>`;
  const barre = (...q) => `<line x1="${x}" y1="${y(Math.min(...q))}" x2="${x}" y2="${y(Math.max(...q))}"/>`;
  for (const [p, a, b, c] of portes) {
    if (p === 'boite') { x += 14; s += `<rect x="${x - 27}" y="${y(a) - 15}" width="54" height="${y(b) - y(a) + 30}"/><text x="${x}" y="${(y(a) + y(b)) / 2 + 5}">${c}</text>`; x += 14 + dx; continue; }
    if (p === 'cx') s += barre(a, b) + point(a) + oplus(b);
    else if (p === 'ccx') s += barre(a, b, c) + point(a) + point(b) + oplus(c);
    else if (p === 'cz') s += barre(a, b) + point(a) + point(b);
    else if (p === 'swap') s += barre(a, b) + croix(a) + croix(b);
    else if (p === 'cswap') s += barre(a, b, c) + point(a) + croix(b) + croix(c);
    else if (p === 'M') s += `<rect x="${x - 14}" y="${y(a) - 13}" width="28" height="26"/><path d="M${x - 8} ${y(a) + 6}a8 8 0 0 1 16 0M${x} ${y(a) + 6}l6 -11" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
    else { const l = Math.max(26, 10 + 9 * p.length); s += `<rect x="${x - l / 2}" y="${y(a) - 13}" width="${l}" height="26"/><text x="${x}" y="${y(a) + 5}">${p}</text>`; if (l > 30) x += (l - 26) / 2; }
    x += dx;
  }
  const l = x - 8, h = dy * n + 6;
  let fils = ''; for (let q = 0; q < n; q++) fils += (noms[q] ? `<text class="nom" x="2" y="${y(q) + 5}">${noms[q]}</text>` : '') + `<line x1="${x0}" y1="${y(q)}" x2="${l}" y2="${y(q)}"/>`;
  return `<svg class="fig fig-circuit" viewBox="0 0 ${l} ${h}" style="max-width:${Math.min(l * 1.15, 560)}px" role="img" aria-label="circuit : ${portes.map(g => g.map(v => typeof v === 'number' ? 'ligne ' + (v + 1) : v).join(' ')).join(', ')}">${fils}${s}</svg>`;
}
// Ce que fait une suite de portes classiques (X, CNOT, Toffoli, SWAP, Fredkin) sur des bits.
export function surBits(b, portes) {
  const v = [...b];
  for (const [p, a, c, d] of portes) {
    if (p === 'X') v[a] ^= 1;
    else if (p === 'cx') v[c] ^= v[a];
    else if (p === 'ccx') v[d] ^= v[a] & v[c];
    else if (p === 'swap') [v[a], v[c]] = [v[c], v[a]];
    else if (p === 'cswap') { if (v[a]) [v[c], v[d]] = [v[d], v[c]]; }
  }
  return v;
}
const BELL = { 'Φ⁺': '\\frac{1}{\\sqrt2}(\\ket{00} + \\ket{11})', 'Φ⁻': '\\frac{1}{\\sqrt2}(\\ket{00} - \\ket{11})', 'Ψ⁺': '\\frac{1}{\\sqrt2}(\\ket{01} + \\ket{10})', 'Ψ⁻': '\\frac{1}{\\sqrt2}(\\ket{01} - \\ket{10})' };
// Les angles usuels, en multiples de π/12
const demiTex = k => ({ 2: '\\pi/12', 3: '\\pi/8', 4: '\\pi/6', 6: '\\pi/4', 8: '\\pi/3', 9: '3\\pi/8', 10: '5\\pi/12', 12: '\\pi/2' })[k];
const angTex = k => ({ 2: '\\pi/6', 3: '\\pi/4', 4: '\\pi/3', 6: '\\pi/2', 8: '2\\pi/3', 9: '3\\pi/4', 10: '5\\pi/6', 12: '\\pi' })[k];
// Un graphe tiré au hasard, sans sommet isolé
function graphauHasard(r, n, m) {
  const paires = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) paires.push([i, j]);
  for (;;) { const A = r.parmi(paires, m).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (new Set(A.flat()).size === n) return A; }
}

export default {
  // ── Bases mathématiques ────────────────────────────────────────────────────────────────
  quHermite(r) {
    const k = r.un(['h', 'u', 'hu', 'rien']), a = r.ent(1, 5), b = r.ent(1, 5), c = r.ent(-4, 5), im = t => t === 1 ? 'i' : t === -1 ? '-i' : t + 'i';
    let M;
    if (k === 'h') M = r.un([[[a, im(b)], [im(-b), c]], [[a, `${b} + i`], [`${b} - i`, c]], [[a, b + 1], [b + 1, c]]]);
    else if (k === 'u') M = r.un([[['1', '0'], ['0', 'i']], [['0', '-1'], ['1', '0']], [['0', 'i'], ['i', '0']], [['i', '0'], ['0', '-i']], [['0', '1'], ['i', '0']], [['0', '1'], ['-1', '0']], [['i', '0'], ['0', '1']], [['0', 'i'], ['1', '0']], [['-i', '0'], ['0', '1']]]);
    else if (k === 'hu') M = r.un([[['0', '1'], ['1', '0']], [['0', '-i'], ['i', '0']], [['1', '0'], ['0', '-1']], [['0', 'i'], ['-i', '0']], [['-1', '0'], ['0', '1']], [['0', '-1'], ['-1', '0']], [['0{,}6', '0{,}8'], ['0{,}8', '-0{,}6']], [['0{,}8', '-0{,}6'], ['-0{,}6', '-0{,}8']]]);
    else M = r.un([[[a, im(b)], [im(b), c]], [[a, b + 1], [-b - 1, c]], [[im(a), b], [b, c]], [[a, `${b} + i`], [`${b} + i`, c]]]);
    const T = { h: 'hermitienne, mais pas unitaire', u: 'unitaire, mais pas hermitienne', hu: 'hermitienne et unitaire', rien: 'ni hermitienne, ni unitaire' };
    return choix(`Que dire de cette matrice ? ${matriceTex(M)}`, T[k], Object.values(T).filter(t => t !== T[k]), { h: 'Elle est égale à sa transposée conjuguée. Mais ses colonnes ne sont pas des vecteurs de norme 1.', u: 'Ses colonnes sont orthogonales et de norme 1. Mais la transposer puis la conjuguer donne une autre matrice.', hu: 'Égale à sa transposée conjuguée, et ses colonnes sont orthogonales et de norme 1 : son carré vaut $I$.', rien: 'En transposant puis en conjuguant, on trouve une autre matrice ; et les colonnes ne sont pas des vecteurs de norme 1.' }[k]);
  },
  quKron(r) {
    const m = () => Array.from({ length: 2 }, () => Array.from({ length: 2 }, () => r.ent(0, 3)));
    let A, B; do { A = m(); B = m(); } while (new Set(A.flat()).size < 3 || new Set(B.flat()).size < 3 || A.flat().filter(x => !x).length > 1 || B.flat().filter(x => !x).length > 1);
    const i = r.ent(0, 3), j = r.ent(0, 3), val = (P, Q) => P[i >> 1][j >> 1] * Q[i & 1][j & 1];
    return calcul(r, { q: `Quel nombre se trouve à la ligne ${i + 1}, colonne ${j + 1} de $A \\otimes B$ ? $$A = \\begin{pmatrix}${A.map(l => l.join(' & ')).join(' \\\\ ')}\\end{pmatrix} \\qquad B = \\begin{pmatrix}${B.map(l => l.join(' & ')).join(' \\\\ ')}\\end{pmatrix}$$`, rep: val(A, B), faux: [val(B, A), A[i >> 1][j >> 1], B[i & 1][j & 1], A[i >> 1][j >> 1] + B[i & 1][j & 1], A[j >> 1][i >> 1] * B[j & 1][i & 1], val(A, B) + 1, val(A, B) + 2], e: `On est dans le bloc $a_{${(i >> 1) + 1}${(j >> 1) + 1}} B = ${A[i >> 1][j >> 1]}\\,B$, à la place $b_{${(i & 1) + 1}${(j & 1) + 1}} = ${B[i & 1][j & 1]}$ : $${A[i >> 1][j >> 1]} \\times ${B[i & 1][j & 1]} = ${val(A, B)}$.` });
  },
  quExpo(r) {
    const P = { '0': '1', 'i\\pi': '-1', 'i\\pi/2': 'i', '-i\\pi/2': '-i', '2i\\pi': '1', '\\ln 2': '2', '\\ln 3': '3', '-\\ln 2': '1/2', '3i\\pi/2': '-i', '\\ln 5': '5' };
    if (r.oui(0.6)) {
      const [a, b] = r.parmi(Object.keys(P), 2), M = (x, y) => `$\\begin{pmatrix} ${x} & 0 \\\\ 0 & ${y} \\end{pmatrix}$`, plein = `$\\begin{pmatrix} ${P[a]} & 1 \\\\ 1 & ${P[b]} \\end{pmatrix}$`;
      const moins = t => t[0] === '-' ? t.slice(1) : '-' + t;
      return choix(`Que vaut $e^A$, avec $A = \\begin{pmatrix} ${a} & 0 \\\\ 0 & ${b} \\end{pmatrix}$ ?`, M(P[a], P[b]), [a === '0' ? M('0', P[b]) : b === '0' ? M(P[a], '0') : plein, ...r.melange([M(P[b], P[a]), M(P[a], moins(P[b])), M(moins(P[a]), P[b]), plein])], `Sur une matrice diagonale, on prend l'exponentielle de chaque case de la diagonale : $e^{${a}} = ${P[a]}$ et $e^{${b}} = ${P[b]}$. Hors de la diagonale, les zéros restent des zéros.`);
    }
    let a, b, c, d; do { [a, b, c, d] = [r.ent(-3, 4), r.ent(1, 5), r.ent(1, 5), r.ent(-3, 4)]; } while (a + d === 0 || a + d === a * d - b * c);
    const E = x => `$e^{${x}}$`;
    return choix(`Que vaut $\\det(e^A)$, avec $A = \\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}$ ?`, E(a + d), [E(a * d - b * c), E(a + b + c + d), E(-(a + d)), E(a * d)], `$\\det(e^A) = e^{\\operatorname{Tr}(A)}$, et la trace vaut $${a} ${signe(d)} ${Math.abs(d)} = ${a + d}$. Pas besoin de calculer l'exponentielle.`);
  },
  // ── Qubits et portes ───────────────────────────────────────────────────────────────────
  quProba(r) {
    const [x, y, n] = r.un([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [7, 24, 25], [24, 7, 25], [20, 21, 29], [21, 20, 29]]), p1 = y * y / (n * n), im = r.oui(0.4), neg = r.oui(0.4);
    const beta = `${neg ? '-' : ''}\\frac{${y === 1 ? '' : y}${im ? 'i' : ''}}{${n}}`;
    if (r.oui(0.55)) { const un = r.oui(); return calcul(r, { q: `Un qubit vaut $\\frac{${x}}{${n}}\\ket0 ${neg ? '-' : '+'} ${beta.replace(/^-/, '')}\\ket1$. Quelle est la probabilité de lire ${un ? 1 : 0} ?`, rep: pc(un ? p1 : 1 - p1), u: '%', tol: 0.02, faux: [pc(un ? 1 - p1 : p1), pc((un ? y : x) / n), 50, pc((un ? y : x) / (x + y))], e: `Le module de l'amplitude, au carré : $\\left(\\frac{${un ? y : x}}{${n}}\\right)^2 = \\frac{${(un ? y : x) ** 2}}{${n * n}}$. Un signe ou un $i$ n'y change rien.` }); }
    const p = r.ent(1, 9) * 10 + r.un([0, 5]);
    return calcul(r, { q: `Un qubit vaut $\\alpha\\ket0 + \\beta\\ket1$, et on lit 0 dans ${p}\u202f% des mesures. Que vaut $|\\beta|$ ?`, rep: +Math.sqrt(1 - p / 100).toFixed(3), tol: 0.02, faux: [Math.sqrt(p / 100), 1 - p / 100, p / 100, (1 - p / 100) ** 2], e: `$|\\beta|^2 = 1 - ${tex(p / 100)} = ${tex(1 - p / 100)}$, puis on prend la racine carrée.` });
  },
  quBloch(r) {
    const k = r.un([2, 3, 4, 6, 8, 9, 10, 12]), t = k * Math.PI / 12, phi = r.un(['0', '\\pi/2', '\\pi', '\\pi/3', '3\\pi/4', '\\pi/7', '\\pi/5', '2\\pi/3']);
    if (r.oui(0.6)) return calcul(r, { q: `Sur la sphère de Bloch, un qubit est au point $\\theta = ${angTex(k)}$, $\\varphi = ${phi}$. Quelle est la probabilité de lire 1 ?`, rep: pc(Math.sin(t / 2) ** 2), u: '%', tol: 0.03, faux: [pc(Math.cos(t / 2) ** 2), pc(Math.sin(t) ** 2), pc(Math.sin(t / 2)), 50, 100, 0], e: `$\\sin^2\\frac\\theta2 = \\sin^2(${demiTex(k)}) = ${tex(Math.sin(t / 2) ** 2)}$. L'angle $\\varphi$ est une phase : il ne change pas cette probabilité.` });
    const E = [['$\\ket0$', 'au pôle nord'], ['$\\ket1$', 'au pôle sud'], ['$\\ket+$', 'sur l\'équateur, à $\\varphi = 0$'], ['$\\ket-$', 'sur l\'équateur, à $\\varphi = \\pi$'], ['$\\frac{1}{\\sqrt2}(\\ket0 + i\\ket1)$', 'sur l\'équateur, à $\\varphi = \\pi/2$'], ['$\\frac{1}{\\sqrt2}(\\ket0 - i\\ket1)$', 'sur l\'équateur, à $\\varphi = -\\pi/2$']], [e, ou] = r.un(E), sens = r.oui(), autres = E.filter(x => x[0] !== e);
    const pourquoi = 'Un état s\'écrit $\\cos\\frac\\theta2\\ket0 + e^{i\\varphi}\\sin\\frac\\theta2\\ket1$ : $\\theta$ règle les poids, $\\varphi$ la phase devant $\\ket1$. À poids égaux, on est sur l\'équateur.';
    return sens ? choix(`Où se trouve ${e} sur la sphère de Bloch ?`, ou, r.parmi(autres, 3).map(x => x[1]), pourquoi) : choix(`Sur la sphère de Bloch, quel état se trouve ${ou} ?`, e, r.parmi(autres, 3).map(x => x[0]), pourquoi);
  },
  quPorte(r) {
    // Chaque état : coefficients de |0⟩ et |1⟩, comme couples (réel, imaginaire)
    const E = { '\\ket0': [1, 0, 0, 0], '\\ket1': [0, 0, 1, 0], '\\ket+': [R2, 0, R2, 0], '\\ket-': [R2, 0, -R2, 0] };
    const P = { X: v => [v[2], v[3], v[0], v[1]], Z: v => [v[0], v[1], -v[2], -v[3]], Y: v => [v[3], -v[2], -v[1], v[0]], H: v => [0, 1].map(i => (v[i] + v[i + 2]) * R2).concat([0, 1].map(i => (v[i] - v[i + 2]) * R2)) };
    const phases = [['', 1, 0], ['-', -1, 0], ['i', 0, 1], ['-i', 0, -1]];
    const nommer = v => { for (const [s, a, b] of phases) for (const [n, w] of Object.entries(E)) if ([0, 2].every(i => Math.abs(v[i] - (a * w[i] - b * w[i + 1])) < 1e-9 && Math.abs(v[i + 1] - (a * w[i + 1] + b * w[i])) < 1e-9)) return `$${s}${n}$`; };
    const nbp = r.dur ? r.ent(2, 3) : r.ent(1, 2), L = []; while (L.length < nbp) { const p = r.un(Object.keys(P)); if (p !== L.at(-1)) L.push(p); }
    const d = r.un(Object.keys(E)), pas = []; let v = E[d]; for (const p of L) { v = P[p](v); pas.push(`$${p}$ donne ${nommer(v)}`); }
    const bon = nommer(v), noms = Object.keys(E).flatMap(n => phases.map(p => `$${p[0]}${n}$`)), proche = noms.filter(n => n !== bon && n.replace('-i', '').replace('i', '').replace(/^\$-/, '$') === bon.replace('-i', '').replace('i', '').replace(/^\$-/, '$'));
    const simples = Object.keys(E).map(n => `$${n}$`).filter(n => n !== bon);
    // Deux écritures qui ne diffèrent que d'une phase globale sont le même état : on demande donc le vecteur exact.
    return choix(`On part de $${d}$ et on applique ${L.map(p => `$${p}$`).join(', puis ')}. Quel vecteur obtient-on, exactement ?`, bon, [...r.parmi(proche, 1), ...r.melange(simples), ...r.melange(proche)], `$X$ échange $\\ket0$ et $\\ket1$, $Z$ change le signe de $\\ket1$, $H$ échange $\\ket0 \\leftrightarrow \\ket+$ et $\\ket1 \\leftrightarrow \\ket-$, et $Y = iXZ$. Ici, en partant de $${d}$ : ${pas.join(', puis ')}.`);
  },
  quTable(r) {
    const n = r.oui(0.35) ? 2 : 3, k = n === 2 ? r.ent(2, 3) : r.ent(2, r.dur ? 4 : 3), G = [];
    while (G.length < k) {
      const f = r.melange([0, 1, 2].slice(0, n)), g = r.un(n === 2 ? [['cx', f[0], f[1]], ['cx', f[0], f[1]], ['swap', 0, 1], ['X', f[0]]] : [['cx', f[0], f[1]], ['cx', f[0], f[1]], ['ccx', ...f], ['swap', f[0], f[1]], ['cswap', ...f], ['X', f[0]]]);
      if (!G.length || mot(G.at(-1)) !== mot(g)) G.push(g);
    }
    const b = bitsDe(r.ent(1, (1 << n) - 1), n), s = mot(surBits(b, G)), noms = { cx: 'CNOT', ccx: 'Toffoli', swap: 'SWAP', cswap: 'Fredkin', X: '$X$' };
    let v = b; const pas = G.map(g => { v = surBits(v, [g]); return `${noms[g[0]]} → ${mot(v)}`; }).join(', ');
    if (r.oui(0.4)) return choix(`Ce circuit a rendu ${K(s)}, ligne du haut à gauche. Qu'avait-on envoyé ?`, K(mot(b)), [s, mot(surBits(bitsDe(parseInt(s, 2), n), G)), ...G.map((_, i) => mot(surBits(bitsDe(parseInt(s, 2), n), G.filter((_, j) => j !== i).reverse()))), ...r.melange(tousMots(n))].filter(x => x !== mot(b)).map(K), `Chacune de ces portes est son propre inverse : on remonte le circuit de droite à gauche. Vérification dans le bon sens : ${mot(b)}, ${pas}.`, dessin(n, G));
    return choix(`On envoie ${K(mot(b))} dans ce circuit, ligne du haut à gauche. Que ressort-il ?`, K(s), [mot(b), mot(surBits(b, [...G].reverse())), ...G.map((_, i) => mot(surBits(b, G.filter((_, j) => j !== i)))), mot([...surBits(b, G)].reverse()), ...r.melange(tousMots(n))].filter(x => x !== s).map(K), `Porte après porte : ${mot(b)}, ${pas}.`, dessin(n, G));
  },
  quBell(r) {
    const e = r.un(['00', '01', '10', '11']), nom = { '00': 'Φ⁺', '01': 'Ψ⁺', '10': 'Φ⁻', '11': 'Ψ⁻' }, F = t => `$${BELL[t]}$`, fig = dessin(2, [['H', 0], ['cx', 0, 1]]);
    const bilan = 'Le premier bit donne le signe, le second dit si les deux bits sont égaux ou différents.';
    const k = r.ent(0, 3);
    if (k === 0) return choix(`On envoie ${K(e)} dans ce circuit, ligne du haut à gauche. Qu'obtient-on ?`, F(nom[e]), Object.values(nom).filter(x => x !== nom[e]).map(F), bilan, fig);
    if (k === 1) return choix(`Ce circuit a produit ${F(nom[e])}. Quelle était l'entrée, ligne du haut à gauche ?`, K(e), Object.keys(nom).filter(x => x !== e).map(K), bilan, fig);
    if (k === 2) { const pr = r.oui(), q = r.ent(0, 1), eg = e[1] === '0', rep = eg ? q : 1 - q; return choix(`On partage ${F(nom[e])}. On mesure le ${pr ? 'premier' : 'second'} qubit et on lit ${q}. Que lira-t-on sur l'autre ?`, `${rep}, à coup sûr`, [`${1 - rep}, à coup sûr`, '0 ou 1, à égalité', '0 ou 1, selon l\'ordre des mesures'], `Il ne reste que le terme compatible avec ce qu'on a lu. Dans cet état, les deux bits sont toujours ${eg ? 'égaux' : 'différents'} ; le signe n'y change rien.`); }
    const g = r.un(['X', 'Z']), sur = r.ent(0, 1), [a, b] = [+e[0], +e[1]], arr = g === 'X' ? `${a}${b ^ 1}` : `${a ^ 1}${b}`;
    return choix(`On applique $${g}$ au ${sur ? 'second' : 'premier'} qubit de ${F(nom[e])}. Quel état obtient-on, à une phase globale près ?`, F(nom[arr]), Object.values(nom).filter(x => x !== nom[arr]).map(F), g === 'X' ? 'Inverser un des deux bits change « égaux » en « différents ». Le signe relatif reste le même.' : '$Z$ change le signe du terme où ce qubit vaut 1 : le signe relatif s\'inverse, les bits ne bougent pas.');
  },
  quIntrique(r) {
    const sep = r.oui(); let v;
    if (r.oui(0.5)) {
      // quatre signes, amplitudes ±1/2 : factorisable si et seulement si le produit des signes vaut +1
      do v = [1, 1, 1, 1].map(() => r.un([1, -1])); while ((v[0] * v[3] === v[1] * v[2]) !== sep || v[0] < 0);
    } else {
      do { const [p, q, s, t] = [r.ent(0, 3), r.ent(1, 3), r.ent(1, 3), r.ent(-2, 3)]; v = [p * s, p * t, q * s, q * t]; if (!sep) v[r.ent(0, 3)] += r.un([1, -1, 2]); } while ((v[0] * v[3] === v[1] * v[2]) !== sep || v.filter(x => x).length < 2 || v.find(x => x) < 0 || v.reduce((g, x) => pgcd(g, Math.abs(x)), 0) !== 1);
    }
    const et = lineaire(v.map((c, i) => [c, ket(mot(bitsDe(i, 2)))])), ad = v[0] * v[3], bc = v[1] * v[2];
    return choix(`À la normalisation près, un état vaut $${et}$. Est-il intriqué ?`, sep ? 'non, il se factorise' : 'oui, il est intriqué', [sep ? 'oui, il est intriqué' : 'non, il se factorise', 'on ne peut pas savoir sans le mesurer'], `Avec $a\\ket{00} + b\\ket{01} + c\\ket{10} + d\\ket{11}$, on compare $ad$ et $bc$ : $${v[0]} \\times ${v[3] < 0 ? `(${v[3]})` : v[3]} = ${ad}$ et $${v[1] < 0 ? `(${v[1]})` : v[1]} \\times ${v[2] < 0 ? `(${v[2]})` : v[2]} = ${bc}$. ${sep ? 'Égaux : l\'état est un produit de deux qubits.' : 'Différents : aucun produit de deux qubits ne donne cet état.'}`);
  },
  quEtapes(r) {
    const haut = r.oui(), dessus = ['H', 'X'], dessous = ['H', 'Z', 'S', 'T'], un = r.un(haut ? dessus : dessous), deux = r.un((haut ? dessous : dessus).filter(x => x !== un)), t = (g, h) => h ? `(${g} \\otimes I)` : `(I \\otimes ${g})`, C = '\\mathrm{CNOT}', p = r.ent(0, 2);
    const G = p === 0 ? [[un, haut ? 0 : 1], ['cx', 0, 1]] : p === 1 ? [['cx', 0, 1], [un, haut ? 0 : 1]] : [[un, haut ? 0 : 1], ['cx', 0, 1], [deux, haut ? 1 : 0]];
    const M = p === 0 ? [C, t(un, haut)] : p === 1 ? [t(un, haut), C] : [t(deux, !haut), C, t(un, haut)], I = p === 0 ? [C, t(un, !haut)] : p === 1 ? [t(un, !haut), C] : [t(deux, haut), C, t(un, !haut)];
    const F = m => `$${m.join(' \\, ')}$`;
    return choix(`${r.un(['Quelle matrice décrit ce circuit ?', 'Comment écrit-on ce circuit sous forme de matrice ?', 'Ce circuit revient à une seule matrice. Laquelle ?', 'On remplace ce circuit par un produit de matrices. Lequel ?'])} La ligne du haut est le premier facteur de $\\otimes$.`, F(M), [[...M].reverse(), I, [...I].reverse()].map(F), `On écrit chaque étape avec $\\otimes$, puis on multiplie en mettant la première étape tout à droite. ${haut ? `$${un}$ est sur la ligne du haut : $${un} \\otimes I$.` : `$${un}$ est sur la ligne du bas : $I \\otimes ${un}$.`}`, dessin(2, G));
  },
  quObservable(r) {
    const [a, b, n] = r.un([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [7, 24, 25], [24, 7, 25]]), neg = r.oui(0.4), et = `\\frac{${a}}{${n}}\\ket0 ${neg ? '-' : '+'} \\frac{${b}}{${n}}\\ket1`, d = n * n, z = (a * a - b * b) / d, x = (neg ? -1 : 1) * 2 * a * b / d;
    const o = r.un(['Z', 'X', 'p']);
    if (o === 'Z') return calcul(r, { q: `Un qubit vaut $${et}$. On le mesure un grand nombre de fois selon $Z$, en comptant $+1$ pour $\\ket0$ et $-1$ pour $\\ket1$. Quelle est la moyenne ?`, rep: +z.toFixed(3), tol: 0.03, faux: [-z, a * a / d, x, 0, (a - b) / n], e: `$\\frac{${a * a}}{${d}} - \\frac{${b * b}}{${d}} = ${tex(z)}$ : chaque valeur propre, pondérée par sa probabilité.` });
    if (o === 'X') return calcul(r, { q: `Un qubit vaut $${et}$. Que vaut la moyenne $\\bra\\psi X \\ket\\psi$ ?`, rep: +x.toFixed(3), tol: 0.03, faux: [-x, z, x / 2, 0, 1], e: `$X$ échange les deux coefficients : $\\bra\\psi X \\ket\\psi = 2\\alpha\\beta = 2 \\times \\frac{${a}}{${n}} \\times ${neg ? '\\left(-' : ''}\\frac{${b}}{${n}}${neg ? '\\right)' : ''} = ${tex(x)}$, pour des coefficients réels.` });
    const p = pc((1 + x) / 2);
    return calcul(r, { q: `Un qubit vaut $${et}$. On le mesure selon $X$. Quelle est la probabilité de lire $+1$ ?`, rep: p, u: '%', tol: 0.03, faux: [pc((1 - x) / 2), pc(a * a / d), pc(b * b / d), 50], e: `$+1$ correspond à $\\ket+$ : $\\left|\\braket{+|\\psi}\\right|^2 = \\frac12\\left(\\frac{${a}}{${n}} ${neg ? '-' : '+'} \\frac{${b}}{${n}}\\right)^2 = ${tex((1 + x) / 2)}$.` });
  },
  // ── Premiers algorithmes ───────────────────────────────────────────────────────────────
  quDeutsch(r) {
    const F = { 'x': [0, 1], 'x \\oplus 1': [1, 0], '1 - x': [1, 0], '0': [0, 0], '1': [1, 1], 'x \\oplus x': [0, 0], 'x \\land 1': [0, 1], 'x \\land 0': [0, 0], 'x \\lor 1': [1, 1], 'x \\lor 0': [0, 1], 'x(1 - x)': [0, 0], '1 \\oplus x \\oplus x': [1, 1], '\\lnot x': [1, 0], 'x^2': [0, 1] };
    const pourquoi = (f, [a, b]) => `$f(0) = ${a}$ et $f(1) = ${b}$ : la fonction ${a === b ? 'est constante, donc on lit 0' : 'n\'est pas constante, donc on lit 1'}. Le résultat vaut $f(0) \\oplus f(1)$.`, k = r.ent(0, 2);
    if (k === 0) { const f = r.un(Object.keys(F)), v = F[f], s = v[0] ^ v[1]; return choix(`L'oracle cache $f(x) = ${f}$, sur un bit. Que lit-on à la fin de l'algorithme de Deutsch-Jozsa ?`, `${s}, à coup sûr`, [`${1 - s}, à coup sûr`, '0 ou 1, à égalité', 'la valeur de $f(0)$, puis celle de $f(1)$'], pourquoi(f, v)); }
    if (k === 1) { const s = r.ent(0, 1), bons = Object.keys(F).filter(f => (F[f][0] ^ F[f][1]) === s), faux = Object.keys(F).filter(f => (F[f][0] ^ F[f][1]) !== s), f = r.un(bons), A = r.parmi(faux, 3), T = g => `$f(x) = ${g}$`; return choix(`À la fin de l'algorithme de Deutsch-Jozsa, on lit ${s}. Laquelle de ces fonctions ${r.un(['l\'oracle peut-il cacher', 'peut se trouver dans l\'oracle', 'est compatible avec ce résultat'])} ?`, T(f), A.map(T), pourquoi(f, F[f]) + ` Les trois autres ${s ? 'sont constantes' : 'ne sont pas constantes'}.`); }
    const G = r.un([[[], [0, 0]], [[['X', 1]], [1, 1]], [[['cx', 0, 1]], [0, 1]], [[['cx', 0, 1], ['X', 1]], [1, 0]], [[['X', 1], ['cx', 0, 1]], [1, 0]], [[['cx', 0, 1], ['cx', 0, 1]], [0, 0]], [[['X', 0], ['cx', 0, 1], ['X', 0]], [1, 0]], [[['X', 1], ['X', 1]], [0, 0]], [[['cx', 0, 1], ['X', 1], ['cx', 0, 1]], [1, 1]]].filter(g => g[0].length)), s = G[1][0] ^ G[1][1];
    return choix(`Voici l'intérieur d'un oracle : $x$ entre en haut, l'ancilla en bas. ${r.un(['Que lira-t-on à la fin de l\'algorithme de Deutsch-Jozsa', 'L\'algorithme de Deutsch-Jozsa s\'en sert une fois. Que lit-on'])} ?`, `${s}, à coup sûr`, [`${1 - s}, à coup sûr`, '0 ou 1, à égalité', 'cela dépend de $x$'], `Partons d'une ancilla à 0 : pour $x = 0$ elle finit à ${G[1][0]}, pour $x = 1$ à ${G[1][1]}. ${s ? '$f$ n\'est pas constante : on lit 1.' : '$f$ est constante : on lit 0.'}`, dessin(2, G[0], ['x', '']));
  },
  quBernstein(r) {
    // Au moins deux 1 ; à partir de cinq bits, jamais un seul 0.
    const n = r.ent(3, r.dur ? 6 : 5); let s; do s = bitsDe(r.ent(1, (1 << n) - 1), n); while (somme(s) < 2 || (n > 4 && somme(s) === n - 1));
    const L = s.flatMap((b, i) => b ? [i] : []), fig = dessin(n + 1, r.melange(L).map(i => ['cx', i, n])), S = mot(s), lignes = t => t.length ? 'lignes ' + t.map(i => i + 1).join(', ').replace(/, (\d)$/, ' et $1') : 'aucune ligne';
    const pourquoi = `Une CNOT par bit de $s$ égal à 1. Elles partent des ${lignes(L)} : ce sont les places des 1 dans ${S}.`;
    if (r.oui(0.6)) {
      const q = `Voici l'oracle d'un Bernstein-Vazirani, avec l'ancilla en bas. Quel secret de ${n} bits va-t-on lire, ligne du haut à gauche ?`;
      if (r.dur) return { type: 'texte', q, acceptes: [S], e: pourquoi, fig };
      return choix(q, S, [[...S].reverse().join(''), [...S].map(c => 1 - c).join(''), ...L.map(i => mot(s.map((b, j) => j === i ? 0 : b))), ...r.melange(tousMots(n))].filter(x => x !== S), pourquoi, fig);
    }
    const autres = [s.map((b, i) => 1 - b), [...s].reverse(), ...L.map(i => s.map((b, j) => j === i ? 0 : b)), ...s.map((_, i) => s.map((b, j) => j === i ? 1 : b)), ...s.map((_, i) => [...s.slice(i), ...s.slice(0, i)])].filter(v => somme(v) && mot(v) !== S).map(v => lignes(v.flatMap((b, i) => b ? [i] : [])).replace(/^lignes (\d+)$/, 'ligne $1'));
    return choix(`On veut cacher le secret $s = ${S}$ dans l'oracle d'un Bernstein-Vazirani, ligne du haut à gauche. De quelles lignes partent les CNOT vers l'ancilla ?`, lignes(L), [...new Set(autres)], pourquoi);
  },
  quPointe(r) {
    const n = r.ent(4, r.dur ? 7 : 5), s = bitsDe(r.ent(3, (1 << n) - 1), n), x = bitsDe(r.ent(3, (1 << n) - 1), n), c = somme(s.map((b, i) => b * x[i])), v = c % 2;
    const pq = `Les deux mots ont un 1 à la même place ${c} fois. ${c} est ${v ? 'impair' : 'pair'}`;
    if (r.oui(0.4)) return choix(`Que vaut $s \\cdot x \\bmod 2$, pour $s = ${mot(s)}$ et $x = ${mot(x)}$ ?`, String(v), [String(1 - v), ...[c, somme(s), somme(x)].filter(t => t > 1).map(String), '2', '3'], `${pq} : le résultat est ${v}.`);
    if (r.oui()) return choix(`On applique $H$ sur chaque qubit de ${K(mot(s))}. Quelle est l'amplitude de ${K(mot(x))} ?`, `$${v ? '-' : '+'}1/\\sqrt{${1 << n}}$`, [`$${v ? '+' : '-'}1/\\sqrt{${1 << n}}$`, `$${v ? '-' : '+'}1/${1 << n}$`, '$0$'], `Toutes les amplitudes ont la même taille, $1/\\sqrt{2^${n}}$, et le signe est $(-1)^{x \\cdot y}$. ${pq} : le signe est ${v ? '$-$' : '$+$'}.`);
    const T = tousMots(n).slice(1), f = w => pointe(s, [...w].map(Number)), bon = r.un(T.filter(w => f(w))), faux = r.parmi(T.filter(w => !f(w)), 3);
    return choix(`Un secret vaut $s = ${mot(s)}$. Pour lequel de ces mots a-t-on $s \\cdot x \\bmod 2 = 1$ ?`, bon, faux, `On compte les places où $s$ et $x$ valent 1 tous les deux : ${somme([...bon].map((b, i) => b * s[i]))} pour ${bon}, un nombre impair. Pour les autres, le compte est pair.`);
  },
  quRotation(r) {
    const ax = r.un(['X', 'Y', 'X', 'Y', 'Z']), k = r.un([2, 3, 4, 6, 8, 9, 10, 12]), d = r.ent(0, 1), fois = r.oui(0.35) && k <= 6 ? 2 : 1, t = fois * k * Math.PI / 12, bouge = ax === 'Z' ? 0 : Math.sin(t / 2) ** 2, p = pc(d ? 1 - bouge : bouge);
    return calcul(r, { q: `On part de $\\ket${d}$ et on applique ${fois === 2 ? 'deux fois ' : ''}$R_${ax}(${angTex(k)})$. Quelle est la probabilité de lire 1 ?`, rep: p, u: '%', tol: 0.03, faux: [pc(1 - (d ? 1 - bouge : bouge)), pc(Math.sin(t) ** 2), pc(Math.sin(k * Math.PI / 24) ** 2), 50, 0, 100], e: ax === 'Z' ? '$R_Z$ ne change que la phase devant $\\ket1$ : les probabilités de lire 0 ou 1 ne bougent pas.' : `${fois === 2 ? 'Deux rotations autour du même axe s\'ajoutent. ' : ''}La probabilité de basculer est $\\sin^2\\frac\\theta2 = ${tex(Math.sin(t / 2) ** 2)}$, avec la moitié de l'angle${d ? '. On partait de $\\ket1$ : on y reste avec la probabilité restante' : ''}.` });
  },
  quPhase(r) {
    const PH = ['1', 'e^{i\\pi/4}', 'i', 'e^{3i\\pi/4}', '-1', 'e^{5i\\pi/4}', '-i', 'e^{7i\\pi/4}'], NOM = { 0: 'I', 1: 'T', 2: 'S', 4: 'Z', 6: 'S^\\dagger', 7: 'T^\\dagger' }, val = { T: 1, S: 2, Z: 4 };
    const lots = r.parmi(['T', 'S', 'Z'], r.oui(0.35) ? 1 : 2).map(g => [g, g === 'Z' ? 1 : r.ent(1, g === 'T' ? 7 : 3)]); if (lots.length === 1 && lots[0][1] === 1) lots[0] = ['T', r.ent(2, 7)];
    const tot = somme(lots.map(([g, c]) => val[g] * c)) % 8, dit = lots.map(([g, c]) => `$${g}$ ${c === 1 ? 'une fois' : ['', '', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept'][c] + ' fois'}`).join(', puis ');
    const e = `On compte la phase en huitièmes de tour : $T$ vaut 1, $S$ vaut 2, $Z$ vaut 4. Ici : ${lots.map(([g, c]) => `${c} × ${val[g]}`).join(' + ')} = ${somme(lots.map(([g, c]) => val[g] * c))}${tot ? ` huitièmes, c'est-à-dire $${PH[tot]}$` : ' huitièmes : des tours complets, donc rien'}.`;
    if (NOM[tot] && r.oui(0.5)) return choix(`On applique ${dit}. À quelle porte cela revient-il ?`, `$${NOM[tot]}$`, r.melange(Object.values(NOM).filter(x => x !== NOM[tot])).map(x => `$${x}$`), e);
    return choix(`On applique ${dit}. Par quoi le coefficient de $\\ket1$ est-il multiplié ?`, `$${PH[tot]}$`, [`$${PH[(tot + 4) % 8]}$`, `$${PH[(8 - tot) % 8]}$`, ...r.melange(PH).map(x => `$${x}$`)], e);
  },
  quTeleport(r) {
    const [x, y] = r.un([['0{,}6', '0{,}8'], ['0{,}8', '0{,}6'], ['\\frac{5}{13}', '\\frac{12}{13}'], ['\\frac{12}{13}', '\\frac{5}{13}'], ['\\alpha', '\\beta'], ['\\frac{\\sqrt3}{2}', '\\frac12'], ['\\frac12', '\\frac{\\sqrt3}{2}'], ['0{,}28', '0{,}96'], ['0{,}96', '0{,}28']]), e = r.un(['00', '01', '10', '11']), nom = { '00': 'Φ⁺', '01': 'Ψ⁺', '10': 'Φ⁻', '11': 'Ψ⁻' };
    const B = { '00': `${x}\\ket0 + ${y}\\ket1`, '10': `${x}\\ket0 - ${y}\\ket1`, '01': `${x}\\ket1 + ${y}\\ket0`, '11': `${x}\\ket1 - ${y}\\ket0` }, C = { '00': 'rien du tout', '10': 'la porte $Z$', '01': 'la porte $X$', '11': 'les portes $X$ et $Z$' };
    const e1 = `Avec $\\Psi$, les deux coefficients arrivent échangés ; avec un signe $-$, le second change de signe.`, k = r.ent(0, 2);
    if (k === 0) return choix(`Alice téléporte $${x}\\ket0 + ${y}\\ket1$ avec une paire $\\Phi^+$. Elle mesure $${BELL[nom[e]]}$. Dans quel état est le qubit de Bob, avant toute correction ?`, `$${B[e]}$`, Object.keys(B).filter(j => j !== e).map(j => `$${B[j]}$`), e1);
    if (k === 1) return choix(`Alice téléporte $${x}\\ket0 + ${y}\\ket1$. Après sa mesure, le qubit de Bob vaut $${B[e]}$. Que doit-il appliquer ?`, C[e], Object.keys(C).filter(j => j !== e).map(j => C[j]), 'Des coefficients échangés demandent $X$, un signe $-$ demande $Z$. Un signe devant tout l\'état ne compte pas.');
    return choix(`Alice téléporte $${x}\\ket0 + ${y}\\ket1$ avec une paire $\\Phi^+$. Elle applique CNOT, puis $H$ sur le premier qubit, et lit ${e}. Que fait Bob ?`, C[e], Object.keys(C).filter(j => j !== e).map(j => C[j]), `Le premier bit donne le signe, donc $Z$ ; le second dit s'il faut échanger, donc $X$. Ici ${e} correspond à $${{ '00': '\\Phi^+', '01': '\\Psi^+', '10': '\\Phi^-', '11': '\\Psi^-' }[e]}$.`);
  },
  // ── RSA, Fourier, Simon, Shor ──────────────────────────────────────────────────────────
  quRsa(r) {
    const [p, q] = r.parmi([3, 5, 7, 11, 13, 17], 2).sort((a, b) => a - b), N = p * q, phi = (p - 1) * (q - 1), k = r.ent(0, 2), E = [3, 5, 7, 11, 13].filter(e => e < phi && pgcd(e, phi) === 1), e = k === 2 ? E[0] : r.un(E); let d = 1; while (e * d % phi !== 1) d++;
    if (k === 0) return calcul(r, { q: `RSA avec $p = ${p}$ et $q = ${q}$. Que vaut $\\varphi(N)$ ?`, rep: phi, faux: [N, N - 1, (p + 1) * (q + 1), p + q, N - p - q], e: `$(p - 1)(q - 1) = ${p - 1} \\times ${q - 1} = ${phi}$.` });
    if (k === 1) return calcul(r, { q: `RSA avec $N = ${N}$, donc $\\varphi(N) = ${phi}$, et $e = ${e}$. Quel est l'exposant secret $d$, entre 1 et ${phi} ?`, rep: d, faux: [phi - e, N - e, d + 2, d - 2, phi - d, d + phi / 2].filter(x => x > 0 && x < phi && e * x % phi !== 1), e: `Il faut $ed \\equiv 1 \\pmod{${phi}}$, et $${e} \\times ${d} = ${e * d} = ${(e * d - 1) / phi} \\times ${phi} + 1$.` });
    let P; do P = r.ent(2, Math.min(9, N - 2)); while (pgcd(P, N) !== 1); const C = puis(P, e, N);
    return calcul(r, { q: `RSA avec la clé publique $N = ${N}$, $e = ${e}$. Comment chiffre-t-on le message $P = ${P}$ ? Donne $C$.`, rep: C, faux: [P * e % N, puis(P, e, phi), puis(P, e + 1, N), puis(P, e - 1, N), N - C], e: `$C = ${P}^{${e}} \\bmod ${N} = ${C}$. On réduit modulo ${N} à chaque multiplication, pour garder de petits nombres.` });
  },
  quFourier(r) {
    const k = r.ent(0, 3);
    if (k === 0) {
      const n = r.ent(2, 3), N = 1 << n, a = r.ent(1, N - 1), j = r.ent(1, N - 1), h = a * j % N * (8 / N) % 8, PH = ['1', 'e^{i\\pi/4}', 'i', 'e^{3i\\pi/4}', '-1', 'e^{5i\\pi/4}', '-i', 'e^{7i\\pi/4}'];
      return choix(`La QFT envoie $\\ket k$ sur $\\frac{1}{\\sqrt{${N}}} \\sum_j e^{2i\\pi kj/${N}} \\ket j$. On part de $\\ket{${a}}$. Quelle est la phase devant $\\ket{${j}}$ ?`, `$${PH[h]}$`, [`$${PH[(8 - h) % 8]}$`, `$${PH[(h + 4) % 8]}$`, ...r.melange(PH.filter((_, i) => i % (8 / N) === 0 || i % 2 === 0)).map(x => `$${x}$`)], `$kj = ${a * j}$, soit ${a * j % N} modulo ${N} : la phase est $e^{2i\\pi \\times ${a * j % N}/${N}}$. Les tours complets ne comptent pas.`);
    }
    if (k === 1) { const n = r.ent(3, 12), quoi = r.ent(0, 1); return calcul(r, { q: `Le circuit de la QFT sur ${n} qubits contient ${n} portes $H$. Combien ${quoi ? 'de portes en tout, sans compter les échanges finaux' : 'de déphasages contrôlés'} ?`, rep: quoi ? n * (n + 1) / 2 : n * (n - 1) / 2, faux: [n * n, quoi ? n * (n - 1) / 2 : n * (n + 1) / 2, 2 * n, n * (n - 1), 1 << Math.min(n, 9)], e: `Le premier qubit reçoit ${n - 1} déphasages, le suivant ${n - 2}, et ainsi de suite : $${n}(${n} - 1)/2 = ${n * (n - 1) / 2}$${quoi ? `, plus les ${n} portes $H$` : ''}.` }); }
    if (k === 2) { const m = r.ent(2, 6), D = 1 << m; return calcul(r, { q: `Dans le circuit de la QFT, la porte $R_m$ ajoute une phase de $2\\pi/2^m$. De combien de degrés la phase tourne-t-elle avec $R_{${m}}$ ?`, rep: 360 / D, u: '°', tol: 0.02, faux: [720 / D, 180 / D, 360 / m, 180 / m, 90 / m], e: `$360 \\div 2^{${m}} = 360 \\div ${D}$.${m === 2 ? ' C\'est la porte $S$.' : m === 3 ? ' C\'est la porte $T$.' : ' Plus deux qubits sont éloignés dans le circuit, plus l\'angle est petit.'}` }); }
    const n = r.ent(2, 10), a = r.ent(1, (1 << n) - 1);
    return choix(`On applique la QFT à $\\ket{${a}}$, sur ${n} qubits, puis on mesure. Quelle est la probabilité de lire $\\ket0$ ?`, `$1/${1 << n}$`, [`$1/\\sqrt{${1 << n}}$`, '$0$', '$1$', `$1/${n}$`], `Partant d'un état de base, toutes les amplitudes ont le même module, $1/\\sqrt{${1 << n}}$ : seules les phases diffèrent. Mesurer tout de suite n'apprend rien.`);
  },
  quSimon(r) {
    const n = r.ent(3, r.dur ? 5 : 4), L = bitsDe(r.ent(1, (1 << n) - 1), n), T = tousMots(n), o = w => pointe(L, [...w].map(Number)), k = r.ent(0, 2);
    if (k === 0) { const bon = r.un(T.slice(1).filter(w => !o(w))), faux = r.parmi(T.filter(o), 3); return choix(`Une fonction a pour période cachée $L = ${mot(L)}$ : $f(x) = f(x \\oplus L)$. Lequel de ces mots l'algorithme de Simon peut-il rendre ?`, bon, faux, `Il faut $y \\cdot L = 0$ modulo 2. Pour ${bon}, les deux mots ont un 1 à la même place ${somme([...bon].map((b, i) => b * L[i]))} fois : c'est pair. Pour les autres, c'est impair.`); }
    if (k === 1) { const x = r.un(T), j = mot([...x].map((b, i) => b ^ L[i])); return choix(`$f(x) = f(x \\oplus L)$, avec $L = ${mot(L)}$. Quel autre mot a la même image que ${x} ?`, j, [mot([...j].map(b => 1 - b)), mot([...x].map(b => 1 - b)), mot(L), mot([...x].map((b, i) => b & L[i])), ...r.melange(T)].filter(w => w !== j && w !== x), `On inverse les bits de ${x} là où $L$ vaut 1 : ${x} ⊕ ${mot(L)} = ${j}.`); }
    // n - 1 équations indépendantes : il ne reste que 000…0 et L
    const base = []; const espace = B => { let S = new Set([0]); for (const b of B) S = new Set([...S].flatMap(v => [v, v ^ b])); return S; };
    for (const w of r.melange(T.slice(1).filter(w => !o(w)))) { const v = parseInt(w, 2); if (!espace(base).has(v)) base.push(v); if (base.length === n - 1) break; }
    const Y = base.map(v => mot(bitsDe(v, n))), ok = w => Y.every(y => !pointe([...y].map(Number), [...w].map(Number)));
    return choix(`L'algorithme de Simon a rendu ${Y.join(', ').replace(/, (\d+)$/, ' et $1')}. Quelle est la période cachée $L$ ?`, mot(L), r.melange(T.slice(1)).filter(w => !ok(w)), `$L$ doit vérifier $y \\cdot L = 0$ pour chaque mot lu. Avec ${n - 1} équations indépendantes sur ${n} bits, il ne reste que ${'0'.repeat(n)}, qu'on écarte, et ${mot(L)}.`);
  },
  quPeriode(r) {
    let N, a, t; do { N = r.un([15, 21, 33, 35, 39, 51, 55, 65]); a = r.ent(2, 13); t = 1; if (pgcd(a, N) === 1) while (puis(a, t, N) !== 1) t++; } while (pgcd(a, N) !== 1 || t < 2 || t > 12);
    const suite = Array.from({ length: t }, (_, i) => puis(a, i + 1, N));
    if (r.oui(0.35)) { const x = r.ent(t + 1, 6 * t + 5), v = puis(a, x, N); return calcul(r, { q: `$${a}^x \\bmod ${N}$ a pour période ${t}. Que vaut $${a}^{${x}} \\bmod ${N}$ ?`, rep: v, faux: [...new Set([...suite, x % t, a * x % N])].filter(z => z !== v), e: `$${x} = ${Math.floor(x / t)} \\times ${t}${x % t ? ` + ${x % t}` : ''}$, donc $${a}^{${x}} \\equiv ${x % t ? `${a}^{${x % t}} \\equiv ` : ''}${v} \\pmod{${N}}$. Tous les multiples de la période disparaissent.` }); }
    return calcul(r, { q: `Quelle est la période $r$ de $${a}^x \\bmod ${N}$, c'est-à-dire le plus petit $r > 0$ tel que $${a}^r \\equiv 1$ ?`, rep: t, faux: [t * 2, t + 1, t - 1, t / 2, a, 2, 4, 6].filter(x => Number.isInteger(x) && x > 1), e: `Les puissances successives : ${suite.join(', ')}. On retombe sur 1 au bout de ${t}.` });
  },
  quFacteurs(r) {
    let N, p, q, a, t, m; do { [p, q] = r.parmi([3, 5, 7, 11, 13, 17, 19], 2).sort((x, y) => x - y); N = p * q; a = r.ent(2, Math.min(N - 2, 30)); t = 0; if (N >= 21 && pgcd(a, N) === 1) { t = 1; while (puis(a, t, N) !== 1) t++; } m = t ? puis(a, t >> 1, N) : 0; } while (t < 2 || t > 40);
    const sorte = t % 2 ? 'impaire' : m === N - 1 ? 'moins' : 'bon';
    if (sorte !== 'bon' || r.oui(0.3)) { const R = { bon: 'oui, avec $\\mathrm{pgcd}(a^{r/2} \\pm 1, N)$', impaire: 'non, car $r$ est impaire', moins: 'non, car $a^{r/2} \\equiv -1$' }; return choix(`On factorise $N = ${N}$ avec $a = ${a}$. La période vaut $r = ${t}$${t % 2 ? '' : `, et $${a}^{${t / 2}} \\equiv ${m} \\pmod{${N}}$`}. Peut-on en tirer les facteurs ?`, R[sorte], [...Object.values(R).filter(x => x !== R[sorte]), 'non, car $a$ est trop petit'], { bon: `$r$ est paire et ${m} n'est pas $-1$ : $\\mathrm{pgcd}(${m - 1}, ${N}) = ${pgcd(m - 1, N)}$ et $\\mathrm{pgcd}(${m + 1}, ${N}) = ${pgcd(m + 1, N)}$.`, impaire: 'On ne peut pas prendre $r/2$ : on recommence avec un autre $a$.', moins: `${m} vaut $-1$ modulo ${N} : les PGCD ne donnent que 1 et ${N}. On recommence avec un autre $a$.` }[sorte]); }
    const plus = r.oui(), v = pgcd(plus ? m + 1 : m - 1, N);
    return calcul(r, { q: `Pour factoriser $N = ${N}$, on a trouvé $${a}^{${t}} \\equiv 1$ et $${a}^{${t / 2}} \\equiv ${m} \\pmod{${N}}$. Quel facteur donne $\\mathrm{pgcd}(${m} ${plus ? '+' : '-'} 1, N)$ ?`, rep: v, faux: [1, N / v, plus ? m + 1 : m - 1, t / 2, N, a].filter(x => x > 0), e: `$\\mathrm{pgcd}(${plus ? m + 1 : m - 1}, ${N}) = ${v}$, et $${N} = ${p} \\times ${q}$. L'autre signe donne l'autre facteur.` });
  },
  quFraction(r) {
    const developper = (a, b) => { const c = []; while (b) { c.push(Math.floor(a / b)); [a, b] = [b, a % b]; } return c; }, reduites = c => { let [h0, h1, k0, k1] = [0, 1, 1, 0]; return c.map(x => { [h0, h1] = [h1, x * h1 + h0]; [k0, k1] = [k1, x * k1 + k0]; return [h1, k1]; }); }, F = ([h, k]) => k === 1 ? String(h) : `${h}/${k}`;
    if (r.oui(0.6)) {
      // Seulement des périodes que N peut vraiment avoir ; 2^T > N² garantit que la bonne fraction sort du développement.
      const ordres = { 15: [4], 21: [3, 6], 33: [5, 10], 35: [3, 4, 6, 12], 39: [3, 4, 6, 12] };
      let N, t, l, T, m, R; do { N = r.un([15, 21, 21, 33, 35, 39]); t = r.un(ordres[N]); l = r.ent(1, t - 1); T = N <= 21 ? 9 : 11; m = Math.round(l * 2 ** T / t); R = reduites(developper(m, 2 ** T)); } while (pgcd(l, t) !== 1 || R.length < 3 || R.length > 8 || R.filter(x => x[1] < N).at(-1)[1] !== t);
      const D = R.map(x => x[1]);
      return calcul(r, { q: `On factorise ${N}. La mesure donne ${m} sur ${2 ** T}, qu'on approche par ${R.map(F).join(', ').replace(/, ([^,]+)$/, ' puis $1')}. La période est plus petite que ${N}. Laquelle lit-on ?`, rep: t, faux: [...D.filter(d => d !== t && d > 1), l, t * 2, t - 1, t + 1].filter(x => x > 0), e: `On garde la dernière fraction dont le dénominateur reste plus petit que ${N} : c'est ${l}/${t}. Il reste à vérifier que $a^{${t}} \\equiv 1$.` });
    }
    const c = [r.ent(0, 3), r.ent(2, 9), ...(r.oui(0.6) ? [r.ent(2, 6)] : [])], v = reduites(c).at(-1), inv = reduites([c[0], ...c.slice(1).reverse()]).at(-1), autre = reduites([...c.slice(0, -1), c.at(-1) + 1]).at(-1);
    return choix(`Quelle fraction s'écrit $[${c[0]} ; ${c.slice(1).join(', ')}]$ en fraction continue ?`, F(v), [F(inv), F([v[1], v[0] || 1]), F(autre), F([c[0] * c[1] + 1, c[1] + 1]), F([v[0] + 1, v[1]]), F([v[0], v[1] + 1])].filter(x => x !== F(v)), c.length === 2 ? `$${c[0]} + \\frac{1}{${c[1]}} = \\frac{${v[0]}}{${v[1]}}$.` : `$${c[0]} + \\cfrac{1}{${c[1]} + \\cfrac{1}{${c[2]}}} = \\frac{${v[0]}}{${v[1]}}$ : on calcule en partant du bas.`);
  },
  // ── Grover ─────────────────────────────────────────────────────────────────────────────
  quMoyenne(r) {
    if (r.oui(0.5)) {
      let A; do { const c = r.ent(1, 7); A = r.oui(0.6) ? [c, c, c, c] : [c, r.ent(0, 7), r.ent(0, 7), c]; A[r.ent(0, 3)] = -r.ent(1, 7); } while (somme(A) % 4 || somme(A) === 0 || new Set(A).size < 2);
      const m = somme(A) / 4, c = r.un([...new Set(A)]), v = 2 * m - c;
      return calcul(r, { q: `À un facteur près, quatre amplitudes valent ${A.map(x => nb(x)).join(', ').replace(/, ([^,]+)$/, ' et $1')}. L'opérateur de diffusion renverse chacune autour de leur moyenne. Que devient l'amplitude ${nb(c)} ?`, rep: v, faux: [m - c, c - 2 * m, -c, m, 2 * m + c, v + 1, v - 1], e: `La moyenne vaut ${nb(m)}, et $c$ devient $2 \\times ${m < 0 ? `(${tex(m)})` : tex(m)} - ${c < 0 ? `(${tex(c)})` : tex(c)} = ${tex(v)}$.` });
    }
    const N = r.un([4, 8, 16, 32]), a = r.ent(1, 5), sol = r.oui(0.65), m = a * (N - 2) / N, v = sol ? 2 * m + a : 2 * m - a;
    return calcul(r, { q: `Grover sur ${N} cas, avec une seule solution : à un facteur près, toutes les amplitudes valent ${a}. L'oracle puis la diffusion agissent une fois. Que vaut ensuite l'amplitude ${sol ? 'de la solution' : 'd\'un des autres cas'} ?`, rep: +v.toFixed(4), tol: 0.02, fmt: x => nb(x, 4), faux: [sol ? 2 * m - a : 2 * m + a, m, 2 * m, a, 2 * a, 3 * a, a * Math.sqrt(N)].map(x => +x.toFixed(4)), e: `Après l'oracle, la solution vaut $-${a}$ et la moyenne ${nb(m, 4)}. Le miroir donne $2 \\times ${tex(m, 4)} ${sol ? '+' : '-'} ${a} = ${tex(v, 4)}$.` });
  },
  quTours(r) {
    const k = r.ent(0, 2);
    if (k === 0) { const f = r.un([4, 9, 16, 25, 100, 10000]), N = r.un([1000, 10000, 1e6, 5e6]), s = Math.sqrt(f); return calcul(r, { q: `Une recherche de Grover passe de ${nb(N)} à ${nb(N * f)} cas, toujours avec une solution. Par combien le nombre de tours est-il multiplié ?`, rep: s, faux: [f, f / 2, Math.log2(f), s * 2, 2, 1].filter(x => x >= 1).map(x => +x.toFixed(1)), e: `Le nombre de tours suit $\\sqrt N$, et $\\sqrt{${nb(f)}} = ${nb(s)}$.`.replace(/\u202f/g, '\\,') }); }
    const n = r.ent(6, 20), N = 2 ** n, sol = k === 2 ? r.un([2, 4, 5, 10, 16]) : 1, m = Math.floor(Math.PI / 4 * Math.sqrt(N / sol));
    if (N / sol < 40) return calcul(r, { q: `Grover cherche une solution parmi $2^{${n}}$ cas. Combien de tours faut-il, environ ?`, rep: Math.floor(Math.PI / 4 * Math.sqrt(N)), tol: 0.07, faux: [Math.round(Math.sqrt(N) * 2), N / 2, N, N / 4], e: `$\\frac\\pi4 \\sqrt{2^{${n}}} \\approx ${Math.floor(Math.PI / 4 * Math.sqrt(N))}$.` });
    return calcul(r, { q: `Grover cherche ${sol === 1 ? 'une solution' : `une des ${sol} solutions`} parmi $2^{${n}}$ cas, soit ${nb(N)}. Combien de tours faut-il, environ ?`, rep: m, tol: Math.max(0.06, 1.5 / m), faux: [Math.round(Math.sqrt(N) * (sol === 1 ? 2 : 1)), Math.round(N / 2 / sol), n, Math.round(Math.PI / 4 * N / sol), Math.round(Math.PI / 4 * Math.sqrt(N) / sol)].filter(x => Math.abs(x - m) > m / 4), e: `$\\frac\\pi4 \\sqrt{${sol === 1 ? `2^{${n}}` : `2^{${n}}/${sol}`}} \\approx ${tex(m, 9)}$. ${sol === 1 ? 'Au hasard, il faudrait la moitié des cas en moyenne.' : 'Plusieurs solutions : on s\'arrête plus tôt, sinon on dépasse.'}` });
  },
  quGroverProba(r) {
    const N = r.un([4, 8, 16, 32, 64]), t = Math.asin(1 / Math.sqrt(N)), best = Math.floor(Math.PI / 4 / t), m = r.ent(1, Math.min(5, best + 2)), P = j => pc(Math.sin((2 * j + 1) * t) ** 2), deg = x => nb(+(x * 180 / Math.PI).toFixed(1));
    return calcul(r, { q: `Grover sur ${N} cas, une seule solution : $\\sin\\theta = 1/\\sqrt{${N}}$, soit $\\theta \\approx ${tex(+(t * 180 / Math.PI).toFixed(2), 4)}°$. Quelle est la probabilité de la lire après ${m} tour${m > 1 ? 's' : ''} ?`, rep: P(m), u: '%', tol: 0.03, faux: [P(m + 1), P(m - 1), pc(m / N), pc(Math.sin(m * t) ** 2), +(100 - P(m)).toFixed(1)], e: `$\\sin^2\\left((2 \\times ${m} + 1)\\theta\\right) = \\sin^2(${tex(+((2 * m + 1) * t * 180 / Math.PI).toFixed(1), 4)}°)$. ${(2 * m + 1) * t > Math.PI / 2 + t ? 'On a trop tourné : la solution s\'éloigne.' : m === best ? 'On ne peut guère faire mieux.' : 'Il reste des tours à faire.'}` });
  },
  // ── Clés et erreurs ────────────────────────────────────────────────────────────────────
  quBB84(r) {
    const B = ['01', '+−'], etat = (b, x) => b ? (x ? '\\ket-' : '\\ket+') : `\\ket${x}`, nomB = b => b ? '$(\\ket+, \\ket-)$' : '$(\\ket0, \\ket1)$', k = r.ent(0, 5);
    if (k <= 1) {
      const n = r.dur ? 7 : 6; let x, a, b, cle; do { x = bitsDe(r.ent(0, (1 << n) - 1), n); a = bitsDe(r.ent(1, (1 << n) - 2), n); b = bitsDe(r.ent(1, (1 << n) - 2), n); cle = mot(x.filter((_, i) => a[i] === b[i])); } while (cle.length < 3 || cle.length > 5 || new Set(cle).size < 2);
      const fig = table(['', ...x.map((_, i) => i + 1)], [['bits d\'Alice', ...x], ['bases d\'Alice', ...a.map(i => B[i])], ['bases de Bob', ...b.map(i => B[i])]]), q = `BB84, ${n} photons, sans espion. Alice a tiré les bits ${mot(x)}. Quelle clé reste-t-il ?`, e = `On garde les colonnes où les deux bases sont identiques : ${x.flatMap((_, i) => a[i] === b[i] ? [i + 1] : []).join(', ')}. Bob y a lu exactement les bits d'Alice.`;
      if (r.dur) return { type: 'texte', q, acceptes: [cle], e, fig };
      return choix(q, cle, [mot(x.filter((_, i) => a[i] !== b[i])), cle.slice(0, -1) + (1 - cle.at(-1)), [...cle].map(c => 1 - c).join(''), (1 - cle[0]) + cle.slice(1), mot(x)].filter(c => c.length > 1 && c !== cle), e, fig);
    }
    if (k === 2) { const n = r.ent(2, 20) * 40, f = r.un([2, 4]); return calcul(r, { q: `BB84 : Alice envoie ${nb(n)} photons. Après la comparaison des bases, Alice et Bob sacrifient ${f === 2 ? 'la moitié' : 'le quart'} des bits restants pour chercher Eve. Combien de bits de clé leur reste-t-il, en moyenne ?`, rep: f === 2 ? n / 4 : n * 3 / 8, faux: [n / 2, n / 8, n, n * 3 / 4], e: `Une base sur deux coïncide : ${nb(n / 2)} bits. On en sacrifie ${f === 2 ? 'la moitié' : 'le quart'} : il en reste ${nb(f === 2 ? n / 4 : n * 3 / 8)}.` }); }
    if (k === 3) { const x = r.ent(0, 1), b = r.ent(0, 1), s = r.ent(0, 1); return choix(`BB84 : Alice code le bit ${x} dans la base ${nomB(b)}, et Bob mesure dans la base ${nomB(s)}. Sans espion, que peut-il lire ?`, b === s ? `$${etat(s, x)}$, à coup sûr` : `$${etat(s, 0)}$ ou $${etat(s, 1)}$, à égalité`, [b === s ? `$${etat(s, 0)}$ ou $${etat(s, 1)}$, à égalité` : `$${etat(s, x)}$, à coup sûr`, `$${etat(s, 1 - x)}$, à coup sûr`, `$${etat(1 - s, x)}$, à coup sûr`], b === s ? `Même base : Bob lit exactement l'état envoyé, $${etat(b, x)}$.` : `Alice a envoyé $${etat(b, x)}$, qui est à mi-chemin entre les deux états de l'autre base : le résultat est au hasard, et ce bit sera jeté.`); }
    // Eve s'interpose
    const x = r.ent(0, 1), b = r.ent(0, 1), eve = r.ent(0, 1), sur = eve === b;
    return choix(`BB84 : Alice envoie $${etat(b, x)}$. Eve mesure le photon dans la base ${nomB(eve)}, puis le laisse filer. Bob mesure dans la base ${nomB(b)}. Que lit-il ?`, sur ? `$${etat(b, x)}$, à coup sûr` : `$${etat(b, 0)}$ ou $${etat(b, 1)}$, à égalité`, [sur ? `$${etat(b, 0)}$ ou $${etat(b, 1)}$, à égalité` : `$${etat(b, x)}$, à coup sûr`, `$${etat(b, 1 - x)}$, à coup sûr`, `$${etat(1 - b, x)}$, à coup sûr`], sur ? 'Eve a choisi la bonne base : sa mesure n\'a rien changé, et personne ne peut la repérer sur ce bit.' : 'La mesure d\'Eve a fait basculer le photon dans l\'autre base. Bob lit alors au hasard : une fois sur deux, son bit est faux, et c\'est ce qui trahit Eve.');
  },
  quSyndrome(r) {
    const S = ['00', '10', '11', '01'], Q = ['aucun', 'le premier', 'le deuxième', 'le troisième'], mots = i => i ? [[0, 0, 0].map((b, j) => j === i - 1 ? 1 : b), [1, 1, 1].map((b, j) => j === i - 1 ? 0 : b)].map(mot) : ['000', '111'];
    const cadre = 'L\'ancilla $s_1$ compare les qubits 1 et 2, l\'ancilla $s_2$ les qubits 2 et 3.', i = r.ent(0, 3), k = r.ent(0, 4), pourquoi = `$s_1$ vaut 1 si les qubits 1 et 2 diffèrent, $s_2$ si les qubits 2 et 3 diffèrent. ${['Aucun n\'a basculé : tous sont égaux.', 'Le premier n\'est comparé qu\'une fois, par $s_1$.', 'Celui du milieu est comparé deux fois : les deux ancillas s\'allument.', 'Le troisième n\'est comparé qu\'une fois, par $s_2$.'][i]}`;
    if (k === 0) return choix(`${cadre} ${i ? `Une erreur $X$ frappe ${Q[i]} qubit` : 'Aucune erreur ne se produit'}. Que lit-on, dans l'ordre $s_1 s_2$ ?`, S[i], S.filter(x => x !== S[i]), pourquoi);
    if (k === 1) return choix(`Code à trois qubits. ${cadre} On lit $s_1 s_2 = ${S[i]}$. Quel qubit faut-il corriger ?`, Q[i], Q.filter(x => x !== Q[i]), pourquoi);
    if (k === 2) return choix(`$\\alpha\\ket{000} + \\beta\\ket{111}$ est devenu $\\alpha\\ket{${mots(i)[0]}} + \\beta\\ket{${mots(i)[1]}}$. ${cadre} Que lit-on, dans l'ordre $s_1 s_2$ ?`, S[i], S.filter(x => x !== S[i]), `Les deux termes donnent la même réponse, donc la mesure n'abîme pas la superposition. ${pourquoi}`);
    const j = r.ent(1, 3), A = [1, 2, 3].filter(x => x !== j), s = [A.includes(1) !== A.includes(2), A.includes(2) !== A.includes(3)].map(Number).join('');
    if (k === 3) return choix(`Code à trois qubits : cette fois, les qubits ${A.join(' et ')} basculent tous les deux. Que fait la correction ?`, `elle retourne le qubit ${j}, et le résultat est faux`, [`elle retourne les qubits ${A.join(' et ')}, et tout est réparé`, `elle retourne le qubit ${A[0]}, et le résultat est faux`, 'elle ne voit rien'], `Le syndrome ${s} est celui d'une erreur seule sur le qubit ${j}. La correction finit de basculer les trois : on a échangé $\\ket{000}$ et $\\ket{111}$ sans le savoir.`);
    const b = r.ent(0, 1), w = [b, b, b]; if (i) w[i - 1] ^= 1;
    return choix(`Avec le code à trois qubits, on lit directement les trois qubits : ${mot(w)}. Quel bit avait-on codé, s'il y a eu une erreur au plus ?`, String(b), [String(1 - b), 'on ne peut pas savoir', mot(w)], `On garde la valeur majoritaire. ${i ? `Le qubit ${i} est seul de son avis.` : 'Ici, tous sont d\'accord.'}`);
  },
  quEchec(r) {
    const p = r.un([1, 2, 3, 4, 5, 8, 10, 15, 20, 25, 30, 40]) / 100, k = r.ent(0, 3), V = [3 * p ** 2 - 2 * p ** 3, 3 * p * (1 - p) ** 2, (1 - p) ** 3, 1 - 3 * p ** 2 + 2 * p ** 3], x = V[k], f = v => +(100 * v).toPrecision(3);
    return calcul(r, { q: `Chacun des trois qubits physiques bascule avec une probabilité de ${nb(100 * p)}\u202f%. Quelle est la probabilité ${['que le code à trois qubits se trompe', 'd\'avoir exactement une erreur', 'de n\'avoir aucune erreur', 'que le code à trois qubits rende la bonne valeur'][k]} ?`, rep: f(x), u: '%', tol: 0.03, faux: [f(p), f(1 - p), ...V.map(f), f(3 * p), f(p ** 2)].filter(v => v >= f(x) / 40 && v < 100), e: `${['$3p^2(1 - p) + p^3 = 3p^2 - 2p^3$ : deux erreurs ou trois', '$3p(1 - p)^2$ : trois places possibles pour l\'erreur', '$(1 - p)^3$ : aucun des trois ne bascule', '$1 - 3p^2 + 2p^3$ : aucune erreur, ou une seule'][k]}. Avec $p = ${tex(p)}$, on trouve ${nb(f(x))}\u202f%.` });
  },
  // ── Calcul analogique et optimisation ──────────────────────────────────────────────────
  quNiveau(r) {
    const k = r.ent(0, 2);
    if (k < 2) {
      const n = r.oui(0.4) && k === 0 ? 3 : 2, T = tousMots(n), E = r.parmi(Array.from({ length: 14 }, (_, i) => i - 6), T.length), tri = [...E].sort((a, b) => a - b), bas = T[E.indexOf(tri[0])], fig = table(['mot', ...T.map(t => t)], [['énergie', ...E.map(x => nb(x))]]);
      if (k === 0) return choix(`Un hamiltonien $H_P$ est diagonal, et ses énergies pour ${T.slice(0, 3).join(', ')}… sont ${E.slice(0, 3).map(x => nb(x)).join(', ')}… On passe assez lentement de $H_B$ à $H_P$, puis on mesure. Que lit-on ?`, bas, [T[E.indexOf(tri.at(-1))], T[E.indexOf([...E].sort((a, b) => Math.abs(a) - Math.abs(b))[0])], T[E.indexOf(tri[1])], ...r.melange(T)].filter(t => t !== bas), `On reste dans l'état de plus basse énergie : ici ${nb(tri[0])}, pour ${bas}. Une énergie négative est plus basse que zéro.`, fig);
      return calcul(r, { q: `Les énergies d'un hamiltonien diagonal sont ${E.map(x => nb(x)).join(', ').replace(/, ([^,]+)$/, ' et $1')}. Quel est l'écart entre l'état fondamental et le niveau suivant ?`, rep: tri[1] - tri[0], faux: [tri.at(-1) - tri[0], tri[2] - tri[0], Math.abs(tri[0]), Math.abs(tri[1]), tri[2] - tri[1]].filter(x => x > 0), e: `Les deux plus basses sont ${nb(tri[0])} et ${nb(tri[1])}. Plus cet écart est petit, plus il faut aller lentement.` });
    }
    const n = 3, h = Array.from({ length: n }, () => r.ent(1, 5) * r.un([1, -1])), w = mot(h.map(x => x > 0 ? 1 : 0)), d = lineaire(h.map((c, i) => [c, `Z_${i + 1}`]));
    return choix(`$H_P = ${d}$, où $Z$ vaut $+1$ sur $\\ket0$ et $-1$ sur $\\ket1$. Quel est l'état fondamental, qubit 1 à gauche ?`, w, [[...w].map(c => 1 - c).join(''), [...w].reverse().join(''), '000', '111', ...r.melange(tousMots(n))].filter(t => t !== w), `Chaque terme se règle seul : devant un coefficient positif, on veut $Z = -1$, donc le bit 1 ; devant un négatif, le bit 0. L'énergie vaut ${nb(-somme(h.map(Math.abs)))}.`);
  },
  quMelange(r) {
    if (r.oui(0.35)) { const T = r.un([10, 20, 40, 50, 80]), f = r.un([1, 2, 3, 4]) / 5, hb = r.oui(); return calcul(r, { q: `$H(t) = \\left(1 - \\frac tT\\right) H_B + \\frac tT H_P$, avec $T = ${T}$ µs. À $t = ${tex(T * f)}$ µs, quel est le poids de $${hb ? 'H_B' : 'H_P'}$ ?`, rep: pc(hb ? 1 - f : f), u: '%', faux: [pc(hb ? f : 1 - f), 50, 100, 25, 10], e: `$t/T = ${tex(f)}$. On glisse de $H_B$ vers $H_P$ : le poids du premier baisse, celui du second monte.` }); }
    const s = r.un([0.25, 0.5, 0.75, 0.2, 0.8]), a = r.un([-8, -4, 4, 8, 0]), b = r.un([-12, -4, 4, 12].filter(x => x !== a)), M = (p, q, o) => `$\\begin{pmatrix} ${tex(+p.toFixed(3))} & ${tex(+o.toFixed(3))} \\\\ ${tex(+o.toFixed(3))} & ${tex(+q.toFixed(3))} \\end{pmatrix}$`;
    return choix(`$H = (1 - s) H_B + s H_P$, avec $H_B = \\begin{pmatrix} 0 & -1 \\\\ -1 & 0 \\end{pmatrix}$ et $H_P = \\begin{pmatrix} ${a} & 0 \\\\ 0 & ${b} \\end{pmatrix}$. Que vaut $H$ pour $s = ${tex(s)}$ ?`, M(s * a, s * b, s - 1), [M(a * (1 - s), b * (1 - s), -s), M(s * a, s * b, 1 - s), M(a, b, -1), M(s * a, s * b, -1), M(s * a, s * b, 0)], `$H_P$ est multiplié par ${nb(s)}, $H_B$ par ${nb(+(1 - s).toFixed(2))}. Les cases hors de la diagonale viennent de $H_B$ : ce sont elles qui permettent de passer d'un bit à l'autre.`);
  },
  quCoupe(r) {
    const k = r.ent(0, 2);
    if (k === 2) {
      const n = 4, W = Array.from({ length: n }, () => Array(n).fill(0)); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) W[i][j] = W[j][i] = r.ent(0, 5);
      let x; do x = bitsDe(r.ent(1, 14), n); while (somme(x) === 0); const c = v => { let t = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) t += W[i][j] * v[i] * (1 - v[j]); return t; }, C = c(x), tot = somme(W.flat()) / 2, de = (i, j) => W[i][j], ar = x.flatMap((a, i) => x.map((b, j) => a && !b ? de(i, j) : null)).filter(t => t !== null);
      return calcul(r, { q: `Les poids des arêtes entre quatre sommets sont ${matriceTex(W)} On met dans le même groupe les sommets où $x = (${x.join(', ')})$ vaut 1. Quel est le poids de la coupe ?`, rep: C, faux: [tot - C, tot, C * 2, C + 1, C - 1].filter(t => t >= 0), e: `On additionne $W_{ij}$ pour $x_i = 1$ et $x_j = 0$ : ${ar.join(' + ')} = ${C}. Les arêtes à l'intérieur d'un groupe ne comptent pas.` });
    }
    const n = r.ent(4, r.dur ? 6 : 5), A = graphauHasard(r, n, r.ent(n, Math.min(n + 3, n * (n - 1) / 2))), val = m => A.filter(([a, b]) => ((m >> a) ^ (m >> b)) & 1).length;
    if (k === 0) { const m = r.ent(1, (1 << n) - 2), G = [1, 0].map(v => Array.from({ length: n }, (_, i) => i).filter(i => ((m >> i) & 1) === v).map(i => i + 1).join(', ')), c = val(m); return calcul(r, { q: `On coupe ce graphe en deux groupes : {${G[0]}} et {${G[1]}}. Combien d'arêtes sont coupées ?`, rep: c, faux: [A.length - c, A.length, c + 1, c - 1, c + 2].filter(t => t >= 0), e: `On compte les arêtes dont les deux bouts sont dans des groupes différents${c ? ' : ' + A.filter(([a, b]) => ((m >> a) ^ (m >> b)) & 1).map(([a, b]) => `${a + 1}–${b + 1}`).join(', ') : ''}.`, fig: graphe({ n, aretes: A }) }); }
    let best = 0, qui = 0; for (let m = 0; m < 1 << n; m++) if (val(m) > best) { best = val(m); qui = m; }
    return calcul(r, { q: `Ce graphe a ${n} sommets et ${A.length} arêtes : ${A.map(([a, b]) => `${a + 1}–${b + 1}`).join(', ')}. Quelle est la taille de sa coupe maximale ?`, rep: best, faux: [A.length, best - 1, best + 1, best - 2, n].filter(t => t > 0), e: `Par exemple avec {${Array.from({ length: n }, (_, i) => i).filter(i => (qui >> i) & 1).map(i => i + 1).join(', ')}} d'un côté et le reste de l'autre. ${best === A.length ? 'Toutes les arêtes sont coupées : le graphe n\'a pas de cycle impair.' : 'Un cycle impair laisse toujours au moins une arête non coupée.'}`, fig: graphe({ n, aretes: A }) });
  },
  quMis(r) {
    const n = r.ent(5, r.dur ? 7 : 6), A = graphauHasard(r, n, r.ent(n - 1, n + 2)), fig = graphe({ n, aretes: A }), libre = m => !A.some(([a, b]) => (m >> a) & 1 && (m >> b) & 1), S = m => Array.from({ length: n }, (_, i) => i).filter(i => (m >> i) & 1), E = m => '{' + S(m).map(i => i + 1).join(', ') + '}', tous = Array.from({ length: 1 << n }, (_, m) => m), max = Math.max(...tous.filter(libre).map(m => S(m).length)), ex = tous.find(m => libre(m) && S(m).length === max), k = r.ent(0, 2), dit = `Graphe à ${n} sommets, d'arêtes ${A.map(([a, b]) => `${a + 1}–${b + 1}`).join(', ')}.`;
    if (k === 0) return calcul(r, { q: `${dit} Combien de sommets compte son plus grand ensemble indépendant ?`, rep: max, faux: [max + 1, max - 1, n - max, max + 2].filter(t => t > 0), e: `Par exemple ${E(ex)} : aucune arête entre eux, et on ne peut pas en ajouter un de plus.`, fig });
    if (k === 1) return calcul(r, { q: `${dit} Combien de sommets faut-il au minimum pour toucher toutes les arêtes ?`, rep: n - max, faux: [max, n - max + 1, n - max - 1, A.length].filter(t => t > 0), e: `C'est la couverture par sommets : le complément d'un plus grand ensemble indépendant. ${n} − ${max} = ${n - max}.`, fig });
    const t = Math.min(3, max), bon = r.un(tous.filter(m => S(m).length === t && libre(m))), faux = r.parmi(tous.filter(m => S(m).length === t && !libre(m)), 3);
    return choix(`${dit} Lequel de ces groupes est un ensemble indépendant ?`, E(bon), faux.map(E), `Aucune arête ne relie deux sommets de ${E(bon)}. Les autres groupes contiennent tous au moins une arête.`, fig);
  },
  quQubo(r) {
    const n = r.oui(0.55) ? 2 : 3, val = (L, P, x) => somme(L.map((c, i) => c * x[i])) + somme(P.map(([i, j, c]) => c * x[i] * x[j]));
    for (;;) {
      const L = Array.from({ length: n }, () => r.ent(-6, 6)), P = (n === 2 ? [[0, 1]] : [[0, 1], [0, 2], [1, 2]]).map(([i, j]) => [i, j, r.un([-6, -4, -2, 2, 4, 6, 8])]), T = Array.from({ length: 1 << n }, (_, i) => bitsDe(i, n)), V = T.map(x => val(L, P, x)), min = Math.min(...V);
      if (V.filter(v => v === min).length > 1 || L.some(c => !c) || new Set(V).size < 3) continue;
      const Q = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? L[i] : P.find(([a, b]) => (a === i && b === j) || (a === j && b === i))[2] / 2)), poly = lineaire([...L.map((c, i) => [c, `x_${i + 1}`]), ...P.map(([i, j, c]) => [c, `x_${i + 1} x_${j + 1}`])]), F = x => `$(${x.join(', ')})$`, mat = r.oui(), dit = mat ? `$Q = \\begin{pmatrix}${Q.map(l => l.join(' & ')).join(' \\\\ ')}\\end{pmatrix}$` : `$C(x) = ${poly}$`, bon = T[V.indexOf(min)];
      const e = `${mat ? `En développant : $x^T Q x = ${poly}$, car $x_i^2 = x_i$. ` : ''}`;
      if (r.oui(0.45)) { const x = r.un(T.slice(1).filter(t => somme(t) > 1)), v = val(L, P, x); return calcul(r, { q: `${dit}. Quel est le coût ${mat ? '$x^T Q x$' : ''} de $x = (${x.join(', ')})$ ?`.replace('  ', ' '), rep: v, faux: [somme(L.map((c, i) => c * x[i])), v - somme(P.map(([i, j, c]) => c * x[i] * x[j] / 2)), -v, min, v + 2, v - 2], e: `${e}Il reste ${[...L.map((c, i) => c * x[i]), ...P.map(([i, j, c]) => c * x[i] * x[j])].filter(c => c).map((c, i) => c < 0 ? `${i ? '− ' : '−'}${-c}` : `${i ? '+ ' : ''}${c}`).join(' ')} = ${nb(v)}${mat ? '. Attention, chaque case hors diagonale compte deux fois' : ''}.` }); }
      return choix(`${dit}. Quel vecteur de bits rend ${mat ? '$x^T Q x$' : 'ce coût'} le plus petit possible ?`, F(bon), [T[V.indexOf(Math.max(...V))], L.map(c => c < 0 ? 1 : 0), Array(n).fill(0), Array(n).fill(1), ...r.melange(T)].filter(t => mot(t) !== mot(bon)).map(F), `${e}Le minimum est ${nb(min)}. ${mot(L.map(c => c < 0 ? 1 : 0)) === mot(bon) ? 'Ici, regarder les signes de la diagonale suffisait, mais ce n\'est pas toujours vrai.' : 'Ne regarder que la diagonale aurait trompé : les termes croisés comptent.'}`);
    }
  },
  quPenalite(r) {
    const [a, b] = r.un([['x', 'y'], ['a', 'b'], ['u', 'v'], ['x_1', 'x_2'], ['x_i', 'x_j'], ['p', 'q']]), P = { [`${a} + ${b} \\ge 1`]: [`1 - ${a} - ${b} + ${a}${b}`, (x, y) => x + y >= 1], [`${a} + ${b} \\le 1`]: [`${a}${b}`, (x, y) => x + y <= 1], [`${a} = ${b}`]: [`${a} + ${b} - 2${a}${b}`, (x, y) => x === y], [`${a} \\le ${b}`]: [`${a} - ${a}${b}`, (x, y) => x <= y], [`${a} + ${b} = 1`]: [`1 - ${a} - ${b} + 2${a}${b}`, (x, y) => x + y === 1] };
    const c = r.un(Object.keys(P)), [pen, ok] = P[c], interdits = [[0, 0], [0, 1], [1, 0], [1, 1]].filter(([x, y]) => !ok(x, y)).map(([x, y]) => `(${x}, ${y})`), e = `Elle vaut 1 pour $(${a}, ${b}) = ${interdits.join('$ et $')}$, ${interdits.length > 1 ? 'les cas interdits' : 'le seul cas interdit'}, et 0 ailleurs.`;
    if (r.oui(0.6)) return choix(`$${a}$ et $${b}$ sont deux bits, et on veut $${c}$. Quelle pénalité ajouter au coût d'un QUBO ?`, `$${pen}$`, r.parmi(Object.values(P).filter(v => v[0] !== pen), 3).map(v => `$${v[0]}$`), e);
    return choix(`On ajoute au coût d'un QUBO la pénalité $P\\,(${pen})$, avec $P$ grand et positif. Quelle contrainte impose-t-elle aux bits $${a}$ et $${b}$ ?`, `$${c}$`, r.parmi(Object.keys(P).filter(v => v !== c), 3).map(v => `$${v}$`), e);
  },
  quIsing(r) {
    const n = r.ent(4, r.dur ? 6 : 5), s = Array.from({ length: n }, () => r.un([1, -1])), J = r.un([1, 1, 2, 3, -1]), B = r.un([0, 0, 1, 2]), l = somme(s.slice(1).map((x, i) => x * s[i])), M = somme(s), E = -J * l - B * M, eg = (n - 1 + l) / 2;
    return calcul(r, { q: `Une chaîne de ${n} spins : ${s.map(x => x > 0 ? '↑' : '↓').join(' ')}, avec ↑ = +1 et ↓ = −1. Que vaut l'énergie d'Ising $E = -J \\sum \\sigma_i \\sigma_{i+1}${B ? ' - B \\sum \\sigma_i' : ''}$, pour $J = ${J}$${B ? ` et $B = ${B}$` : ''} ?`, rep: E || 0, faux: [-E || 0, -J * l || 0, J * l - B * M || 0, E + 2 * Math.abs(J), E - 2 * Math.abs(J), -J * (n - 1)], e: `${eg} paire${eg > 1 ? 's' : ''} de voisins égaux et ${n - 1 - eg} de voisins opposés : la somme des produits vaut ${nb(l)}, et $-J \\times ${l < 0 ? `(${l})` : l} = ${tex(-J * l || 0)}$${B ? `. Le champ ajoute $-${B} \\times ${M < 0 ? `(${M})` : M} = ${tex(-B * M || 0)}$` : ''}.` });
  },
  quDisque(r) {
    const n = r.ent(4, r.dur ? 7 : 6), R = r.un([5, 6, 7, 8, 10]), P = [0]; while (P.length < n) { const d = r.ent(2, R + 5); if (d !== R) P.push(P.at(-1) + d); }
    const A = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (P[j] - P[i] < R) A.push([i, j]); }
    if (A.some(([i, j]) => P[j] - P[i] === R) || P.some((x, i) => P.some((y, j) => j > i && y - x === R))) return this.quDisque(r);
    const S = [0]; for (let i = 1; i < n; i++) if (P[i] - P[S.at(-1)] > R) S.push(i);
    const w = 300, u = (w - 36) / P.at(-1), X = x => (18 + x * u).toFixed(1), fig = `<svg class="fig fig-circuit" viewBox="0 0 ${w} 58" style="max-width:380px" role="img" aria-label="atomes alignés aux positions ${P.join(', ')}"><line x1="8" y1="20" x2="${w - 8}" y2="20"/>${P.map((x, i) => `<circle class="plein" cx="${X(x)}" cy="20" r="6"/><text x="${X(x)}" y="${i % 2 ? 54 : 44}">${x}</text>`).join('')}</svg>`;
    const dit = `Des atomes sont alignés aux positions ${P.join(', ').replace(/, (\d+)$/, ' et $1')} µm, avec un rayon de blocage de ${R} µm.`;
    if (r.oui()) return calcul(r, { q: `${dit} On relie deux atomes plus proches que ce rayon. Combien d'arêtes a ce graphe ?`, rep: A.length, faux: [n - 1, A.length + 1, A.length - 1, A.length + 2, n].filter(t => t >= 0), e: `Une arête par paire d'atomes à moins de ${R} µm${A.length ? ' : ' + A.map(([i, j]) => `${P[i]}–${P[j]}`).join(', ') + '. Attention aux atomes assez proches qui ne se suivent pas' : ' : il n\'y en a aucune'}.`, fig });
    return calcul(r, { q: `${dit} Combien d'atomes peuvent être excités en même temps, au maximum ?`, rep: S.length, faux: [S.length + 1, S.length - 1, n, S.length + 2, n - 1].filter(t => t > 0), e: `Par exemple ceux des positions ${S.map(i => P[i]).join(', ')} : tous à plus de ${R} µm les uns des autres. C'est un plus grand ensemble indépendant de leur graphe unitaire.`, fig });
  },
  // ── VQE et QAOA ────────────────────────────────────────────────────────────────────────
  quPaulis(r) {
    if (r.oui(0.6)) {
      let P; do { const a = r.ent(1, 12) * 5, b = r.ent(0, 8) * 5, c = r.ent(0, 8) * 5; P = r.melange([a, b, c, 100 - a - b - c]); } while (P.some(x => x < 0));
      const k = r.un(['zz', 'zz', 'z0', 'z1']), sg = { zz: [1, -1, -1, 1], z0: [1, 1, -1, -1], z1: [1, -1, 1, -1] }, V = q => +(somme(P.map((p, i) => p * sg[q][i])) / 100).toFixed(2), nom = { zz: 'Z \\otimes Z', z0: 'Z \\otimes I', z1: 'I \\otimes Z' };
      return calcul(r, { q: `On mesure deux qubits un grand nombre de fois : 00 sort dans ${P[0]}\u202f% des cas, 01 dans ${P[1]}\u202f%, 10 dans ${P[2]}\u202f% et 11 dans ${P[3]}\u202f%. Que vaut $\\bra\\psi ${nom[k]} \\ket\\psi$ ?`, rep: V(k), tol: 0.02, faux: [...Object.keys(sg).filter(q => q !== k).map(V), -V(k), P[0] / 100, (P[0] - P[3]) / 100, 0, 1], e: `${{ zz: '$Z \\otimes Z$ vaut $+1$ quand les deux bits sont égaux, $-1$ sinon', z0: '$Z \\otimes I$ ne regarde que le premier bit : $+1$ pour 0, $-1$ pour 1', z1: '$I \\otimes Z$ ne regarde que le second bit : $+1$ pour 0, $-1$ pour 1' }[k]}. On trouve ${P.map((p, i) => `${sg[k][i] > 0 ? (i ? '+ ' : '') : '− '}${nb(p / 100)}`).join(' ')} = ${nb(V(k))}.` });
    }
    const h = [r.ent(-3, 5), r.ent(1, 4) * r.un([1, -1]), r.ent(1, 4) * r.un([1, -1]), r.ent(1, 4) * r.un([1, -1])], w = bitsDe(r.ent(0, 3), 2), z = w.map(b => 1 - 2 * b), T = [h[0], h[1] * z[0], h[2] * z[1], h[3] * z[0] * z[1]], E = somme(T);
    return calcul(r, { q: `$H = ${lineaire([[h[0], 'I'], [h[1], 'Z_1'], [h[2], 'Z_2'], [h[3], 'Z_1 Z_2']])}$. Quelle est l'énergie de $\\ket{${mot(w)}}$, premier qubit à gauche ?`, rep: E, faux: [somme(h), E - 2 * T[3], E - 2 * T[1], E - 2 * T[2], -E, E + 1], e: `Sur $\\ket{${mot(w)}}$, $Z_1 = ${z[0]}$, $Z_2 = ${z[1]}$ et $Z_1 Z_2 = ${z[0] * z[1]}$ : ${T.filter((t, i) => i || t).map(t => t < 0 ? `(${nb(t)})` : nb(t)).join(' + ')} = ${nb(E)}.` });
  },
  quEnergie(r) {
    const k = r.ent(0, 2), f = x => nb(+x.toFixed(2));
    if (k === 0) { const V = r.parmi(Array.from({ length: 60 }, (_, i) => -(80 + i) / 50), 4), min = Math.min(...V); return choix(`VQE a mesuré quatre énergies, pour quatre jeux d'angles : ${V.map(f).join(' ; ')}. Sans bruit de mesure, que sait-on de l'énergie fondamentale $E_0$ ?`, `$E_0 \\le ${tex(min)}$`, [`$E_0 = ${tex(min)}$`, `$E_0 \\ge ${tex(min)}$`, `$E_0 \\le ${tex(Math.max(...V))}$, et rien de mieux`], `Chaque énergie mesurée est au-dessus de $E_0$, ou égale. La plus basse donne donc la meilleure borne, mais rien ne dit qu'elle est atteinte.`); }
    if (k === 1) { const E0 = -(100 + r.ent(0, 80)) / 100, faux = r.parmi([0.02, 0.05, 0.09, 0.14, 0.2, 0.31, 0.45], 3).map(d => E0 + d), bon = E0 - r.un([0.03, 0.06, 0.11, 0.2]); return choix(`La plus petite valeur propre de $H$ vaut $E_0 = ${tex(E0)}$. Lequel de ces résultats VQE ne peut-il pas donner, sans bruit de mesure ?`, f(bon), faux.map(f), `$\\bra\\Psi H \\ket\\Psi$ ne descend jamais sous $E_0$. ${f(bon)} est plus bas : il y a une erreur quelque part.`); }
    const H = r.un([['Z', 'cos', 'π'], ['-Z', '-cos', '0'], ['X', 'sin', '3π/2'], ['-X', '-sin', 'π/2']]), c = r.ent(1, 5), h = c === 1 ? H[0] : `${H[0][0] === '-' ? '-' : ''}${c}${H[0].replace('-', '')}`, T = { π: '\\pi', 0: '0', '3π/2': '3\\pi/2', 'π/2': '\\pi/2' };
    return choix(`L'ansatz $R_Y(\\theta)\\ket0$ sert à minimiser l'énergie de $H = ${h}$. Pour quel angle, entre 0 et $2\\pi$, est-elle la plus basse ?`, `$\\theta = ${T[H[2]]}$`, Object.keys(T).filter(x => x !== H[2]).map(x => `$\\theta = ${T[x]}$`), `$R_Y(\\theta)\\ket0 = \\cos\\frac\\theta2\\ket0 + \\sin\\frac\\theta2\\ket1$, donc $\\langle Z \\rangle = \\cos\\theta$ et $\\langle X \\rangle = \\sin\\theta$. L'énergie descend jusqu'à $-${c}$, sur l'état $${{ π: '\\ket1', 0: '\\ket0', '3π/2': '\\ket-', 'π/2': '\\ket+' }[H[2]]}$.`);
  },
  quQaoa(r) {
    const n = r.ent(3, 12), m = r.ent(n - 1, Math.min(3 * n, n * (n - 1) / 2)), p = r.ent(1, 6), k = r.un(['angles', 'cnot', 'cnot', 'rx', 'h']), V = { angles: 2 * p, cnot: 2 * m * p, rx: n * p, h: n };
    return calcul(r, { q: `QAOA pour Max-Cut sur un graphe de ${n} sommets et ${m} arêtes, avec $p = ${p}$ couche${p > 1 ? 's' : ''}. ${{ angles: 'Combien d\'angles l\'optimiseur doit-il régler ?', cnot: 'Combien de CNOT, si chaque arête utilise CNOT, $R_Z$, CNOT ?', rx: 'Combien de portes $R_X$ dans tout le circuit ?', h: 'Combien de portes $H$ pour préparer l\'état de départ ?' }[k]}`, rep: V[k], faux: [V.angles, V.cnot, V.rx, m * p, p, 2 * m, n * m, 2 * n * p], e: { angles: `Un $\\beta$ et un $\\gamma$ par couche : $2 \\times ${p}$. Le nombre d'angles ne dépend pas de la taille du graphe.`, cnot: `Deux CNOT par arête et par couche : $2 \\times ${m} \\times ${p} = ${2 * m * p}$.`, rx: `$e^{-i\\beta H_B}$ pose une rotation $R_X$ par qubit, à chaque couche : $${n} \\times ${p} = ${n * p}$.`, h: `Une par qubit, donc ${n} : on part de $\\ket+$ partout, et cela une seule fois.` }[k] });
  },
  quDoubleZ(r) {
    const n = r.ent(2, 4), w = bitsDe(r.ent(0, (1 << n) - 1), n), [i, j] = r.parmi(Array.from({ length: n }, (_, x) => x), 2).sort(), d = w[i] ^ w[j], pour = n === 2 ? 'Z \\otimes Z' : `Z_${i + 1} Z_${j + 1}`, c = r.oui(0.3) ? r.ent(2, 4) : 1, t = c === 1 ? 't' : `${c}t`, sx = `$e^{${d ? '' : '-'}i${t}}$`;
    return choix(`Par quelle phase $e^{-i\\,${pour}\\,${t}}$ multiplie-t-elle $\\ket{${mot(w)}}$${n > 2 ? ', qubit 1 à gauche' : ''} ?`, sx, [`$e^{${d ? '-' : ''}i${t}}$`, `$e^{${d ? '' : '-'}2i${t}}$`, '$1$', '$-1$'], `$${pour}$ vaut $+1$ quand les deux bits sont égaux, $-1$ quand ils diffèrent. Ici ${w[i]} et ${w[j]} : ${d ? '$-1$, et les deux signes $-$ se compensent' : '$+1$, le signe $-$ de l\'exposant reste'}.`);
  },
  // ── CHSH et calcul par la mesure ───────────────────────────────────────────────────────
  quChsh(r) {
    const k = r.ent(0, 2);
    if (k === 0) { const x = r.ent(0, 1), y = r.ent(0, 1), a = r.ent(0, 1), b = a ^ (x & y), quel = r.oui(); return choix(`Jeu CHSH : on gagne si $a \\oplus b = x \\land y$. L'arbitre donne $x = ${x}$ et $y = ${y}$. ${quel ? 'Alice' : 'Bob'} répond ${a}. Que doit répondre ${quel ? 'Bob' : 'Alice'} pour gagner ?`, String(b), [String(1 - b), '0 ou 1, peu importe', 'aucune réponse ne gagne'], `$x \\land y = ${x & y}$, donc il faut des réponses ${x & y ? 'différentes' : 'égales'}.`); }
    if (k === 1) {
      const A = [r.ent(0, 1), r.ent(0, 1)], B = [r.ent(0, 1), r.ent(0, 1)], g = [[0, 0], [0, 1], [1, 0], [1, 1]].filter(([x, y]) => (A[x] ^ B[y]) === (x & y)), dire = (n, v, l) => v[0] === v[1] ? `${n} répond toujours ${v[0]}` : `${n} répond ${v[0]} si $${l} = 0$ et ${v[1]} si $${l} = 1$`;
      return calcul(r, { q: `Jeu CHSH : on gagne si $a \\oplus b = x \\land y$. ${dire('Alice', A, 'x')}, ${dire('Bob', B, 'y')}. Dans combien des quatre cas $(x, y)$ gagnent-ils ?`, rep: g.length, faux: [4, 2, 1, 3, 0].filter(v => v !== g.length), e: `Ils gagnent pour $(x, y)$ = ${g.map(c => `(${c.join(', ')})`).join(', ')}. Sans intrication, on ne gagne jamais les quatre : 3 sur 4 au mieux.` });
    }
    const x = r.ent(0, 1), y = r.ent(0, 1), s = 2 * (x + y) - 1, d = x & y, cas = r.oui();
    return choix(`Stratégie quantique au jeu CHSH : les réponses sont égales avec la probabilité $\\cos^2(\\theta_A + \\theta_B)$. Pour $x = ${x}$ et $y = ${y}$, $\\theta_A + \\theta_B = ${s === -1 ? '-\\pi/8' : s === 1 ? '\\pi/8' : '3\\pi/8'}$. Quelle est la probabilité ${cas ? 'de gagner' : 'que les réponses soient égales'} ?`, cas ? 'environ 85 %' : d ? 'environ 15 %' : 'environ 85 %', [cas ? 'environ 15 %' : d ? 'environ 85 %' : 'environ 15 %', '50 %', '75 %'], `$\\cos^2(${s === 3 ? '3\\pi/8) \\approx 0{,}15' : '\\pi/8) \\approx 0{,}85'}$ de répondre pareil. ${d ? 'Quand $x = y = 1$, il faut des réponses différentes : on gagne dans les 85 % restants.' : 'Ici, il faut répondre pareil : c\'est aussi la probabilité de gagner.'}`);
  },
  quPolariseur(r) {
    const D = [10, 15, 20, 22.5, 25, 30, 35, 40, 45, 50, 60, 75], s2 = d => Math.sin(d * Math.PI / 180) ** 2;
    if (r.oui(0.6)) {
      const a = r.un([0, 10, 15, 20, 30, 45]), d = r.un(D), b = a + d, passe = r.oui(), p = pc(passe ? 1 - s2(d) : s2(d));
      return calcul(r, { q: `Un photon vient de traverser un polariseur orienté à ${nb(a)}°. Quelle est la probabilité qu'un second, orienté à ${nb(b)}°, ${passe ? 'le laisse passer' : 'l\'arrête'} ?`, rep: p, u: '%', tol: 0.03, faux: [pc(passe ? s2(d) : 1 - s2(d)), pc(Math.sin(d * Math.PI / 180)), pc(d / 90), 50], e: `Seul l'écart compte, ${nb(d)}° : $\\${passe ? 'cos' : 'sin'}^2(${tex(d)}°) = ${tex(p / 100)}$.` });
    }
    const d = r.un([10, 15, 20, 22.5, 25, 30, 35, 40, 50, 55, 60, 70]), g = s2(2 * d), D2 = 2 * s2(d), viol = g > D2;
    return choix(`Bell exige $\\sin^2(\\alpha - \\gamma) \\le \\sin^2(\\alpha - \\beta) + \\sin^2(\\beta - \\gamma)$. Pour des polariseurs à 0°, ${nb(d)}° et ${nb(2 * d)}°, que se passe-t-il ?`, viol ? 'l\'inégalité est violée' : 'l\'inégalité est respectée', [viol ? 'l\'inégalité est respectée' : 'l\'inégalité est violée', 'les deux membres sont égaux'], `À gauche $\\sin^2(${tex(2 * d)}°) = ${tex(g, 2)}$, à droite $2 \\sin^2(${tex(d)}°) = ${tex(D2, 2)}$. ${viol ? 'Des propriétés fixées d\'avance ne peuvent pas expliquer cela.' : 'Ces angles ne prouvent rien : il faut un écart plus petit que 45°.'}`);
  },
  quControlZ(r) {
    if (r.oui(0.35)) { const a = r.ent(0, 1), s = r.un(['+', '-']), haut = r.oui(), f = a ? (s === '+' ? '-' : '+') : s, K2 = (p, q) => haut ? `$\\ket{${p}}\\ket{${q}}$` : `$\\ket{${q}}\\ket{${p}}$`; return choix(`Que donne la porte CZ sur ${K2(a, s)} ?`, K2(a, f), [K2(a, s === f ? (s === '+' ? '-' : '+') : s), K2(1 - a, s), K2(1 - a, s === '+' ? '-' : '+')], a ? 'Le qubit de contrôle vaut 1 : $Z$ agit sur l\'autre, et $Z$ échange $\\ket+$ et $\\ket-$.' : 'Le qubit de contrôle vaut 0 : rien ne se passe.'); }
    const n = r.ent(3, r.dur ? 5 : 4), A = n === 3 && r.oui() ? [[0, 1], [1, 2]] : graphauHasard(r, n, r.ent(n - 1, Math.min(n + 1, n * (n - 1) / 2))), w = bitsDe(r.ent(3, (1 << n) - 1), n), c = A.filter(([a, b]) => w[a] && w[b]), neg = c.length % 2;
    return choix(`On part de $\\ket+$ sur chaque sommet de ce graphe, et on pose une CZ par arête. On obtient $\\frac{1}{\\sqrt{${1 << n}}} \\sum_x \\pm\\ket x$. Quel est le signe devant $\\ket{${mot(w)}}$, sommet 1 à gauche ?`, neg ? '$-$' : '$+$', [neg ? '$+$' : '$-$', 'cela dépend de l\'ordre des CZ', 'il n\'est pas fixé avant la mesure'], `Chaque arête est une CZ, qui met un signe $-$ quand ses deux bouts valent 1. ${c.length ? `Ici : ${c.map(([a, b]) => `${a + 1}–${b + 1}`).join(', ')}, soit ${c.length} fois.` : 'Ici, aucune arête n\'est dans ce cas.'}`, graphe({ n, aretes: A, l: 230, h: 150 }));
  },
  quAvance(r) {
    const k = r.ent(0, 3), th = r.un(['\\theta', '\\varphi', '\\pi/4', '\\pi/3', '\\pi/2', '\\pi/5', '\\pi/8']);
    if (k === 0) {
      // État obtenu sur le voisin, selon le motif : X corrige le signe, Z échange |+⟩ et |−⟩
      const [x, y] = r.un([['\\alpha', '\\beta'], ['0{,}6', '0{,}8'], ['0{,}8', '0{,}6'], ['\\frac{5}{13}', '\\frac{12}{13}'], ['0{,}28', '0{,}96']]), S = { rien: `${x}\\ket+ + ${y}\\ket-`, X: `${x}\\ket+ - ${y}\\ket-`, Z: `${x}\\ket- + ${y}\\ket+`, 'X puis Z': `${x}\\ket- - ${y}\\ket+` }, c = r.un(Object.keys(S)), D = { rien: 'aucune', X: 'la porte $X$', Z: 'la porte $Z$', 'X puis Z': '$X$, puis $Z$' };
      return choix(`En MBQC, on voulait $${S.rien}$, et la mesure a donné $${S[c]}$. Quelle correction faut-il, à une phase globale près ?`, D[c], Object.keys(D).filter(d => d !== c).map(d => D[d]), 'Dans la base $\\ket+, \\ket-$, c\'est $X$ qui change le signe de $\\ket-$, et $Z$ qui échange les deux états : les rôles sont inversés.');
    }
    if (k === 1) { const m = r.ent(1, 9), q = r.ent(0, 2); return calcul(r, { q: `Sur une ligne d'un cluster state, on veut appliquer ${m} porte${m > 1 ? 's' : ''} $W(\\theta)$ de suite à un qubit. Combien ${['de qubits faut-il en tout, celui de départ compris', 'de mesures faut-il', 'de CZ relient la ligne'][q]} ?`, rep: q ? m : m + 1, faux: [m, m + 1, m + 2, 2 * m, m - 1, 2 * m + 1].filter(x => x > 0), e: `Chaque porte coûte une CZ, une mesure et un qubit neuf : ${m} porte${m > 1 ? 's' : ''}, ${m} mesure${m > 1 ? 's' : ''}, ${m} CZ et ${m + 1} qubits.` }); }
    if (k === 2) { const s = r.un([1, -1]); return choix(`On relie $\\alpha\\ket0 + \\beta\\ket1$ à un qubit $\\ket+$ par une CZ, puis on mesure le premier selon $M(${th})$, c'est-à-dire dans la base $\\frac{1}{\\sqrt2}(\\ket0 \\pm e^{i${th}}\\ket1)$. On lit $${s > 0 ? '+1' : '-1'}$. Quel est l'état du second ?`, `$\\alpha\\ket+ ${s > 0 ? '+' : '-'} e^{-i${th}}\\beta\\ket-$`, [`$\\alpha\\ket+ ${s > 0 ? '-' : '+'} e^{-i${th}}\\beta\\ket-$`, `$\\alpha\\ket0 ${s > 0 ? '+' : '-'} e^{-i${th}}\\beta\\ket1$`, `$\\alpha\\ket+ ${s > 0 ? '+' : '-'} \\beta\\ket-$`], `La CZ donne $\\alpha\\ket0\\ket+ + \\beta\\ket1\\ket-$. La mesure attache la phase $e^{-i${th}}$ à $\\beta$, avec le signe du résultat${s < 0 ? ' : ici, une porte $X$ le corrigera' : ''}.`); }
    const n = r.ent(2, 6), pair = n % 2 === 0;
    return choix(`Sur une ligne d'un cluster state, on mesure ${n} qubits de suite selon $X$, en corrigeant à chaque fois. Quelle transformation l'état a-t-il subie ?`, pair ? 'aucune : il s\'est seulement déplacé' : 'une porte $H$', [pair ? 'une porte $H$' : 'aucune : il s\'est seulement déplacé', 'une porte $X$', `une rotation d'angle $${n}\\pi/4$`], `Chaque mesure selon $X$ applique $W(0) = H$, et $H^2 = I$ : ${n} fois $H$ revient à ${pair ? 'ne rien faire' : 'une seule'}.`);
  },
};
