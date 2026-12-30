import { nb, qcm, calcul, choix } from './outils.js';

export default {
  repetitions(r) {
    const c = r.un([10, 20, 25, 40, 50]), e = r.un([1, 2, 5]), b = 25, n = Math.ceil(b / (e / 100) / c);
    return calcul(r, { q: `Un noyau dure ${c} cycles, le chronomètre ajoute environ ${b} cycles. Combien de répétitions au minimum pour que ce biais pèse au plus ${e} % ?`, rep: n, faux: [Math.ceil(n / 2), n * 2, Math.ceil(b / e), n * 10, c], e: `Il faut mesurer au moins ${b} / ${nb(e / 100)} = ${nb(b / (e / 100))} cycles, soit ${nb(b / (e / 100))} / ${c}.` });
  },
  stabiliteCalc(r) {
    const mi = r.un([100, 200, 400, 500]), p = r.un([1, 2, 3, 4, 6, 8, 12, 15]), me = mi * (1 + p / 100), ok = p < 5;
    if (r.oui(0.4)) return choix(`31 mesures : minimum ${mi} ms, médiane ${nb(me)} ms. La mesure est-elle assez stable (seuil 5 %) ?`, ok ? 'oui' : 'non', ['oui', 'non'], `(${nb(me)} − ${mi}) / ${mi} = ${p} %.`);
    return calcul(r, { q: `31 mesures : minimum ${mi} ms, médiane ${nb(me)} ms. Quelle est la stabilité (médiane − min) / min ?`, rep: p, u: '%', faux: [p * 2, p / 2, nb(me - mi) * 1, p + 5, p * 10].filter(x => Number.isFinite(x)), e: `${nb(me - mi)} / ${mi}. ${ok ? 'Sous 5 % : on peut comparer.' : 'Au-dessus de 5 % : la machine est trop agitée, on recommence.'}` });
  },
  latenceReduction(r) {
    const n = r.un([400, 800, 1000, 1600]), l = r.un([3, 4, 5]), k = r.un([2, 4]);
    if (r.oui()) return calcul(r, { q: `\`for (i…) s += a[i];\` avec ${nb(n)} tours et une addition de latence ${l} cycles. Combien de cycles environ ?`, rep: n * l, faux: [n, n / l, n * l / 2, n + l], e: 'Chaque addition attend la précédente : c\'est la latence qui compte, pas le débit.' });
    return calcul(r, { q: `Réduction de ${nb(n)} éléments découpée en ${k} sommes partielles, addition de latence ${l} et 2 additions par cycle. Combien de cycles environ ?`, rep: Math.max(n * l / k, n / 2), faux: [n * l, n / 2, n / k, n * k], e: `${k} chaînes indépendantes avancent en même temps : ${nb(n)} × ${l} / ${k}. Le débit seul permettrait ${nb(n / 2)}.` });
  },
  deroulage(r) {
    const l = r.un([3, 4, 5]), d = r.un([1, 2]);
    return calcul(r, { q: `Addition : latence ${l} cycles, ${d} par cycle. Combien de sommes partielles faut-il pour saturer l'unité de calcul ?`, rep: l * d, faux: [l, d, l + d, 2 * l * d, l * d - 1], e: `Il faut ${l} × ${d} opérations en vol à chaque instant : latence × débit.` });
  },
  simdLargeur(r) {
    const [j, b] = r.un([['SSE', 128], ['AVX', 256], ['AVX-512', 512], ['NEON', 128]]), [t, o] = r.un([['float', 32], ['double', 64], ...(j === 'AVX' ? [] : [['int', 32], ['short', 16]])]);
    return calcul(r, { q: `Combien de \`${t}\` dans un registre ${j} (${b} bits) ?`, rep: b / o, faux: [b / o * 2, b / o / 2, b / 8, 1, b / o * 4], e: `${b} / ${o}.` });
  },
  simdGain(r) {
    const [j, w] = r.un([['AVX2', 8], ['AVX-512', 16], ['SSE', 4]]), p = r.un([50, 80, 90, 95]), g = 1 / ((1 - p / 100) + p / 100 / w);
    return calcul(r, { q: `${p} % du temps est vectorisable en \`float\` ${j} (${w} voies). Accélération maximale du programme ?`, rep: +g.toPrecision(3), tol: 0.03, faux: [w, w * p / 100, 1 / (1 - p / 100), g / 2, w / 2].map(x => +x.toPrecision(3)), e: `Amdahl encore : 1 / (${nb(1 - p / 100)} + ${nb(p / 100)}/${w}). La partie scalaire décide.` });
  },
  asmLargeur(r) {
    const s = r.un(['SS', 'SD', 'PS', 'PD']), [reg, b] = s[0] === 'S' ? ['xmm', 128] : r.un([['xmm', 128], ['ymm', 256], ['zmm', 512]]), v = s[0] === 'S' ? 1 : b / (s[1] === 'S' ? 32 : 64), op = r.un(['VADD', 'VMUL', 'VFMADD231']);
    return calcul(r, { q: `\`${op}${s}\` sur des registres \`%${reg}\` : combien de nombres sont calculés par instruction ?`, rep: v, faux: [b / 32, b / 64, 1, b / 16, b / 128], e: `${s[0] === 'S' ? `\`${s}\` : scalaire, un seul nombre, même si le registre peut en contenir ${s[1] === 'S' ? 4 : 2}.` : `\`P${s[1]}\` : paquet complet de \`${s[1] === 'S' ? 'float' : 'double'}\`, ${b} / ${s[1] === 'S' ? 32 : 64}.`}` });
  },
  gaspillageLigne(r) {
    const [t, o] = r.un([['double', 8], ['float', 4]]), s = r.un([1, 2, 4, 8, 16]), util = Math.max(o, 64 / s >= o ? 64 / s : o), p = 100 * util / 64;
    return calcul(r, { q: `On lit \`a[i]\` (\`${t}\`) avec un pas de ${s}. Quelle part de chaque ligne de 64 octets sert ?`, rep: p, u: '%', tol: 0.02, faux: [100, 50, 25, 12.5, 6.25, 100 / s], e: `${nb(util / o)} élément${util / o > 1 ? 's' : ''} de ${o} octets sur les 64 octets chargés. Le temps, lui, est celui de la ligne entière.` });
  },
  memoisation(r) {
    const n = r.un([100, 500, 1000]);
    return calcul(r, { q: `Une double boucle ${n} × ${n} calcule \`exp(x[i]) * log(y[j])\`. Avec mémoïsation dans deux petits tableaux, combien d'appels à \`exp\` et \`log\` en tout ?`, rep: 2 * n, faux: [n * n, 2 * n * n, n, n + 1], e: `${n} \`exp\` et ${n} \`log\`, au lieu de ${nb(2 * n * n)}. On échange un peu de mémoire contre beaucoup de calcul.` });
  },
  associativite(r) {
    const k = r.un([16, 17, 20]), g = r.oui(), v = r.un([1, 0.5]), s = `1e${k}`, a = g ? `(${s} + ${nb(v)}) - ${s}` : `(${s} - ${s}) + ${nb(v)}`, x = 10 ** k, val = g ? (x + v) - x : v;
    return { type: 'choix', q: `En \`double\`, que vaut \`${a}\` ?`, options: qcm(val, [0, v, 2 * v, x], y => y === x ? s : nb(y)), e: `Un \`double\` garde environ 16 chiffres : ${nb(v)} disparaît devant ${s}${g ? ', et la soustraction donne 0' : ' seulement si on l\'ajoute avant de soustraire'}. L'ordre compte.` };
  },
  speedupMac(r) {
    const p = r.un([2, 4, 6, 8]), t1 = r.un([8, 10, 12, 16, 20]), ef = r.un([0.5, 0.6, 0.75, 0.8, 0.9]), tp = +(t1 / (p * ef)).toFixed(2), s = t1 / tp;
    if (r.oui()) return calcul(r, { q: `${t1} s sur 1 thread, ${nb(tp)} s sur ${p}. Accélération ?`, rep: +s.toPrecision(3), tol: 0.03, faux: [p, tp / t1, t1 - tp, s / p, s * 2].map(x => +x.toPrecision(3)), e: `${t1} / ${nb(tp)}. L'efficacité vaut ${nb(100 * s / p)} %.` });
    return calcul(r, { q: `${t1} s sur 1 thread, ${nb(tp)} s sur ${p}. Efficacité ?`, rep: Math.round(100 * s / p), u: '%', tol: 0.03, faux: [Math.round(100 / p), 100, Math.round(100 * s / p / 2), Math.round(100 * tp / t1)], e: `Accélération ${nb(s)}, divisée par ${p} threads.` });
  }
};
