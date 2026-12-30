// Le retour affiché sur la carte après une réponse. Partagé par le jeu et les missions.
import { rendre, fil, echap } from './rendu.js';
import { signe } from './commun.js';
import { JUSTE, FAUX, SUR_ET_FAUX, CHANCE } from './textes.js';

export function motRetour(res, pari, r) {
  return res.juste ? (pari === 1 ? r.un(CHANCE) : r.un(JUSTE)) : res.presque ? 'Presque.' : pari === 3 ? r.un(SUR_ET_FAUX) : r.un(FAUX);
}
export function faitsDe(res) {
  const f = [];
  if (res.verte) f.push(res.releve ? 'Notion sue. Une inconnue prend sa place dans le paquet.' : 'Notion sue.');
  if (res.acquise) f.push('Notion acquise : retrouvée trois jours différents.');
  if (res.rappelFait) f.push(`Rappel tenu. Prochain dans ${res.rappelFait} jour${res.rappelFait > 1 ? 's' : ''}.`);
  if (res.erreurEffacee) f.push('Erreur effacée de ta liste.');
  if (res.rouverte) f.push('Elle repasse dans les notions en cours.');
  if (res.perdue) f.push('Elle perd son or : à reconquérir.');
  if (res.bonus) f.push('Gain doublé.');
  if (res.serie) f.push(`Jour validé : ${res.serie} d'affilée.`);
  return f;
}
export function afficherRetour(carte, { mot, points, q, notion, nomVisible = true, faits = [] }) {
  carte.retour.innerHTML = `<p class="verdict"><strong>${mot}</strong>${points === null ? '' : ` <span class="gain ${points < 0 ? 'moins' : 'plus'}">${signe(points)}</span>`}</p>
    ${q.e ? `<div class="explication">${rendre(q.e)}</div>` : ''}
    ${faits.length ? `<ul class="faits">${faits.map(f => `<li>${f}</li>`).join('')}</ul>` : ''}
    <p class="source"><span class="source-nom">${nomVisible ? fil(notion.nom) : ''}</span><span>${echap(q.ref || notion.ref)}</span></p>`;
}
export function piedSuite(carte, texte, f) {
  carte.pied.innerHTML = `<div class="actions"><button type="button" class="premier suite">${texte} <kbd>⏎</kbd></button></div>`;
  const b = carte.pied.querySelector('.suite'); b.addEventListener('click', f);
}
// Amène la correction à l'écran si elle déborde.
export function montrerRetour(carte, doux) {
  requestAnimationFrame(() => {
    const b = carte.pied.getBoundingClientRect(), bas = innerHeight - (innerWidth < 760 ? 64 : 0);
    if (b.bottom > bas) scrollBy({ top: Math.min(b.bottom - bas + 16, carte.el.getBoundingClientRect().top - 8 > 0 ? 1e4 : carte.retour.getBoundingClientRect().top - 90), behavior: doux ? 'instant' : 'smooth' });
  });
}
