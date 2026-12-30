// Point d'entrée : charge le contenu, la progression, puis affiche la page demandée.
import { lireCours, lireMissions } from './parse.js';
import { indexer, jourDe, niveauDe, ORDRE } from './moteur.js';
import { charger, sauver, nettoyer, surAutreOnglet } from './etat.js';
import { alea } from './gen/outils.js';
import { GEN } from './gen/index.js';
import { reglerSon, son } from './son.js';
import { MACHINES } from './textes.js';
import { fr } from './commun.js';
import { vueJeu } from './jeu.js';
import { vueAvancement } from './avancement.js';
import { vueCollection } from './collection.js';
import { vueMissions } from './missions.js';
import { vueReglages } from './reglages.js';

const VUES = { jouer: vueJeu, avancement: vueAvancement, collection: vueCollection, missions: vueMissions, reglages: vueReglages };
const TITRES = { jouer: 'Pioche', avancement: 'Avancement · Pioche', collection: 'Collection · Pioche', missions: 'Missions · Pioche', reglages: 'Réglages · Pioche' };
const vue = document.getElementById('vue'), avisEl = document.getElementById('avis'), boutonSon = document.getElementById('bouton-son');

const texte = async f => { const r = await fetch(`cours/${f}.txt`); if (!r.ok) throw new Error(`${f} : ${r.status}`); return r.text(); };
const app = {
  e: null, C: null, eclats: [], nGen: Object.keys(GEN).length, r: alea(crypto.getRandomValues(new Uint32Array(1))[0]),
  sauver() { if (!sauver(app.e, jourDe(Date.now())) && !app.plein) { app.plein = true; app.avis('Le navigateur refuse d\'enregistrer. Exporte ta progression depuis les réglages.'); } },
  avis(t, bouton) {
    clearTimeout(app.minuteur); avisEl.replaceChildren(Object.assign(document.createElement('span'), { textContent: t })); avisEl.classList.add('la');
    if (bouton) { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: bouton.t }); b.addEventListener('click', bouton.f); avisEl.append(b); }
    app.minuteur = setTimeout(() => avisEl.classList.remove('la'), bouton ? 15000 : 4500);
  },
  entete() { document.getElementById('tete-machine').innerHTML = `<b>${MACHINES[niveauDe(app.e.max)][0]}</b> <span>${fr(app.e.pts)} flops</span>`; },
  remplacer(e) { app.e = nettoyer(e, app.C); app.sauver(); app.appliquerReglages(); app.entete(); },
  appliquerReglages() {
    const g = app.e.reglages; if (g.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = g.theme;
    if (navigator.userActivation?.hasBeenActive ?? true) reglerSon(g.son); boutonSon.textContent = g.son ? 'Son actif' : 'Son coupé'; boutonSon.setAttribute('aria-pressed', g.son);
  }
};
window.pioche = app;

let courante = null;
function aller() {
  const [page, param] = location.hash.slice(1).split('/'), nom = VUES[page] ? page : 'jouer';
  courante?.quitter(); vue.replaceChildren(); document.title = TITRES[nom]; document.body.dataset.page = nom;
  document.querySelectorAll('.menu a').forEach(a => a.hash === '#' + nom ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  app.entete(); scrollTo({ top: 0, behavior: 'instant' }); courante = VUES[nom](app, vue, param ? decodeURIComponent(param) : '');
}

// Un navigateur peut refuser le mode hors ligne (navigation privée, réglages) : le jeu doit marcher quand même.
async function horsLigne() {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  const reg = await navigator.serviceWorker.register('sw.js'); let recharge = false;
  const proposer = w => app.avis('Nouvelle version prête.', { t: 'Recharger', f: () => { recharge = true; w.postMessage('maintenant'); } });
  if (reg.waiting && navigator.serviceWorker.controller) proposer(reg.waiting);
  reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) proposer(w); }); });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (recharge) location.reload(); });
}

async function demarrer() {
  const [cours, missions, eclats] = await Promise.all([Promise.all(ORDRE.map(texte)), texte('missions'), texte('eclats')]);
  app.C = indexer(cours.map(lireCours), lireMissions(missions));
  app.eclats = eclats.trim().split('\n').map(l => { const i = l.indexOf(' | '); return { c: l.slice(0, i), t: l.slice(i + 3) }; });
  app.e = nettoyer(charger(), app.C); app.appliquerReglages();
  if (document.readyState === 'loading') await new Promise(f => addEventListener('DOMContentLoaded', f, { once: true }));   // KaTeX est chargé en différé
  addEventListener('hashchange', aller); surAutreOnglet(e => { app.e = nettoyer(e, app.C); app.appliquerReglages(); courante?.rafraichir?.(); });
  boutonSon.addEventListener('click', () => { app.e.reglages.son = !app.e.reglages.son; app.sauver(); reglerSon(app.e.reglages.son); app.appliquerReglages(); son('juste'); });
  addEventListener('pointerdown', () => reglerSon(app.e.reglages.son), { once: true }); addEventListener('keydown', () => reglerSon(app.e.reglages.son), { once: true });
  aller();
  horsLigne().catch(err => console.warn('Mode hors ligne indisponible :', err.message));
  navigator.storage?.persist?.();
}
demarrer().catch(err => { console.error(err); vue.innerHTML = '<p class="attente">Les cartes ne se chargent pas. Vérifie la connexion, puis recharge la page.</p>'; });
