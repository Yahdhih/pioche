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

const attendre = ms => new Promise(f => setTimeout(f, ms));
// Lit un fichier de cours ; abandonne si rien n'arrive pendant 10 secondes, et redemande deux fois avant de renoncer.
async function lire(url, cache) {
  const c = new AbortController(); let m; const veiller = () => { clearTimeout(m); m = setTimeout(() => c.abort(), 10000); };
  try {
    veiller(); const r = await fetch(url, { signal: c.signal, cache }); if (!r.ok) throw new Error(r.status);
    const flux = r.body.getReader(), d = new TextDecoder(); let t = '';
    for (;;) { veiller(); const { done, value } = await flux.read(); if (done) return t + d.decode(); t += d.decode(value, { stream: true }); }
  } finally { clearTimeout(m); }
}
const texte = async f => { for (let essai = 1; ; essai++) try { return await lire(`cours/${f}.txt`, essai > 1 ? 'reload' : 'default'); } catch (err) { if (essai === 3) throw new Error(`cours/${f}.txt : ${err.name === 'AbortError' ? 'pas de réponse' : err.message}`); await attendre(400 * essai); } };
const app = {
  e: null, C: null, eclats: [], nGen: Object.keys(GEN).length, r: alea(crypto.getRandomValues(new Uint32Array(1))[0]),
  eclatsVus: () => app.e.eclats.filter(i => app.eclats[i]), nEclats: () => app.eclats.filter(Boolean).length,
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
  navigator.serviceWorker.addEventListener('message', ev => { if (ev.data === 'en marche ?') ev.ports[0]?.postMessage(true); });   // sans réponse, sw.js croit la page figée et la relance
  const reg = await navigator.serviceWorker.register('sw.js'); let recharge = false;
  const proposer = w => app.avis('Nouvelle version prête.', { t: 'Recharger', f: () => { if (w.state === 'activated') return location.reload(); recharge = true; w.postMessage('maintenant'); } });
  if (reg.waiting && navigator.serviceWorker.controller) proposer(reg.waiting);
  reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) proposer(w); }); });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (recharge) location.reload(); });
}

// Une version plus récente attend déjà : on la prend avant de poser la première carte.
async function prendreLaNouvelle() {
  const sw = navigator.serviceWorker, reg = sw?.controller && await sw.getRegistration(); if (!reg?.waiting) return false;
  const prise = new Promise(f => sw.addEventListener('controllerchange', () => f(true), { once: true })); reg.waiting.postMessage('maintenant');
  if (!await Promise.race([prise, attendre(3000)])) return false;
  location.reload(); return true;
}

async function demarrer() {
  const neuve = Promise.race([prendreLaNouvelle(), attendre(4000)]).catch(() => false);
  const [cours, missions, eclats] = await Promise.all([Promise.all(ORDRE.map(texte)), texte('missions'), texte('eclats')]);
  if (await neuve) return;
  app.C = indexer(cours.map(lireCours), lireMissions(missions));
  // La progression retient les anecdotes par leur numéro de ligne : celles des cours en réserve gardent leur place, vide.
  app.eclats = eclats.trim().split('\n').map(l => { const i = l.indexOf(' | '), c = l.slice(0, i); return app.C.parCours.has(c) ? { c, t: l.slice(i + 3) } : null; });
  app.e = nettoyer(charger(), app.C); app.appliquerReglages();
  if (document.readyState === 'loading') await new Promise(f => addEventListener('DOMContentLoaded', f, { once: true }));   // KaTeX est chargé en différé
  addEventListener('hashchange', aller); surAutreOnglet(e => { app.e = nettoyer(e, app.C); app.appliquerReglages(); courante?.rafraichir?.(); });
  boutonSon.addEventListener('click', () => { app.e.reglages.son = !app.e.reglages.son; app.sauver(); reglerSon(app.e.reglages.son); app.appliquerReglages(); son('juste'); });
  addEventListener('pointerdown', () => reglerSon(app.e.reglages.son), { once: true }); addEventListener('keydown', () => reglerSon(app.e.reglages.son), { once: true });
  aller(); window.garde?.pret();
  horsLigne().catch(err => console.warn('Mode hors ligne indisponible :', err.message));
  navigator.storage?.persist?.();
}
demarrer().catch(err => { console.error(err); if (window.garde) garde.panne(err.message); else vue.innerHTML = '<p class="attente">Les cartes ne se chargent pas. Vérifie la connexion, puis recharge la page.</p>'; });
