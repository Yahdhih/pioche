// L'objectif du jour : la barre au-dessus des cartes, et son réglage. Le même réglage sert dans la page Réglages.
import * as M from './moteur.js';
import { fr, radios, souris } from './commun.js';

// Cinq durées d'un clic, ou n'importe laquelle au clavier.
export const champObjectif = min => `<span class="choix-objectif">${radios('objectif', [[10, '10'], [20, '20'], [30, '30'], [45, '45'], [60, '60']], min)}<label class="libre">ou <input type="number" name="minutes" inputmode="numeric" required min="${M.OBJECTIF.min}" max="${M.OBJECTIF.max}" step="1" value="${min}" aria-label="Objectif du jour, en minutes"> min</label></span>`;

// Applique un changement venu de ces champs, et les accorde entre eux. Un nombre impossible est refusé : l'ancien revient.
export function changerObjectif(app, zone, champ) {
  if (champ.validity.valid) { M.fixerObjectif(app.e, M.jourDe(Date.now()), champ.value); app.sauver(); }
  else app.avis(`Choisis entre ${M.OBJECTIF.min} et ${M.OBJECTIF.max} minutes.`);
  accorder(zone, app.e.reglages.objectif);
}
function accorder(zone, min) { zone.querySelector('[name=minutes]').value = min; zone.querySelectorAll('[name=objectif]').forEach(x => { x.checked = +x.value === min; }); }

// La barre. « reprendre » rend la main à la carte quand le réglage se referme.
export function barreObjectif(app, el, reprendre) {
  el.innerHTML = `<div class="objectif"><button type="button" class="but" aria-expanded="false" aria-controls="regle-objectif" title="Changer l'objectif"><span class="but-nom"></span><span class="but-val"><b></b> / <u></u></span></button><div class="barre" role="progressbar" aria-label="Objectif du jour" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>
    <form class="regle-objectif" id="regle-objectif" hidden><span>Minutes par jour</span>${champObjectif(app.e.reglages.objectif)}<button class="bouton">OK</button></form>`;
  const ligne = el.querySelector('.objectif'), bouton = el.querySelector('.but'), barre = el.querySelector('.barre'), form = el.querySelector('form');

  function peindre() {
    const e = app.e, j = M.jourDe(Date.now()), but = e.reglages.objectif, faites = (e.j[j]?.s ?? 0) / 60, p = M.avancee(e, j), atteint = p >= 1;
    ligne.classList.toggle('atteint', atteint);
    el.querySelector('.but-nom').innerHTML = atteint ? 'Objectif atteint' : 'Objectif<span class="long"> du jour</span>';
    el.querySelector('.but-val b').textContent = `${fr(Math.floor(100 * p))}\u202f%`; el.querySelector('.but-val u').textContent = `${but}\u00a0min`;
    barre.firstElementChild.style.width = Math.min(100, 100 * p) + '%'; barre.setAttribute('aria-valuenow', Math.min(100, Math.floor(100 * p)));
    barre.title = `${Math.floor(faites)} min sur ${but}`; barre.setAttribute('aria-valuetext', barre.title);
  }
  function ouvrir(oui) {
    form.hidden = !oui; bouton.setAttribute('aria-expanded', oui); if (!oui) return;
    accorder(form, app.e.reglages.objectif); if (souris.matches) { form.elements.minutes.focus(); form.elements.minutes.select(); }
  }
  const refermer = () => { ouvrir(false); reprendre(); };

  ligne.addEventListener('click', () => form.hidden ? ouvrir(true) : refermer());
  form.addEventListener('change', ev => { changerObjectif(app, form, ev.target); peindre(); });
  form.addEventListener('submit', ev => { ev.preventDefault(); refermer(); });
  // Un chiffre tapé ici ne doit pas répondre à la carte posée dessous.
  el.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && !form.hidden) refermer(); else if (!form.contains(ev.target) && ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.stopPropagation();
  });
  // Un clic ailleurs referme, une fois ce clic traité : la carte ne bouge pas sous le doigt.
  const ailleurs = ev => { if (!form.hidden && !ev.composedPath().includes(el)) ouvrir(false); };
  document.addEventListener('click', ailleurs);
  return { peindre, quitter: () => document.removeEventListener('click', ailleurs) };
}
