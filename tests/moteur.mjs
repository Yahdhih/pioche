// Joue 60 jours avec un élève simulé et vérifie les règles du jeu.   node tests/moteur.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { lireCours, lireMissions } from '../js/parse.js';
import { alea } from '../js/gen/outils.js';
import * as M from '../js/moteur.js';
import { lireReponse, bonNombre, bonTexte } from '../js/saisie.js';
import { nettoyer, completer } from '../js/etat.js';

const D = new URL('../cours/', import.meta.url);
const lire = f => readFileSync(new URL(f + '.txt', D), 'utf8'), contenu = ids => M.indexer(ids.map(id => lireCours(lire(id))), lireMissions(lire('missions')));
const C = contenu(M.ORDRE);
assert.deepEqual(C.cours.map(c => c.id), M.ORDRE); assert.ok(C.missions.length > 0 && C.missions.every(m => M.ORDRE.includes(m.cours)));

// jours et semaines
assert.equal(M.jourDe(new Date(2026, 11, 30, 3, 59).getTime()), '2026-12-29');
assert.equal(M.jourDe(new Date(2026, 11, 30, 4, 1).getTime()), '2026-12-30');
assert.equal(M.plusJours('2026-12-30', 3), '2027-01-02');
assert.equal(M.ecartJours('2027-03-27', '2027-03-30'), 3);   // passage à l'heure d'été
assert.equal(M.semaineDe('2027-01-03'), '2026-12-28');

function jouer(graine, jours, parJour, talent) {
  const r = alea(graine), e = M.etatNeuf(), sait = {}, natures = {}, bilan = { neuves: 0, acquises: 0, evts: {}, meme: 0, memeCours: 0, cartes: 0, repetees: 0 }, t0 = new Date(2027, 0, 4, 18, 0).getTime();
  let dern = [], qs = [];
  for (let d = 0; d < jours; d++) {
    if (d % 11 === 10) continue;                       // un jour sans jouer de temps en temps
    let t = t0 + d * 864e5; const j = M.jourDe(t); M.ouvrirJour(e, j);
    for (let k = 0; k < parJour; k++) {
      const c = M.tirer(e, C, r, t), id = c.notion.id; assert.ok(c.q && c.q.q, 'carte vide');
      natures[c.nature] = (natures[c.nature] || 0) + 1; bilan.cartes++;
      if (dern.at(-1) === id) bilan.meme++; if (dern.length > 1 && dern.slice(-2).concat(id).every(x => x.split('.')[0] === id.split('.')[0])) bilan.memeCours++;
      if (!c.q.gen && qs.slice(-5).includes(c.q.id)) bilan.repetees++; qs.push(c.q.id); dern.push(id);
      const m = (sait[id] ??= { f: 0.35 + 0.25 * talent, d }); m.f = Math.max(0.3, m.f * 0.97 ** (d - m.d)); m.d = d;
      const juste = r() < m.f, pari = c.prediction ? 0 : m.f > 0.8 ? 3 : m.f > 0.5 ? 2 : 1; m.f = Math.min(0.97, m.f + 0.09 * talent + (juste ? 0.05 : 0.02));
      const res = M.repondre(e, C, c, { part: +juste, pari, ms: 6000 + r() * 14000 }, r, t); t += 15000;
      if (res.premiere) bilan.neuves++; if (res.acquise) bilan.acquises++;
      assert.ok(e.front.length <= M.FRONT_MAX, 'front trop large ' + e.front.length); assert.equal(new Set(e.front).size, e.front.length);
      assert.ok(e.n[id].c >= 0 && e.n[id].c <= 1); assert.ok(e.pts >= 0);
      const ev = M.evenement(e, C, r, res, t); if (ev) bilan.evts[ev] = (bilan.evts[ev] || 0) + 1; if (ev === 'boss') e.boss[M.semaineDe(j)] = 1; if (ev === 'coffre') M.coffre(e, C, r, 9);
    }
  }
  const S = Object.keys(e.n).reduce((a, id) => { const s = M.statut(e, id); a[s] = (a[s] || 0) + 1; return a; }, {});
  return { e, bilan, natures, S };
}
for (const [nom, talent, jours, cartes] of [['élève moyen', 0.6, 60, 70], ['élève rapide', 1.2, 60, 70], ['petites séances', 0.8, 60, 15]]) {
  const { e, bilan: b, natures, S } = jouer(7, jours, cartes, talent);
  console.log(`${nom} : ${b.neuves} notions découvertes, ${b.acquises} acquises, ${e.pts} flops (niveau ${M.niveauDe(e.max) + 1}/${M.NIVEAUX.length}), série record ${e.serie.record}`);
  console.log('   cartes', JSON.stringify(natures), '| événements', JSON.stringify(b.evts), '| statuts', JSON.stringify(S), '| taille', Math.round(JSON.stringify(e).length / 1024) + ' Ko');
  assert.ok(b.meme <= b.cartes * 0.002, 'même notion deux fois de suite : ' + b.meme);
  assert.ok(b.memeCours <= b.cartes * 0.02, 'trois fois le même cours : ' + b.memeCours);
  assert.ok(b.repetees <= b.cartes * 0.01, 'question répétée trop vite : ' + b.repetees);
}
// objectif du jour : franchi une seule fois, remis en jeu quand on le relève, jamais hors bornes
{
  const e = M.etatNeuf(), j = '2027-01-04', temps = min => { M.aujourdhui(e, j).s = 60 * min; }; assert.equal(M.avancee(e, j), 0); assert.equal(M.franchir(e, j), false); assert.deepEqual(e.j, {});
  M.fixerObjectif(e, j, 30); temps(22.5); assert.equal(M.avancee(e, j), 0.75); assert.equal(M.franchir(e, j), false);
  temps(30); assert.equal(M.franchir(e, j), true); assert.equal(M.franchir(e, j), false); M.fixerObjectif(e, j, 10); assert.equal(M.franchir(e, j), false);   // le baisser ne le refête pas
  M.fixerObjectif(e, j, 45); assert.equal(M.franchir(e, j), false); temps(46); assert.equal(M.franchir(e, j), true); assert.equal(M.franchir(e, '2027-01-05'), false);
  for (const [x, y] of [[7, 7], ['35', 35], [12.6, 13], [0, 20], [-5, 1], [9999, 600], ['abc', 20], [undefined, 20]]) assert.equal(M.fixerObjectif(e, j, x), y);
  assert.equal(completer({ reglages: { objectif: 'demain' } }).reglages.objectif, 20); assert.equal(completer({ reglages: { objectif: 25 } }).reglages.objectif, 25); assert.equal(completer({}).reglages.objectif, 20);
}
// une erreur revient, puis s'efface après 3 réussites sur 3 jours
{
  const r = alea(3), e = M.etatNeuf(); let t = new Date(2027, 0, 4, 18).getTime(); const j = M.jourDe(t), n = C.notions.get('compil.slr'), q = n.questions.find(q => q.type === 'choix');
  M.ouvrir(e, n.id, j); delete e.n[n.id].neuf; const carte = { notion: n, q };
  M.repondre(e, C, carte, { part: 0, pari: 3, ms: 5000 }, r, t); assert.equal(e.err[q.id].p, 3); assert.equal(e.file.length, 1);
  for (let d = 0; d < 3; d++) { t += 864e5; M.repondre(e, C, carte, { part: 1, pari: 3, ms: 5000 }, r, t); } assert.equal(e.err[q.id], undefined);
}
// un pari honnête rapporte le plus : seuils à 1/2 et 3/4
{
  const G = M.GAIN, esp = (b, p) => p * G[b][0] + (1 - p) * G[b][1], meilleur = p => [1, 2, 3].reduce((a, b) => esp(b, p) > esp(a, p) ? b : a);
  assert.deepEqual([0.3, 0.45, 0.55, 0.7, 0.8, 0.95].map(meilleur), [1, 1, 2, 2, 3, 3]);
}
// gel de série
{ const e = M.etatNeuf(); e.serie = { n: 5, dernier: '2027-01-04', record: 5, gels: 1 }; assert.deepEqual(M.ouvrirJour(e, '2027-01-06'), { gels: 1 }); assert.equal(e.serie.n, 5); assert.deepEqual(M.ouvrirJour(e, '2027-01-08'), { perdue: 5 }); assert.equal(e.serie.n, 0); }
// mettre des cours en réserve ne perd rien : tout revient avec eux, et rien d'eux ne traîne entre-temps
{
  const tout = contenu(['aoc', 'cuda', 'par']), moins = contenu(['aoc']), n = (c, plus) => ({ c, k: 5, b: 3, s: ['2027-01-04'], p: 0, du: null, v: '2027-01-04', d: '2027-01-04', a: null, ...plus });
  const [a, b, x, y, z] = ['aoc', 'aoc', 'cuda', 'cuda', 'par'].map((id, i) => tout.parCours.get(id).notions[i % 2 + (id === 'cuda' ? 1 : 0)]), faute = q => ({ n: q, p: 3, j: '2027-01-04', s: [] });
  const [ma, mx] = ['aoc', 'cuda'].map(id => tout.missions.find(m => m.cours === id).id), qa = a.questions[0].id, qx = x.questions[0].id;
  const e = M.etatNeuf(); Object.assign(e, { n: { [a.id]: n(0.5), [b.id]: n(0.9, { du: '2027-01-06' }), [x.id]: n(0.4), [y.id]: n(0.9, { du: '2027-01-07' }), [z.id]: n(1, { a: '2027-01-05' }) }, front: [a.id, x.id], file: [{ n: x.id, q: qx, a: 9 }, { n: a.id, q: qa, a: 9 }], err: { [qa]: faute(a.id), [qx]: faute(x.id), 'gen:simt': faute(x.id), disparue: faute(a.id) }, missions: { [ma]: { e: 'faite' }, [mx]: { e: 'encours', t: 1 } }, pts: 500 });
  const copie = x => JSON.parse(JSON.stringify(x)), avant = copie(e);
  const petit = copie(nettoyer(e, moins));
  assert.deepEqual(Object.keys(petit.n).sort(), [a.id, b.id].sort()); assert.deepEqual(petit.front, [a.id]); assert.deepEqual(Object.keys(petit.err), [qa]); assert.deepEqual(Object.keys(petit.missions), [ma]); assert.deepEqual(petit.file, [avant.file[1]]); assert.equal(petit.pts, 500);
  assert.deepEqual(copie(nettoyer(copie(petit), moins)), petit);   // le refaire à chaque ouverture ne change rien
  const r = alea(11); for (let k = 0, t = new Date(2027, 0, 8, 18).getTime(); k < 200; k++, t += 15000) { const c = M.tirer(petit, moins, r, t); assert.ok(moins.notions.has(c.notion.id)); M.repondre(petit, moins, c, { part: +(r() < 0.8), pari: 2, ms: 8000 }, r, t); }
  const retour = nettoyer(copie(petit), tout);
  for (const id of [x.id, y.id, z.id]) assert.deepEqual(retour.n[id], avant.n[id]);
  assert.ok(retour.front.includes(x.id)); assert.ok(!retour.front.includes(y.id) && !retour.front.includes(z.id));   // l'une était en cours, les autres attendaient leur rappel ou étaient acquises
  assert.deepEqual(retour.err[qx], avant.err[qx]); assert.deepEqual(retour.err['gen:simt'], avant.err['gen:simt']); assert.deepEqual(retour.missions[mx], avant.missions[mx]); assert.deepEqual(retour.reserve, { n: {}, err: {}, missions: {} });
}
// le quantique suit maintenant le cours : l'avancement fait sur l'ancien contenu (Qiskit) part en réserve, sans se coller à une notion nouvelle
{
  const anciens = 'patron registres portes mesurer composer parametres taille dynamique endian etat operateur visu transpiler modes sampler estimator resultats qasm grover'.split(' ').map(x => 'quant.' + x);
  for (const id of anciens) assert.ok(!C.notions.has(id), id + ' : nom déjà pris par l\'ancien contenu');
  const n = c => ({ c, k: 5, b: 3, s: ['2026-12-20'], p: 0, du: null, v: '2026-12-20', d: '2026-12-20', a: null }), aoc = C.parCours.get('aoc').notions[0].id, e = M.etatNeuf();
  Object.assign(e, { n: { ...Object.fromEntries(anciens.map(id => [id, n(0.7)])), [aoc]: n(0.6) }, front: [anciens[0], aoc, anciens[1]], file: [{ n: anciens[0], q: 'x', a: 9 }], err: { 'gen:quPatron': { n: anciens[0], p: 3, j: '2026-12-20', s: [] } }, missions: { 'q-certif': { e: 'faite' }, 'q-3b1b': { e: 'faite' } }, pts: 900 });
  const s = nettoyer(e, C); assert.deepEqual(Object.keys(s.n), [aoc]); assert.deepEqual(s.front, [aoc]); assert.deepEqual(s.file, []); assert.deepEqual(s.err, {}); assert.deepEqual(Object.keys(s.missions), ['q-3b1b']); assert.equal(s.pts, 900);
  assert.deepEqual(Object.keys(s.reserve.n).sort(), [...anciens].sort()); assert.deepEqual(Object.keys(s.reserve.missions), ['q-certif']);
  const r = alea(12); for (let k = 0, t = new Date(2027, 0, 8, 18).getTime(); k < 300; k++, t += 15000) { const c = M.tirer(s, C, r, t); assert.ok(C.notions.has(c.notion.id)); M.repondre(s, C, c, { part: +(r() < 0.8), pari: 2, ms: 8000 }, r, t); }
}
// tout découvert : le jeu continue sans promettre une inconnue
{
  const petit = contenu(['aoc']), r = alea(21), e = M.etatNeuf(); let t = new Date(2027, 0, 4, 18).getTime(), promis = 0, sues = 0; assert.ok(M.resteInconnue(e, petit));
  for (let k = 0; k < 900; k++) { if (k % 60 === 59) t += 864e5; const c = M.tirer(e, petit, r, t); const res = M.repondre(e, petit, c, { part: +(r() < 0.9), pari: c.prediction ? 0 : 2, ms: 8000 }, r, t); t += 15000; if (res.verte) { sues++; if (res.releve) promis++; } }
  assert.ok(!M.resteInconnue(e, petit)); assert.equal(Object.keys(e.n).length, petit.notions.size); assert.ok(sues > promis);
  e.front = []; for (let k = 0; k < 400; k++) assert.notEqual(M.coffre(e, petit, r, 3).lot, 'avance');
}
// missions : toutes atteignables, avec au moins 3 questions
{ const r = alea(5), e = M.etatNeuf(); let min = 99; for (const m of C.missions) min = Math.min(min, M.questionsMission(e, C, m, r).length); console.log('missions : au moins', min, 'questions au retour'); assert.ok(min >= 3); for (const [a, b] of [[0, 6], [7, 16], [17, 40]]) assert.ok(M.choisirMission(e, C, r, { min: a, max: b })); }
// lecture des réponses tapées : toutes les écritures naturelles, et rien d'autre
{
  const lit = [['0,5', 0.5], ['.5', 0.5], ['1/2', 0.5], ['50 %', 0.5], ['50 %', 50, '%'], ['50', 50, '%'], ['5 %', 50, '‰'], ['−56', -56], ['-1/4', -0.25], ['1 750 000', 1750000], ['1,5e6', 1.5e6], ['2^10', 1024], ['10⁻³', 0.001], ['1,6·10^5', 160000], ['3 x 10⁸', 3e8], ['5.', 5], ['0x10', 16], ['96 ko', 96, 'ko'], ['500 cycles', 500, 'cycles'], ['50 gflop/s', 50, 'GFlop/s'], ['0,4 e', 0.4, 'e'], ['30s', 30, 's']];
  for (const [t, v, u] of lit) assert.ok(Math.abs(lireReponse(t, u) - v) <= Math.abs(v) * 1e-12, `${t} (${u || 'sans unité'}) lu ${lireReponse(t, u)}`);
  for (const [t, u] of [['', ''], ['abc', ''], ['12 pommes', ''], ['96 Mo', 'ko'], ['30 µs', 's'], ['1/0', ''], ['1.750.000', ''], ['3+4', ''], ['--5', ''], ['%', '%']]) assert.ok(Number.isNaN(lireReponse(t, u)), `${t} aurait dû être refusé, lu ${lireReponse(t, u)}`);
  assert.ok(bonNombre(8.8, { rep: 9, tol: 0.03 })); assert.ok(!bonNombre(8.6, { rep: 9, tol: 0.03 })); assert.ok(bonTexte(' RESULT[0].data ', { acceptes: ['result[0].data'] }));
}
console.log('moteur : tout est bon');
