import { nb, qcm, calcul, choix, table } from './outils.js';

const P4 = ['P0', 'P1', 'P2', 'P3'], cell = t => t && t.length ? t.map(x => `<code>${x}</code>`).join(' ') : '·';
const COLL = {
  MPI_Bcast: [[['a'], [], [], []], [['a'], ['a'], ['a'], ['a']]], MPI_Scatter: [[['a', 'b', 'c', 'd'], [], [], []], [['a'], ['b'], ['c'], ['d']]],
  MPI_Gather: [[['a'], ['b'], ['c'], ['d']], [['a', 'b', 'c', 'd'], [], [], []]], MPI_Allgather: [[['a'], ['b'], ['c'], ['d']], P4.map(() => ['a', 'b', 'c', 'd'])],
  MPI_Reduce: [[[1], [2], [3], [4]], [[10], [], [], []]], MPI_Allreduce: [[[1], [2], [3], [4]], [[10], [10], [10], [10]]], MPI_Scan: [[[1], [2], [3], [4]], [[1], [3], [6], [10]]],
  MPI_Alltoall: [P4.map((_, i) => [0, 1, 2, 3].map(j => 'abcd'[i] + j)), P4.map((_, j) => [0, 1, 2, 3].map(i => 'abcd'[i] + j))]
};
const DIRE = { MPI_Bcast: 'Une même donnée copiée partout.', MPI_Scatter: 'Un tableau découpé : un morceau par processus.', MPI_Gather: 'Les morceaux réunis chez un seul.', MPI_Allgather: 'Les morceaux réunis chez tout le monde.', MPI_Reduce: 'La somme, chez un seul.', MPI_Allreduce: 'La somme, chez tout le monde : le coût caché de chaque produit scalaire.', MPI_Scan: 'Sommes partielles : chacun a la somme jusqu\'à lui.', MPI_Alltoall: 'Une transposition : le motif le plus dur pour le réseau.' };

export const recoitDe = r => { const e = Math.floor(Math.log2(r)); return { etape: e, source: r - 2 ** e }; };

export default {
  amdahl(r) {
    const f = r.un([1, 2, 5, 10, 20]), p = r.un([4, 8, 16, 32, 64, 100, 1000]), S = 1 / (f / 100 + (1 - f / 100) / p);
    if (r.oui(0.35)) return calcul(r, { q: `${f} % du programme reste séquentiel. Accélération maximale, même avec une infinité de cœurs ?`, rep: 100 / f, faux: [100 - f, 50 / f, 200 / f, 100], e: `$1/s$ avec $s = ${f}/100$.` });
    return calcul(r, { q: `Amdahl : ${f} % séquentiel, ${nb(p)} processus. Accélération ?`, rep: +S.toPrecision(3), tol: 0.04, faux: [p, p * (1 - f / 100), 100 / f, S / 2, p - f / 100 * (p - 1)].map(x => +x.toPrecision(3)), e: `$1 / (s + (1-s)/p)$. La borne est ${nb(100 / f)}, et l'efficacité n'est déjà plus que de ${nb(100 * S / p)} %.` });
  },
  gustafson(r) {
    const f = r.un([1, 2, 5, 10]), p = r.un([10, 32, 64, 100, 1000]), S = p - f / 100 * (p - 1);
    return calcul(r, { q: `Gustafson : ${f} % du temps parallèle est séquentiel, ${nb(p)} processus, le problème grandit avec la machine. Accélération ?`, rep: +S.toPrecision(4), tol: 0.03, faux: [1 / (f / 100 + (1 - f / 100) / p), 100 / f, p, p / 2].map(x => +x.toPrecision(3)), e: `$p - s(p-1)$. Avec Amdahl (taille fixe), on n'aurait que ${nb(1 / (f / 100 + (1 - f / 100) / p))}.` });
  },
  karpFlatt(r) {
    const p = r.un([4, 8, 16]), S = +(p * r.un([0.5, 0.6, 0.7, 0.8])).toFixed(1), e = (1 / S - 1 / p) / (1 - 1 / p);
    return calcul(r, { q: `On mesure une accélération de ${nb(S)} sur ${p} processus. Fraction séquentielle de Karp-Flatt, $e = \\dfrac{1/S - 1/p}{1 - 1/p}$, en pour cent ?`, rep: +(100 * e).toPrecision(2), tol: 0.06, u: '%', faux: [100 * S / p, 100 / S, 100 * (1 - S / p), 200 * e].map(x => +x.toPrecision(2)), e: 'Si $e$ grandit avec $p$, ce n\'est pas la partie séquentielle qui gêne, mais le surcoût (communications, attente).' });
  },
  collectiveQuelle(r) {
    const n = r.un(Object.keys(COLL)), [a, b] = COLL[n], proches = { MPI_Reduce: ['MPI_Allreduce', 'MPI_Scan', 'MPI_Gather'], MPI_Allreduce: ['MPI_Reduce', 'MPI_Scan', 'MPI_Bcast'], MPI_Scan: ['MPI_Allreduce', 'MPI_Reduce', 'MPI_Scatter'], MPI_Allgather: ['MPI_Gather', 'MPI_Alltoall', 'MPI_Bcast'], MPI_Alltoall: ['MPI_Allgather', 'MPI_Scatter', 'MPI_Gather'] }[n] || r.melange(Object.keys(COLL));
    return { type: 'choix', q: `Quelle opération collective fait passer de l'état « avant » à l'état « après »${n.match(/educe|Scan/) ? ' (opération : somme)' : ''} ?`, fig: table(['', 'avant', 'après'], P4.map((p, i) => [p, cell(a[i]), cell(b[i])]), 't-coll'), options: qcm(n, proches, x => '`' + x + '`'), e: DIRE[n] };
  },
  arbreDiffusion(r) {
    if (r.oui(0.4)) { const p = r.un([5, 8, 12, 16, 20, 32, 64, 100, 1000]), k = Math.ceil(Math.log2(p)); return calcul(r, { q: `Diffusion en arbre binomial sur ${nb(p)} processus : combien d'étapes ?`, rep: k, faux: [p - 1, k + 1, k - 1, Math.ceil(p / 2), Math.ceil(Math.sqrt(p))], e: `$\\lceil \\log_2 ${p} \\rceil$ : le nombre d'informés double à chaque étape. En linéaire : ${nb(p - 1)}.` }); }
    const q = r.ent(3, 15), { etape, source } = recoitDe(q);
    if (r.oui()) return calcul(r, { q: `Arbre binomial, racine 0 : à l'étape $i$ (0, 1, 2…), tout rang $k < 2^i$ envoie à $k + 2^i$. De qui le rang ${q} reçoit-il ?`, rep: source, faux: [0, q - 1, Math.floor(q / 2), source + 1], e: `${q} = ${source} + ${2 ** etape} : il reçoit à l'étape ${etape}.` });
    return calcul(r, { q: `Arbre binomial, racine 0 : à l'étape $i$ (0, 1, 2…), tout rang $k < 2^i$ envoie à $k + 2^i$. À quelle étape le rang ${q} reçoit-il ?`, rep: etape, faux: [q, etape + 1, etape - 1, source].filter(x => x >= 0), e: `La plus grande puissance de 2 sous ${q} est ${2 ** etape} = $2^{${etape}}$.` });
  },
  halo(r) {
    const N = r.un([1000, 2000, 4000, 8000]), P = r.un([4, 16, 64, 100, 400]), b = r.oui(), c = Math.sqrt(P);
    if (N % c) return choix('Découper un carré en blocs plutôt qu\'en bandes devient intéressant quand…', '$P > 4$', ['$P > 2$', 'toujours', '$N$ est petit'], '$4N/\\sqrt P < 2N$ dès que $\\sqrt P > 2$.');
    return calcul(r, { q: `Grille ${nb(N)} × ${nb(N)} sur ${P} processus, découpée en ${b ? 'blocs carrés' : 'bandes'}. Combien de points envoie un processus intérieur à chaque pas ?`, rep: b ? 4 * N / c : 2 * N, faux: [2 * N, 4 * N / c, 4 * N, N, 4 * N / P], e: b ? `4 côtés de ${nb(N)}/${c} = ${nb(N / c)} points. En bandes : ${nb(2 * N)}, quel que soit P.` : `2 bords de ${nb(N)} points, quel que soit P. En blocs carrés : ${nb(4 * N / c)}.` });
  },
  commSplit(r) {
    const c = r.un([2, 3, 4]), n = c * r.un([2, 3, 4]), q = r.ent(1, n - 1), mod = r.oui();
    return calcul(r, { q: `${n} processus appellent \`MPI_Comm_split(comm, rank ${mod ? '%' : '/'} ${c}, rank, &neuf)\`. Quel est le nouveau rang de l'ancien rang ${q} ?`, rep: mod ? Math.floor(q / c) : q % c, faux: [mod ? q % c : Math.floor(q / c), q, 0, (mod ? Math.floor(q / c) : q % c) + 1, (mod ? Math.floor(q / c) : q % c) + 2], e: mod ? `Couleur ${q % c} : les anciens rangs ${Array.from({ length: n / c }, (_, i) => q % c + i * c).join(', ')}, renumérotés dans l'ordre.` : `Couleur ${Math.floor(q / c)} : les anciens rangs ${Array.from({ length: c }, (_, i) => Math.floor(q / c) * c + i).join(', ')}, renumérotés dans l'ordre.` });
  },
  bissection(r) {
    const n = r.un([16, 64, 256, 1024]), k = Math.sqrt(n), [t, v, e] = r.un([['un anneau', 2, 'On coupe toujours un anneau en deux endroits.'], ['une grille 2D carrée', k, 'Une coupe droite traverse un lien par ligne.'], ['un tore 2D carré', 2 * k, 'Comme la grille, plus les liens de rebouclage.'], ['un hypercube', n / 2, 'Chaque sommet d\'une moitié a exactement un voisin dans l\'autre.']]);
    return calcul(r, { q: `Combien de liens coupe-t-on au minimum pour séparer ${t} de ${nb(n)} nœuds en deux moitiés ?`, rep: v, faux: [1, 2, k, 2 * k, n / 2, n - 1], e });
  },
  ompStatic(r) {
    const T = r.un([3, 4]), c = r.oui(0.6) ? r.un([1, 2, 3]) : 0, n = c ? T * r.un([4, 6, 8]) : T * r.un([3, 4, 5, 8]), i = r.ent(1, n - 1), b = c || n / T, v = Math.floor(i / b) % T;
    return calcul(r, { q: `\`#pragma omp parallel for schedule(static${c ? ', ' + c : ''}) num_threads(${T})\` sur \`i = 0…${n - 1}\`. Quel thread fait le tour \`i = ${i}\` ?`, rep: v, faux: [i % T, Math.floor(i / (n / T)), (v + 1) % T, Math.min(T - 1, Math.floor(i / T)), (v + 2) % T].filter(x => x < T), e: c ? `Paquets de ${c} donnés à tour de rôle : paquet n° ${Math.floor(i / c)}, modulo ${T}.` : `Sans taille de paquet : des blocs contigus de ${n} / ${T} = ${b} tours.` });
  }
};
