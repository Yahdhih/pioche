// CSC5101, CUDA, EDP, milieux continus.
import { nb, qcm, calcul, choix, tex } from './outils.js';

const TY = { char: 1, short: 2, int: 4, float: 4, double: 8, long: 8, 'char *': 8 };
export function taille(champs) { let o = 0, al = 1; const pos = []; for (const t of champs) { const a = TY[t]; o = Math.ceil(o / a) * a; pos.push(o); o += a; al = Math.max(al, a); } return { taille: Math.ceil(o / al) * al, pos, utile: champs.reduce((s, t) => s + TY[t], 0) }; }
const pgcd = (a, b) => b ? pgcd(b, a % b) : a;
export const secteurs = (s, o = 4) => new Set(Array.from({ length: 32 }, (_, i) => Math.floor(i * s * o / 32))).size;

export default {
  // --- C et concurrence
  petitBoutiste(r) {
    const o = r.parmi(['12', '34', '56', '78', '9A', 'BC', 'DE', 'F0', '0B', 'AD', 'CA', 'FE'], 4), k = r.ent(0, 3), b = [...o].reverse();
    return { type: 'choix', q: `\`int x = 0x${o.join('')};\` sur un PC ou un Mac. Que vaut l'octet d'adresse \`(char *)&x + ${k}\` ?`, options: qcm(b[k], [o[k], ...o], x => '`0x' + x + '`'), e: `Petit-boutiste : en mémoire, dans l'ordre des adresses, on trouve ${b.join(' ')}.` };
  },
  pointeurArith(r) {
    const t = r.un(['char', 'short', 'int', 'double', 'long']), k = r.ent(2, 6), a = r.un([1000, 2000, 4096]), T = TY[t];
    if (r.oui(0.65)) return calcul(r, { q: `\`${t} *p\` contient l'adresse ${a}. Quelle adresse vaut \`p + ${k}\` (Linux ou Mac, 64 bits) ?`, rep: a + k * T, faux: [a + k, a + k * 4, a + k * 8, a + k * T * 2], e: `On avance de ${k} **éléments** de ${T} octet${T > 1 ? 's' : ''}.` });
    return calcul(r, { q: `\`${t} *p, *q\` : \`p\` vaut ${a}, \`q\` vaut ${a + k * T}. Que vaut \`q - p\` ?`, rep: k, faux: [k * T, k * T * 2, k + 1, 1], e: 'Une différence de pointeurs se compte en éléments, pas en octets.' });
  },
  sizeofStruct(r) {
    const n = r.ent(3, 4), c = Array.from({ length: n }, () => r.un(['char', 'char', 'short', 'int', 'double', 'char *'])); if (new Set(c).size < 2) c[0] = 'double', c[1] = 'char';
    const s = taille(c), code = `struct s {\n${c.map((t, i) => `    ${t.endsWith('*') ? t : t + ' '}${'abcd'[i]};`).join('\n')}\n};`;
    if (r.oui(0.25)) { const i = r.ent(1, n - 1); return calcul(r, { q: `À quel décalage se trouve le champ \`${'abcd'[i]}\` (x86-64) ?\n\`\`\`c\n${code}\n\`\`\``, rep: s.pos[i], faux: [c.slice(0, i).reduce((a, t) => a + TY[t], 0), s.pos[i] + 4, i * 8, i], e: `Un \`${c[i]}\` s'aligne sur ${TY[c[i]]} octet${TY[c[i]] > 1 ? 's' : ''}. Décalages : ${s.pos.join(', ')}.` }); }
    const mieux = taille([...c].sort((a, b) => TY[b] - TY[a])).taille;
    return calcul(r, { q: `Que vaut \`sizeof(struct s)\` sur x86-64 ?\n\`\`\`c\n${code}\n\`\`\``, rep: s.taille, faux: [s.utile, n * 8, s.taille + 8, s.taille - 4, n * 4], e: `Décalages : ${s.pos.join(', ')}, puis arrondi au plus grand alignement. ${mieux < s.taille ? `Rangés du plus grand au plus petit : ${mieux} octets.` : `Seulement ${s.utile} octets utiles.`}` });
  },
  // --- CUDA
  warpCompte(r) {
    const b = r.un([4, 8, 16, 64]), t = r.un([32, 48, 64, 100, 128, 200, 256]), w = Math.ceil(t / 32);
    return calcul(r, { q: `Une grille de ${b} blocs de ${t} threads. Combien de warps en tout ?`, rep: b * w, faux: [b * t / 32, b * t, w, b * (w + 1), Math.ceil(b * t / 64)].filter(Number.isInteger), e: `${t} threads = ${w} warp${w > 1 ? 's' : ''} par bloc${t % 32 ? `, le dernier incomplet (${t % 32} threads)` : ''} : un warp ne mélange jamais deux blocs.` });
  },
  creteGpu(r) {
    const s = r.un([20, 40, 80, 108]), c = r.un([64, 128]), f = r.un([1.2, 1.4, 1.5, 1.7]), P = s * c * f * 2 / 1000;
    return calcul(r, { q: `${s} SM de ${c} cœurs FP32 à ${nb(f)} GHz, une FMA compte pour 2 opérations. Puissance crête en TFlop/s ?`, rep: +P.toPrecision(3), tol: 0.02, u: 'TFlop/s', faux: [P / 2, P * 32, P * 2, s * f / 10].map(x => +x.toPrecision(3)), e: `${s} × ${c} × ${nb(f)} × 2 / 1000.` });
  },
  indexGlobal(r) {
    const d = r.un([64, 128, 256]), b = r.ent(1, 9), t = r.ent(0, d - 1);
    if (r.oui()) return calcul(r, { q: `\`blockDim.x = ${d}\`, \`blockIdx.x = ${b}\`, \`threadIdx.x = ${t}\`. Que vaut l'indice global ?`, rep: b * d + t, faux: [t * d + b, b + t, (b + 1) * d + t, b * d], e: '`blockIdx.x * blockDim.x + threadIdx.x`.' });
    const i = b * d + t; return calcul(r, { q: `\`blockDim.x = ${d}\`. Quel bloc traite la case ${i} ?`, rep: b, faux: [b + 1, t, b - 1, Math.floor(i / 32)], e: `${i} / ${d}, arrondi en dessous ; le thread est le reste, ${t}.` });
  },
  secteurs(r) {
    const s = r.un([1, 2, 4, 8, 16]), v = secteurs(s);
    return calcul(r, { q: `Les 32 threads d'un warp lisent \`a[${s === 1 ? 'i' : s + ' * i'}]\` (\`float\`, aligné). Combien de secteurs de 32 octets sont transférés ?`, rep: v, faux: [32, 4, 1, 8, 16, v * 2], e: `128 octets utiles sur ${v * 32} transférés : ${nb(100 * 128 / (v * 32))} % d'efficacité.` });
  },
  bancs(r) {
    const s = r.un([1, 2, 3, 4, 5, 8, 16, 32]), g = pgcd(s, 32);
    return calcul(r, { q: `Mémoire partagée à 32 bancs. Un warp lit \`s[${s === 1 ? 'i' : s + ' * i'}]\` (\`float\`). En combien de passes ?`, rep: g, faux: [1, s, 32 / g, 32, 2 * g], e: `${g} thread${g > 1 ? 's' : ''} par banc : pgcd(${s}, 32). ${s % 2 && s > 1 ? 'Un pas impair ne crée jamais de conflit.' : ''}` });
  },
  // --- Évaluation de performance
  efficacite(r) {
    const n = r.un([1, 2, 4, 5, 10]), c = r.un([0.5, 0.8, 1.2, 1.5, 2]), f = r.un([2, 2.5, 4]), t = n * c / f;
    if (r.oui(0.7)) return calcul(r, { q: `${n} milliard${n > 1 ? 's' : ''} d'instructions, ${nb(c)} cycle${c >= 2 ? 's' : ''} par instruction en moyenne, processeur à ${nb(f)} GHz. Temps d'exécution ?`, rep: +t.toPrecision(3), tol: 0.02, u: 's', faux: [n / f, n * c, n * f / c, t * 2, n * c * f].map(x => +x.toPrecision(3)), e: 'Temps = instructions × CPI / fréquence. Les trois comptent : le nombre d\'instructions seul ne dit rien.' });
    return calcul(r, { q: `Un processeur à ${nb(f)} GHz, ${nb(c)} cycle${c >= 2 ? 's' : ''} par instruction. Combien de MIPS ?`, rep: Math.round(1000 * f / c), tol: 0.02, faux: [1000 * f * c, 1000 * f, 1000 / c, 500 * f / c].map(Math.round), e: 'Fréquence / CPI. Facile à calculer, mais mauvaise métrique : un programme plus lent peut avoir plus de MIPS.' });
  },
  harmoniqueVitesse(r) {
    const [a, b] = r.un([[30, 60], [40, 60], [60, 120], [20, 30], [100, 300], [50, 200]]), h = 2 * a * b / (a + b), gf = r.oui();
    return calcul(r, { q: gf ? `Une moitié des opérations tourne à ${a} MFlop/s, l'autre à ${b}. Vitesse moyenne ?` : `Aller à ${a} km/h, retour à ${b} km/h, même trajet. Vitesse moyenne ?`, rep: +h.toPrecision(3), tol: 0.02, u: gf ? 'MFlop/s' : 'km/h', faux: [(a + b) / 2, Math.sqrt(a * b), a, b].map(x => +x.toPrecision(3)), e: `Moyenne **harmonique** : $2 / (1/${a} + 1/${b})$. La partie lente dure plus longtemps, donc elle pèse plus.` });
  },
  little(r) {
    const l = r.un([5, 10, 20, 50, 200]), t = r.un([0.1, 0.2, 0.5, 2, 4]), N = l * t, w = r.ent(0, 2);
    if (w === 0) return calcul(r, { q: `Un serveur reçoit ${l} requêtes par seconde, chacune y passe ${nb(t)} s. Combien de requêtes en cours en moyenne ?`, rep: N, faux: [l / t, l + t, N * 2, l], e: 'Loi de Little : $N = \\lambda R$. Elle marche quelle que soit la loi des arrivées.' });
    if (w === 1) return calcul(r, { q: `En moyenne ${nb(N)} requête${N >= 2 ? 's' : ''} en cours, ${l} arrivent par seconde. Temps passé par chacune ?`, rep: t, tol: 0.02, u: 's', faux: [N * l, l / N, t * 2, 1 / l].map(x => +x.toPrecision(3)), e: '$R = N / \\lambda$.' });
    return calcul(r, { q: `En moyenne ${nb(N)} requête${N >= 2 ? 's' : ''} en cours, chacune reste ${nb(t)} s. Quel débit, en requêtes par seconde ?`, rep: l, faux: [N * t, N, t / N, l * 2].map(x => +x.toPrecision(3)), e: '$\\lambda = N / R$.' });
  },
  mm1(r) {
    const u = r.un([0.5, 0.8, 0.9, 0.95]), s = r.un([1, 2, 5, 10]), R = s / (1 - u), w = r.ent(0, 2);
    if (w === 0) return calcul(r, { q: `File M/M/1 : service de ${s} ms, serveur occupé à ${100 * u} %. Temps de réponse moyen ?`, rep: +R.toPrecision(4), u: 'ms', tol: 0.02, faux: [s * u, s / u, s * (1 + u), R / 2, R - s].map(x => +x.toPrecision(3)), e: `$R = S / (1 - \\rho) = ${s} / ${tex(1 - u)}$. Le temps d'attente seul : ${nb(R - s)} ms.` });
    if (w === 1) return calcul(r, { q: `File M/M/1 avec $\\rho = ${tex(u)}$ : combien de clients en moyenne dans le système ?`, rep: +(u / (1 - u)).toPrecision(3), faux: [u, 1 / (1 - u), 1 / u, u / (1 - u) / 2].map(x => +x.toPrecision(3)), tol: 0.02, e: '$N = \\rho / (1 - \\rho)$ : à 50 %, un seul client ; à 95 %, dix-neuf.' });
    const l = r.un([20, 50, 80, 90]); return calcul(r, { q: `${l} clients par seconde, service de 10 ms en moyenne, un seul serveur. Quel est le taux d'occupation ρ ?`, rep: l, u: '%', faux: [l / 10, 100 - l, l * 2, 100 / l].map(x => +x.toPrecision(3)), e: `$\\rho = \\lambda S = ${l} \\times 0{,}01$. Au-delà de 100 %, la file grandit sans fin.` });
  },
  planFactoriel(r) {
    const k = r.ent(2, 5), n = r.un([1, 3, 5, 10]);
    if (r.oui()) return calcul(r, { q: `Plan factoriel complet à ${k} facteurs de 2 niveaux, ${n} répétition${n > 1 ? 's' : ''} de chaque cas. Combien d'expériences ?`, rep: 2 ** k * n, faux: [2 * k * n, k * k * n, 2 ** k, 2 ** k + n, 2 * k], e: `$2^{${k}} \\times ${n}$. Le nombre explose avec les facteurs : d'où les plans fractionnaires.` });
    const a = r.ent(2, 4), b = r.ent(2, 5), c = r.ent(2, 3); return calcul(r, { q: `3 facteurs à ${a}, ${b} et ${c} niveaux, plan complet, ${n} répétition${n > 1 ? 's' : ''}. Combien d'expériences ?`, rep: a * b * c * n, faux: [(a + b + c) * n, a * b * c, a * b * n, a * b * c + n], e: `${a} × ${b} × ${c} × ${n}.` });
  },
  // --- Milieux continus
  divergenceVitesse(r) {
    const a = r.ent(-4, 4), b = r.ent(-4, 4), z = r.oui() ? -a - b : r.ent(-4, 4), d = a + b + z, f = (c, v) => c === 0 ? '0' : `${c === 1 ? '' : c === -1 ? '-' : c}${v}`;
    return r.oui() ? calcul(r, { q: `$\\vec V = (${f(a, 'x')},\\; ${f(b, 'y')},\\; ${f(z, 'z')})$. Que vaut $\\mathrm{div}\\,\\vec V$ ?`, rep: d, faux: [a * b * z, Math.abs(a) + Math.abs(b) + Math.abs(z), -d, a + b, d + 1, d - 2], e: `${nb(a)} ${b < 0 ? '−' : '+'} ${nb(Math.abs(b))} ${z < 0 ? '−' : '+'} ${nb(Math.abs(z))}. ${d ? 'Non nulle : les particules changent de volume.' : 'Nulle : écoulement incompressible.'}` })
      : choix(`L'écoulement $\\vec V = (${f(a, 'x')},\\; ${f(b, 'y')},\\; ${f(z, 'z')})$ est-il incompressible ?`, d ? 'non' : 'oui', ['oui', 'non'], `$\\mathrm{div}\\,\\vec V = ${d}$.`);
  },
  mohr(r) {
    const [dx, t] = r.un([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]]), k = r.un([5, 10]), c = r.ent(1, 9) * 10, sx = c + dx * k, sy = c - dx * k, T = t * k, R = Math.hypot(dx, t) * k, w = r.ent(0, 2);
    const q = `Contraintes planes : $\\sigma_{xx} = ${sx}$, $\\sigma_{yy} = ${sy}$, $\\sigma_{xy} = ${T}$ MPa.`;
    if (w === 0) return calcul(r, { q: q + ' Plus grande contrainte principale dans le plan ?', rep: c + R, u: 'MPa', faux: [sx, c + T, sx + T, R, c - R], e: `Centre ${c}, rayon $\\sqrt{(${dx * k})^2 + ${T}^2} = ${R}$.` });
    if (w === 1) return calcul(r, { q: q + ' Rayon du cercle de Mohr, donc cisaillement maximal dans le plan ?', rep: R, u: 'MPa', faux: [T, dx * k, 2 * R, c, dx * k + T], e: `$\\sqrt{((\\sigma_{xx} - \\sigma_{yy})/2)^2 + \\sigma_{xy}^2}$.` });
    const a = r.ent(5, 20) * 10, b = r.ent(-10, 4) * 10; return calcul(r, { q: `Contraintes principales : ${a}, ${nb(Math.round((a + b) / 2))} et ${nb(b)} MPa. Cisaillement maximal ?`, rep: (a - b) / 2, u: 'MPa', faux: [a - b, a, (a + b) / 2, a / 2], e: 'Demi-écart entre la plus grande et la plus petite, atteint sur une facette à 45°.' });
  },
  vonMises(r) {
    const w = r.ent(0, 2), s = r.un([100, 150, 200, 250]);
    if (w === 0) return calcul(r, { q: `Cisaillement pur $\\tau = ${s}$ MPa. Contrainte équivalente de von Mises ?`, rep: Math.round(Math.sqrt(3) * s), tol: 0.02, u: 'MPa', faux: [s, 2 * s, Math.round(s / Math.sqrt(3)), 3 * s], e: `$\\sqrt 3\\,\\tau$ : un métal cède en cisaillement pour une contrainte 1,7 fois plus petite qu'en traction.` });
    if (w === 1) return calcul(r, { q: `Pression hydrostatique : $\\sigma_1 = \\sigma_2 = \\sigma_3 = -${s}$ MPa. Contrainte de von Mises ?`, rep: 0, u: 'MPa', faux: [s, 3 * s, Math.round(Math.sqrt(3) * s)], e: 'Elle ne voit que les écarts : une pression seule ne plastifie pas un métal.' });
    return calcul(r, { q: `Traction $\\sigma = ${s}$ MPa et cisaillement $\\tau = ${s / 2}$ MPa. Contrainte de von Mises ?`, rep: Math.round(Math.sqrt(s * s + 3 * s * s / 4)), tol: 0.02, u: 'MPa', faux: [s, 1.5 * s, Math.round(s * Math.sqrt(1.25)), 2 * s], e: '$\\sqrt{\\sigma^2 + 3\\tau^2}$.' });
  },
  traction(r) {
    const [m, E, n] = r.un([['acier', 210, 0.3], ['aluminium', 70, 0.33], ['cuivre', 120, 0.34]]), s = r.un([42, 70, 105, 210]), e = s / E * 1e-3;
    if (r.oui(0.65)) return calcul(r, { q: `Une barre (${m}, $E = ${E}$ GPa) tirée à ${s} MPa. Allongement relatif, en pour mille ?`, rep: +(e * 1e3).toPrecision(3), tol: 0.02, u: '‰', faux: [e * 1e4, e * 1e2, E / s, n * e * 1e3].map(x => +x.toPrecision(3)), e: `$\\varepsilon = \\sigma / E = ${s} / ${E * 1000}$.` });
    return calcul(r, { q: `Une barre (${m}, $\\nu = ${tex(n)}$) s'allonge de 1 ‰. Déformation latérale, en pour mille ?`, rep: -n, tol: 0.02, u: '‰', faux: [n, -1, -n / 2, n - 1].map(x => +x.toPrecision(3)), e: '$\\varepsilon_{lat} = -\\nu\\,\\varepsilon$ : elle s\'amincit.' });
  },
  reynolds(r) {
    const [f, ro, mu] = r.un([['Eau', 1000, 1e-3], ['Air', 1.2, 1.8e-5], ['Huile', 900, 0.1]]), v = r.un([0.1, 1, 2, 10]), d = r.un([0.01, 0.05, 0.1]), R = ro * v * d / mu;
    return calcul(r, { q: `${f} ($\\rho = ${tex(ro)}$ kg/m³, $\\mu = ${mu === 1e-3 ? '10^{-3}' : mu === 0.1 ? '0{,}1' : '1{,}8 \\cdot 10^{-5}'}$ Pa·s) à ${nb(v)} m/s dans un tube de ${nb(d * 100)} cm. Nombre de Reynolds ?`, rep: +R.toPrecision(3), tol: 0.04, faux: [R / 10, R * 10, R / 2, ro * v / mu / 100].map(x => +x.toPrecision(3)), e: `$\\rho V D / \\mu$. ${R < 2000 ? 'Sous 2000 environ : laminaire.' : R > 4000 ? 'Au-dessus de 4000 environ : turbulent.' : 'Entre les deux régimes.'}` });
  }
};
