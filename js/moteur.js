// Règles du jeu : quelle carte tirer, comment noter une réponse, quand rappeler une notion.
// Aucune dépendance à la page : tout est testé dans tests/moteur.mjs.
import { fabriquer } from './gen/index.js';

export const PALIERS = [1, 3, 7, 21, 45];          // rappels, en jours
export const VERT = 0.8, MIN_REPONSES = 4, FRONT = 3, FRONT_MAX = 8, SURPRISE = 0.08;
export const PRIORITES = { compil: 3, mpna: 3, ppcs: 3, aoc: 3, quant: 3, ism: 3, qiskit: 2, cuda: 2, par: 2, csc: 2, edp: 1, dda: 1, immc: 1 };
// Les cours en jeu : ceux de la phase 2, dans l'ordre d'affichage. Les autres fichiers de cours/ sont en réserve.
// Pour en remettre un : ajouter son nom ici, et ses exercices dans gen/index.js.
export const ORDRE = ['aoc', 'compil', 'mpna', 'ppcs', 'quant', 'ism'];

// --- jours : la journée change à 4 h du matin ------------------------------------------
export const jourDe = t => { const d = new Date(t - 4 * 36e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const midi = j => { const [a, m, d] = j.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const plusJours = (j, n) => { const d = midi(j); d.setDate(d.getDate() + n); return jourDe(d.getTime()); };
export const ecartJours = (a, b) => Math.round((midi(b) - midi(a)) / 864e5);
export const semaineDe = j => plusJours(j, -((midi(j).getDay() + 6) % 7));

export function etatNeuf() {
  return {
    v: 1, no: 0, n: {}, q: {}, err: {}, front: [], file: [], j: {}, rec: [], paris: { 1: [0, 0], 2: [0, 0], 3: [0, 0] },
    pts: 0, max: 0, combo: 0, record: 0, serie: { n: 0, dernier: null, record: 0, gels: 0 }, jokers: 1, bonus: 0,
    eclats: [], missions: {}, boss: {}, ev: { coffre: 6, mission: 12, eclair: 22, quitte: 15 }, passe: [],
    reglages: { objectif: OBJECTIF.defaut, couvrefeu: 22, son: false, theme: 'auto', priorites: { ...PRIORITES } }
  };
}

// --- contenu indexé ----------------------------------------------------------------------
export function indexer(cours, missions = []) {
  const notions = new Map(), questions = new Map(), enJeu = new Set(cours.map(c => c.id));
  missions = missions.filter(m => enJeu.has(m.cours));
  for (const c of cours) c.notions.forEach((n, i) => { n.rang = i; notions.set(n.id, n); n.questions.forEach(q => questions.set(q.id, { q, n: n.id })); });
  for (const m of missions) m.questions.forEach(q => questions.set(q.id, { q, n: m.notions[0], mission: m.id }));
  const tri = [...cours].sort((a, b) => ORDRE.indexOf(a.id) - ORDRE.indexOf(b.id));
  return { cours: tri, parCours: new Map(tri.map(c => [c.id, c])), notions, questions, missions, parMission: new Map(missions.map(m => [m.id, m])) };
}

const poids = (r, t, f) => { const p = t.map(f), s = p.reduce((a, b) => a + b, 0); let x = r() * s; for (let i = 0; i < t.length; i++) { x -= p[i]; if (x < 0) return t[i]; } return t[t.length - 1]; };
export const aujourdhui = (e, j) => (e.j[j] ??= { s: 0, n: 0, b: 0, ms: 0, p: 0, neuf: [], acq: [], r: 0, m: 0 });
export const statut = (e, id) => { const n = e.n[id]; if (!n) return 'fermee'; if (n.a) return 'acquise'; if (n.neuf) return 'neuve'; if (n.k < 2) return 'grise'; return n.c >= VERT ? 'verte' : n.c >= 0.45 ? 'ambre' : 'rouge'; };
export const dues = (e, j) => Object.keys(e.n).filter(id => e.n[id].du && e.n[id].du <= j && !e.front.includes(id));

// --- découvrir une notion ------------------------------------------------------------------
export function choisirNouvelle(e, C, r, seulement) {
  const reste = c => c.notions.filter(n => !e.n[n.id]), cours = C.cours.filter(c => (seulement ? c.id === seulement : e.reglages.priorites[c.id] > 0) && reste(c).length);
  if (!cours.length) return null;
  const enFront = id => e.front.filter(f => f.startsWith(id + '.')).length;
  // Un cours sort d'autant plus qu'il lui reste de notions : sinon les longs finiraient bien après les courts.
  const c = poids(r, cours, x => reste(x).length * (e.reglages.priorites[x.id] || 1) ** 1.5 / (1 + 3 * enFront(x.id)));
  return r.un(reste(c).slice(0, 3)).id;
}
export const resteInconnue = (e, C) => C.cours.some(c => e.reglages.priorites[c.id] > 0 && c.notions.some(n => !e.n[n.id]));   // rien à promettre quand tout est découvert
export function ouvrir(e, id, j) { e.n[id] = { c: 0, k: 0, b: 0, s: [], p: 0, du: null, v: j, d: null, a: null, neuf: true }; e.front.push(id); }
export function remplirFront(e, C, r, j, taille = FRONT) {
  const neuves = [];
  while (e.front.length < taille) { const id = choisirNouvelle(e, C, r); if (!id) break; ouvrir(e, id, j); neuves.push(id); }
  return neuves;
}

// --- choisir une question dans une notion ----------------------------------------------------
const RAPIDES = ['choix', 'vf', 'multi', 'nombre'];
export function choisirQuestion(e, n, r, { rapide = false, prediction = false } = {}) {
  const c = e.n[n.id]?.c ?? 0, dur = c >= 0.62;
  const pool = [...n.questions.map(q => ({ id: q.id, q, type: q.type })), ...n.gens.map(g => ({ id: 'gen:' + g, g, type: 'choix' }))];
  let t = pool.filter(x => prediction ? ['choix', 'vf'].includes(x.type) : rapide ? RAPIDES.includes(x.type) : c >= 0.3 || x.type !== 'recite');
  if (!t.length) t = pool;
  const frais = t.filter(x => { const h = e.q[x.id]; return !h || e.no - h[2] > (x.g ? 6 : 20); });
  if (frais.length) t = frais;
  const x = poids(r, t, x => { const h = e.q[x.id]; if (!h) return x.g ? 2.5 : 5; if (e.err[x.id]) return e.no - h[2] > 30 ? 4 : 0.5; return x.g ? 1.6 : 0.4 + Math.min(1.6, (e.no - h[2]) / 60); });
  return x.g ? fabriquer(x.g, Math.floor(r() * 2 ** 31), dur) : x.q;
}

// --- tirer la carte suivante --------------------------------------------------------------------
export function tirer(e, C, r, maintenant) {
  const j = jourDe(maintenant);
  remplirFront(e, C, r, j);
  const [d1, d2] = e.passe.slice(-2).reverse(), coursDe = id => id?.split('.')[0];
  const libre = id => id !== d1 && !(d1 && d2 && coursDe(d1) === coursDe(d2) && coursDe(id) === coursDe(d1));
  const filtre = t => { const a = t.filter(libre); if (a.length) return a; const b = t.filter(id => id !== d1); return b; };

  // 1. une question ratée il y a peu revient d'abord, mais jamais deux coup sur coup
  const i = e.no - (e.rt ?? -9) < 3 ? -1 : e.file.findIndex(f => f.a <= e.no && f.n !== d1 && C.notions.has(f.n));
  if (i >= 0) {
    e.rt = e.no; const f = e.file.splice(i, 1)[0], h = C.questions.get(f.q), n = C.notions.get(f.n);
    const q = f.q.startsWith('gen:') ? fabriquer(f.q.slice(4), Math.floor(r() * 2 ** 31), false) : h?.q;
    if (q) return { nature: 'retour', notion: n, q, retours: f.k ?? 1 };
  }
  // 2. une inconnue peut surgir à tout moment, tant qu'il n'y a pas trop de notions en cours ; surtout au début, quand il n'y a rien d'autre
  const surgir = () => {
    if (e.front.length >= FRONT_MAX) return null;
    for (let k = 0; k < 4; k++) { const id = choisirNouvelle(e, C, r); if (!id) return null; if (!libre(id)) continue; ouvrir(e, id, j); return { nature: 'front', notion: C.notions.get(id), q: choisirQuestion(e, C.notions.get(id), r, { prediction: true }), prediction: true }; }
    return null;
  };
  if (r.oui(SURPRISE)) { const s = surgir(); if (s) return s; }
  // 3. sinon, un mélange : front, rappels, vieux souvenirs
  const du = filtre(dues(e, j)), front = filtre(e.front), vieux = filtre(Object.keys(e.n).filter(id => !e.front.includes(id)));
  const x = r(); let nature = x < 0.45 ? 'front' : x < 0.8 ? 'rappel' : 'sauvage';
  if (nature === 'rappel' && !du.length) nature = r.oui(0.75) ? 'front' : 'sauvage';
  if (nature === 'sauvage' && !vieux.length) { const s = surgir(); if (s) return s; nature = 'front'; }
  if (nature === 'front' && !front.length) nature = du.length ? 'rappel' : vieux.length ? 'sauvage' : 'front';
  let id;
  if (nature === 'front') id = poids(r, front.length ? front : e.front, k => e.n[k].neuf ? 1.4 : (1.1 - e.n[k].c) ** 2);
  else if (nature === 'rappel') id = poids(r, du, k => 1 + ecartJours(e.n[k].du, j) / 3 + (Object.values(e.err).some(z => z.n === k && z.p === 3) ? 4 : 0));
  else id = poids(r, vieux, k => 1 + Math.min(20, ecartJours(e.n[k].d || e.n[k].v, j)) + (e.n[k].c < VERT ? 3 : 0));
  const n = C.notions.get(id), prediction = !!e.n[id].neuf;
  // une fois sur trois, un rappel reprend exactement une question ratée
  const ratees = Object.keys(e.err).filter(q => e.err[q].n === id && !q.startsWith('gen:') && C.questions.has(q) && e.no - (e.q[q]?.[2] ?? -99) > 9);
  const q = !prediction && ratees.length && r.oui(0.5) ? C.questions.get(r.un(ratees)).q : choisirQuestion(e, n, r, { prediction });
  return { nature, notion: n, q, prediction };
}

// --- noter -------------------------------------------------------------------------------------------
export const GAIN = { 1: [10, 0], 2: [20, -10], 3: [30, -40] };
export const multiplicateur = e => 1 + Math.min(10, e.combo) / 10;

export const NIVEAUX = [0, 250, 700, 1400, 2400, 3800, 5600, 8000, 11000, 14500, 18500, 23500, 29500, 36500, 44500, 53500, 63500, 75000, 88000];
export const niveauDe = pts => { let n = 0; while (n + 1 < NIVEAUX.length && pts >= NIVEAUX[n + 1]) n++; return n; };

export function crediter(e, j, p) { const av = niveauDe(e.max); e.pts = Math.max(0, e.pts + p); e.max = Math.max(e.max, e.pts); aujourdhui(e, j).p += p; const ap = niveauDe(e.max); return ap > av ? ap : null; }

// part : 1 si tout est juste, sinon la fraction trouvée. pari : 1, 2, 3 (0 pour une prédiction).
export function repondre(e, C, carte, { part, pari, ms, plafond = 90 }, r, maintenant) {
  const j = jourDe(maintenant), jour = aujourdhui(e, j), id = carte.notion.id, n = e.n[id] ?? (ouvrir(e, id, j), e.front.pop(), e.n[id]);
  const juste = part >= 1, presque = !juste && part >= 0.6, q = carte.q, res = { juste, presque, avant: n.c, points: 0 };
  e.no++; e.passe.push(id); if (e.passe.length > 12) e.passe.shift();
  const sec = Math.min(plafond, ms / 1000); jour.s += sec; jour.n++; jour.ms += Math.min(plafond * 1000, ms); if (juste) jour.b++;
  const h = (e.q[q.id] ??= [0, 0, 0]); h[0]++; if (juste) h[1]++; h[2] = e.no;
  e.rec.push([+juste, Math.round(sec), pari]); if (e.rec.length > 200) e.rec.shift();

  if (n.neuf) {                                   // première rencontre : on devine, sans enjeu
    delete n.neuf; n.k = 0; n.c = juste ? 0.25 : 0.1; n.d = j; jour.neuf.push(id); res.premiere = true; res.apres = n.c;
    if (!juste && !q.gen) e.file.push({ n: id, q: q.id, a: e.no + r.ent(5, 8) });
    res.points = 15; res.niveau = crediter(e, j, 15); marquerSerie(e, j, res); return res;
  }
  if (pari) { e.paris[pari][0]++; if (juste) e.paris[pari][1]++; }

  // confiance : moyenne glissante, plus sévère quand on était sûr et faux
  const cible = juste ? { 0: 0.7, 1: 0.6, 2: 0.85, 3: 1 }[pari] : presque ? 0.35 : 0, a = !juste && pari === 3 ? 0.5 : 0.35;
  n.c = Math.min(1, Math.max(0, n.c + a * (cible - n.c))); if (juste && pari < 2) n.c = Math.min(n.c, Math.max(res.avant, 0.6));
  n.k++; if (juste) n.b++; n.d = j;

  // points et combo
  let p = juste ? Math.round(GAIN[pari || 1][0] * multiplicateur(e)) : presque ? 5 : GAIN[pari || 1][1];
  if (e.bonus > 0) { if (p > 0) p *= 2; e.bonus--; res.bonus = true; }
  if (juste) { e.combo++; e.record = Math.max(e.record, e.combo); } else if (!presque && pari !== 1) { res.comboPerdu = e.combo; e.combo = 0; }
  res.points = p; res.niveau = crediter(e, j, p);

  // erreurs : reviennent dans 6 à 10 cartes, puis restent sur la liste jusqu'à 3 réussites sur 3 jours
  if (!juste) {
    const k = (carte.retours ?? 0) + 1;            // deux retours au plus : après, elle attend un autre jour
    e.file = e.file.filter(f => f.q !== q.id); if (k <= 2) e.file.push({ n: id, q: q.id, a: e.no + r.ent(6, 10), k });
    e.err[q.id] = { n: id, p: pari, j, s: [] };
  } else if (e.err[q.id] && pari >= 2) {
    const s = e.err[q.id].s; if (!s.includes(j)) s.push(j); if (s.length >= 3) { delete e.err[q.id]; res.erreurEffacee = true; }
  }

  // rappels espacés et acquisition
  const duAuj = n.du && n.du <= j;
  if (juste && pari >= 2 && !n.s.includes(j)) n.s.push(j);
  if (duAuj) {
    if (juste && pari >= 2) { n.p = Math.min(PALIERS.length - 1, n.p + 1); n.du = plusJours(j, PALIERS[n.p]); jour.r++; res.rappelFait = PALIERS[n.p]; }
    else if (!juste) { n.p = Math.max(0, n.p - 1); }
  }
  if (e.front.includes(id) && n.c >= VERT && n.k >= MIN_REPONSES) {
    e.front = e.front.filter(x => x !== id); res.verte = true; res.releve = resteInconnue(e, C); if (!n.du) { n.p = 0; n.du = plusJours(j, 1); }
  }
  if (!n.a && n.s.length >= 3 && n.c >= VERT) { n.a = j; jour.acq.push(id); res.acquise = true; }
  if (n.a && n.c < 0.35) { n.a = null; n.s = []; res.perdue = true; }
  if (!e.front.includes(id) && n.c < 0.45 && n.k >= 2 && e.front.length < FRONT_MAX) { e.front.push(id); n.du = null; res.rouverte = true; }
  res.apres = n.c; marquerSerie(e, j, res);
  return res;
}

// --- série de jours ------------------------------------------------------------------------------------
export const CARTES_JOUR = 10;
export function ouvrirJour(e, j) {
  const s = e.serie; if (!s.dernier || s.dernier >= j) return null;
  const manques = ecartJours(s.dernier, j) - 1; if (manques <= 0) return null;
  if (s.gels >= manques) { s.gels -= manques; s.dernier = plusJours(j, -1); return { gels: manques }; }
  const perdue = s.n; s.n = 0; s.dernier = null; return perdue ? { perdue } : null;
}
function marquerSerie(e, j, res) { const s = e.serie; if (s.dernier === j || aujourdhui(e, j).n < CARTES_JOUR) return; s.n++; s.dernier = j; s.record = Math.max(s.record, s.n); res.serie = s.n; }

// --- objectif du jour, en minutes ---------------------------------------------------------------------------
export const OBJECTIF = { min: 1, max: 600, defaut: 20 };
export const borner = x => Math.min(OBJECTIF.max, Math.max(OBJECTIF.min, Math.round(+x) || OBJECTIF.defaut));
// Part déjà faite : 1 quand l'objectif est atteint, davantage si l'on continue.
export const avancee = (e, j) => (e.j[j]?.s ?? 0) / 60 / e.reglages.objectif;
// Relever l'objectif au-dessus du temps déjà fait le remet en jeu pour la journée.
export function fixerObjectif(e, j, minutes) { e.reglages.objectif = borner(minutes); if (e.j[j]?.fini && avancee(e, j) < 1) delete e.j[j].fini; return e.reglages.objectif; }
// Vrai une seule fois, quand l'objectif vient d'être franchi.
export function franchir(e, j) { if (avancee(e, j) < 1 || e.j[j].fini) return false; e.j[j].fini = true; return true; }

// --- événements entre deux cartes ---------------------------------------------------------------------------
export function evenement(e, C, r, res, maintenant) {
  const j = jourDe(maintenant), jour = aujourdhui(e, j), ouvertes = Object.keys(e.n).filter(id => !e.n[id].neuf).length, sem = semaineDe(j);
  if (e.no >= e.ev.coffre && res.juste) { e.ev.coffre = e.no + r.ent(5, 14); return 'coffre'; }
  if (e.no >= e.ev.quitte && e.combo >= 4) { e.ev.quitte = e.no + r.ent(18, 34); return 'quitte'; }
  if (e.no >= e.ev.eclair && ouvertes >= 5) { e.ev.eclair = e.no + r.ent(28, 48); return 'eclair'; }
  if (e.no >= e.ev.mission) { e.ev.mission = e.no + r.ent(22, 38); if (!Object.values(e.missions).some(m => m.e === 'encours')) return 'mission'; }
  if (ouvertes >= 9 && !e.boss[sem] && r.oui(0.05)) return 'boss';
  return null;
}

// Cartes d'une manche spéciale : notions déjà ouvertes, variées, réponses rapides.
export function manche(e, C, r, taille, types) {
  const ids = r.melange(Object.keys(e.n).filter(id => !e.n[id].neuf)), sortie = [], vus = new Set();
  for (let tour = 0; tour < 4 && sortie.length < taille; tour++) for (const id of ids) {
    if (sortie.length >= taille) break;
    const n = C.notions.get(id); if (!n) continue;
    const t = n.questions.filter(q => types.includes(q.type) && !vus.has(q.id)); if (!t.length) continue;
    const q = r.un(t); vus.add(q.id); sortie.push({ nature: 'manche', notion: n, q });
  }
  return sortie;
}

export function coffre(e, C, r, eclatsRestants) {
  const lots = [['points', 30], ['double', 20], ['eclat', eclatsRestants ? 26 : 0], ['joker', 12], ['gel', e.serie.gels < 2 ? 8 : 0], ['avance', e.front.length <= FRONT && resteInconnue(e, C) ? 6 : 0]];
  const [lot] = poids(r, lots, x => x[1]);
  if (lot === 'points') return { lot, n: r.un([20, 30, 40, 50, 80, 120, 200]) };
  return { lot };
}

// --- missions ---------------------------------------------------------------------------------------------------
export function choisirMission(e, C, r, { min = 0, max = 999, cours, type } = {}) {
  const t = C.missions.filter(m => m.min >= min && m.min <= max && (!cours || m.cours === cours) && (!type || m.type === type) && !e.missions[m.id] && (cours || e.reglages.priorites[m.cours] > 0));
  if (!t.length) return null;
  return poids(r, t, m => {
    const o = m.notions.filter(n => e.n[n]), front = m.notions.some(n => e.front.includes(n));
    return (e.reglages.priorites[m.cours] || 1) * (front ? 6 : o.length ? 3 : 0.6);
  });
}
export function questionsMission(e, C, m, r) {
  const sortie = m.questions.map(q => ({ nature: 'mission', notion: C.notions.get(m.notions[0]), q })), vus = new Set(sortie.map(x => x.q.id));
  const cible = m.min >= 25 ? 6 : m.min >= 10 ? 5 : 4;
  for (let i = 0; i < 40 && sortie.length < cible; i++) { const n = C.notions.get(m.notions[i % m.notions.length]); const q = choisirQuestion(e, n, r, { rapide: true }); if (vus.has(q.id) && !(q.gen && i > 15)) continue; vus.add(q.id); sortie.push({ nature: 'mission', notion: n, q }); }
  return sortie;
}

// --- chiffres affichés -------------------------------------------------------------------------------------------------
export function mesures(e, j) {
  const m = t => t.length ? t.reduce((a, b) => a + b, 0) / t.length : null, r20 = e.rec.slice(-20), avant = e.rec.slice(0, -20);
  const jours = Object.entries(e.j).filter(([d, x]) => d < j && x.n >= CARTES_JOUR).slice(-14);
  return {
    justesse: m(r20.map(x => x[0])), justesseAvant: avant.length >= 10 ? m(avant.map(x => x[0])) : null,
    vitesse: m(r20.map(x => x[1])), vitesseAvant: avant.length >= 10 ? m(avant.map(x => x[1])) : null,
    points: e.j[j]?.p ?? 0, pointsMoy: jours.length ? m(jours.map(([, x]) => x.p)) : null,
    temps: e.j[j]?.s ?? 0
  };
}
