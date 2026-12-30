import { nb, tex, qcm, calcul, choix, table } from './outils.js';

// Table de vérité des channels : [état, opération] -> effet.
export const CANAL = {
  'sans tampon, personne en face pour l\'instant|c <- v': 'bloque', 'sans tampon, personne en face pour l\'instant|<-c': 'bloque',
  'sans tampon, une goroutine attend en face|c <- v': 'passe', 'avec tampon, pas plein|c <- v': 'passe', 'avec tampon, plein|c <- v': 'bloque',
  'avec tampon, vide|<-c': 'bloque', 'avec tampon, non vide|<-c': 'passe',
  'fermé|c <- v': 'panique', 'fermé, tampon non vide|<-c': 'passe', 'fermé et vide|<-c': 'zero', 'fermé|close(c)': 'panique',
  'nil|c <- v': 'toujours', 'nil|<-c': 'toujours', 'nil|close(c)': 'panique'
};
const EFFET = { bloque: 'bloque jusqu\'à ce que l\'autre côté agisse', passe: 'passe tout de suite : une vraie valeur est transmise', panique: '`panic` : le programme s\'arrête', zero: 'passe tout de suite, mais avec la valeur zéro', toujours: 'bloque pour toujours' };

// Des fonctions Go fausses, avec les valeurs où l'erreur se voit et celles où elles tombent juste. Go et JavaScript calculent « % » pareil.
export const FAUSSES = [
  { nom: 'carre', rend: '2 * x', vrai: 'x*x', juste: x => 2 * x === x * x, bonnes: [0, 2], ratees: [1, 3, 4, 5, 6, 7], car: () => 'le double n\'est le carré que pour 0 et 2' },
  { nom: 'abs', rend: 'x', vrai: 'max(x, -x)', juste: x => x >= 0, bonnes: [0, 1, 2, 3, 5, 8], ratees: [-1, -2, -4, -7, -9], car: () => 'un négatif garde son signe' },
  { nom: 'pair', rend: 'x%2 != 1', vrai: '(x%2 == 0)', juste: x => (x % 2 !== 1) === (x % 2 === 0), bonnes: [0, 1, 2, 3, 6, 7, -2, -4], ratees: [-1, -3, -5, -7], car: x => `en Go, \`${x}%2\` vaut \`-1\`, pas \`1\`` }
];
// Les valeurs sur leur propre ligne : le tout tient dans la largeur d'un téléphone.
export const codeTest = (f, xs, appel) => `var cas = []int{${xs.join(', ')}}\n\nfunc Test${f.nom[0].toUpperCase() + f.nom.slice(1)}(t *testing.T) {\n  for _, x := range cas {\n    if ${f.nom}(x) != ${f.vrai} {\n      t.${appel}(x)\n    }\n  }\n}`;
const enListe = t => t.length < 2 ? String(t[0]) : t.slice(0, -1).join(', ') + ' et ' + t.at(-1);

// Une courbe de surveillance sur huit heures, coupée en quatre tranches de deux heures. « genres » dit ce qui se passe dans chacune.
export function courbeMesures(r, genres, h0) {
  const L = 340, H = 150, x0 = 10, x1 = L - 10, y0 = 24, y1 = H - 26, n = 24, P = [], saut = genres.includes('pente');
  let v = saut ? 0 : 0.35 + r() * 0.2, base = v;
  genres.forEach((g, k) => { for (let i = 0; i < n; i++) {
    const t = k * n + i;
    if (saut) { if (g === 'redemarre' && i === n / 2) v = 0; v += { forte: 3.2, pente: 1, redemarre: 1, plate: 0.03 }[g] * (0.7 + 0.6 * r()); P.push([t, v]); continue; }
    if (g === 'coupure' && i > 2 && i < n - 3) { if (i === n / 2) base = Math.min(0.85, Math.max(0.15, base + (r.oui() ? 1 : -1) * (0.2 + r() * 0.2))); continue; }
    const a = g === 'calme' ? 0.05 : 0.2, pic = g === 'agitee' && r.oui(0.12) ? 0.3 * r() : 0;
    P.push([t, Math.min(1, Math.max(0.02, base + (r() - 0.5) * 2 * a + pic))]);
  } });
  const max = saut ? Math.max(...P.map(p => p[1])) : 1, X = t => x0 + (x1 - x0) * t / (4 * n), Y = z => y1 - (y1 - y0) * z / max, heure = k => `${(h0 + 2 * k) % 24}\u00a0h`;
  const MOTS = { agitee: 'agitée', calme: 'presque plate, avec un léger tremblement', coupure: 'un trait parfaitement droit', pente: 'monte', forte: 'monte très vite', plate: 'presque plate', redemarre: 'retombe à zéro puis remonte' };
  const reperes = [0, 1, 2, 3, 4].map(k => `<line x1="${X(k * n).toFixed(1)}" y1="${y0}" x2="${X(k * n).toFixed(1)}" y2="${y1 + 4}"/><text class="val" x="${Math.min(L - 18, Math.max(18, X(k * n))).toFixed(1)}" y="${H - 6}">${heure(k)}</text>`).join('');
  return { heure, svg: `<svg class="fig fig-courbe" viewBox="0 0 ${L} ${H}" role="img" aria-label="${saut ? 'octets envoyés' : 'charge du nœud'} : ${genres.map((g, k) => `de ${heure(k)} à ${heure(k + 1)}, ${MOTS[g]}`).join(' ; ')}">${reperes}<text class="val titre" x="${x0}" y="15">${saut ? 'octets envoyés depuis le démarrage' : 'charge du nœud'}</text><polyline points="${P.map(([t, z]) => X(t).toFixed(1) + ',' + Y(z).toFixed(1)).join(' ')}"/></svg>` };
}

export function priorite(j) { return Math.round(1e5 * j.qos + 1e4 * j.age + 1e4 * j.fs); }

export default {
  goIota(r) {
    const t = r.ent(0, 3), n = r.parmi(['Lundi', 'Mardi', 'Jeudi', 'Rouge', 'Vert', 'Bleu', 'Nord', 'Sud'], 4), k = r.ent(1, 3), d = r.ent(1, 5);
    const c = [[`${n[0]} = iota`, n[1], n[2], n[3]], [`${n[0]} = iota + ${d}`, n[1], n[2], n[3]], [`${n[0]} = iota`, '_', n[2], n[3]], [`${n[0]} = 1 << iota`, n[1], n[2], n[3]]][t];
    const i = t === 2 ? r.ent(2, 3) : k, v = [i, i + d, i, 1 << i][t];
    return calcul(r, { q: `Que vaut \`${n[i]}\` ?\n\`\`\`go\nconst (\n    ${c.join('\n    ')}\n)\n\`\`\``, rep: v, faux: [v + 1, v - 1, 0, 2 * v, i + 1].filter(x => x >= 0), e: '`iota` vaut 0 à la première ligne et augmente de 1 à chaque ligne, même sur un `_` ; l\'expression se répète.' });
  },
  goSlice(r) {
    const n = r.ent(5, 9), a = r.ent(1, 2), b = r.ent(a + 1, n - 1), t = r.ent(0, 3);
    if (t === 0) return calcul(r, { q: `\`s := make([]int, ${n})\`, puis \`t := s[${a}:${b}]\`. Que vaut \`len(t)\` ?`, rep: b - a, faux: [b - a + 1, b, n - a, n], e: `De ${a} inclus à ${b} exclu : ${b} − ${a}.` });
    if (t === 1) return calcul(r, { q: `\`s := make([]int, ${n})\`, puis \`t := s[${a}:${b}]\`. Que vaut \`cap(t)\` ?`, rep: n - a, faux: [b - a, n, b, n - b], e: `La capacité va jusqu'au bout du tableau d'origine : ${n} − ${a}.` });
    if (t === 2) { const v = r.ent(7, 9); return calcul(r, { q: `Que vaut \`s[${a}]\` à la fin ?\n\`\`\`go\ns := []int{1, 2, 3, 4}\nt := s[${a}:]\nt[0] = ${v}\n\`\`\``, rep: v, faux: [a + 1, a + 2, 0], e: '`t` et `s` regardent le même tableau : pas de copie sans `copy` ou `append`.' }); }
    const l = r.ent(0, 3); return calcul(r, { q: `Que vaut \`len(s)\` à la fin ?\n\`\`\`go\ns := make([]int, ${l}, 10)\ns = append(s, 7, 8)\n\`\`\``, rep: l + 2, faux: [2, 10, l, 12], e: `\`append\` écrit après les ${l} éléments déjà présents ; la capacité 10 n'est qu'une réserve.` });
  },
  goDefer(r) {
    const n = r.ent(3, 4), s = Array.from({ length: n }, (_, i) => i), t = r.ent(0, 2);
    if (t === 0) return choix(`Qu'affiche ce code ?\n\`\`\`go\nfor i := 0; i < ${n}; i++ {\n    defer fmt.Print(i, " ")\n}\n\`\`\``, '`' + [...s].reverse().join(' ') + '`', ['`' + s.join(' ') + '`', '`' + s.map(() => n).join(' ') + '`', '`' + s.map(() => 0).join(' ') + '`'], 'Les appels différés sortent dans l\'ordre inverse, avec la valeur de `i` évaluée au moment du `defer`.');
    const a = r.ent(1, 5), b = r.ent(6, 9);
    if (t === 1) return choix(`Qu'affiche ce code à la sortie de la fonction ?\n\`\`\`go\nx := ${a}\ndefer fmt.Println(x)\nx = ${b}\n\`\`\``, '`' + a + '`', ['`' + b + '`', '`0`', 'rien : `x` a changé'], 'L\'argument est évalué tout de suite, au `defer`, pas à la sortie.');
    return choix(`Et avec une fonction anonyme ?\n\`\`\`go\nx := ${a}\ndefer func() { fmt.Println(x) }()\nx = ${b}\n\`\`\``, '`' + b + '`', ['`' + a + '`', '`0`', 'erreur de compilation'], 'Ici, aucun argument : la fonction lit `x` quand elle s\'exécute, donc à la sortie.');
  },
  channelCas(r) {
    const c = r.un(Object.keys(CANAL)), [etat, op] = c.split('|'), e = CANAL[c];
    const w = { bloque: 'Un channel est un rendez-vous (ou une file bornée) : on attend l\'autre côté.', passe: op === '<-c' && etat.startsWith('fermé') ? 'Fermer n\'efface pas ce qui restait dans le tampon : on le lit d\'abord.' : 'La place, la valeur ou le partenaire sont déjà là.', panique: 'Écrire dans un channel fermé, le fermer deux fois ou fermer nil : trois façons de paniquer.', zero: '`v, ok := <-c` donne `ok == false` : c\'est comme ça qu\'on le reconnaît.', toujours: 'Un channel nil ne réveille jamais personne : utile pour désactiver un cas d\'un `select`.' }[e];
    return { type: 'choix', q: `Channel **${etat}**. Que fait \`${op}\` ?`, options: qcm(EFFET[e], r.melange(Object.values(EFFET)), x => x), e: w };
  },
  channelBuffer(r) {
    const c = r.ent(0, 5), k = r.ent(c > 3 ? 2 : c + 1, c + 4), p = Math.min(c, k), bl = k > c;
    return { type: 'choix', q: `\`c := make(chan int${c ? ', ' + c : ''})\`. Une goroutine envoie ${k} valeurs, personne ne lit. Combien d'envois réussissent ?`, options: qcm(p, [k, p + 1, p - 1, 0, c + 2].filter(x => x >= 0 && x <= k + 1), x => x === k ? `les ${k}, sans bloquer` : x === 0 ? 'aucun, elle bloque au premier' : `${x}, puis elle bloque`), e: c === 0 ? 'Sans tampon, chaque envoi attend un lecteur.' : bl ? `${c} places dans le tampon : l'envoi n° ${c + 1} attend une lecture.` : `${c} places pour ${k} envois : rien ne bloque.` };
  },
  goBlocs(r) {
    const w = r.un([3, 4, 6, 8]), n = r.ent(2, 12) * w + r.ent(1, w - 1), q = Math.floor(n / w), m = n % w;
    if (r.oui()) { const i = r.ent(0, w - 1), v = q + (i < m ? 1 : 0); return calcul(r, { q: `${n} lignes réparties en blocs sur ${w} workers, le reste donné aux premiers. Combien de lignes pour le worker ${i} (le premier est 0) ?`, rep: v, faux: [q, q + 1, q + m, Math.ceil(n / w) + 1], e: `${n} = ${w} × ${q} + ${m} : les ${m} premiers ont ${q + 1} lignes, les autres ${q}.` }); }
    const i = r.ent(1, w - 1), d = i * q + Math.min(i, m);
    return calcul(r, { q: `${n} lignes réparties en blocs sur ${w} workers, le reste donné aux premiers. À quelle ligne commence le worker ${i} (tout est compté à partir de 0) ?`, rep: d, faux: [i * q, i * (q + 1), d + 1, d - 1], e: `${n} = ${w} × ${q} + ${m}. Avant lui : ${i} × ${q} lignes, plus ${Math.min(i, m)} de reste.` });
  },
  slurmCommande(r) {
    const C = [['déposer un script qui partira quand il y aura de la place', 'sbatch'], ['voir ses jobs en attente et en cours', 'squeue'], ['voir l\'état des partitions et des nœuds', 'sinfo'], ['annuler un job', 'scancel'], ['obtenir des nœuds et garder un shell interactif', 'salloc'], ['lancer des tâches parallèles dans une allocation', 'srun'], ['connaître la mémoire et le temps d\'un job **terminé**', 'sacct'], ['suivre la mémoire d\'un job **en cours**', 'sstat'], ['afficher tous les détails d\'un nœud ou d\'un job', 'scontrol'], ['comprendre la priorité de son job', 'sprio'], ['voir sa part de fairshare', 'sshare'], ['gérer comptes, utilisateurs et QOS', 'sacctmgr'], ['se rattacher à une étape déjà lancée', 'sattach'], ['éditer des statistiques d\'utilisation du cluster', 'sreport'], ['regarder la santé de l\'ordonnanceur', 'sdiag'], ['copier un fichier sur tous les nœuds de l\'allocation', 'sbcast'], ['programmer un job récurrent, façon cron', 'scrontab']];
    const [but, bon] = r.un(C), proches = { sacct: ['sstat', 'squeue', 'sreport'], sstat: ['sacct', 'squeue', 'sdiag'], sbatch: ['srun', 'salloc', 'sattach'], salloc: ['srun', 'sbatch', 'sattach'], srun: ['sbatch', 'salloc', 'sbcast'], squeue: ['sinfo', 'sacct', 'sprio'], sinfo: ['squeue', 'scontrol', 'sdiag'], scontrol: ['sinfo', 'sacctmgr', 'squeue'], sprio: ['sshare', 'squeue', 'sdiag'], sshare: ['sprio', 'sacct', 'sreport'], sacctmgr: ['sacct', 'scontrol', 'sshare'] };
    if (r.oui(0.3)) { const autres = r.melange(C.filter(c => c[1] !== bon)).map(c => c[0]); return choix(`À quoi sert \`${bon}\` ?`, 'à ' + but, autres.map(x => 'à ' + x), `Voisines à ne pas confondre : ${(proches[bon] || r.parmi(C.map(c => c[1]).filter(x => x !== bon), 2)).map(x => '`' + x + '`').join(', ')}.`); }
    if (r.dur) return { type: 'texte', q: `Quelle commande Slurm pour ${but} ?`, acceptes: [bon], e: `\`${bon}\`.` };
    return choix(`Quelle commande Slurm pour ${but} ?`, '`' + bon + '`', [...(proches[bon] || []), ...r.melange(C.map(c => c[1]))].map(x => '`' + x + '`'), `\`${bon}\`. ${bon === 'sacct' ? 'Le passé vient de la base `slurmdbd`.' : bon === 'sstat' ? 'Pour un job terminé, ce serait `sacct`.' : bon === 'sbatch' ? '`srun` attendrait devant l\'écran.' : ''}`.trim());
  },
  slurmPriorite(r) {
    let J, p; const f = () => r.ent(0, 10) / 10;
    do { J = ['A', 'B', 'C'].map(n => ({ n, qos: r.un([0, 0.1, 0.5, 1]), age: f(), fs: f() })); p = J.map(priorite); } while (new Set(p).size < 3 || Math.max(...p) - [...p].sort((a, b) => b - a)[1] < 900);
    const i = p.indexOf(Math.max(...p));
    return { type: 'choix', q: 'Poids : QOS 100 000, âge 10 000, fairshare 10 000. Quel job passe en premier ?', fig: table(['job', 'QOS', 'âge', 'fairshare'], J.map(j => [j.n, nb(j.qos), nb(j.age), nb(j.fs)])), options: J.map((j, k) => ({ ok: k === i, t: 'job ' + j.n })), e: `Priorités : ${J.map((j, k) => `${j.n} = ${nb(p[k])}`).join(', ')}. Avec ces poids, la QOS écrase le reste.` };
  },
  backfill(r) {
    const tot = r.un([8, 10, 16]), occ = r.ent(Math.floor(tot / 2), tot - 3), lib = tot - occ, d = r.un([2, 3, 4]), gros = r.ent(occ + 1, tot), long = r.ent(tot - gros + 1, lib);
    // Un job plus long que l'attente ne gêne que s'il ne laisse pas assez de nœuds au gros job.
    const J = r.melange([[r.ent(1, lib), r.un([1, d]), 'bon'], [long, d + r.ent(1, 4), 'long'], [lib + r.ent(1, 2), 1, 'large']]), noms = ['X', 'Y', 'Z'], nom = c => noms[J.findIndex(j => j[2] === c)];
    return { type: 'choix', q: `${tot} nœuds, ${occ} occupés encore ${d} h. En tête de file, un job de ${gros} nœuds attend. Lequel de ces petits jobs peut démarrer **tout de suite**, sans retarder le gros ?`, fig: table(['job', 'nœuds', 'durée demandée'], J.map((j, i) => [noms[i], j[0], j[1] + ' h'])), options: J.map((j, i) => ({ ok: j[2] === 'bon', t: 'job ' + noms[i] })), e: `Il y a ${lib} nœuds libres pendant ${d} h. Le job ${nom('large')} n'y tient pas. Le job ${nom('long')} tournerait encore quand le gros doit partir, et ne lui laisserait que ${tot - long} nœuds sur ${gros}. D'où l'intérêt de demander une durée honnête.` };
  },
  goTest(r) {
    const f = r.un(FAUSSES), k = r.oui(0.15) ? 0 : r.ent(1, 3), xs = r.melange([...r.parmi(f.bonnes, k ? r.ent(1, 2) : 2), ...r.parmi(f.ratees, k)]), ratees = xs.filter(x => !f.juste(x));
    const compte = r.oui(), appel = r.un(compte ? ['Error', 'Fatal'] : ['Error', 'Fatal', 'Log']), dit = ratees.length ? `\`${f.nom}\` se trompe pour ${enListe(ratees.map(x => nb(x)))} : ${f.car(Math.min(...ratees))}. ` : `Ici, \`${f.nom}\` tombe juste à chaque fois. `;
    const code = `\`\`\`go\n${codeTest(f, xs, appel)}\n\`\`\``;
    if (compte) { const n = appel === 'Fatal' ? Math.min(1, ratees.length) : ratees.length; return calcul(r, { q: `Par erreur, \`${f.nom}(x)\` renvoie \`${f.rend}\`. Combien de valeurs ce test affiche-t-il ?\n${code}`, rep: n, faux: [ratees.length, 1, xs.length, 0, xs.length - ratees.length], e: dit + (!ratees.length ? 'Un test ne voit que les cas qu\'on lui donne.' : appel === 'Fatal' ? '`t.Fatal` quitte le test au premier échec : une seule valeur.' : '`t.Error` note l\'échec et continue la boucle.') }); }
    const passe = !ratees.length || appel === 'Log';
    return choix(`Par erreur, \`${f.nom}(x)\` renvoie \`${f.rend}\`. Que répond \`go test\` ?\n${code}`, passe ? '`PASS`' : '`FAIL`', [passe ? '`FAIL`' : '`PASS`', 'une erreur de compilation', 'rien : il manque un `main`'], dit + (!ratees.length ? 'Un test ne voit que les cas qu\'on lui donne : il réussit.' : appel === 'Log' ? 'Mais `t.Log` écrit sans rien décider : il faudrait `t.Error`.' : `\`t.${appel}\` marque l'échec.`));
  },
  goVersion(r) {
    const petit = r.ent(5, 9), grand = r.ent(10, 14), bas = r.ent(1, 4), m = r.ent(3, 9), v = (a, b) => `v1.${a}.${b}`;
    // Le piège est tantôt dans le deuxième nombre, tantôt dans le troisième.
    const [bon, proche, vieux, parue] = r.oui() ? [v(grand, r.ent(0, 2)), v(petit, r.ent(0, 9)), v(bas, r.ent(0, 9)), v(grand + r.ent(1, 5), r.ent(0, 3))] : [v(m, grand), v(m, petit), v(m - 1, grand + r.ent(1, 9)), v(m + r.ent(1, 4), r.ent(0, 3))];
    const D = r.melange([bon, proche, vieux]).map(x => '`' + x + '`'), q = `Trois de tes dépendances Go demandent le même module, en ${D[0]}, ${D[1]} et ${D[2]}. La dernière version parue est \`${parue}\`. Laquelle Go prend-il ?`;
    const e = `La plus haute des versions **demandées**. D'une v1 à la suivante, rien ne doit casser : elle convient aux trois, et ton programme ne change pas le jour où une autre paraît. On compare des nombres, pas des textes : ${grand}\u00a0>\u00a0${petit}.`;
    return r.dur ? { type: 'texte', q, acceptes: [bon, bon.slice(1)], e } : choix(q, '`' + bon + '`', [parue, proche, vieux].map(x => '`' + x + '`'), e);
  },
  llmTaille(r) {
    const t = r.ent(0, 2), b = r.un([4, 8, 16]), mds = p => `${p} milliard${p > 1 ? 's' : ''}`;
    if (t === 0) { const p = r.un([1, 2, 3, 4, 7, 8, 13, 14, 32, 70]), g = p * b / 8; return calcul(r, { q: `Un modèle de langage a ${mds(p)} de paramètres, rangés sur ${b} bits chacun. Combien pèsent ses poids ?`, rep: g, u: 'Go', faux: [p * b, p, p * 4, g * 2, g / 2], e: `$${p} \\times ${b} / 8 = ${tex(g)}$ : un milliard d'octets font 1\u00a0Go. Il faut encore un peu de place pour le contexte.` }); }
    if (t === 1) { const g = r.un([1, 2, 4, 5, 8, 10, 20, 40]), k = r.un([5, 10, 20, 25, 50, 100]), d = g * k; return calcul(r, { q: `Pour écrire un jeton, un modèle de langage relit tous ses poids : ${g} Go. La mémoire débite ${nb(d)} Go/s. Combien de jetons par seconde, au mieux ?`, rep: k, faux: [d, d * 8 / g, k * 2, k / 5, g], e: `$${tex(d)} / ${g} = ${k}$. C'est la mémoire qui limite, pas le calcul. Voilà pourquoi on quantifie : deux fois moins d'octets, deux fois plus de jetons.` }); }
    const S = [1, 3, 7, 14, 32, 70, 120]; let M, B, i;
    // Pas de modèle qui tient tout juste : il faudrait parler du contexte.
    do { M = r.un([8, 12, 24, 48, 80]); B = r.un([4, 8, 16]); i = S.filter(p => p * B / 8 <= M).length - 1; } while (i < 1 || i === S.length - 1 || S[i] * B / 8 > 0.85 * M);
    const autres = [S[i + 1], S[i - 1], S[i + 2], S[i - 2]].filter(Boolean);
    return choix(`Un GPU a ${M} Go de mémoire. À ${B} bits par paramètre, lequel de ces modèles est le plus gros à y tenir ?`, mds(S[i]) + ' de paramètres', autres.map(p => mds(p) + ' de paramètres'), `${mds(S[i])} de paramètres pèsent ${nb(S[i] * B / 8)} Go. Le modèle de ${mds(S[i + 1])} en pèse ${nb(S[i + 1] * B / 8)} : une partie irait sur le processeur, bien plus lent.`);
  },
  courbe(r) {
    const h0 = r.un([8, 14, 18, 20, 22]), t = r.ent(0, 2), genres = r.melange([['coupure', 'calme', 'agitee', 'agitee'], ['redemarre', 'pente', 'pente', 'plate'], ['forte', 'pente', 'pente', 'plate']][t]);
    const { svg, heure } = courbeMesures(r, genres, h0), quand = g => { const k = genres.indexOf(g); return `de ${heure(k)} à ${heure(k + 1)}`; }, toutes = [0, 1, 2, 3].map(k => `de ${heure(k)} à ${heure(k + 1)}`), bon = quand(['coupure', 'redemarre', 'forte'][t]);
    return choix(['La page relie les mesures reçues d\'un nœud. Quand l\'agent n\'a-t-il sans doute **rien envoyé** ?', 'Voici un compteur, relevé toutes les cinq minutes. Quand la machine a-t-elle **redémarré** ?', 'Voici un compteur, relevé toutes les cinq minutes. Quand le débit était-il **le plus fort** ?'][t], bon, toutes.filter(x => x !== bon),
      [`Un trait parfaitement droit : la page relie le dernier point reçu au suivant. ${quand('calme').replace('de', 'De')}, le nœud est calme, mais la courbe tremble encore : les mesures arrivent (p. 37).`, `Un compteur ne descend jamais, sauf quand il repart de zéro au démarrage. ${quand('plate').replace('de', 'De')}, il est presque plat : la machine n'envoyait presque rien, mais elle tournait.`, `Le débit, c'est la pente. La hauteur ne compte pas : elle dit seulement ce qui a été envoyé depuis le démarrage. ${quand('plate').replace('de', 'De')}, le débit est presque nul.`][t], svg);
  },
  mesures(r) {
    const t = r.ent(0, 2);
    if (t === 0) { const n = r.un([2, 3, 4, 5, 8, 10, 20]), m = r.un([5, 10, 20, 25, 50]), s = r.un([5, 10, 15, 20, 30, 60]), k = 3600 / s; return calcul(r, { q: `${n} nœuds envoient chacun ${m} mesures toutes les ${s} secondes. Combien de points la base reçoit-elle par heure ?`, rep: n * m * k, faux: [m * k, n * m * 60, n * m * 3600, n * k, n * m * s], e: `${k} relevés par heure, × ${m} mesures, × ${n} nœuds. Relever deux fois plus souvent, c'est deux fois plus de points à garder.` }); }
    if (t === 1) { const s = r.un([5, 10, 20, 30, 60]), d = r.un([2, 5, 10, 20, 50, 120]), a = r.ent(3, 90) * 100, b = a + s * d; return calcul(r, { q: `Un compteur de données envoyées affiche ${nb(a)} Mo. Au bout de ${s} secondes, il affiche ${nb(b)} Mo. Quel débit moyen, en Mo/s ?`, rep: d, faux: [s * d, Math.round(b / s), d * 2, Math.round(a / s), d * 10], e: `$(${tex(b)} - ${tex(a)}) / ${s} = ${d}$. La valeur d'un compteur ne dit rien toute seule : c'est sa pente qui compte.` }); }
    const c = r.un([8, 16, 24, 32, 48, 64]), trop = r.oui(0.65), l = trop ? c + r.ent(1, 6) * 4 : c - r.ent(1, c / 8) * 4, rep = trop ? l - c : 0;
    return calcul(r, { q: `La charge d'un nœud de ${c} cœurs reste à ${l}, uniquement des tâches de calcul. Combien de tâches attendent un cœur ?`, rep, faux: [l, Math.abs(l - c), c, 0, l + c], e: trop ? `${c} tâches tournent, une par cœur ; les ${l - c} autres font la queue.` : `Aucune : il reste même ${c - l} cœurs libres. La charge se lit toujours avec le nombre de cœurs.` });
  }
};
