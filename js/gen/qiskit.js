import { nb, tex, qcm, calcul } from './outils.js';

// --- petit simulateur de vecteurs d'état (qubit 0 = bit de poids faible) ----------------
const S2 = Math.SQRT1_2;
const M1 = {
  h: [[S2, 0], [S2, 0], [S2, 0], [-S2, 0]], x: [[0, 0], [1, 0], [1, 0], [0, 0]], z: [[1, 0], [0, 0], [0, 0], [-1, 0]],
  s: [[1, 0], [0, 0], [0, 0], [0, 1]], t: [[1, 0], [0, 0], [0, 0], [S2, S2]], y: [[0, 0], [0, -1], [0, 1], [0, 0]]
};
export function simuler(n, portes) {
  let v = Array.from({ length: 1 << n }, (_, i) => i ? [0, 0] : [1, 0]);
  for (const [p, a, b] of portes) {
    if (p === 'cx') { v = v.map((_, i) => v[(i >> a) & 1 ? i ^ (1 << b) : i]); continue; }
    if (p === 'cz') { v = v.map((c, i) => ((i >> a) & 1) && ((i >> b) & 1) ? [-c[0], -c[1]] : c); continue; }
    if (p === 'barrier') continue;
    const m = M1[p]; v = v.map((_, i) => { const l = (i >> a) & 1, i0 = i & ~(1 << a), i1 = i | (1 << a), [x, y] = [v[i0], v[i1]], [u, w] = [m[l * 2], m[l * 2 + 1]]; return [u[0] * x[0] - u[1] * x[1] + w[0] * y[0] - w[1] * y[1], u[0] * x[1] + u[1] * x[0] + w[0] * y[1] + w[1] * y[0]]; });
  }
  return v;
}
export const issues = (n, portes) => simuler(n, portes).flatMap(([a, b], i) => a * a + b * b > 1e-9 ? [i.toString(2).padStart(n, '0')] : []);

// Même règle que Qiskit : la barrière synchronise mais ne compte pas.
export function mesures(n, portes, nc = 0) {
  const d = Array(n).fill(0); let taille = 0;
  for (const [p, a, b] of portes) {
    const qs = p === 'barrier' ? d.map((_, i) => i) : b === undefined ? [a] : [a, b], m = Math.max(...qs.map(q => d[q])) + (p === 'barrier' ? 0 : 1);
    qs.forEach(q => { d[q] = m; }); if (p !== 'barrier') taille++;
  }
  return { depth: Math.max(...d), size: taille, width: n + nc };
}

export function dessinCircuit(n, portes) {
  const dx = 38, dy = 38, x0 = 40, l = x0 + dx * portes.length + 24, h = dy * n + 6, y = q => 22 + q * dy;
  let s = ''; for (let q = 0; q < n; q++) s += `<text class="nom" x="4" y="${y(q) + 5}">q${q}</text><line x1="${x0 - 12}" y1="${y(q)}" x2="${l}" y2="${y(q)}"/>`;
  portes.forEach(([p, a, b], i) => {
    const x = x0 + 14 + i * dx;
    if (p === 'barrier') { s += `<line class="barriere" x1="${x}" y1="4" x2="${x}" y2="${h - 4}"/>`; return; }
    if (b === undefined) { s += `<rect x="${x - 13}" y="${y(a) - 13}" width="26" height="26"/><text x="${x}" y="${y(a) + 5}">${p.toUpperCase()}</text>`; return; }
    s += `<line x1="${x}" y1="${y(a)}" x2="${x}" y2="${y(b)}"/><circle class="plein" cx="${x}" cy="${y(a)}" r="4.5"/>`;
    s += p === 'cx' ? `<circle cx="${x}" cy="${y(b)}" r="11"/><line x1="${x - 11}" y1="${y(b)}" x2="${x + 11}" y2="${y(b)}"/><line x1="${x}" y1="${y(b) - 11}" x2="${x}" y2="${y(b) + 11}"/>` : `<circle class="plein" cx="${x}" cy="${y(b)}" r="4.5"/>`;
  });
  return `<svg class="fig fig-circuit" viewBox="0 0 ${l} ${h}" style="max-width:${Math.min(l * 1.15, 560)}px" role="img" aria-label="circuit : ${portes.map(g => g.join(' ')).join(', ')}">${s}</svg>`;
}
const deuxQ = (r, n) => r.parmi(Array.from({ length: n }, (_, i) => i), 2);
const ens = t => t.map(x => '`' + x + '`').join(' ou ');

export default {
  qRotation(r) {
    const [t, v] = r.un([['π/6', Math.PI / 6], ['π/3', Math.PI / 3], ['π/2', Math.PI / 2], ['2π/3', 2 * Math.PI / 3], ['π', Math.PI], ['3π/2', 3 * Math.PI / 2]]), p = +(100 * Math.sin(v / 2) ** 2).toFixed(1), a = r.un(['ry', 'rx', 'ry', 'rz']);
    return calcul(r, { q: `Depuis $|0\\rangle$, on applique \`${a}(${t})\`. Probabilité de mesurer 1 ?`, rep: a === 'rz' ? 0 : p, u: '%', tol: 0.03, faux: [100 * Math.sin(v) ** 2, 100 * Math.cos(v / 2) ** 2, 50, 100, 0, 100 * Math.sin(v / 2)].map(x => +Math.abs(x).toFixed(1)), e: a === 'rz' ? '`rz` tourne autour de l\'axe z : il ne change que la phase, jamais les probabilités.' : `$\\sin^2(\\theta/2)$, avec la **moitié** de l'angle.` });
  },
  realAmplitudes(r) {
    const n = r.ent(2, 8), k = r.ent(1, 4), eff = r.oui(0.3);
    return calcul(r, { q: `Combien de paramètres dans \`${eff ? 'efficient_su2' : 'real_amplitudes'}(${n}, reps=${k})\` ?`, rep: (eff ? 2 : 1) * n * (k + 1), faux: [n * k, n + k, n * (k + 1) * (eff ? 1 : 2), n * k * 2, n * (k + 2)], e: `Une couche de rotations de plus que de répétitions : ${n} qubits × ${k + 1} couches${eff ? ' × 2 rotations (RY puis RZ)' : ''}.` });
  },
  qProfondeur(r) {
    const n = r.ent(2, 4), k = r.ent(4, 7), P = [];
    for (let i = 0; i < k; i++) P.push(r.oui(0.55) ? [r.un(['h', 'x', 'z', 's', 't']), r.ent(0, n - 1)] : [r.un(['cx', 'cx', 'cz']), ...deuxQ(r, n)]);
    if (r.oui(0.4)) P.splice(r.ent(2, k - 1), 0, ['barrier']);
    const m = mesures(n, P), quoi = r.un(['depth', 'depth', 'size', 'width']);
    return calcul(r, { q: `Que vaut \`qc.${quoi}()\`${quoi === 'width' ? ' (aucun bit classique)' : ''} ?`, fig: dessinCircuit(n, P), rep: m[quoi], faux: [m.depth, m.size, m.width, P.length, m[quoi] + 1, m[quoi] - 1], e: { depth: 'On avance couche par couche : une porte attend que tous ses qubits soient libres. La barrière aligne mais ne compte pas.', size: 'Toutes les opérations, sauf les barrières.', width: 'Qubits + bits classiques.' }[quoi] });
  },
  qEndian(r) {
    const n = r.ent(2, 4), b = Array.from({ length: n }, () => +r.oui(0.45)); if (!b.includes(1)) b[r.ent(0, n - 1)] = 1; if (n > 2 && b.join('') === [...b].reverse().join('')) b[0] ^= 1; if (!b.includes(1)) b[0] = 1;
    const s = [...b].reverse().join(''), uns = b.flatMap((x, i) => x ? [i] : []), f = t => t.length ? 'qubit' + (t.length > 1 ? 's ' : ' ') + t.join(', ') : 'aucun';
    if (r.oui()) return { type: 'choix', q: `Circuit de ${n} qubits : \`${uns.map(i => `x(${i})`).join('; ')}\`, puis \`measure_all()\`. Quelle chaîne obtient-on ?`, options: qcm(s, [b.join(''), [...s].map(c => c === '1' ? '0' : '1').join(''), '1'.repeat(n), '0'.repeat(n), (parseInt(s, 2) ^ 1).toString(2).padStart(n, '0')], x => '`\'' + x + '\'`'), e: `Le qubit 0 est tout à droite : on écrit ${Array.from({ length: n }, (_, i) => 'q' + (n - 1 - i)).join(' ')}.` };
    return { type: 'choix', q: `Un comptage affiche \`{'${s}': 1024}\`. Quels qubits valaient 1 ?`, options: qcm(uns, [b.flatMap((x, i) => x ? [n - 1 - i] : []).sort(), b.flatMap((x, i) => x ? [] : [i]), [0], [n - 1], b.map((_, i) => i), []], f), e: 'On numérote à partir de la droite, en commençant à 0.' };
  },
  qEtats(r) {
    const n = r.oui(0.6) ? 2 : 3; let P, R;
    do { P = []; const k = r.ent(2, 4); for (let i = 0; i < k; i++) P.push(r.oui(0.6) ? [r.un(['h', 'h', 'x', 'z']), r.ent(0, n - 1)] : ['cx', ...deuxQ(r, n)]); R = issues(n, P); } while (!P.some(p => p[0] === 'cx') || !P.some(p => p[0] === 'h') || R.length > 4 || P[0][0] === 'cx' || P[0][0] === 'z');
    const inv = R.map(x => [...x].reverse().join('')).sort(), tous = Array.from({ length: 1 << n }, (_, i) => i.toString(2).padStart(n, '0')), autres = [inv, ...Array.from({ length: 8 }, () => r.parmi(tous, r.un([1, 2, 2, 4].filter(x => x <= tous.length))).sort())];
    return { type: 'choix', q: 'On mesure tous les qubits. Quels résultats sont possibles (qubit 0 à droite) ?', fig: dessinCircuit(n, P), options: qcm(R, autres, t => t.length === tous.length ? 'les ' + tous.length + ' résultats' : ens(t)), e: `${P.map(p => p[0].toUpperCase() + '(' + p.slice(1).join(',') + ')').join(' puis ')} donne ${R.length} résultat${R.length > 1 ? 's équiprobables' : ' certain'}.` };
  },
  qPauliValeur(r) {
    const n = r.ent(2, 3), et = Array.from({ length: n }, () => r.un(['0', '1', '1', '+'])), op = Array.from({ length: n }, () => r.un(['I', 'Z', 'Z', 'X'])); if (op.every(o => o === 'I')) op[0] = 'Z';
    const v = op.reduce((p, o, i) => p * (o === 'I' ? 1 : o === 'Z' ? { 0: 1, 1: -1, '+': 0 }[et[i]] : { 0: 0, 1: 0, '+': 1 }[et[i]]), 1), s = [...op].reverse().join('');
    const prep = et.flatMap((e, i) => e === '1' ? [`x(${i})`] : e === '+' ? [`h(${i})`] : []).join('; ') || 'rien (tous les qubits à 0)';
    return { type: 'choix', q: `Circuit : \`${prep}\` sur ${n} qubits. Valeur moyenne de \`SparsePauliOp('${s}')\` ?`, options: qcm(v || 0, [1, -1, 0, 0.5], x => nb(x)), e: `La lettre de droite agit sur le qubit 0. ${op.map((o, i) => o === 'I' ? '' : `${o} sur q${i} (${et[i] === '+' ? '|+⟩' : '|' + et[i] + '⟩'}) : ${o === 'Z' ? { 0: '+1', 1: '−1', '+': '0' }[et[i]] : { 0: '0', 1: '0', '+': '+1' }[et[i]]}`).filter(Boolean).join(' ; ')}. On multiplie.` };
  },
  qBroadcast(r) {
    const a = r.ent(2, 5), b = r.un([10, 50, 100]), [o, p, v, w] = r.un([
      ['()', `(${b},)`, `(${b},)`, 'Une seule observable, réutilisée pour chaque jeu de paramètres.'], [`(${a}, 1)`, `(${b},)`, `(${a}, ${b})`, 'La dimension 1 s\'étire : toutes les combinaisons.'],
      [`(${a},)`, `(${a},)`, `(${a},)`, 'Même forme : on apparie un à un, on ne croise pas.'], [`(${a},)`, `(${b},)`, 'erreur', `${a} et ${b} sont incompatibles : pour croiser, il faut \`(${a}, 1)\`.`], [`(${a},)`, '()', `(${a},)`, 'Un seul jeu de paramètres, réutilisé pour chaque observable.'], [`(${a}, 1)`, `(1, ${b})`, `(${a}, ${b})`, 'Deux dimensions 1 qui s\'étirent chacune de leur côté.']
    ]);
    return { type: 'choix', q: `Un PUB d'Estimator : observables de forme \`${o}\`, jeux de paramètres de forme \`${p}\`. Quelle est la forme de \`evs\` ?`, options: qcm(v, [`(${a}, ${b})`, `(${b}, ${a})`, `(${a * b},)`, `(${a},)`, `(${b},)`, 'erreur'], x => x === 'erreur' ? 'erreur : formes incompatibles' : '`' + x + '`'), e: 'Règles de diffusion de NumPy, en partant de la droite. ' + w };
  },
  qGrover(r) {
    const n = r.un([4, 6, 8, 10, 12]), N = 2 ** n, k = Math.floor(Math.PI / 4 * Math.sqrt(N));
    return calcul(r, { q: `Grover sur ${n} qubits (${nb(N)} éléments, une seule solution). Combien d'itérations environ ?`, rep: k, tol: 0.09, faux: [Math.round(Math.sqrt(N)), n, N / 2, 2 * k, N], e: `$\\frac{\\pi}{4}\\sqrt{${N}} \\approx ${tex(Math.PI / 4 * Math.sqrt(N))}$ : on s'arrête vers ${k}, contre ${nb(N / 2)} essais classiques en moyenne. En faire le double ramènerait presque à zéro.` });
  }
};
