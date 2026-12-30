// Aide de test dans la console du navigateur : répond à la carte affichée. repondre(true) = juste, repondre(false) = faux.
window.repondre = (juste = true, pari = 2) => {
  const x = window.pioche.carte; if (!x || x.phase === 'corrige') return 'pas de question'; const q = x.q;
  if (['choix', 'vf'].includes(q.type)) x.choix = x.options.findIndex(o => o.ok === juste);
  if (q.type === 'multi') x.options.forEach((o, i) => { if (o.ok === juste) x.coches.add(i); });
  if (q.type === 'nombre') x.champ.value = juste ? String(q.rep) : '-1'; if (q.type === 'texte') x.champ.value = juste ? q.acceptes[0] : 'zzz';
  if (q.type === 'ordre') { x.suite = q.etapes.map((_, i) => x.items.findIndex(y => y.i === i)); if (!juste) x.suite.reverse(); }
  if (q.type === 'paires') x.gauche.forEach((g, i) => x.liens.set(i, x.droite.findIndex(d => d.i === (juste ? g.i : (g.i + 1) % q.paires.length))));
  if (q.type === 'bug') x.choix = juste ? q.fautes[0] : q.code.findIndex((_, i) => !q.fautes.includes(i));
  if (q.type === 'recite') x.phase = 'pari';
  x.valider(x.o.pari ? pari : 0, q.type === 'recite' ? +juste : undefined); return q.type + ' ' + x.part;
};
window.suivant = () => { const b = document.querySelector('.pose .carte:not(.sort) .premier, .missions .carte .premier'); b?.click(); return b?.textContent; };
