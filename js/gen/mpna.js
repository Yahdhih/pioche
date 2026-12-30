import { nb, qcm, calcul, choix, graphe, matriceTex, tex } from './outils.js';

export const csr = M => { const row = [0], col = [], val = []; M.forEach(l => { l.forEach((v, j) => { if (v) { col.push(j); val.push(v); } }); row.push(col.length); }); return { row, col, val }; };
const creuse = (r, n, dens = 0.42) => { let M; do { M = Array.from({ length: n }, () => Array.from({ length: n }, () => r.oui(dens) ? r.ent(1, 9) : 0)); } while (M.flat().filter(Boolean).length < n + 1 || M.flat().filter(Boolean).length > 2.6 * n); return M; };
const TOP = [['LineShine', 2198.4, 22.0], ['El Capitan', 1809, 17.41], ['Fugaku', 442, 16.0], ['Frontier', 1353, 14.05]];

export function puissanceMat(A, k) { let R = A.map((l, i) => l.map((_, j) => +(i === j))); for (let t = 0; t < k; t++) R = R.map(l => l.map((_, j) => l.reduce((s, x, m) => s + x * A[m][j], 0))); return R; }

export default {
  crete(r) {
    if (r.oui(0.35)) {
      const l = r.un([60, 80, 100, 120]), p = r.un([16, 32, 48, 64]);
      return calcul(r, { q: `Un défaut de cache coûte ${l} ns. Un cœur à ${p} GFlop/s aurait pu faire combien d'opérations pendant ce temps ?`, rep: l * p, faux: [l * p / 10, l + p, l * p * 10, p / l * 1000], e: `${l} ns × ${p} flops par ns. Voilà pourquoi on compte les octets avant les flops.` });
    }
    const c = r.un([1, 4, 8, 16, 32, 64]), f = r.un([2, 2.5, 3, 3.5]), [jeu, d] = r.un([['AVX2 (256 bits)', 4], ['AVX-512', 8]]), u = r.un([1, 2]), P = c * f * d * u * 2;
    return calcul(r, { q: `Puissance crête en double précision : ${c} cœur${c > 1 ? 's' : ''} à ${nb(f)} GHz, ${jeu}, ${u} unité${u > 1 ? 's' : ''} FMA par cœur ?`, rep: P, u: 'GFlop/s', faux: [P / 2, P * 2, c * f * d * u * 4 / 8, c * f * d], e: `${c} × ${nb(f)} × ${d} doubles × ${u} FMA × 2 flops par FMA.` });
  },
  ligneCache(r) {
    const n = r.un([800, 1000, 1200, 1600, 2400, 4000]), [t, o] = r.un([['double', 8], ['float', 4], ['int', 4]]);
    return calcul(r, { q: `Parcourir ${nb(n)} \`${t}\` contigus (bien alignés) fait charger combien de lignes de cache de 64 octets ?`, rep: Math.ceil(n * o / 64), faux: [n, Math.ceil(n / 64), Math.ceil(n * o / 32), Math.ceil(n * o / 128)], e: `${64 / o} éléments par ligne : ${nb(n)} / ${64 / o}. Un élément sur ${64 / o} déclenche un défaut, les autres sont déjà là.` });
  },
  intensiteBoucle(r) {
    const [c, f, l, e] = r.un([['s += x[i] * y[i];', 2, 2, 0], ['y[i] = a * x[i] + y[i];', 2, 2, 1], ['a[i] = b[i] + s * c[i];', 2, 2, 1], ['c[i] = a[i] + b[i];', 1, 2, 1], ['x[i] = a * x[i];', 1, 1, 1], ['s += x[i];', 1, 1, 0], ['z[i] = x[i] * y[i] + w[i] * v[i];', 3, 4, 1], ['s += x[i] * x[i];', 2, 1, 0]]);
    const [t, o] = r.oui(0.75) ? ['double', 8] : ['float', 4], b = (l + e) * o, frac = (a, z) => { const g = (p, q) => q ? g(q, p % q) : p, k = g(a, z); return z / k === 1 ? String(a / k) : `${a / k}/${z / k}`; };
    return { type: 'choix', q: `Intensité de cette boucle, en flops par octet (tableaux de \`${t}\`, trop grands pour les caches ; on ne compte pas le *write-allocate*) ?\n\`\`\`c\nfor (i = 0; i < n; i++)\n  ${c}\n\`\`\``, options: qcm(frac(f, b), [frac(f, l * o), frac(1, b), frac(f, 2 * b), frac(2 * f, b), frac(f, l + e), frac(f, b + o)], x => x), e: `${f} flop${f > 1 ? 's' : ''} par tour ; ${l} lecture${l > 1 ? 's' : ''}${e ? ' et 1 écriture' : ''} de ${o} octets = ${b} octets.` };
  },
  roofline(r) {
    const P = r.un([500, 1000, 1500, 2000, 3000]), B = r.un([100, 200, 300, 400]), I = r.un([0.125, 0.25, 0.5, 1, 2, 4, 8, 16, 32]), R = Math.min(P, I * B);
    if (r.oui(0.3)) return calcul(r, { q: `Crête ${nb(P)} GFlop/s, mémoire ${B} Go/s. À partir de quelle intensité est-on limité par le calcul ?`, rep: P / B, u: 'flop/octet', faux: [B / P, P / B / 2, P / B * 2, P * B / 1e4], e: `L'arête du toit : ${nb(P)} / ${B}.` });
    return calcul(r, { q: `Crête ${nb(P)} GFlop/s, mémoire ${B} Go/s, noyau d'intensité ${nb(I)}. Performance maximale ?`, rep: R, u: 'GFlop/s', faux: [P, I * B, B, I * P, B / I, R / 2], e: `min(${nb(P)} ; ${nb(I)} × ${B} = ${nb(I * B)}) : ${I * B < P ? 'la mémoire limite' : 'le calcul limite'}.` });
  },
  ordreBoucles(r) {
    const i = r.un(['i', 'j', 'k']), C = { j: ['`C` et `B`', '`C[i][j]` et `B[k][j]` avancent d\'une case, `A[i][k]` ne bouge pas : c\'est l\'ordre idéal.'], k: ['`A` seulement', '`A[i][k]` avance d\'une case, mais `B[k][j]` saute une ligne entière à chaque tour.'], i: ['aucune', '`C[i][j]` et `A[i][k]` sautent une ligne entière à chaque tour : le pire choix en C.'] };
    if (r.oui(0.35)) { const o = r.un([['i-k-j', 1], ['k-i-j', 1], ['i-j-k', 0], ['j-k-i', 0], ['k-j-i', 0], ['j-i-k', 0]]); return choix(`En C, l'ordre de boucles **${o[0]}** lit-il toutes les matrices de façon contiguë dans la boucle interne ?`, o[1] ? 'oui' : 'non', ['oui', 'non'], o[1] ? 'Boucle interne en j : `C[i][j]` et `B[k][j]` avancent d\'une case.' : `Boucle interne en ${o[0][4]} : au moins une matrice est lue par colonnes.`); }
    return choix(`En C, $C \\leftarrow C + AB$ avec \`${i}\` comme boucle **interne**. Quelles matrices sont lues de case en case ?`, C[i][0], ['`C` et `B`', '`A` seulement', 'aucune', '`A` et `B`', 'les trois'], C[i][1]);
  },
  tailleBloc(r) {
    const [n, k] = r.un([['32 Kio', 32], ['48 Kio', 48], ['256 Kio', 256], ['512 Kio', 512], ['1 Mio', 1024], ['2 Mio', 2048]]), c = k * 1024, b = Math.floor(Math.sqrt(c / 24));
    return calcul(r, { q: `Cache de ${n}. Quelle est la plus grande taille $b$ telle que trois blocs $b \\times b$ de \`double\` y tiennent ?`, rep: b, tol: 0.02, faux: [Math.floor(Math.sqrt(c / 8)), Math.floor(Math.sqrt(c / 3)), Math.floor(c / 24 / 100), Math.floor(Math.sqrt(c / 48)), Math.floor(Math.sqrt(c / 24) * 2)], e: `$3b^2 \\times 8 \\le ${tex(c)}$, donc $b \\le \\sqrt{${tex(c)}/24} \\approx ${tex(Math.sqrt(c / 24), 5)}$ : on prend l'entier juste en dessous, ${b}.` });
  },
  packing(r) {
    const KC = r.un([256, 384, 512]), NC = r.un([2048, 4096, 8192]), MC = r.un([64, 96, 128, 192]), gros = r.oui();
    const o = gros ? KC * NC * 8 / 1048576 : MC * KC * 8 / 1024;
    return calcul(r, { q: gros ? `Panneau $\\tilde B$ de $K_C \\times N_C = ${KC} \\times ${NC}$ \`double\` : combien de Mio ?` : `Bloc $\\tilde A$ de $M_C \\times K_C = ${MC} \\times ${KC}$ \`double\` : combien de Kio ?`, rep: o, u: gros ? 'Mio' : 'Kio', faux: [o / 8, o * 2, o / 2, o * 8], e: gros ? 'Il vit dans le cache L3, partagé entre les cœurs.' : 'Il doit occuper une bonne partie du L2, sans le remplir.' });
  },
  hpcg(r) {
    const [m, l, c] = r.un(TOP);
    return calcul(r, { q: `TOP500 de novembre 2026 : ${m} fait ${nb(l, 5)} PFlop/s en HPL et ${nb(c, 4)} PFlop/s en HPCG. Quel rapport HPCG / HPL ?`, rep: +(100 * c / l).toPrecision(2), u: '%', tol: 0.05, faux: [10 * 100 * c / l, 100 * c / l / 10, 50, 100 * c / l * 4].map(x => +x.toPrecision(2)), e: m === 'Fugaku' ? 'Le meilleur rapport du lot : beaucoup de bande passante mémoire par flop.' : 'Autour de 1 % : HPCG est limité par la mémoire, HPL par le calcul.' });
  },
  nnzPoisson(r) {
    if (r.oui(0.7)) { const m = r.un([3, 4, 5, 10, 20, 100]); return calcul(r, { q: `Laplacien 2D à 5 points sur une grille ${m} × ${m} : combien de non-nuls exactement ?`, rep: 5 * m * m - 4 * m, faux: [5 * m * m, m ** 4, 4 * m * m, 5 * m * m - 2 * m], e: `5 par point, moins les voisins absents : ${m} sur chacun des 4 bords. $5m^2 - 4m$.` }); }
    const m = r.un([3, 4, 5, 10]); return calcul(r, { q: `Laplacien 3D à 7 points sur une grille ${m} × ${m} × ${m} : combien de non-nuls exactement ?`, rep: 7 * m ** 3 - 6 * m * m, faux: [7 * m ** 3, 5 * m ** 3, 7 * m ** 3 - 6 * m, 6 * m ** 3], e: `7 par point, moins un voisin par point de chacune des 6 faces : $7m^3 - 6m^2$.` });
  },
  csrRowptr(r) {
    const M = creuse(r, 4), { row, col } = csr(M), f = t => '`' + t.join(' ') + '`';
    if (r.oui(0.6)) return { type: 'choix', q: `Quel est le tableau \`row_ptr\` en CSR (indices à partir de 0) ?\n\n${matriceTex(M)}`, options: qcm(row, [row.slice(1).map((x, i) => x - row[i]), row.map(x => x + 1), [...row.slice(0, 4)], row.map((x, i) => i ? x - (i % 2) : 0), row.slice(1)], f), e: `Il commence à 0 et finit au nombre de non-nuls (${col.length}) ; il a n + 1 = 5 cases.` };
    const inv = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (M[i][j]) inv.push(i);
    return { type: 'choix', q: `Quel est le tableau \`col_idx\` en CSR (indices à partir de 0) ?\n\n${matriceTex(M)}`, options: qcm(col, [inv, col.map(x => x + 1), [...col].reverse(), [...col].sort()], f), e: 'On lit ligne par ligne et on note la colonne de chaque non-nul.' };
  },
  csrCase(r) {
    const M = creuse(r, 5), { row, col, val } = csr(M), t = `\`row_ptr = ${row.join(' ')}\`\n\`col_idx = ${col.join(' ')}\`\n\`val     = ${val.join(' ')}\``.replace(/ {2,}/g, ' ');
    if (r.oui(0.4)) { const i = r.ent(0, 4); return calcul(r, { q: `Combien de non-nuls dans la ligne ${i} (la première est 0) ?\n${t.split('\n')[0]}`, rep: row[i + 1] - row[i], faux: [row[i], row[i + 1], row[i + 1] - row[i] + 1, 5], e: `\`row_ptr[${i + 1}] − row_ptr[${i}]\` = ${row[i + 1]} − ${row[i]}.` }); }
    let i, j; const plein = r.oui(0.7); do { i = r.ent(0, 4); j = r.ent(0, 4); } while (!!M[i][j] !== plein);
    return calcul(r, { q: `Que vaut $A_{${i},${j}}$ (indices à partir de 0) ?\n${t}`, rep: M[i][j], faux: [0, ...r.melange(val)].filter(x => x !== M[i][j]).slice(0, 4), e: `La ligne ${i} occupe les cases ${row[i]} à ${row[i + 1] - 1} ; ${plein ? `on y trouve la colonne ${j}` : `la colonne ${j} n'y est pas : la valeur est nulle`}.` });
  },
  csrOctets(r) {
    const n = r.un([1e5, 1e6, 1e7]), k = r.un([5, 7, 10, 27]), p = x => +(x / 1e6).toPrecision(3);
    return calcul(r, { q: `${nb(n)} lignes, ${k} non-nuls par ligne, \`double\` et indices de 32 bits. Combien de Mo en CSR ?`, rep: p(12 * n * k + 4 * (n + 1)), tol: 0.02, u: 'Mo', faux: [8, 16, 120, 4].map(x => p(x * n * k)), e: `12 octets par non-nul + 4 par ligne : 12 × ${nb(n * k)} + 4 × ${nb(n)}. En COO : ${nb(p(16 * n * k))} Mo.` });
  },
  ellSurcout(r) {
    const m = r.un([5, 7, 10, 20]), x = r.un([50, 100, 1000, 10000, 40]), f = x / m;
    return calcul(r, { q: `Matrice creuse : ${m} non-nuls par ligne en moyenne, mais ${nb(x)} dans la plus longue. ELL range combien de cases par non-nul utile ?`, rep: f, faux: [x, f / 2, x - m, f * 10, m], e: `Toutes les lignes prennent la longueur maximale : ${nb(x)} / ${m}.` });
  },
  sellSlots(r) {
    const C = r.un([2, 4]), L = Array.from({ length: 8 }, () => r.ent(1, 7)); if (r.oui(0.6)) L[r.ent(0, 7)] = r.ent(9, 14);
    const tr = r.oui(), T = tr ? [...L].sort((a, b) => b - a) : L, s = t => { let k = 0; for (let i = 0; i < 8; i += C) k += C * Math.max(...t.slice(i, i + C)); return k; }, v = s(T);
    return calcul(r, { q: `Longueurs des 8 lignes : ${L.join(', ')}. Combien de cases stocke SELL-${C}${tr ? '-8 (σ = 8 : tri sur les 8 lignes)' : ' sans tri'} ?`, rep: v, faux: [s(tr ? L : [...L].sort((a, b) => b - a)), 8 * Math.max(...L), L.reduce((a, b) => a + b), v + C], e: `Tranches de ${C}${tr ? ' après tri décroissant' : ''}, chacune à la longueur de sa plus longue ligne. ELL en prendrait ${8 * Math.max(...L)}, le strict minimum est ${L.reduce((a, b) => a + b)}.` });
  },
  spmvIntensite(r) {
    const k = r.un([5, 7, 10, 27, 50, 100]), I = 2 * k / (12 * k + 20), B = r.un([100, 200, 300, 400]);
    return calcul(r, { q: `SpMV en CSR avec ${k} non-nuls par ligne : $I = \\dfrac{2\\,nnz}{12\\,nnz + 20\\,n}$. Avec ${B} Go/s de mémoire, performance maximale ?`, rep: +(I * B).toPrecision(3), tol: 0.03, u: 'GFlop/s', faux: [B * 2, B / 2, B * I * 8, B / 12, B], e: `$I = ${tex(I)}$, donc ${nb(I)} × ${B}. Même avec des lignes infinies, on plafonne à ${B}/6 = ${nb(B / 6)}.` });
  },
  bandePoisson(r) {
    const a = r.un([4, 6, 8, 10, 20, 50]), b = r.un([4, 6, 8, 10, 100, 200].filter(x => x !== a));
    return calcul(r, { q: `Laplacien à 5 points sur une grille de ${a} lignes de ${b} points, numérotée ligne par ligne. Plus grand écart $|i - j|$ d'un non-nul ?`, rep: b, faux: [a, a * b, b + 1, a + b, 5], e: `Le voisin du dessous est ${b} numéros plus loin.${a < b ? ` En numérotant colonne par colonne, on descendrait à ${a}.` : ''}` });
  },
  gershgorin(r) {
    const M = [0, 1, 2].map(() => [0, 0, 0]); for (let i = 0; i < 3; i++) { M[i][i] = r.ent(-2, 9); for (let j = i + 1; j < 3; j++) M[i][j] = M[j][i] = r.ent(-2, 2); }
    const R = M.map((l, i) => l.reduce((s, x, j) => s + (i === j ? 0 : Math.abs(x)), 0)), lo = Math.min(...M.map((l, i) => l[i] - R[i])), hi = Math.max(...M.map((l, i) => l[i] + R[i])), f = ([a, b]) => `[${nb(a)} ; ${nb(b)}]`;
    const d = M.map((l, i) => l[i]);
    return { type: 'choix', q: `Matrice symétrique : dans quel intervalle Gershgorin place-t-il toutes les valeurs propres ?\n\n${matriceTex(M)}`, options: qcm([lo, hi], [[Math.min(...d), Math.max(...d)], [lo - 1, hi + 2], [Math.min(...d) - Math.max(...R) - 1, Math.max(...d)], [lo + 1, hi], [0, hi + 1]], f), e: `Centres ${d.map(x => nb(x)).join(', ')} ; rayons ${R.join(', ')} (somme des |hors diagonale| de la ligne).` };
  },
  poissonPropre(r) {
    const m = r.un([2, 3, 5, 9]), h = 1 / (m + 1), p = r.ent(1, Math.min(m, 3)), q = r.ent(1, Math.min(m, 3)), l = 4 - 2 * Math.cos(p * Math.PI * h) - 2 * Math.cos(q * Math.PI * h), v = +l.toPrecision(3);
    return calcul(r, { q: `Poisson 2D, $h = 1/${m + 1}$ : que vaut $\\lambda_{${p},${q}} = 4 - 2\\cos(${p > 1 ? p : ''}\\pi h) - 2\\cos(${q > 1 ? q : ''}\\pi h)$ ?`, rep: v, tol: 0.03, faux: [8 - l, l / 2, 4 - l / 2, l + 1, 2 * l].map(x => +x.toPrecision(3)), e: `Toutes sont strictement entre 0 et 8. La plus petite vaut environ $2\\pi^2h^2$, d'où un conditionnement en $1/h^2$.` });
  },
  puissanceIter(r) {
    const q = r.un([0.5, 0.8, 0.9, 0.95, 0.99]), d = r.un([3, 6, 8]), n = Math.ceil(d * Math.log(10) / -Math.log(q) - 1e-9);
    return calcul(r, { q: `Méthode de la puissance avec $|\\lambda_2/\\lambda_1| = ${tex(q)}$. Combien d'itérations pour diviser l'erreur par $10^{${d}}$ ?`, rep: n, tol: 0.03, faux: [Math.ceil(n / 2), n * 2, Math.ceil(d / (1 - q) / 2.3 / 2), d * 10, n * 10], e: `On résout $${tex(q)}^k = 10^{-${d}}$ : $k = ${d}\\ln 10 / (-\\ln ${tex(q)})$.` });
  },
  krylovArnoldi(r) {
    const k = r.un([10, 20, 30, 50, 100]);
    if (r.oui()) return calcul(r, { q: `Arnoldi pendant ${k} pas : combien de produits scalaires d'orthogonalisation (sans compter les normes) ?`, rep: k * (k + 1) / 2, faux: [k, 2 * k, k * k, k * (k + 1)], e: `Au pas $j$, on orthogonalise contre $j$ vecteurs : $1 + 2 + … + ${k}$. Lanczos n'en fait qu'un nombre fixe par pas.` });
    const n = r.un([1e6, 1e7]), o = (k + 1) * n * 8 / 1e9;
    return calcul(r, { q: `$n = ${tex(n)}$ inconnues. Mémoire de la base d'Arnoldi après ${k} pas ($k + 1$ vecteurs de \`double\`) ?`, rep: +o.toPrecision(3), tol: 0.03, u: 'Go', faux: [3 * n * 8 / 1e9, o * 10, o / 8, k * k * 8 / 1e3].map(x => +x.toPrecision(3)), e: `${k + 1} × ${nb(n)} × 8 octets. Lanczos se contente de 3 vecteurs : ${nb(3 * n * 8 / 1e9)} Go.` });
  },
  svdStockage(r) {
    const m = r.un([1000, 2000, 5000, 10000]), n = r.un([500, 1000, 2000]), k = r.un([10, 20, 50]), g = m * n / (k * (m + n + 1));
    return calcul(r, { q: `Une matrice ${nb(m)} × ${nb(n)} remplacée par sa SVD tronquée au rang ${k}. Combien de nombres faut-il garder, si $U_k$, les valeurs singulières et $V_k$ sont rangés à part ?`, rep: k * (m + n + 1), faux: [k * m * n / 100, m * n, k * (m + n + 1) / 2, k * k, k * m], e: `$k(m + n + 1)$ : $k$ colonnes de U, $k$ de V, $k$ valeurs singulières. ${nb(g, 2)} fois moins que la matrice pleine.` });
  },
  svdPasses(r) {
    const q = r.ent(0, 3);
    return calcul(r, { q: `SVD aléatoire avec $q = ${q}$ itération${q > 1 ? 's' : ''} de puissance : combien de passes sur la matrice $A$ ?`, rep: 2 + 2 * q, faux: [q + 1, 2 * q, q + 2, 2 * q + 3], e: 'Une pour l\'échantillon $A\\Omega$, une pour la projection $Q^\\top A$, et deux ($A$ puis $A^\\top$) par itération de puissance.' });
  },
  chemins(r) {
    const n = 4, k = r.ent(2, 3); let A, M, i, j, x, essais = 0;
    do { A = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (r.oui(0.6)) A.push([a, b]); M = Array.from({ length: n }, () => Array(n).fill(0)); A.forEach(([a, b]) => { M[a][b] = M[b][a] = 1; }); i = r.ent(0, 3); j = r.ent(0, 3); x = puissanceMat(M, k)[i][j]; essais++; } while ((A.length < 3 || x < 1 || x > 9) && essais < 200);
    return calcul(r, { q: `Combien de chemins de longueur ${k} vont du sommet ${i + 1} au sommet ${j + 1} (on peut repasser par un sommet) ?`, fig: graphe({ n, aretes: A, l: 230, h: 150 }), rep: x, faux: [x + 1, x - 1, x + 2, 2 * x, 0].filter(y => y >= 0), e: `C'est la case (${i + 1}, ${j + 1}) de $A^{${k}}$.` });
  },
  laplacienForme(r) {
    const n = 5; let A, x; do { A = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (r.oui(0.5)) A.push([a, b]); x = Array.from({ length: n }, () => r.un([-1, 1])); } while (A.length < 5 || new Set(x).size < 2);
    const coupe = A.filter(([a, b]) => x[a] !== x[b]).length, v = 4 * coupe;
    return calcul(r, { q: `Chaque sommet porte $x_i = \\pm1$. Que vaut $x^\\top L x$ pour ce graphe ?`, fig: graphe({ n, aretes: A, valeurs: x.map(y => y > 0 ? '+1' : '−1'), l: 280 }), rep: v, faux: [coupe, 2 * coupe, 4 * A.length, v + 4, 0], e: `$x^\\top L x = \\sum (x_i - x_j)^2$ sur les arêtes : 4 par arête coupée. Ici ${coupe} arête${coupe > 1 ? 's' : ''} coupée${coupe > 1 ? 's' : ''}.` });
  },
  fiedlerGrille(r) {
    const [a, b] = r.un([[4, 2], [10, 5], [20, 10], [50, 20], [100, 50]]), l = 2 - 2 * Math.cos(Math.PI / a);
    return calcul(r, { q: `Grille de ${a} × ${b} points : $\\lambda_2 = 2 - 2\\cos(\\pi / m)$ avec $m$ la plus grande dimension. Combien ?`, rep: +l.toPrecision(3), tol: 0.03, faux: [2 - 2 * Math.cos(Math.PI / b), l * 10, l / 2, Math.PI / a].map(x => +x.toPrecision(3)), e: `Environ $\\pi^2/m^2$ : plus la grille est longue, plus $\\lambda_2$ est petit, et plus elle est facile à couper en deux.` });
  },
  pagerankIter(r) {
    const a = r.un([0.5, 0.85, 0.9, 0.95, 0.99]), d = r.un([4, 6, 8]), n = Math.ceil(-d * Math.log(10) / Math.log(a) - 1e-9);
    return calcul(r, { q: `PageRank avec α = ${nb(a)} : combien d'itérations environ pour une erreur de $10^{-${d}}$ ?`, rep: n, tol: 0.04, faux: [Math.ceil(n / 2), 2 * n, 10 * d, 10 * n], e: `L'erreur est multipliée par α à chaque tour : $\\log 10^{-${d}} / \\log ${tex(a)}$. Le nombre de pages n'y est pour rien.` });
  }
};
