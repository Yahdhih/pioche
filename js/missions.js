// Les missions : partir regarder ou lire quelque chose, puis revenir répondre à des questions dessus.
import * as M from './moteur.js';
import { Carte } from './carte.js';
import { fil, echap } from './rendu.js';
import { pl, minutes, copier, doux, souris, jourCourt, typo } from './commun.js';
import { afficherRetour, faitsDe, motRetour, piedSuite, montrerRetour } from './correction.js';
import { TYPES_MISSION } from './textes.js';
import { son } from './son.js';

const DUREES = [['5 min', 0, 7], ['15 min', 8, 20], ['30 min', 21, 45], ['1 h', 46, 999]];
const LANGUES = { fr: 'en français', en: 'en anglais' };

export function vueMissions(app, el, param) {
  const { C, r } = app, jour = () => M.jourDe(Date.now()); let e = app.e, carte = null, suite = null, tirage = null, choixCours = '';
  el.className = 'page missions';
  const encours = () => Object.entries(e.missions).filter(([, m]) => m.e === 'encours').map(([id, m]) => [C.parMission.get(id), m]).filter(([m]) => m);

  function lien(m) {
    if (m.type !== 'pdf') { const h = new URL(m.url).hostname.replace(/^www\./, ''); return `<p class="depart"><a class="bouton" href="${echap(m.url)}" target="_blank" rel="noopener noreferrer">${m.type === 'video' ? 'Regarder' : m.type === 'labo' ? 'Ouvrir le labo' : 'Lire'}</a><span class="note">${echap(h)}, s'ouvre dans un autre onglet</span></p>`; }
    const [chemin, pages] = m.url.split(/, (?=p\. )/);
    return `<p class="depart"><button type="button" class="bouton" data-copier="${echap(chemin)}">Copier le chemin</button><span class="note">Dans tes cours, sur ton ordinateur : <code>${echap(chemin.split('/').pop())}</code>${pages ? `, <b>${echap(pages)}</b> du PDF` : ''}</span></p>`;
  }
  const fiche = (m, boutons, extra = '') => `<article class="carte mission" data-cours="${m.cours}"><header class="carte-tete"><span class="carte-code">${echap(C.parCours.get(m.cours).court)}</span><span class="carte-nature">mission, ${TYPES_MISSION[m.type]}${m.type === 'pdf' ? '' : ' ' + (LANGUES[m.langue] ?? '')}</span><span class="duree">${m.min} min</span></header>
    <div class="carte-corps"><h2>${fil(m.titre)}</h2><p class="auteur">${echap(m.de)}</p>${m.cherche.length ? `<div class="cherche"><h3>À chercher en route</h3><ul>${m.cherche.map(q => `<li>${fil(q)}</li>`).join('')}</ul></div>` : ''}${extra}</div><div class="carte-pied"><div class="actions">${boutons}</div></div></article>`;

  function accueil() {
    e = app.e; carte = null; suite = null; const en = encours(), faites = Object.entries(e.missions).filter(([, m]) => m.e === 'faite').sort((a, b) => b[1].t - a[1].t), scellees = C.missions.filter(m => !e.missions[m.id]).length, temps = faites.reduce((a, [, m]) => a + (m.s || 0), 0);
    el.innerHTML = typo(`<h1>Missions</h1>
    ${en.map(([m]) => fiche(m, `<button type="button" class="premier" data-revenu="${m.id}">Je suis revenu</button><button type="button" class="second" data-lacher="${m.id}">La reposer</button>`, lien(m))).join('')}
    ${tirage ? `<div id="tirage">${fiche(tirage, `<button type="button" class="premier" data-accepter="${tirage.id}">J'y vais</button><button type="button" class="second" data-autre>Une autre</button><button type="button" class="second" data-ecarter="${tirage.id}">Plus jamais celle-là</button>`)}</div>` : ''}
    <section class="bloc tirer"><h2>${en.length ? 'En prendre une autre' : 'Combien de temps as-tu ?'}</h2>
      <div class="choix-duree">${DUREES.map(([t], i) => `<button type="button" data-duree="${i}">${t}</button>`).join('')}</div>
      <label class="filtre">Cours <select>${`<option value="">au hasard</option>` + C.cours.filter(c => C.missions.some(m => m.cours === c.id)).map(c => `<option value="${c.id}"${choixCours === c.id ? ' selected' : ''}>${echap(c.nom)}</option>`).join('')}</select></label>
      <p class="note">Tu ne choisis que la durée. ${pl(scellees, 'mission scellée')} dans le paquet : vidéos, pages à lire, passages de tes cours, labos dans le navigateur. Au retour, on te pose des questions dessus et le temps compte dans ton objectif du jour.</p></section>
    ${faites.length ? `<section class="bloc"><h2>Faites <small>${faites.length}, ${minutes(temps)}</small></h2><ul class="simple faites">${faites.map(([id, m]) => { const x = C.parMission.get(id); return x ? `<li><span class="mini-code" data-cours="${x.cours}">${echap(C.parCours.get(x.cours).court)}</span> ${x.type === 'pdf' ? `<b>${fil(x.titre)}</b>` : `<a href="${echap(x.url)}" target="_blank" rel="noopener noreferrer">${fil(x.titre)}</a>`} <span class="note">${echap(x.de)}, ${jourCourt(M.jourDe(m.t))}, ${m.ok} sur ${m.sur}</span>${m.note ? `<blockquote>${echap(m.note)}</blockquote>` : ''}</li>` : ''; }).join('')}</ul></section>` : ''}`);
  }

  function tirer(i, cours = choixCours, notion) {
    const [, min, max] = DUREES[i] ?? [0, 0, 999]; let m;
    if (notion) { const t = C.missions.filter(x => x.notions.includes(notion) && !e.missions[x.id]); m = t.length ? r.un(t) : null; }
    else m = M.choisirMission(e, C, r, { min, max, cours: cours || undefined });
    if (!m) return app.avis(cours ? 'Plus de mission de cette durée dans ce cours.' : 'Plus de mission de cette durée. Essaie une autre durée.');
    tirage = m; son('carte'); accueil(); const t = el.querySelector('#tirage'); t.firstElementChild.classList.add('entre'); t.scrollIntoView({ block: 'start', behavior: doux.matches ? 'instant' : 'smooth' });
  }

  // --- le retour ---------------------------------------------------------------------------------------------
  function revenir(id) {
    const m = C.parMission.get(id), x = e.missions[id]; if (!m || !x) return;
    el.innerHTML = typo(`<h1 class="sr">Retour de mission</h1><article class="carte mission" data-cours="${m.cours}"><header class="carte-tete"><span class="carte-code">${echap(C.parCours.get(m.cours).court)}</span><span class="carte-nature">retour de mission</span></header><div class="carte-corps"><h2>De quoi te souviens-tu ?</h2>
      <p>Sans rouvrir la source, réponds en quelques mots. C'est cet effort qui fixe les choses. Personne ne le corrige.</p>${m.cherche.length ? `<ul>${m.cherche.map(q => `<li>${fil(q)}</li>`).join('')}</ul>` : ''}<label class="sr" for="note-mission">Tes notes</label><textarea id="note-mission" rows="4" placeholder="facultatif, gardé dans tes missions">${echap(x.note || '')}</textarea></div>
      <div class="carte-pied"><div class="actions"><button type="button" class="premier">Aux questions</button></div></div></article>`);
    scrollTo({ top: 0, behavior: 'instant' }); const t = el.querySelector('textarea'); if (souris.matches) t.focus({ preventScroll: true });
    el.querySelector('.premier').addEventListener('click', () => { x.note = t.value.trim().slice(0, 600); if (!x.note) delete x.note; app.sauver(); quiz(m, x); });
  }
  function quiz(m, x) {
    const l = M.questionsMission(e, C, m, r); let i = 0, ok = 0, lu = null; const debut = Date.now(), deja = new Set();
    const suivante = () => {
      if (lu !== null) { M.aujourdhui(e, jour()).s += Math.min(90, (performance.now() - lu) / 1000); lu = null; }   // lire une correction compte, comme dans le jeu
      if (i >= l.length) return fin(); const t = l[i++], q = t.q, premiere = !!e.n[t.notion.id]?.neuf || !e.n[t.notion.id];
      carte = new Carte(q, { cours: t.notion.cours, entete: C.parCours.get(t.notion.cours).court, nature: `mission, ${i} sur ${l.length}`, numero: 'MISSION', melange: r.melange, pari: !premiere, surValider: v => {
        const res = M.repondre(e, C, t, v, r, Date.now()); if (res.juste) ok++; app.sauver(); app.entete(); son(res.juste ? 'juste' : 'faux'); deja.add(t.notion.id);
        afficherRetour(carte, { mot: motRetour(res, v.pari, r), points: res.points, q, notion: t.notion, faits: faitsDe(res) }); suite = suivante; piedSuite(carte, i < l.length ? 'Suite' : 'Terminer', () => { const f = suite; suite = null; f?.(); }); lu = performance.now(); montrerRetour(carte, doux.matches);
      } });
      app.carte = carte; carte.el.tabIndex = -1; el.replaceChildren(carte.el); carte.el.classList.add('entre'); if (!carte.el.contains(document.activeElement)) carte.el.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' });
    };
    const fin = () => {
      carte = null; const reel = Math.max(0, debut - x.t) / 1000, s = Math.round(Math.min(m.min * 78, reel)), j = jour(), gain = Math.min(150, 20 + 3 * Math.round(s / 60)) + 10 * ok, a = M.aujourdhui(e, j);
      e.missions[m.id] = { e: 'faite', t: Date.now(), ok, sur: l.length, s, ...(x.note ? { note: x.note } : {}) }; a.s += s; a.m++; M.crediter(e, j, gain); app.sauver(); app.entete(); son('coffre');
      el.innerHTML = typo(`<article class="carte speciale lot" data-cours="${m.cours}"><div class="carte-corps"><h2>${ok} sur ${l.length}</h2><p class="surtitre">Mission faite, +${gain} flops</p><p class="une">${ok === l.length ? 'Tout y est.' : ok >= l.length / 2 ? 'L\'essentiel est là. Le reste reviendra dans le jeu.' : 'Ça valait le détour : les questions ratées reviendront dans le jeu.'}</p><p class="note">${s >= 60 ? `${minutes(s)} ajoutées à ton objectif du jour.` : ''}</p></div><div class="carte-pied"><div class="actions"><a class="bouton premier" href="#jouer">Jouer</a><button type="button" class="second" data-retour>Mes missions</button></div></div></article>`);
    };
    suivante();
  }

  const clic = async ev => {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.duree !== undefined) tirer(+d.duree);
    else if ('autre' in d) { const m = tirage; tirage = null; const i = DUREES.findIndex(([, a, z]) => m.min >= a && m.min <= z); e.missions[m.id] = { e: 'x' }; tirer(i); delete e.missions[m.id]; }
    else if (d.accepter) { e.missions[d.accepter] = { e: 'encours', t: Date.now() }; tirage = null; app.sauver(); accueil(); scrollTo({ top: 0, behavior: doux.matches ? 'instant' : 'smooth' }); }
    else if (d.ecarter) { e.missions[d.ecarter] = { e: 'ecartee', t: Date.now() }; tirage = null; app.sauver(); accueil(); app.avis('Écartée.'); }
    else if (d.lacher) { delete e.missions[d.lacher]; app.sauver(); accueil(); }
    else if (d.revenu) revenir(d.revenu);
    else if ('retour' in d) accueil();
    else if (d.copier) app.avis(await copier(d.copier) ? 'Chemin copié.' : 'La copie est bloquée par le navigateur.');
  };
  const change = ev => { if (ev.target.matches('select')) choixCours = ev.target.value; };
  const touche = ev => { if (ev.defaultPrevented || ev.altKey || (ev.ctrlKey || ev.metaKey) && ev.key !== 'Enter' || !carte) return; if (carte.phase !== 'corrige') { if (carte.touche(ev)) ev.preventDefault(); return; } if (ev.key === 'Enter' && suite && !ev.repeat) { ev.preventDefault(); const f = suite; suite = null; f(); } };
  el.addEventListener('click', clic); el.addEventListener('change', change); addEventListener('keydown', touche);
  accueil(); if (param && C.notions.has(param) && e.n[param]) tirer(-1, '', param);
  return { quitter() { el.removeEventListener('click', clic); el.removeEventListener('change', change); removeEventListener('keydown', touche); }, rafraichir() { if (!carte) accueil(); } };
}
