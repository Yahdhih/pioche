// Réglages, sauvegarde et règles du jeu.
import * as M from './moteur.js';
import { importer } from './etat.js';
import { echap } from './rendu.js';
import { copier, fr, radios, typo } from './commun.js';
import { champObjectif, changerObjectif } from './objectif.js';

export function vueReglages(app, el) {
  el.className = 'page reglages';
  const peindre = () => {
    const { e, C } = app, g = e.reglages;
    el.innerHTML = typo(`<h1>Réglages</h1>
    <section class="bloc"><h2>Rythme</h2>
      <div class="reglage"><span>Objectif du jour<small>Une fois atteint, tu peux te reposer. Il se change aussi d'un clic sur la barre du jeu.</small></span>${champObjectif(g.objectif)}</div>
      <div class="reglage"><span>Couvre-feu<small>Un simple rappel, après tes dix cartes. Tu peux passer outre.</small></span>${radios('couvrefeu', [['non', 'non'], [21, '21 h'], [22, '22 h'], [23, '23 h'], [0, 'minuit']], g.couvrefeu ?? 'non')}</div>
      <div class="reglage"><span>Son</span>${radios('son', [[false, 'coupé'], [true, 'actif']], g.son)}</div>
      <div class="reglage"><span>Thème</span>${radios('theme', [['auto', 'auto'], ['light', 'clair'], ['dark', 'sombre']], g.theme)}</div></section>
    <section class="bloc"><h2>Ce que le hasard te donne</h2><p class="note">Plus un cours a de poids, plus il apporte de notions nouvelles. À zéro, il n'en apporte plus, mais ses rappels continuent.</p>
      <div class="priorites">${C.cours.map(c => `<div class="reglage" data-cours="${c.id}"><span><b class="mini-code">${echap(c.court)}</b> ${echap(c.nom)}</span>${radios('p-' + c.id, [[0, '0'], [1, '1'], [2, '2'], [3, '3']], g.priorites[c.id])}</div>`).join('')}</div></section>
    <section class="bloc"><h2>Sauvegarde</h2><p class="note">Ta progression reste dans ce navigateur, nulle part ailleurs. Pour changer d'appareil, exporte puis importe.</p>
      <p class="actions"><button type="button" class="bouton" data-a="exporter">Exporter un fichier</button><button type="button" class="bouton second" data-a="copier">Copier le texte</button><label class="bouton second fichier">Importer un fichier<input type="file" accept=".json,application/json" class="sr"></label></p>
      <details class="coller"><summary>Importer un texte copié</summary><textarea rows="3" aria-label="Texte de sauvegarde"></textarea><button type="button" class="bouton second" data-a="coller">Importer ce texte</button></details>
      <p class="actions"><button type="button" class="lien danger" data-a="zero">Repartir de zéro</button></p></section>
    <section class="bloc regles"><h2>Les règles</h2><dl>
      <dt>La carte suivante est cachée</dt><dd>Le hasard mélange trois sources : les notions en cours, les rappels du jour et les vieux souvenirs. Tu ne vois que le cours, jamais la notion.</dd>
      <dt>L'inconnue</dt><dd>De trois à huit notions sont en cours. Quand l'une est sue, une inconnue prend sa place, et une autre peut surgir à tout moment. À la première rencontre, tu devines avant d'apprendre.</dd>
      <dt>Le pari</dt><dd>« Sûr » rapporte 30 mais coûte 40. Le mieux est de dire la vérité : « sûr » au-dessus de 75 % de chances, « je pense » entre 50 et 75, « au hasard » en dessous.</dd>
      <dt>Les rappels</dt><dd>Une notion sue revient le lendemain, puis à 3, 7, 21 et 45 jours. Une notion retrouvée trois jours différents est acquise, et son trou devient doré.</dd>
      <dt>Les erreurs</dt><dd>Une carte ratée revient quelques cartes plus tard, puis les jours suivants, jusqu'à trois réussites sur trois jours.</dd>
      <dt>L'objectif du jour</dt><dd>Il compte le temps des cartes, lecture des corrections comprise, et celui des missions. Quand tu caches la page ou que tu la laisses ouverte sans jouer, il s'arrête.</dd>
      <dt>La série</dt><dd>${M.CARTES_JOUR} cartes valident un jour. Un gel protège un jour manqué. La journée change à 4 h du matin.</dd></dl></section>
    <p class="note pied-page">${fr(C.notions.size)} notions, ${fr(C.questions.size)} questions écrites, ${app.nGen} générateurs d'exercices, ${C.missions.length} missions. Écrit à partir de cours de master : vérifie avec la source citée si un point te surprend.</p>`);
  };
  const appliquer = x => { app.remplacer(x); peindre(); app.avis('Progression importée.'); };
  const tenter = t => { const x = importer(t); if (!x) return app.avis('Ce n\'est pas une sauvegarde de Pioche.'); const a = Object.keys(app.e.n).length; if (a < 4 || confirm('Remplacer la progression de ce navigateur par celle-ci ?')) appliquer(x); };
  const change = async ev => {
    const i = ev.target, g = app.e.reglages; if (i.type === 'file') { if (i.files[0]) tenter(await i.files[0].text()); i.value = ''; return; } if (i.name === 'objectif' || i.name === 'minutes') return changerObjectif(app, el, i); if (i.type !== 'radio') return;
    if (i.name.startsWith('p-')) g.priorites[i.name.slice(2)] = +i.value; else if (i.name === 'couvrefeu') g.couvrefeu = i.value === 'non' ? null : +i.value; else if (i.name === 'son') g.son = i.value === 'true'; else if (i.name === 'theme') g.theme = i.value;
    app.sauver(); app.appliquerReglages();
  };
  const clic = async ev => {
    const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return; const texte = JSON.stringify(app.e);
    if (a === 'exporter') { const l = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([texte], { type: 'application/json' })), download: `pioche-${M.jourDe(Date.now())}.json` }); l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 1000); }
    if (a === 'copier') app.avis(await copier(texte) ? 'Copié. Colle-le sur l\'autre appareil.' : 'La copie est bloquée par le navigateur.');
    if (a === 'coller') tenter(el.querySelector('.coller textarea').value);
    if (a === 'zero' && confirm('Effacer toute ta progression dans ce navigateur ? Exporte-la d\'abord si tu veux la garder.')) { app.remplacer(M.etatNeuf()); peindre(); app.avis('Remis à zéro.'); }
  };
  el.addEventListener('change', change); el.addEventListener('click', clic); peindre();
  return { quitter() { el.removeEventListener('change', change); el.removeEventListener('click', clic); }, rafraichir: peindre };
}
