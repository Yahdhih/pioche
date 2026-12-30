import { nb, calcul, choix, tex } from './outils.js';

const ef = x => +Math.exp(-x).toPrecision(2);
export default {
  boltzmannRapport(r) {
    const t = r.ent(0, 2);
    if (t === 0) { const x = r.un([1, 2, 3, 5]); return calcul(r, { q: `Deux configurations diffèrent de $${x}\\,k_BT$. La plus haute est combien de fois moins probable ?`, rep: Math.round(Math.exp(x) * 10) / 10, tol: 0.05, faux: [x, x * 10, Math.round(Math.exp(x) * 5) / 10, 2 ** x, x * x], e: `$e^{${x}} \\approx ${tex(Math.exp(x))}$. Le facteur est exponentiel, pas proportionnel.` }); }
    if (t === 1) { const d = r.un([0.6, 1.2, 1.8, 3]), x = d / 0.6; return calcul(r, { q: `À 300 K, $k_BT \\approx 0{,}6$ kcal/mol. Rapport de probabilité $p_2/p_1$ pour un écart de ${nb(d)} kcal/mol ?`, rep: ef(x), tol: 0.05, faux: [ef(d), ef(x) * 10, 1 / x, ef(2 * x)].map(y => +y.toPrecision(2)), e: `$e^{-${tex(x)}}$ : on divise d'abord l'énergie par $k_BT$.` }); }
    const g = r.un([5, 10, 20, 100]), x = r.un([1, 2, 3]), v = g * Math.exp(-x);
    return calcul(r, { q: `L'état B a une énergie plus haute de $${x}\\,k_BT$ que A, mais ${g} fois plus de configurations. Que vaut $P(B)/P(A)$ ?`, rep: +v.toPrecision(2), tol: 0.05, faux: [ef(x), g, 1 / v, g / x, g * Math.exp(x)].map(y => +y.toPrecision(2)), e: `$${g} \\times e^{-${x}}$. ${v > 1 ? 'L\'entropie gagne : l\'état le plus haut en énergie est le plus probable.' : 'L\'énergie gagne, mais de peu.'}` });
  },
  entropieVolume(r) {
    const k = r.un([2, 3, 4, 10]), v = Math.log(k);
    return r.oui(0.6) ? calcul(r, { q: `Un gaz parfait passe à un volume ${k} fois plus grand, à température constante. Variation d'entropie, en unités de $N k_B$ ?`, rep: +v.toPrecision(3), tol: 0.03, faux: [k, -v, v * 3, v / 2, 1 / k].map(x => +x.toPrecision(3)), e: `$\\Delta S = N k_B \\ln(V_2/V_1)$, soit $\\ln ${k}$ en unités de $N k_B$. Chaque atome a ${k} fois plus de places possibles.` })
      : calcul(r, { q: `Même gaz, volume ${k} fois plus grand, à $T$ constante. De combien varie l'énergie libre $F$, en unités de $N k_BT$ ?`, rep: +(-v).toPrecision(3), tol: 0.03, faux: [v, -k, k, -v / 2].map(x => +x.toPrecision(3)), e: '$U$ ne change pas, donc $\\Delta F = -T\\Delta S$ : elle baisse, la détente est spontanée.' });
  },
  metropolis(r) {
    if (r.oui(0.25)) { const d = r.un([0.5, 1, 2, 3]); return choix(`Metropolis : un déplacement fait **baisser** l'énergie de $${tex(d)}\\,k_BT$. On fait quoi ?`, 'on accepte toujours', [`on accepte avec la probabilité ${nb(ef(d))}`, 'on refuse', 'on tire à pile ou face'], 'Le tirage au sort ne sert que si l\'énergie monte.'); }
    const d = r.un([0.5, 1, 1.5, 2, 3]), p = Math.exp(-d);
    if (r.oui()) { let u; do { u = r.ent(2, 97) / 100; } while (Math.abs(u - p) < 0.04); return choix(`Metropolis : $\\Delta U = +${tex(d)}\\,k_BT$, nombre tiré au hasard entre 0 et 1 : ${nb(u)}. Accepté ?`, u < p ? 'accepté' : 'refusé', ['accepté', 'refusé'], `On accepte si le tirage est sous $e^{-${tex(d)}} \\approx ${tex(p)}$. ${u < p ? '' : 'Refusé : l\'ancienne configuration est comptée une fois de plus.'}`); }
    return calcul(r, { q: `Metropolis : probabilité d'accepter un déplacement de $\\Delta U = +${tex(d)}\\,k_BT$ ?`, rep: +p.toPrecision(2), tol: 0.05, faux: [1 - p, 1 / (1 + d), p / 2, p * p, 0.5].map(x => +x.toPrecision(2)), e: `$e^{-${tex(d)}}$.` });
  },
  mdPas(r) {
    const [tt, ps] = r.un([['1 ns', 1e3], ['10 ns', 1e4], ['100 ns', 1e5], ['1 µs', 1e6]]), dt = r.un([1, 2, 4]), n = ps * 1e3 / dt;
    if (r.oui(0.55)) return calcul(r, { q: `Simuler ${tt} avec un pas de ${dt} fs : combien de millions de pas ?`, rep: n / 1e6, faux: [n / 1e5, n / 1e7, n * dt / 1e6 * 2, n / 2e6], e: `1 ns = $10^6$ fs. ${nb(ps * 1e3)} fs / ${dt} fs.` });
    const c = r.un([1, 2, 5]), h = n * c / 1e3 / 3600; return calcul(r, { q: `${tt} avec un pas de ${dt} fs, et ${c} ms de calcul par pas. Combien d'heures ?`, rep: +h.toPrecision(3), tol: 0.03, faux: [h * 24, h / 24, h * 10, h / 10].map(x => +x.toPrecision(3)), e: `${nb(n)} pas × ${c} ms = ${nb(n * c / 1e3)} s. Gagner un facteur 2 sur le pas (en figeant les liaisons avec H) vaut un supercalculateur deux fois plus gros.` });
  },
  harmonique(r) {
    const k = r.un([300, 340, 450]), d = r.un([0.05, 0.1, 0.2]), U = k * d * d;
    return calcul(r, { q: `Liaison $U = k(r - r_0)^2$ avec $k = ${k}$ kcal/mol/Å². On l'étire de ${nb(d)} Å. Énergie ?`, rep: +U.toPrecision(3), tol: 0.02, u: 'kcal/mol', faux: [k * d, U / 2, U * 10, 2 * k * d].map(x => +x.toPrecision(3)), e: `${k} × ${nb(d * d)}. À comparer à $k_BT \\approx 0{,}6$ : une liaison ne s'étire presque pas. Avec la convention $\\frac12 k$, ce serait la moitié.` });
  },
  ljEnergie(r) {
    const e = r.un([0.1, 0.15, 0.2, 1]), [n, x] = r.un([['$r = r^*$', 1], ['$r = 2r^*$', 2], ['$r = 1{,}5\\,r^*$', 1.5], ['$r = r^*/2^{1/6}$', 2 ** (-1 / 6)], ['$r = 0{,}8\\,r^*$', 0.8]]), a = x ** -12, b = 2 * x ** -6, U = Math.abs(a - b) < 1e-9 ? 0 : +(e * (a - b)).toPrecision(2);
    return calcul(r, { q: `Lennard-Jones $U = \\varepsilon[(r^*/r)^{12} - 2(r^*/r)^6]$ avec $\\varepsilon = ${tex(e)}$ kcal/mol. Que vaut $U$ en ${n} ?`, rep: U, tol: 0.05, u: 'kcal/mol', faux: [-e, 0, e, -U, U * 2, -e / 2].map(y => +y.toPrecision(2)), e: x === 1 ? 'Le fond du puits : $1 - 2 = -1$, donc $-\\varepsilon$.' : U === 0 ? 'Les deux termes se compensent : c\'est le rayon $\\sigma$ de l\'autre écriture.' : `$${tex(e)} \\times (${tex(a, 3)} - ${tex(b, 3)})$. ${x < 1 ? 'De près, la puissance 12 domine : énorme.' : 'De loin, il ne reste que l\'attraction, déjà faible.'}` });
  },
  gdrNorme(r) {
    const R = r.un([2.8, 4, 5, 6, 8]), dr = r.un([0.1, 0.2]), id = 4 * Math.PI * R * R * dr * 0.0331, g = r.un([0.5, 0.8, 1, 1.5, 2.5]), n = +(g * id).toPrecision(3);
    return calcul(r, { q: `Eau : $\\rho = 0{,}0331$ molécule/Å³. En moyenne ${nb(n)} voisine${n >= 2 ? 's' : ''} entre ${nb(R)} et ${nb(R + dr)} Å. Que vaut $g(r)$ ?`, rep: +(n / id).toPrecision(2), tol: 0.06, faux: [n, g * 2, g / 2, n / 0.0331 / 100, g + 1].map(x => +x.toPrecision(2)), e: `Coquille : $4\\pi r^2 dr \\approx ${tex(id / 0.0331)}$ Å³, soit ${nb(id)} attendue au hasard. $g = ${tex(n)} / ${tex(id)}$.` });
  },
  imageMinimale(r) {
    let L, a, b; do { L = r.un([20, 30, 40]); a = r.ent(1, 6); b = L - r.ent(1, 7); } while (2 * (b - a) === L); // à L/2, deux images seraient aussi proches
    const d = b - a, v = d - L * Math.round(d / L);
    return calcul(r, { q: `Boîte périodique de ${L} Å. Atomes en $x = ${a}$ et $x = ${b}$. Écart $\\Delta x$ de l'image la plus proche, du premier vers le second ?`, rep: v, u: 'Å', faux: [d, -v, L - a, v + 1, d - L / 2], e: `$${d} - ${L} \\times \\mathrm{arrondi}(${d}/${L}) = ${v}$ : ${v === d ? 'l\'image d\'origine est déjà la plus proche' : 'le plus court chemin passe par le bord'}.` });
  },
  eauBoite(r) {
    const L = r.un([16, 20, 25, 30, 40, 50, 100]), n = Math.round(0.0331 * L ** 3);
    return calcul(r, { q: `Combien de molécules d'eau dans une boîte cubique de ${L} Å de côté (0,0331 molécule/Å³) ?`, rep: n, tol: 0.03, faux: [Math.round(n / 3), 3 * n, Math.round(0.0331 * L * L), 10 * n, L ** 3], e: `0,0331 × ${nb(L ** 3)}. Et trois fois plus d'atomes : ${nb(3 * n)}.` });
  },
  coupurePaires(r) {
    const R = r.un([8, 9, 10, 12]), n = Math.round(4 / 3 * Math.PI * R ** 3 * 0.1), N = r.un([1e4, 1e5, 1e6]);
    if (r.oui()) return calcul(r, { q: `Densité 0,1 atome/Å³. Combien d'atomes dans le rayon de coupure $R_c = ${R}$ Å ?`, rep: n, tol: 0.03, faux: [Math.round(n / 10), Math.round(4 * Math.PI * R * R * 0.1), n * 10, Math.round(n / 2)], e: `$\\frac43\\pi R_c^3 \\rho$. De 8 à 12 Å, le nombre de voisins est multiplié par 3,4.` });
    const g = (N - 1) / n; return calcul(r, { q: `${nb(N)} atomes, environ ${n} voisins chacun après coupure. Combien de fois moins de paires que sans coupure ?`, rep: Math.round(g), tol: 0.05, faux: [n, N / 10, Math.round(g / 10), Math.round(g * 2)], e: `$N(N-1)/2$ contre $N \\times ${n}/2$. Et ce rapport grandit avec $N$.` });
  },
  ordreCroissance(r) {
    const k = r.un([2, 3, 10]), [o, f, n] = r.un([['$O(N)$', x => x, 'liaisons, ou non liés avec coupure et cellules'], ['$O(N^2)$', x => x * x, 'toutes les paires, sans coupure'], ['$O(N^{3/2})$', x => x ** 1.5, 'Ewald avec un α optimal']]), t = r.un([10, 20, 60]);
    return calcul(r, { q: `Un calcul en ${o} (${n}) prend ${t} s. Et avec ${k} fois plus d'atomes ?`, rep: +(t * f(k)).toPrecision(3), tol: 0.03, u: 's', faux: [t * k, t * k * k, t * k ** 1.5, t + k, t * k ** 3].map(x => +x.toPrecision(3)), e: `On multiplie par ${o.includes('3/2') ? `$${k}^{3/2} \\approx ${tex(k ** 1.5)}$` : o.includes('^2') ? `$${k}^2 = ${k * k}$` : k}.` });
  }
};
