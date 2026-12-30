// Vérifie tous les fichiers de cours : structure, réponses, formules.   node tests/contenu.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { lireCours, lireMissions } from '../js/parse.js';
const katex = createRequire(import.meta.url)('../lib/katex/katex.min.js');

const dossier = new URL('../cours/', import.meta.url);
const pb = [], ids = new Map(), cours = [];
let nq = 0, nc = 0, gain = 0; const types = {};
const longueur = t => t.replace(/\\[a-zA-Z]+/g, 'x').replace(/[`$*{}^_\\]/g, '').length;
const formules = (t, ou) => {
  let s = String(t).replace(/^```[\s\S]*?^```$/gm, '').replace(/`[^`]*`/g, '');
  if ((s.match(/`/g) || []).length) pb.push(`${ou} : accent grave isolé : ${s.slice(0, 80)}`);
  s = s.replace(/\$\$([^$]+)\$\$/g, (_, f) => { verif(f, ou); return ''; }).replace(/\$([^$\n]+)\$/g, (_, f) => { verif(f, ou); return ''; });
  if (s.includes('$')) pb.push(`${ou} : dollar isolé : ${s.slice(0, 100)}`);
};
const verif = (f, ou) => { try { katex.renderToString(f, { throwOnError: true, strict: 'error' }); } catch (e) { pb.push(`${ou} : formule « ${f} » : ${e.message.slice(0, 100)}`); } };
export function verifier(q, ou) {
  nq++; types[q.type] = (types[q.type] || 0) + 1;
  if (!q.q) pb.push(`${ou} : question vide`);
  if (q.type !== 'recite' && !q.e) pb.push(`${ou} : sans explication : ${q.q.slice(0, 60)}`);
  if (ids.has(q.id)) pb.push(`${ou} : doublon : ${q.q.slice(0, 60)}`); ids.set(q.id, ou);
  for (const t of [q.q, q.e, ...(q.options || []).map(o => o.t), ...(q.etapes || []), ...(q.paires || []).flat(), ...(q.points || [])]) formules(t, ou);
  if (q.type === 'choix' || q.type === 'multi') {
    if (q.options.length < 2) pb.push(`${ou} : moins de 2 options : ${q.q.slice(0, 80)}`);
    if (!q.options.some(o => o.ok)) pb.push(`${ou} : aucune bonne réponse : ${q.q.slice(0, 80)}`);
    if (q.type === 'choix' && !q.options.some(o => !o.ok)) pb.push(`${ou} : aucune mauvaise réponse : ${q.q.slice(0, 80)}`);
    if (new Set(q.options.map(o => o.t)).size !== q.options.length) pb.push(`${ou} : options identiques : ${q.q.slice(0, 80)}`);
    if (q.options.length > 6) pb.push(`${ou} : ${q.options.length} options : ${q.q.slice(0, 60)}`);
    // les réponses sont mélangées à l'écran : une explication ne peut pas les désigner par leur place
    if (/(^|[.:] )(La|Le|Les deux) (premi[eè]re?s?|deuxième|troisième|quatrième|derni[eè]re?s?|autres?)( (option|réponse|version|ligne)s?)?[ ,]+(est|sont|ne|n'|a|lit|met|donne|marche)(?![a-zà-ÿ])/.test(q.e || '')) pb.push(`${ou} : réponse désignée par sa place : ${q.e.slice(0, 90)}`);
    if (/(^|[.:;(] ?)([Cc]as|[Cc]hoix|[Rr]éponses?|[Oo]ptions?|[Pp]ropositions?) ([1-6]|[A-D])\b(?!-)/.test(q.e || '')) pb.push(`${ou} : réponse désignée par un numéro : ${q.e.slice(0, 90)}`);
    if (q.type === 'choix' && q.options.length > 2) { const l = q.options.map(o => longueur(o.t)), max = Math.max(...l), ex = q.options.filter((o, i) => l[i] === max); nc++; if (ex.some(o => o.ok)) gain += 1 / ex.length; }
  }
  if (q.type === 'nombre' && !Number.isFinite(q.rep)) pb.push(`${ou} : nombre illisible : ${q.q.slice(0, 60)}`);
  if (q.type === 'ordre' && q.etapes.length < 3) pb.push(`${ou} : ordre trop court`);
  if (q.type === 'paires' && (q.paires.length < 2 || new Set(q.paires.map(p => p[1])).size !== q.paires.length)) pb.push(`${ou} : paires ambiguës : ${q.q}`);
  if (q.type === 'bug' && q.fautes.length !== 1) pb.push(`${ou} : ${q.fautes.length} fautes : ${q.q}`);
}
for (const f of readdirSync(dossier).filter(f => f.endsWith('.txt') && f !== 'missions.txt' && f !== 'eclats.txt').sort()) {
  const c = lireCours(readFileSync(new URL(f, dossier), 'utf8')); cours.push(c);
  c.erreurs.forEach(e => pb.push(`${f} : ligne inconnue : ${e}`));
  for (const n of c.notions) {
    for (const k of ['une', 'casse', 'ref']) if (!n[k]) pb.push(`${n.id} : « ${k} » manque`); else formules(n[k], n.id);
    if (n.questions.length < 4) pb.push(`${n.id} : seulement ${n.questions.length} questions`);
    n.questions.forEach(q => verifier(q, n.id));
  }
  console.log(`${c.court.padEnd(6)} ${String(c.notions.length).padStart(3)} notions ${String(c.notions.reduce((s, n) => s + n.questions.length, 0)).padStart(4)} questions ${String(c.notions.reduce((s, n) => s + n.gens.length, 0)).padStart(3)} générateurs`);
}
const connues = new Set(cours.flatMap(c => c.notions.map(n => n.id)));
const missions = lireMissions(readFileSync(new URL('missions.txt', dossier), 'utf8'));
for (const m of missions) {
  m.notions.forEach(n => connues.has(n) || pb.push(`mission ${m.id} : notion inconnue ${n}`));
  if (!m.cherche.length) pb.push(`mission ${m.id} : rien à chercher`);
  m.cherche.forEach(t => formules(t, 'mission ' + m.id)); m.questions.forEach(q => verifier(q, 'mission ' + m.id));
}
console.log(`${connues.size} notions, ${missions.length} missions, ${nq} questions`, types);
const part = Math.round(100 * gain / nc); console.log(`choisir toujours la réponse la plus longue réussit à ${part} % (au hasard : 25 %)`);
if (part > 32) pb.push(`la bonne réponse est trop souvent la plus longue (${part} %) : raccourcis-la, ou étoffe les fausses`);
if (pb.length) { console.log(`\n${pb.length} problèmes`); pb.slice(0, 80).forEach(p => console.log(' -', p)); process.exit(1); }
console.log('contenu : tout est bon');
