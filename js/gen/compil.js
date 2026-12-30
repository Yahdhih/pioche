import { qcm, calcul, choix, graphe, table } from './outils.js';

// --- petites expressions arithmétiques -------------------------------------------------
const PRI = { '+': 1, '-': 1, '*': 2, '/': 2 };
function expression(r, ops, atomes, parenth = false) {
  // Suite plate a op b op c… relue avec priorités et associativité à gauche.
  const k = ops.length, s = [atomes[0]];
  for (let i = 0; i < k; i++) s.push(ops[i], atomes[i + 1]);
  let ouvre = -1, ferme = -1;
  if (parenth && k >= 2) { ouvre = 2 * r.ent(0, k - 1); ferme = ouvre + 2; if (ouvre === 0 && ferme === 2 * k) ouvre = -1; }
  const jetons = s.flatMap((x, i) => [...(i === ouvre ? ['('] : []), x, ...(i === ferme && ouvre >= 0 ? [')'] : [])]);
  let p = 0;
  const atome = () => { if (jetons[p] === '(') { p++; const e = expr(1); p++; return e; } return { v: jetons[p++] }; };
  const expr = min => { let g = atome(); while (p < jetons.length && PRI[jetons[p]] >= min) { const o = jetons[p++], d = expr(PRI[o] + 1); g = { o, g, d }; } return g; };
  return { texte: jetons.join(' ').replace(/\( /g, '(').replace(/ \)/g, ')'), arbre: expr(1) };
}
const profondeur = a => a.o ? 1 + Math.max(profondeur(a.g), profondeur(a.d)) : 1;
const parenthese = a => a.o ? `(${parenthese(a.g)} ${a.o} ${parenthese(a.d)})` : a.v;

// --- automate SLR du cours : S→T#, T→aTbT, T→U, U→a ------------------------------------
const LR = [{ a: 's1', T: 2, U: 3 }, { a: 's1', b: 'r4', '#': 'r4', T: 5, U: 3 }, { '#': 's4' }, { b: 'r3', '#': 'r3' }, { fin: 1 }, { b: 's6' }, { a: 's1', T: 7, U: 3 }, { b: 'r2', '#': 'r2' }];
const REGLES = { 2: ['T', 'a T b T', 4], 3: ['T', 'U', 1], 4: ['U', 'a', 1] };
export function traceLR(mot) {
  const pile = [0], pas = []; let i = 0;
  for (let garde = 0; garde < 200; garde++) {
    const e = pile[pile.length - 1], j = mot[i], act = LR[e][j];
    pas.push({ pile: [...pile], jeton: j, act });
    if (!act) return { pas, ok: false };
    if (act[0] === 's') { pile.push(+act[1]); i++; if (+act[1] === 4) return { pas, ok: true }; }
    else { const [g, , n] = REGLES[act[1]]; pile.length -= n; pile.push(LR[pile[pile.length - 1]][g]); }
  }
  return { pas, ok: false };
}
const motLR = (r, p) => p <= 0 || r.oui(0.35) ? 'a' : 'a' + motLR(r, p - 1) + 'b' + motLR(r, p - 1);
const tableLR = () => table(['', '<code>a</code>', '<code>b</code>', '<code>#</code>', 'T', 'U'], LR.map((l, i) => l.fin ? [i, '', '', 'accepter', '', ''] : [i, l.a || '', l.b || '', l['#'] || '', l.T ?? '', l.U ?? '']), 't-lr');

// --- blocs de base ---------------------------------------------------------------------
export function compterBlocs(lignes) {
  const debut = new Set();
  let apresSaut = true;
  lignes.forEach((l, i) => {
    if (apresSaut || /^\w+:$/.test(l)) debut.add(i);
    apresSaut = /^\s*(br|goto|return)\b/.test(l);
  });
  return debut.size;
}

// --- coloriage -------------------------------------------------------------------------
export function chromatique(n, aretes) {
  for (let k = 1; k <= n; k++) {
    const c = Array(n).fill(0);
    const ok = i => { if (i === n) return true; for (let x = 1; x <= Math.min(k, i + 1); x++) { if (aretes.every(([a, b]) => !(a === i && c[b] === x && b < i) && !(b === i && c[a] === x && a < i))) { c[i] = x; if (ok(i + 1)) return true; c[i] = 0; } } return false; };
    if (ok(0)) return { k, c };
  }
}

export function vivantsEntree(instr, sortie) {
  const v = new Set(sortie);
  for (const { d, u } of [...instr].reverse()) { v.delete(d); u.forEach(x => v.add(x)); }
  return [...v].sort();
}

export default {
  tigerBloc(r) {
    const a = r.ent(2, 6), k = r.ent(1, 5), t = r.ent(0, 3);
    const code = c => 'Quelle est la valeur de ce bloc Tiger ?\n```\n' + c + '\n```';
    if (t === 0) return calcul(r, {
      q: code(`let\n  var a := ${a}\n  var b := a + ${k}\nin\n  a := a * b;\n  b + a\nend`), rep: a + k + a * (a + k),
      faux: [a + k + a, a * (a + k), a + k], e: `\`b\` vaut ${a + k}, puis \`a\` devient ${a * (a + k)}. La valeur du bloc est celle de sa dernière expression.`
    });
    if (t === 1) return calcul(r, {
      q: code(`let\n  var x := ${a}\nin\n  x := x + ${k};\n  x * 2\nend`), rep: (a + k) * 2,
      faux: [a * 2, a + k, a], e: `\`x\` vaut ${a + k} au moment de la dernière expression, qui donne la valeur du bloc.`
    });
    if (t === 2) return calcul(r, {
      q: code(`let\n  var x := ${a}\n  var y := ${k}\nin\n  if x > y then x else y;\n  x + y\nend`), rep: a + k,
      faux: [Math.max(a, k), Math.min(a, k), Math.max(a, k) + a + k], e: 'La valeur du `if` est calculée puis jetée : seule la dernière expression compte.'
    });
    return choix(code(`let\n  var x := ${a}\nin\n  x * 2;\n  x := x + ${k}\nend`), 'aucune : le bloc est de type `void`', [String(a + k), String(a * 2), String((a + k) * 2)], 'La dernière expression est une affectation, et une affectation ne rend rien.');
  },
  frontback(r) {
    const n = r.ent(3, 9), m = r.ent(2, 8), ir = r.oui(0.6);
    return calcul(r, {
      q: `${n} langages sources, ${m} machines cibles. Combien de ${ir ? 'morceaux (parties avant et arrière) faut-il écrire **avec** une IR commune' : 'compilateurs complets faut-il écrire **sans** IR commune'} ?`,
      rep: ir ? n + m : n * m, faux: [n * m, n + m, n * m + n + m, Math.max(n, m), 2 * (n + m)],
      e: ir ? `Une partie avant par langage et une arrière par machine : ${n} + ${m} au lieu de ${n} × ${m} = ${n * m}.` : `Un par couple langage/machine : ${n} × ${m}. Avec une IR commune, ${n + m} morceaux suffisent.`
    });
  },
  astProfondeur(r) {
    const k = r.ent(3, 4), ops = Array.from({ length: k }, () => r.un(['+', '-', '*', '/'])), at = r.parmi(['a', 'b', 'c', 'd', 'e', 'f'], k + 1);
    const { texte, arbre } = expression(r, ops, at, r.oui(0.5)), p = profondeur(arbre);
    return calcul(r, {
      q: `Dans l'AST de \`${texte}\`, combien de nœuds compte le plus long chemin de la racine à une feuille ?`, rep: p,
      faux: [p + 1, p - 1, k + 1, p + 2].filter(x => x > 1), e: `Avec les priorités et l'associativité à gauche : \`${parenthese(arbre).slice(1, -1)}\`.`
    });
  },
  commentaires(r) {
    const [a, b, c, d, e] = r.parmi(['x', 'y', 'let', 'nil', 'foo', '42', 'end', 'in'], 5);
    if (r.oui()) {
      const t = r.oui() ? { s: `${a} /* ${b} /* ${c} */ ${d} */ ${e}`, bon: `${a} ${e}`, f: [`${a} ${d} */ ${e}`, `${a} ${d} ${e}`, `${a}`] }
        : { s: `${a} /* ${b} */ ${c} /* /* ${d} */ */ ${e}`, bon: `${a} ${c} ${e}`, f: [`${a} ${c} */ ${e}`, `${a} ${e}`, `${a} ${c} ${d} ${e}`] };
      return choix(`En Tiger, les commentaires s'imbriquent. Que reste-t-il après le lexer ?\n\`\`\`\n${t.s}\n\`\`\``, '`' + t.bon + '`', t.f.map(x => '`' + x + '`'), 'Un compteur monte à chaque `/*` et descend à chaque `*/` : on ne sort du commentaire qu\'à zéro. En C, le premier `*/` suffirait.');
    }
    const ouv = r.ent(3, 5), fer = r.ent(1, ouv - 1), morceaux = []; let o = 0, f = 0;
    while (o < ouv || f < fer) { if (o < ouv && (f >= o || o - f < 1 || r.oui(0.6) || f >= fer)) { morceaux.push('/*'); o++; } else { morceaux.push('*/'); f++; } }
    return calcul(r, { q: `Commentaires imbriqués de Tiger : combien vaut le compteur du lexer à la fin de ce texte ?\n\`\`\`\n${morceaux.join(' ')}\n\`\`\``, rep: ouv - fer, faux: [ouv, fer, ouv + fer, 0], e: `${ouv} ouvertures, ${fer} fermeture${fer > 1 ? 's' : ''}. S'il n'est pas à zéro à la fin du fichier, le lexer signale un commentaire non terminé.` });
  },
  jetons(r) {
    const [v, w, f] = r.parmi(['x', 'nb', 'total', 'i', 'somme', 'max1'], 3), n = r.ent(2, 99), m = r.ent(2, 99);
    const s = r.un([`let var ${v} := ${n} in ${v}+${m} end`, `if ${v}<=${n} then ${w} else ${m}`, `${f}(${v}, ${n}*${m})`, `while ${v}<>${n} do ${v}:=${v}+1`, `print("${v} vaut ${n}")`, `${v}[${w}] := ${f}(${n})`]);
    const j = s.match(/:=|<=|>=|<>|"[^"]*"|\w+|[^\s\w]/g);
    return calcul(r, { q: `En combien de jetons le lexer de Tiger découpe-t-il \`${s}\` ?`, rep: j.length, faux: [s.split(/\s+/).length, j.length + 1, j.length - 1, j.length + 2], e: `${j.map(x => '`' + x + '`').join(' · ')}` });
  },
  catalan(r) {
    const n = r.ent(3, 6), C = [1, 1, 2, 5, 14, 42];
    return calcul(r, { q: `Avec la grammaire \`E → E + E | id\`, combien d'arbres différents pour une somme de ${n} termes ?`, rep: C[n - 1], faux: [C[n - 2], C[n] || 132, 2 ** (n - 1), n, n - 1], e: `Nombres de Catalan : 1, 2, 5, 14, 42… Une grammaire ambiguë devient vite ingérable.` });
  },
  bisonDollar(r) {
    const [regle, cibles] = r.un([
      ['IF expr THEN expr ELSE expr', { 'la condition': 2, 'la branche « alors »': 4, 'la branche « sinon »': 6 }],
      ['WHILE expr DO expr', { 'la condition': 2, 'le corps': 4 }],
      ['FOR ID ASSIGN expr TO expr DO expr', { 'le nom de l\'indice': 2, 'la borne de départ': 4, 'la borne de fin': 6, 'le corps': 8 }],
      ['ID LPAREN args RPAREN', { 'le nom de la fonction': 1, 'la liste d\'arguments': 3 }],
      ['LET decls IN exprs END', { 'les déclarations': 2, 'le corps': 4 }],
      ['VAR ID COLON ID ASSIGN expr', { 'le nom de la variable': 2, 'le nom du type': 4, 'la valeur initiale': 6 }],
      ['FUNCTION ID LPAREN params RPAREN COLON ID EQ expr', { 'le nom de la fonction': 2, 'les paramètres': 4, 'le type rendu': 7, 'le corps': 9 }]
    ]);
    const quoi = r.un(Object.keys(cibles)), k = cibles[quoi], n = regle.split(' ').length;
    return { type: 'choix', q: `Règle Bison : \`${regle}\`. Dans l'action, quel symbole donne ${quoi} ?`, options: qcm('`$' + k + '`', r.melange([k - 1, k + 1, Math.ceil(k / 2), n, 1, 0].filter(x => x >= 0 && x <= n)).map(x => x ? '`$' + x + '`' : '`$$`'), x => x), e: `On compte tous les symboles, jetons compris : \`${regle.split(' ')[k - 1]}\` est le ${k}${k === 1 ? 'er' : 'e'}.` };
  },
  slrTable(r) {
    const mot = motLR(r, 2) + '#', { pas } = traceLR(mot), p = r.un(pas.slice(1)), nom = a => a[0] === 's' ? `décaler, aller à l'état ${a[1]}` : `réduire par \`${REGLES[a[1]][0]} → ${REGLES[a[1]][1]}\``;
    const e = p.pile[p.pile.length - 1];
    return { type: 'choix', q: `États sur la pile : \`${p.pile.join(' ')}\` (sommet à droite). Jeton courant : \`${p.jeton}\`. Que fait l'analyseur ?`, fig: tableLR(), options: qcm(nom(p.act), r.melange(['s1', 's6', 'r2', 'r3', 'r4', 's4'].map(nom)), x => x), e: `On lit la case (état ${e}, \`${p.jeton}\`) : \`${p.act}\`. Règles : 2 = T → a T b T, 3 = T → U, 4 = U → a.` };
  },
  slrReduit(r) {
    const [g, d] = r.un([['T', 'a T b T'], ['U', 'a'], ['E', 'E + T'], ['F', '( E )'], ['S', 'if E then S else S'], ['T', 'T * F'], ['S', 'while E do S']]), n = d.split(' ').length;
    return calcul(r, { q: `La pile alterne symboles et états. On réduit par \`${g} → ${d}\`. Combien d'éléments retire-t-on de la pile ?`, rep: 2 * n, faux: [n, 2 * n + 1, 2 * n - 1, n + 1], e: `${n} symbole${n > 1 ? 's' : ''} à droite, chacun avec son état : 2 × ${n}. Puis on empile \`${g}\` et l'état donné par la table.` });
  },
  portee(r) {
    const a = r.ent(1, 5), b = r.ent(2, 6), x = r.ent(7, 12), t = r.ent(0, 2), dire = (p, q) => `${p} puis ${q}`, q = c => 'Que montre ce programme Tiger ?\n```\n' + c + '\n```';
    if (t === 0) return choix(q(`let var a := ${a}\n    var b := ${b}\nin\n  let var a := ${x} in\n    a := a + b; print_int(a)\n  end;\n  print_int(a)\nend`), dire(x + b, a), [dire(x + b, x + b), dire(a + b, a), dire(a + b, a + b)], 'Le `a` intérieur est une autre variable : l\'extérieur n\'est jamais modifié.');
    if (t === 1) return choix(q(`let var a := ${a}\n    var b := ${b}\nin\n  let var c := ${x} in\n    a := a + c; print_int(a)\n  end;\n  print_int(a)\nend`), dire(a + x, a + x), [dire(a + x, a), dire(x, a), dire(a + b, a + b)], 'Pas de nouvelle déclaration de `a` dans le bloc : c\'est bien la variable extérieure qui change.');
    return choix(q(`let var a := ${a}\n    function f(a: int) = print_int(a + ${b})\nin\n  f(${x});\n  print_int(a)\nend`), dire(x + b, a), [dire(a + b, a), dire(x + b, x), dire(x + b, x + b)], 'Le paramètre `a` masque la variable extérieure pendant l\'appel, rien de plus.');
  },
  sauts(r) {
    const d = r.ent(0, 3), u = d + r.ent(1, 4);
    if (r.oui(0.75)) return calcul(r, { q: `Une fonction de profondeur ${u} lit une variable déclarée à la profondeur ${d}. Combien de liens statiques suit-elle ?`, rep: u - d, faux: [u, d, u + d, u - d - 1, u - d + 1, u - d + 2].filter(x => x >= 0), e: `Différence des profondeurs : ${u} − ${d}. Le nombre d'appels en cours n'y change rien.` });
    return calcul(r, { q: `Une fonction \`f\` de profondeur ${u} suit ${u - d} liens statiques pour lire \`x\`. À quelle profondeur \`x\` est-elle déclarée ?`, rep: d, faux: [u, u - d, u + d, d + 1, d + 2, u + 1], e: `${u} − ${u - d} = ${d}.` });
  },
  typeTiger(r) {
    const n = r.ent(2, 9), [e, t, w] = r.un([
      [`if i < ${n} then 3 else 4`, 'int', 'Les deux branches sont `int` : le `if` rend un `int`.'], ['if i then s else "vide"', 'string', 'Les deux branches sont des chaînes.'],
      ['"a" < s', 'int', 'Une comparaison rend un `int`, 0 ou 1, même entre chaînes.'], [`i := ${n}`, 'void', 'Une affectation ne rend rien.'], ['()', 'void', 'La séquence vide ne rend rien.'],
      [`while i < ${n} do i := i + 1`, 'void', 'Une boucle ne rend rien.'], [`let var j := ${n} in j * 2 end`, 'int', 'Le type du bloc est celui de sa dernière expression.'], [`(i := 1; s)`, 'string', 'Le type d\'une séquence est celui de sa dernière expression.'],
      [`${n} + s`, 'erreur', 'L\'addition n\'accepte que des `int`.'], [`if i then ${n} else s`, 'erreur', 'Les deux branches doivent avoir le même type.'], [`if i then ${n}`, 'erreur', 'Sans `else`, la branche doit être `void`.'], ['i := (j := 2)', 'erreur', 'On ne peut pas affecter un `void`.'], ['s = i', 'erreur', 'On ne compare que deux valeurs du même type.']
    ]);
    const f = x => x === 'erreur' ? 'erreur de type' : '`' + x + '`';
    return choix(`\`i\` et \`j\` sont des \`int\`, \`s\` une \`string\`. Quel est le type de \`${e}\` ?`, f(t), ['int', 'string', 'void', 'erreur'].map(f), w);
  },
  troisAdresses(r) {
    const k = r.ent(2, 5), ops = Array.from({ length: k }, () => r.un(['+', '-', '*'])), at = r.parmi(['a', 'b', 'c', 'd', 'e', 'f', 'g'], k + 1), { texte } = expression(r, ops, at, r.oui(0.6));
    return calcul(r, { q: `Combien d'instructions à trois adresses faut-il pour \`x := ${texte}\` ?`, rep: k, faux: [k - 1, k + 1, 2 * k, k + 2].filter(x => x > 0), e: 'Une par opérateur : une instruction n\'en contient qu\'un seul. Les parenthèses ne changent que l\'ordre.' });
  },
  llvmTypes(r) {
    const [i, t, w] = r.un([['icmp slt i32 %a, %b', 'i1', 'Une comparaison rend un bit.'], ['load i32, ptr %p', 'i32', 'On lit une valeur du type demandé.'], ['load ptr, ptr %q', 'ptr', 'On lit une adresse rangée en mémoire.'], ['alloca i32', 'ptr', '`alloca` rend l\'adresse de la case, pas la case.'], ['alloca [10 x i32]', 'ptr', 'Toujours une adresse, quelle que soit la taille réservée.'], ['add i32 %a, 1', 'i32', 'Même type que les opérandes.'], ['getelementptr %Cadre, ptr %f, i32 0, i32 2', 'ptr', 'GEP calcule une adresse, il ne lit rien.'], ['zext i1 %c to i32', 'i32', 'On étend le bit de comparaison à 32 bits, comme pour un `int` de Tiger.'], ['call i32 @f(i32 %a)', 'i32', 'Le type rendu par la fonction.'], ['phi i32 [ 0, %entree ], [ %i2, %corps ]', 'i32', 'Le type est écrit juste après `phi`.'], ['store i32 %a, ptr %p', 'aucun', '`store` ne rend pas de valeur : il écrit.']]);
    const f = x => x === 'aucun' ? 'aucun : pas de résultat' : '`' + x + '`';
    return choix(`LLVM : quel est le type du résultat de \`${i}\` ?`, f(t), r.melange(['i32', 'i1', 'ptr', 'aucun', 'i8']).map(f), w);
  },
  compteBlocs(r) {
    const s = [], v = r.un(['i', 'k', 'n']), si = r.oui(), av = r.oui(), ap = r.oui();
    s.push(`  ${v} = 0`); if (av) s.push('  s = 1');
    if (r.oui(0.7)) {
      s.push('  goto L1', 'L1:', `  t = ${v} < 10`, '  br t, L2, L3', 'L2:');
      if (si) s.push('  c = s > 5', '  br c, L4, L5', 'L4:', '  s = s - 5', '  goto L5', 'L5:');
      s.push(`  s = s + ${v}`, `  ${v} = ${v} + 1`, '  goto L1', 'L3:'); if (ap) s.push('  s = s * 2'); s.push('  return s');
    } else {
      s.push(`  t = ${v} < 3`, '  br t, L1, L2', 'L1:', '  s = 2', '  goto L3', 'L2:', '  s = 3', '  goto L3', 'L3:');
      if (si) s.push('  c = s > 2', '  br c, L4, L5', 'L4:', '  s = 0', '  goto L5', 'L5:'); s.push('  return s');
    }
    const n = compterBlocs(s), sauts = s.filter(l => /^\s*(br|goto|return)/.test(l)).length;
    return calcul(r, { q: 'Combien de blocs de base ?\n```\n' + s.join('\n') + '\n```', rep: n, faux: [n + 1, n - 1, sauts + 2, n + 2].filter(x => x > 1), e: 'Un bloc commence au début, à chaque étiquette visée et après chaque saut ; il finit par `br`, `goto` ou `return`.' });
  },
  ssaVersions(r) {
    const n = r.ent(4, 6), lignes = ['x = 1'], vers = [0]; let v = 1, y = false;
    for (let i = 1; i < n; i++) {
      const versX = r.oui(0.55) || (i === n - 1 && v === 1);
      const u = r.un(['x + 1', 'x * 2', 'x + 3', ...(y ? ['x - y', 'x + y'] : [])]);
      lignes.push(`${versX ? 'x' : 'y'} = ${u}`); vers.push(v);
      if (versX) v++; else y = true;
    }
    if (r.oui()) return calcul(r, { q: 'En passant ce code en SSA, combien de versions de `x` obtient-on ?\n```\n' + lignes.join('\n') + '\n```', rep: v, faux: [v + 1, v - 1, n, n - v].filter(x => x > 0), e: 'Une version par affectation de `x`. Les lectures n\'en créent pas.' });
    const k = r.ent(2, n - 1);
    return { type: 'choix', q: `En SSA, quelle version de \`x\` est **lue** à la ligne ${k + 1} ?\n\`\`\`\n${lignes.map((l, i) => `${i + 1}  ${l}`).join('\n')}\n\`\`\``, options: qcm(vers[k], r.melange([vers[k] + 1, vers[k] - 1, v + 1, vers[k] + 2, 0]).filter(x => x >= 0), x => '`x' + x + '`'), e: 'Versions numérotées à partir de 1. On lit la dernière version écrite *avant* cette ligne ; si la ligne écrit aussi `x`, elle en crée une nouvelle.' };
  },
  vivaciteBloc(r) {
    const V = ['a', 'b', 'c', 'd'], k = r.ent(3, 4), instr = [];
    for (let i = 0; i < k; i++) { const u = r.parmi(V, 2); instr.push({ d: r.un(V), u, t: '' }); }
    const lignes = instr.map(({ d, u }) => `${d} = ${u[0]} ${r.un(['+', '*', '-'])} ${u[1]}`), sortie = r.parmi(V, r.ent(1, 2)).sort();
    const bon = vivantsEntree(instr, sortie), f = t => t.length ? `{${t.join(', ')}}` : 'aucune';
    const usages = [...new Set(instr.flatMap(x => x.u))].sort(), ecrits = new Set(instr.map(x => x.d));
    const faux = [usages, sortie, usages.filter(x => !ecrits.has(x)), [...new Set([...bon, ...sortie])].sort(), ...r.melange(V).map(x => bon.includes(x) ? bon.filter(y => y !== x) : [...bon, x].sort())];
    return { type: 'choix', q: `Vivantes à la **sortie** : ${f(sortie)}. Lesquelles sont vivantes à l'**entrée** ?\n\`\`\`\n${lignes.join('\n')}\n\`\`\``, options: qcm(bon, faux, f), e: `On remonte : on retire la variable écrite, puis on ajoute les lues. ${lignes.map((l, i) => `avant \`${l}\` : ${f(vivantsEntree(instr.slice(i), sortie))}`).reverse().join(' ; ')}.` };
  },
  coloriage(r) {
    const n = r.ent(5, 6), noms = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, n); let A, x;
    do { A = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (r.oui(0.48)) A.push([i, j]); x = chromatique(n, A); } while (A.length < n - 1 || x.k < 2 || x.k > 4);
    return calcul(r, { q: 'Graphe d\'interférences : combien de registres faut-il au minimum, sans débordement ?', fig: graphe({ n, aretes: A, noms }), rep: x.k, faux: [x.k + 1, x.k - 1, x.k + 2, n].filter(y => y > 0), e: `Une solution : ${noms.map((c, i) => `${c} → r${x.c[i]}`).join(', ')}. Moins est impossible : deux voisins ne partagent jamais un registre.` });
  }
};
