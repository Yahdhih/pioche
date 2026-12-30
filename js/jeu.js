// La page « Jouer » : une carte, une réponse, une surprise, la carte suivante.
import * as M from './moteur.js';
import { Carte } from './carte.js';
import { plan, animerPlan, bande } from './plan.js';
import { fil, echap } from './rendu.js';
import { fr, minutes, court, doux, souris, typo } from './commun.js';
import { afficherRetour, faitsDe, motRetour, piedSuite, montrerRetour } from './correction.js';
import { MACHINES, NATURES, TYPES_MISSION } from './textes.js';
import { son } from './son.js';
import { barreObjectif } from './objectif.js';

export function vueJeu(app, el, param) {
  const { C, r } = app;
  let e = app.e, carte = null, courante = null, res = null, suite = null, minuterie = null, vise = null, apres = [], lecture = null;
  const maintenant = () => Date.now(), jour = () => M.jourDe(maintenant());

  el.className = 'jeu';
  el.innerHTML = `<section class="bandeau" aria-label="Mesures"><dl class="mesures"></dl><div class="zone-objectif"></div><ul class="front" aria-label="Notions en cours"></ul></section><section class="scene"><div class="paquet" aria-hidden="true"><span class="dos d3"></span><span class="dos d2"></span><span class="dos d1"><b>?</b></span></div><div class="pose"></div></section><p class="astuce"></p><div class="plan-zone"></div>`;
  const mesures = el.querySelector('.mesures'), front = el.querySelector('.front'), pose = el.querySelector('.pose'), planZone = el.querySelector('.plan-zone'), astuce = el.querySelector('.astuce');
  animerPlan(planZone);
  const but = barreObjectif(app, el.querySelector('.zone-objectif'), () => { const c = pose.querySelector('.carte:not(.sort)'); (souris.matches && c?.querySelector('input:not([readonly]), textarea') || c)?.focus({ preventScroll: true }); });

  // --- bandeau de mesures, façon keybr ---------------------------------------------------------------
  function peindreBandeau() {
    const m = M.mesures(e, jour());
    const delta = (a, b, f, inverse) => a === null || b === null || Math.abs(a - b) < 0.005 ? '' : `<small class="${(a > b) !== !!inverse ? 'mieux' : 'moins'}">${a > b ? '+' : '−'}${f(Math.abs(a - b))}</small>`;
    const chiffre = (nom, val, d = '', titre = '') => `<div title="${titre}"><dt>${nom}</dt><dd>${val}${d}</dd></div>`;
    mesures.innerHTML = `${chiffre('Vitesse', m.vitesse === null ? '–' : fr(m.vitesse) + ' s', delta(m.vitesse, m.vitesseAvant, x => fr(x, 1), true), 'Secondes par carte, sur les 20 dernières')}
      ${chiffre('Justesse', m.justesse === null ? '–' : fr(100 * m.justesse) + ' %', delta(m.justesse, m.justesseAvant, x => fr(100 * x)), 'Sur les 20 dernières cartes')}
      ${chiffre('Flops du jour', fr(m.points), delta(m.points, m.pointsMoy, x => fr(x)), 'Comparé à ta moyenne des derniers jours')}
      ${chiffre('D\'affilée', e.combo ? `${e.combo} <small>×${fr(M.multiplicateur(e), 1)}</small>` : '0', '', 'Bonnes réponses d\'affilée : chaque réponse augmente le gain, jusqu\'à ×2')}
      ${chiffre('Jours de suite', e.serie.n, e.serie.gels ? `<small>${e.serie.gels} gel${e.serie.gels > 1 ? 's' : ''}</small>` : '', '10 cartes au moins pour valider un jour')}`;
    but.peindre();
    front.innerHTML = e.front.map(id => { const n = C.notions.get(id), x = e.n[id]; return x.neuf ? '<li class="tuile neuve"><span class="jauge"><i style="--h:0%"></i></span><span class="tuile-nom">?</span></li>' : `<li class="tuile ${M.statut(e, id)}" data-cours="${n.cours}"><span class="jauge"><i style="--h:${Math.round(100 * x.c)}%"></i></span><span class="tuile-nom">${echap(C.parCours.get(n.cours).court)}</span><span class="tuile-c">${fr(100 * x.c)}</span></li>`; }).join('');
    app.entete();
  }
  const peindrePlan = () => { planZone.querySelector('.plan')?.remove(); planZone.insertAdjacentHTML('afterbegin', plan(e, C, jour(), { vise })); };
  const enregistrer = () => app.sauver();

  // Lire une correction ou une annonce compte dans l'objectif, 90 secondes au plus. Le temps d'une question, lui, est compté à la réponse.
  function compterLecture() { if (lecture === null) return; M.aujourdhui(e, jour()).s += Math.min(90, (performance.now() - lecture) / 1000); lecture = null; }
  const corrigee = () => { lecture = performance.now(); montrerRetour(carte, doux.matches); };

  // --- poser quelque chose au centre --------------------------------------------------------------------------
  function montrer(noeud, type = 'question') {
    clearInterval(minuterie); suite = null; compterLecture();
    for (const vieux of [...pose.children]) { if (doux.matches || vieux.classList.contains('sort')) { vieux.remove(); continue; } vieux.classList.remove('entre'); vieux.classList.add('sort'); vieux.inert = true; setTimeout(() => vieux.remove(), 220); }
    noeud.classList.add('entre'); noeud.tabIndex = -1; pose.append(noeud); el.dataset.etat = type; son('carte'); if (!noeud.contains(document.activeElement)) noeud.focus({ preventScroll: true });
    if (innerWidth < 760 || noeud.getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: 'instant' });
    if (type === 'annonce') lecture = performance.now();
  }
  // Une carte spéciale : titre, texte, boutons. Le premier bouton répond à Entrée.
  function annonce({ genre, titre, corps = '', boutons, cours = '', fermable = true }) {
    const a = document.createElement('article'); a.className = 'carte speciale ' + genre; if (cours) a.dataset.cours = cours;
    a.innerHTML = typo(`<div class="carte-corps"><h2>${titre}</h2>${corps}</div><div class="carte-pied"><div class="actions">${boutons.map((b, i) => `<button type="button" class="${i ? 'second' : 'premier'}" data-b="${i}">${b.t}${i || !fermable ? '' : ' <kbd>⏎</kbd>'}</button>`).join('')}</div></div>`);
    let fait = false; const une = f => () => { if (fait) return; fait = true; suite = null; f(); };
    a.addEventListener('click', ev => { const b = ev.target.closest('[data-b]'); if (b) une(boutons[+b.dataset.b].f)(); });
    montrer(a, 'annonce'); carte = null; suite = fermable ? une(boutons[0].f) : null; peindreBandeau(); astuce.textContent = '';
    return a;
  }

  // --- la boucle ---------------------------------------------------------------------------------------------------
  function prochaine() {
    e = app.e; compterLecture();
    if (apres.length) return apres.shift()();
    if (M.franchir(e, jour())) return arrivee();
    // Le couvre-feu laisse toujours finir les cartes qui valident la journée.
    const h = new Date(maintenant()).getHours(), c = e.reglages.couvrefeu, assez = M.aujourdhui(e, jour()).n >= M.CARTES_JOUR;
    if (c !== null && assez && (c === 0 ? h < 4 : h >= c || h < 4) && e.veille !== jour()) return coucher();
    const t = M.tirer(e, C, r, maintenant()); poserQuestion(t); enregistrer();
  }

  function poserQuestion(t, o = {}) {
    courante = t; res = null; vise = null;
    const n = t.notion, c = C.parCours.get(n.cours);
    const nature = o.nature ?? (t.prediction ? 'première rencontre : devine' : t.nature === 'rappel' ? 'rappel' : t.nature === 'retour' ? 'déjà ratée' : NATURES[t.nature]);
    carte = new Carte(t.q, {
      cours: n.cours, entete: c.court, nature, numero: c.court.slice(0, 4) + String((e.no + 1) % 10000).padStart(4, '0'), melange: r.melange,
      pari: !t.prediction && !o.sansPari, sansRetour: o.sansRetour, surValider: v => (o.surValider ?? corriger)(v)
    });
    app.carte = carte; montrer(carte.el); peindreBandeau(); peindrePlan();
    const jokerOk = !t.prediction && !o.sansPari && t.q.type === 'choix' && t.q.options.length >= 4 && e.jokers > 0;
    if (jokerOk) { carte.el.querySelector('.carte-tete').insertAdjacentHTML('beforeend', `<button type="button" class="joker" title="Retire deux mauvaises réponses (touche J)">Joker <b>${e.jokers}</b></button>`); carte.el.querySelector('.joker').addEventListener('click', joker); }
    const cl = { choix: '1 à 4 pour choisir', multi: 'chiffres pour cocher, Entrée pour valider', vf: 'V ou F', nombre: 'Entrée pour poser', texte: 'Entrée pour poser', ordre: 'chiffres dans l\'ordre, retour pour annuler', paires: 'chiffres pour associer, retour pour annuler', bug: 'numéro de la ligne', recite: 'Ctrl + Entrée pour comparer' }[t.q.type];
    astuce.textContent = cl + (t.prediction ? '. Pas de pari : c\'est la première fois.' : o.sansPari ? '' : ', puis 1, 2 ou 3 pour parier.') + (jokerOk ? ' J : joker.' : '');
  }
  function joker() { if (!carte || carte.phase === 'corrige' || carte.retirees || !(e.jokers > 0)) return; e.jokers--; carte.retirerDeux(); carte.el.querySelector('.joker')?.remove(); enregistrer(); }

  function corriger(v) {
    const t = courante, q = t.q;
    res = M.repondre(e, C, t, { ...v, plafond: q.type === 'recite' ? 180 : q.fig || q.q.includes('```') ? 120 : 90 }, r, maintenant()); enregistrer(); son(res.juste ? 'juste' : 'faux'); vise = t.notion.id;
    afficherRetour(carte, { mot: motRetour(res, v.pari, r), points: res.points, q, notion: t.notion, nomVisible: !t.prediction, faits: faitsDe(res) });
    piedSuite(carte, 'Suite', () => suite?.()); astuce.textContent = '';
    peindreBandeau(); peindrePlan(); if (res.premiere || res.verte || res.acquise) planZone.querySelector('.vise')?.classList.add(res.premiere ? 'perfore' : 'monte');
    if (res.premiere) apres.push(() => essence(t.notion));
    if (res.niveau !== null && res.niveau !== undefined) { const k = res.niveau; apres.push(() => niveau(k)); }
    if (!t.manche) { const ev = M.evenement(e, C, r, res, maintenant()); if (ev) { apres.push(EVTS[ev]); enregistrer(); } }
    suite = prochaine; corrigee();
  }

  // --- première rencontre : la carte de la notion se retourne ----------------------------------------------------
  function essence(n) {
    annonce({ genre: 'essence', cours: n.cours, titre: fil(n.nom), corps: `<p class="surtitre">Nouvelle notion · ${echap(C.parCours.get(n.cours).nom)}</p><p class="une">${fil(n.une)}</p><p class="casse"><b>Ça casse quand</b> ${fil(n.casse)}</p><p class="source"><span></span><span>${echap(n.ref)}</span></p>${bande(e, C.parCours.get(n.cours), n.id)}`, boutons: [{ t: 'Je l\'ai lue', f: prochaine }] });
    setTimeout(() => son('perfore'), doux.matches ? 0 : 330);
  }
  function niveau(k) {
    const [nom, an, txt] = MACHINES[k], s = M.NIVEAUX[k + 1];
    annonce({ genre: 'niveau', titre: nom, corps: `<p class="surtitre">Nouvelle machine · ${an}</p><p class="une">${fil(txt)}</p>${s ? `<p class="note">La suivante est à ${fr(s)} flops. Tu verras bien laquelle.</p>` : ''}`, boutons: [{ t: 'Continuer', f: prochaine }] }); son('coffre');
  }

  // --- les surprises ---------------------------------------------------------------------------------------------------
  const eclatsRestants = () => [...app.eclats.keys()].filter(i => app.eclats[i] && !e.eclats.includes(i));
  const EVTS = {
    coffre() {
      annonce({ genre: 'dos-plein', titre: '?', corps: '<p class="note">Il y a quelque chose sous cette carte.</p>', boutons: [{ t: 'Retourner', f: () => {
        const l = M.coffre(e, C, r, eclatsRestants().length), j = jour(); let titre, txt; son('coffre');
        if (l.lot === 'points') { titre = `+${l.n} flops`; txt = l.n >= 100 ? 'Gros lot.' : 'C\'est toujours ça de pris.'; M.crediter(e, j, l.n); }
        if (l.lot === 'double') { titre = 'Gains doublés'; txt = 'Les 5 prochaines cartes comptent double. Seulement les gains : les pertes restent les mêmes.'; e.bonus = 5; }
        if (l.lot === 'joker') { titre = 'Un joker'; txt = 'Il retire deux mauvaises réponses. Garde-le pour une carte à 4 choix.'; e.jokers++; }
        if (l.lot === 'gel') { titre = 'Un gel'; txt = 'Il protège ta série si tu rates un jour. Il s\'utilise tout seul.'; e.serie.gels++; }
        if (l.lot === 'avance') { titre = 'Une inconnue de plus'; txt = 'Une notion de plus vient de rejoindre le paquet, en avance.'; const id = M.choisirNouvelle(e, C, r); if (id) M.ouvrir(e, id, j); }
        if (l.lot === 'eclat') { const i = r.un(eclatsRestants()); e.eclats.push(i); titre = 'Un éclat'; txt = app.eclats[i].t; }
        enregistrer(); annonce({ genre: 'lot ' + l.lot, titre, corps: `<p class="une">${fil(txt)}</p>${l.lot === 'eclat' ? `<p class="note">Éclat ${app.eclatsVus().length} sur ${app.nEclats()}, rangé dans ta collection.</p>` : ''}`, boutons: [{ t: 'Continuer', f: prochaine }] });
      } }] });
    },
    quitte() {
      const t = M.manche(e, C, r, 1, ['choix'])[0]; if (!t) return prochaine(); const mise = 60;
      annonce({ genre: 'quitte', titre: 'Quitte ou double', corps: `<p class="une">Une question tirée au hasard dans tout ce que tu as déjà vu. Juste : +${mise}. Faux : −${mise / 2}.</p><p class="note">Tes ${e.combo} bonnes réponses d\'affilée ne risquent rien ici.</p>`, boutons: [{ t: 'Je prends', f: () => {
        poserQuestion(t, { nature: 'quitte ou double', sansPari: true, surValider: v => { const juste = v.part >= 1; M.crediter(e, jour(), juste ? mise : -mise / 2); M.aujourdhui(e, jour()).s += Math.min(90, v.ms / 1000); enregistrer(); son(juste ? 'coffre' : 'faux'); vise = t.notion.id;
          afficherRetour(carte, { mot: juste ? 'Double.' : 'Quitte.', points: juste ? mise : -mise / 2, q: t.q, notion: t.notion });
          finManche(); } });
      } }, { t: 'Je passe', f: prochaine }] });
    },
    eclair() {
      const l = M.manche(e, C, r, 24, ['choix', 'vf']).filter(t => t.q.type === 'vf' || (!t.q.q.includes('```') && t.q.q.length < 170)); if (l.length < 8) return prochaine();
      annonce({ genre: 'eclair', titre: 'Éclair', corps: '<p class="une">45 secondes. On te propose une réponse : vraie ou fausse ?</p><p class="note">V ou F au clavier. 5 flops par bonne réponse, rien à perdre.</p>', boutons: [{ t: 'Partez', f: () => jouerEclair(l) }, { t: 'Plus tard', f: prochaine }] });
    },
    mission() {
      const m = M.choisirMission(e, C, r, { max: 40 }); if (!m) return prochaine();
      annonce({ genre: 'enveloppe', titre: `${m.min} min`, corps: `<p class="surtitre">Mission scellée · ${TYPES_MISSION[m.type]}</p><p class="une">Quelque chose à ${m.type === 'video' ? 'regarder' : m.type === 'labo' ? 'manipuler' : 'lire'}, puis tu reviens et on te pose des questions dessus.</p>`, boutons: [{ t: 'Ouvrir', f: () => { e.missions[m.id] = { e: 'encours', t: maintenant() }; enregistrer(); location.hash = '#missions'; } }, { t: 'Pas maintenant', f: prochaine }] });
    },
    boss() {
      const l = M.manche(e, C, r, 8, ['choix', 'multi', 'vf']); if (l.length < 8) return prochaine();
      annonce({ genre: 'boss', titre: 'Examen surprise', corps: '<p class="une">8 questions sur tout ce que tu as vu. Le corrigé n\'arrive qu\'à la fin.</p><p class="note">Il passe une fois par semaine. 6 sur 8 : 300 flops et un gel.</p>', boutons: [{ t: 'J\'y vais', f: () => jouerBoss(l) }, { t: 'Un autre jour', f: prochaine }] });
    }
  };
  const finManche = () => { piedSuite(carte, 'Suite', () => suite?.()); suite = prochaine; peindreBandeau(); peindrePlan(); astuce.textContent = ''; corrigee(); };

  function jouerEclair(l) {
    let i = 0, bons = 0, vus = 0; const fin = performance.now() + 45000, rates = [];
    const suivante = () => {
      if (i >= l.length || performance.now() >= fin) return bilan();
      const t = l[i++], q = t.q; let vf = q, propose = null;
      if (q.type === 'choix') { const vrai = r.oui(), o = r.un(q.options.filter(o => o.ok === vrai)); propose = o.t; vf = { ...q, type: 'vf', vrai, q: q.q + '\n\n**' + '→** ' + o.t }; }
      courante = t; carte = new Carte(vf, { cours: t.notion.cours, entete: C.parCours.get(t.notion.cours).court, nature: 'éclair', numero: 'ECLAIR', melange: r.melange, pari: false, surValider: v => { vus++; if (v.part >= 1) bons++; else rates.push([t, propose]); son(v.part >= 1 ? 'juste' : 'faux'); setTimeout(suivante, v.part >= 1 ? 260 : 900); } });
      app.carte = carte; montrer(carte.el, 'eclair'); carte.el.insertAdjacentHTML('afterbegin', '<div class="chrono"><i></i></div>');
      const barre = carte.el.querySelector('.chrono i'), battre = () => { const x = Math.max(0, fin - performance.now()); barre.style.width = x / 450 + '%'; if (x <= 0) { clearInterval(minuterie); if (carte?.phase !== 'corrige') bilan(); } }; battre(); minuterie = setInterval(battre, 100); astuce.textContent = 'V ou F.';
    };
    let fini = false;
    const bilan = () => {
      if (fini) return; fini = true; clearInterval(minuterie); const p = bons * 5; M.crediter(e, jour(), p); M.aujourdhui(e, jour()).s += 45; enregistrer();
      annonce({ genre: 'eclair', titre: `${bons} sur ${vus}`, corps: `<p class="surtitre">Éclair terminé · +${p} flops</p>${rates.length ? `<ul class="rates">${rates.slice(0, 5).map(([t]) => `<li>${fil(court(t.q.q))}<br><b>${t.q.type === 'vf' ? (t.q.vrai ? 'Vrai.' : 'Faux.') : fil(t.q.options.find(o => o.ok).t)}</b></li>`).join('')}</ul>` : '<p class="une">Sans faute.</p>'}`, boutons: [{ t: 'Continuer', f: prochaine }] });
    };
    suivante();
  }
  function jouerBoss(l) {
    let i = 0; const notes = []; e.boss[M.semaineDe(jour())] = -1; enregistrer();
    const suivante = () => {
      if (i >= l.length) return bilan();
      const t = l[i++]; poserQuestion(t, { nature: `examen, ${i} sur ${l.length}`, sansPari: true, sansRetour: true, surValider: v => { notes.push([t, v.part >= 1]); M.aujourdhui(e, jour()).s += Math.min(90, v.ms / 1000); setTimeout(suivante, 200); } });
    };
    const bilan = () => {
      const b = notes.filter(x => x[1]).length, gagne = b >= 6; e.boss[M.semaineDe(jour())] = b;
      for (const [t, ok] of notes) if (!ok) { e.err[t.q.id] ??= { n: t.notion.id, p: 0, j: jour(), s: [] }; e.file.push({ n: t.notion.id, q: t.q.id, a: e.no + r.ent(3, 20) }); }
      M.crediter(e, jour(), gagne ? 300 : b * 15); if (gagne) e.serie.gels = Math.min(3, e.serie.gels + 1); enregistrer(); son(gagne ? 'coffre' : 'faux');
      annonce({ genre: 'boss', titre: `${b} sur ${l.length}`, corps: `<p class="surtitre">${gagne ? 'Réussi : +300 flops et un gel' : `Pas encore : +${b * 15} flops, il revient la semaine prochaine`}</p><ul class="rates">${notes.map(([t, ok]) => `<li class="${ok ? 'ok' : 'ko'}">${fil(court(t.q.q))}<br><b>${t.q.type === 'vf' ? (t.q.vrai ? 'Vrai.' : 'Faux.') : t.q.options.filter(o => o.ok).map(o => fil(o.t)).join(' ; ')}</b></li>`).join('')}</ul>`, boutons: [{ t: 'Continuer', f: prochaine }] });
    };
    suivante();
  }

  // --- l'objectif est franchi : on peut se reposer -----------------------------------------------------------------------
  function arrivee() {
    const x = M.aujourdhui(e, jour()), o = e.reglages.objectif; enregistrer(); son('coffre');
    annonce({ genre: 'fin-jour', titre: 'Objectif atteint', corps: `<p class="une">${o > 1 ? `Tes ${o} minutes sont faites` : 'Ta minute est faite'}. Tu peux te reposer.</p><ul class="bilan"><li><b>${x.n}</b> carte${x.n > 1 ? 's' : ''}${x.n ? `, ${fr(100 * x.b / x.n)} % justes` : ''}</li><li><b>${x.neuf.length}</b> notion${x.neuf.length > 1 ? 's' : ''} découverte${x.neuf.length > 1 ? 's' : ''}</li></ul><p class="note">La prochaine carte est déjà posée, face cachée. Elle peut attendre demain.</p>`, boutons: [{ t: 'Me reposer', f: fermer }, { t: 'Encore un peu', f: prochaine }] });
  }

  // --- s'arrêter -------------------------------------------------------------------------------------------------------------
  function fermer() {
    const d = M.dues(e, M.plusJours(jour(), 1)).length, x = M.resteInconnue(e, C) || Object.values(e.n).some(n => n.neuf);
    annonce({ genre: 'dos-plein ferme', titre: '?', corps: `<p class="note">À demain.${d ? ` ${d} rappel${d > 1 ? 's' : ''} t'attendr${d > 1 ? 'ont' : 'a'}${x ? ', et au moins une inconnue' : ''}.` : x ? ' Au moins une inconnue t\'attend.' : ''}</p>`, boutons: [{ t: 'Rouvrir le paquet', f: () => { e.veille = jour(); prochaine(); } }], fermable: false });
    lecture = null; enregistrer();   // le repos ne compte pas
  }
  function coucher() {
    annonce({ genre: 'nuit', titre: 'Il est tard', corps: '<p class="une">Ce que tu as appris aujourd\'hui se range pendant que tu dors. La prochaine carte sera encore là demain.</p><p class="note">Tu peux changer l\'heure dans les réglages.</p>', boutons: [{ t: 'Bonne nuit', f: () => { fermer(); } }, { t: 'Encore quelques cartes', f: () => { e.veille = jour(); prochaine(); } }] });
  }

  // --- clavier -----------------------------------------------------------------------------------------------------------------
  function touche(ev) {
    if (ev.defaultPrevented || ev.altKey || (ev.ctrlKey || ev.metaKey) && ev.key !== 'Enter') return;
    if (carte && carte.phase !== 'corrige') { if (/^j$/i.test(ev.key) && !(ev.target instanceof HTMLInputElement) && !(ev.target instanceof HTMLTextAreaElement)) { ev.preventDefault(); return joker(); } if (carte.touche(ev)) ev.preventDefault(); return; }
    if ((ev.key === 'Enter' || ev.key === ' ') && suite && !ev.repeat) { if (ev.target instanceof HTMLElement && ev.target.closest('a, button:not(.suite):not(.premier)')) return; ev.preventDefault(); const f = suite; suite = null; f(); }
  }
  addEventListener('keydown', touche);
  // Page cachée : le temps s'arrête, et ce qui était lu jusque-là est gardé.
  let cache = 0; const visible = () => {
    if (document.hidden) { cache = performance.now(); if (lecture !== null) { compterLecture(); lecture = cache; enregistrer(); } return; }
    if (!cache) return; const absence = performance.now() - cache; cache = 0;
    if (lecture !== null) lecture += absence; else if (carte && carte.phase !== 'corrige') carte.pause += absence;
  };
  document.addEventListener('visibilitychange', visible);

  // --- ouverture -----------------------------------------------------------------------------------------------------------------
  const etatSerie = M.ouvrirJour(e, jour());
  if (etatSerie?.gels) app.avis(`Un gel a protégé ta série : ${e.serie.n} jours.`);
  if (param && C.notions.has(param)) { const n = C.notions.get(param); if (!e.n[param]) { M.ouvrir(e, param, jour()); } poserQuestion({ nature: 'front', notion: n, q: M.choisirQuestion(e, n, r, { prediction: !!e.n[param].neuf }), prediction: !!e.n[param].neuf }); }
  else prochaine();

  return { quitter() { but.quitter(); if (lecture !== null) { compterLecture(); enregistrer(); } removeEventListener('keydown', touche); document.removeEventListener('visibilitychange', visible); clearInterval(minuterie); }, rafraichir() { e = app.e; peindreBandeau(); peindrePlan(); } };
}
