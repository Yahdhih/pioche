import { nb, qcm, calcul, table, tex } from './outils.js';

const moy = t => t.reduce((a, b) => a + b, 0) / t.length;
export const droite = (x, y) => { const mx = moy(x), my = moy(y), b = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0); return { b, a: my - b * mx }; };
const gin = (a, b) => 1 - (a / (a + b)) ** 2 - (b / (a + b)) ** 2;

export default {
  bornesFinies(r) {
    if (r.oui()) { const K = r.un([8, 20, 64, 100, 1000, 1024, 1e6]), v = Math.ceil(Math.log2(K)); return calcul(r, { q: `Une fonction inconnue parmi ${nb(K)}, un oracle qui répond oui ou non. Quel est le plus petit nombre de questions qui suffit toujours ?`, rep: v, faux: [K, K / 2, v - 1, v + 1, Math.ceil(Math.log10(K))], e: `$\\lceil \\log_2 ${tex(K)} \\rceil$ : chaque question élimine la moitié des candidates (intro, p. 16).` }); }
    const K = r.un([100, 1000, 1e6]), d = r.un([0.05, 0.01]), e = r.un([0.1, 0.05, 0.01]), g = r.oui(0.35), n = Math.ceil((Math.log(K) + Math.log(1 / d)) / (g ? 2 * e * e : e));
    return calcul(r, { q: `${nb(K)} fonctions possibles, $\\varepsilon = ${tex(e)}$, $\\delta = ${tex(d)}$${g ? ', et **aucune** fonction n\'est parfaite : $n = \\dfrac{\\ln K + \\ln(1/\\delta)}{2\\varepsilon^2}$' : ', l\'une d\'elles est parfaite : $n = \\dfrac{\\ln K + \\ln(1/\\delta)}{\\varepsilon}$'}. Combien d'exemples ?`, rep: n, tol: 0.03, faux: [Math.ceil(n / 10), n * 10, Math.ceil(Math.log(K) / e), Math.ceil(n * 3)], e: `Le nombre de fonctions n'entre que par son logarithme : passer de 100 à ${nb(1e4)} fonctions coûte peu. ${g ? 'La précision, elle, coûte en $1/\\varepsilon^2$.' : ''}` });
  },
  plisCroises(r) {
    const k = r.un([5, 10]), a = r.ent(3, 6), b = r.ent(2, 5);
    return calcul(r, { q: `Grille de ${a} × ${b} réglages, validation croisée à ${k} plis. Combien d'entraînements avant de choisir ?`, rep: a * b * k, faux: [a * b, k, a * b + k, (a + b) * k, a * b * (k - 1)], e: `${a * b} réglages × ${k} plis, plus un dernier entraînement sur tout le jeu d'apprentissage.` });
  },
  precisionRappel(r) {
    const vp = r.ent(3, 9) * 10, fp = r.ent(1, 5) * 10, fn = r.ent(1, 5) * 10, vn = r.ent(20, 90) * 10, q = r.un(['précision', 'rappel', 'exactitude']), P = 100 * vp / (vp + fp), R = 100 * vp / (vp + fn), E = 100 * (vp + vn) / (vp + vn + fp + fn), v = { précision: P, rappel: R, exactitude: E }[q], f = x => +x.toFixed(1);
    return calcul(r, { q: `${q === 'exactitude' ? 'Quelle est l\'exactitude (part de bonnes réponses)' : q === 'rappel' ? 'Quel est le rappel' : 'Quelle est la précision'} ?`, fig: table(['', 'prédit +', 'prédit −'], [['réel +', vp, fn], ['réel −', fp, vn]]), rep: f(v), tol: 0.03, u: '%', faux: [P, R, E, 100 * vp / (vp + vn), 100 - v].map(f), e: { précision: `Parmi les prédits positifs, combien le sont : ${vp} / ${vp + fp}.`, rappel: `Parmi les cas réellement positifs, combien sont trouvés : ${vp} / ${vp + fn}.`, exactitude: `(${vp} + ${vn}) / ${vp + vn + fp + fn}. Trompeuse quand une classe est rare.` }[q] });
  },
  moindresCarres(r) {
    const x = r.un([[0, 1, 2], [1, 2, 3], [0, 2, 4], [0, 1, 2, 3]]); let y, d, essais = 0;
    do { const p = r.ent(-2, 3), o = r.ent(0, 5); y = x.map(v => p * v + o + r.ent(-2, 2)); d = droite(x, y); essais++; } while ((!Number.isInteger(d.b * 2) || !Number.isInteger(+(d.a * 6).toFixed(6)) || Math.abs(d.b) < 0.4) && essais < 300);
    const pente = r.oui(0.6) || !Number.isInteger(+(d.a * 2).toFixed(6)), rep = +(pente ? d.b : d.a).toFixed(4), brute = (y[y.length - 1] - y[0]) / (x[x.length - 1] - x[0]);
    return calcul(r, { q: `${pente ? 'Pente' : 'Ordonnée à l\'origine'} de la droite des moindres carrés passant par ${x.map((v, i) => `(${v} ; ${nb(y[i])})`).join(', ')} ?`, rep, tol: 0.02, faux: [brute, rep + 1, -rep, rep + 0.5, rep * 2, moy(y)].map(v => +v.toFixed(2)), e: pente ? `$\\hat b = \\sum (x_i - \\bar x)(y_i - \\bar y) / \\sum (x_i - \\bar x)^2$, avec $\\bar x = ${tex(moy(x))}$, $\\bar y = ${tex(moy(y))}$.` : `La droite passe par le point moyen (${nb(moy(x))} ; ${nb(moy(y))}) et sa pente vaut ${nb(d.b)}.` });
  },
  ransacTirages(r) {
    const w = r.un([0.5, 0.6, 0.7, 0.8, 0.9]), m = r.un([2, 3, 4, 8]), p = 0.99, n = Math.ceil(Math.log(1 - p) / Math.log(1 - w ** m) - 1e-9);
    return calcul(r, { q: `RANSAC : ${100 * w} % de bons points, ${m} points par tirage, 99 % de chances de réussir. Combien de tirages ?`, rep: n, tol: 0.04, faux: [Math.ceil(n / 2), n * 2, n * 5, Math.ceil(1 / w ** m), 100], e: `$\\log(1 - 0{,}99) / \\log(1 - ${tex(w)}^{${m}})$. La taille du tirage $m$ coûte cher : on prend le minimum qui fixe le modèle.` });
  },
  kmeansIter(r) {
    let x, c, g; do { x = r.parmi(Array.from({ length: 16 }, (_, i) => i), 5).sort((a, b) => a - b); c = r.parmi(x, 2).sort((a, b) => a - b); g = [[], []]; x.forEach(v => g[Math.abs(v - c[0]) <= Math.abs(v - c[1]) ? 0 : 1].push(v)); } while (x.some(v => Math.abs(v - c[0]) === Math.abs(v - c[1])) || g.some(t => !t.length) || g.some(t => !Number.isInteger(moy(t) * 2)));
    const n = g.map(moy), f = t => `${nb(t[0])} et ${nb(t[1])}`;
    return { type: 'choix', q: `Points sur une droite : ${x.join(', ')}. Centres de départ : ${c.join(' et ')}. Où sont les centres après **une** itération de k-means ?`, options: qcm(n, [c, [moy(x.slice(0, 2)), moy(x.slice(2))], [moy(x.slice(0, 3)), moy(x.slice(3))], [n[0], n[1] + 1], [x[0], x[4]], [n[0] + 0.5, n[1]]], f), e: `Groupes : {${g[0].join(', ')}} et {${g[1].join(', ')}}. Chaque centre va à la moyenne de son groupe.` };
  },
  gini(r) {
    if (r.oui(0.5)) { const n = r.un([10, 20]), a = r.un([0, 0.1, 0.2, 0.3, 0.4, 0.5]) * n, v = +gin(a, n - a).toFixed(3); return calcul(r, { q: `Un nœud contient ${a} exemples d'une classe et ${n - a} de l'autre. Impureté de Gini, $1 - \\sum p_k^2$ ?`, rep: v, tol: 0.03, faux: [a / n, 1 - v, v / 2, 0.5, v * 2, ...(v ? [] : [0.25])].map(x => +x.toFixed(3)), e: `$2p(1-p)$ avec $p = ${tex(a / n)}$. Maximum 0,5 à parts égales, 0 pour un nœud pur.` }); }
    const g = [r.ent(1, 4), 0], d = [0, 0]; g[1] = 5 - g[0]; d[0] = r.un([0, 1, 5, 4]); d[1] = 5 - d[0]; const v = +(0.5 * gin(...g) + 0.5 * gin(...d)).toFixed(3), avant = gin(g[0] + d[0], g[1] + d[1]);
    return calcul(r, { q: `Une coupure sépare 10 exemples : à gauche ${g[0]} A et ${g[1]} B, à droite ${d[0]} A et ${d[1]} B. Impureté de Gini moyenne après la coupure ?`, rep: v, tol: 0.03, faux: [gin(...g), gin(...d), avant, gin(...g) + gin(...d)].map(x => +x.toFixed(3)), e: `(5 × ${nb(gin(...g))} + 5 × ${nb(gin(...d))}) / 10. Avant la coupure : ${nb(avant)}. On garde la coupure qui fait le plus baisser.` });
  },
  bootstrap(r) {
    const n = r.un([10, 20, 100, 1000]), v = 100 * (1 - 1 / n) ** n;
    return calcul(r, { q: `Un tirage bootstrap de taille $n = ${n}$ (avec remise). Quelle part des exemples n'est **jamais** tirée, en moyenne ?`, rep: +v.toPrecision(3), u: '%', tol: 0.03, faux: [50, 100 / n, 63.2, 10, 25].map(x => +x.toPrecision(3)), e: '$(1 - 1/n)^n \\to e^{-1} \\approx 37\\,\\%$ : de quoi estimer l\'erreur sans jeu de validation (*out-of-bag*).' });
  },
  acpVariance(r) {
    const s = r.un([[4, 2, 1], [5, 3, 1], [3, 2, 1], [6, 3, 2, 1], [10, 5, 2, 1]]), k = r.ent(1, 2), T = s.reduce((a, b) => a + b * b, 0), v = 100 * s.slice(0, k).reduce((a, b) => a + b * b, 0) / T, l = s.reduce((a, b) => a + b, 0);
    return calcul(r, { q: `Valeurs singulières des données centrées : ${s.join(', ')}. Part de variance expliquée par ${k === 1 ? 'la première composante' : 'les 2 premières composantes'} ?`, rep: +v.toPrecision(3), tol: 0.03, u: '%', faux: [100 * s.slice(0, k).reduce((a, b) => a + b, 0) / l, 100 - v, 100 * k / s.length, v / 2].map(x => +x.toPrecision(3)), e: `La variance va comme le **carré** : ${s.slice(0, k).map(x => x * x).join(' + ')} sur ${T}.` });
  },
  paramReseau(r) {
    const c = [r.un([2, 4, 10, 784]), ...Array.from({ length: r.ent(1, 2) }, () => r.un([8, 16, 32, 100])), r.un([1, 2, 10])], n = c.slice(1).reduce((s, x, i) => s + (c[i] + 1) * x, 0), sans = c.slice(1).reduce((s, x, i) => s + c[i] * x, 0);
    return calcul(r, { q: `Réseau dense ${c.join(' → ')}. Combien de paramètres, biais compris ?`, rep: n, faux: [sans, c.reduce((a, b) => a + b, 0), n + c[0], c.reduce((a, b) => a * b, 1), sans * 2], e: `${c.slice(1).map((x, i) => `(${c[i]} + 1) × ${x}`).join(' + ')}. Le « + 1 », c'est le biais.` });
  },
  bayes(r) {
    const p = r.un([1, 2, 5, 10]), s = r.un([90, 95, 99]), f = r.un([1, 5, 10]), v = 100 * p * s / (p * s + (100 - p) * f);
    return calcul(r, { q: `Une maladie touche ${p} % des gens. Le test est positif chez ${s} % des malades et ${f} % des autres. Test positif : probabilité d'être malade ?`, rep: +v.toPrecision(2), tol: 0.06, u: '%', faux: [s, p, 100 - f, v / 2, 100 - v].map(x => +x.toPrecision(2)), e: `Sur 10 000 personnes : ${nb(p * s)} vrais positifs et ${nb((100 - p) * f)} faux. ${v < 50 ? 'La rareté de la maladie l\'emporte sur la qualité du test.' : ''}` });
  }
};
