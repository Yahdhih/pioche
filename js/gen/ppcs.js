import { nb, qcm, calcul, choix, table } from './outils.js';

// Table de vérité des channels : [état, opération] -> effet.
export const CANAL = {
  'sans tampon, personne en face pour l\'instant|c <- v': 'bloque', 'sans tampon, personne en face pour l\'instant|<-c': 'bloque',
  'sans tampon, une goroutine attend en face|c <- v': 'passe', 'avec tampon, pas plein|c <- v': 'passe', 'avec tampon, plein|c <- v': 'bloque',
  'avec tampon, vide|<-c': 'bloque', 'avec tampon, non vide|<-c': 'passe',
  'fermé|c <- v': 'panique', 'fermé, tampon non vide|<-c': 'passe', 'fermé et vide|<-c': 'zero', 'fermé|close(c)': 'panique',
  'nil|c <- v': 'toujours', 'nil|<-c': 'toujours', 'nil|close(c)': 'panique'
};
const EFFET = { bloque: 'bloque jusqu\'à ce que l\'autre côté agisse', passe: 'passe tout de suite : une vraie valeur est transmise', panique: '`panic` : le programme s\'arrête', zero: 'passe tout de suite, mais avec la valeur zéro', toujours: 'bloque pour toujours' };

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
  }
};
