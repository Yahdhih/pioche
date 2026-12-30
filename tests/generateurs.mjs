// Tire des centaines de variantes de chaque générateur et vérifie leur forme.   node tests/generateurs.mjs [nom]
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { GEN, fabriquer } from '../js/gen/index.js';
import { lireCours } from '../js/parse.js';
import { ORDRE } from '../js/moteur.js';
const katex = createRequire(import.meta.url)('../lib/katex/katex.min.js');
const pb = new Map(), noter = (g, m) => { const k = g + ' : ' + m; pb.set(k, (pb.get(k) || 0) + 1); };
const seul = process.argv[2], N = seul ? 6 : 250, vues = new Map();

const cours = readdirSync(new URL('../cours/', import.meta.url)).filter(f => f.endsWith('.txt') && !['missions.txt', 'eclats.txt'].includes(f)).map(f => lireCours(readFileSync(new URL('../cours/' + f, import.meta.url), 'utf8')));
for (const c of cours) if (ORDRE.includes(c.id)) for (const g of c.notions.flatMap(n => n.gens)) if (!GEN[g]) noter(g, `appelé par ${c.id}, qui est en jeu, mais absent de gen/index.js`);
const enJeu = Object.keys(GEN).length;
for (const f of readdirSync(new URL('../js/gen/', import.meta.url))) if (!['index.js', 'outils.js'].includes(f)) Object.assign(GEN, (await import('../js/gen/' + f)).default);   // les exercices des cours en réserve aussi
const appeles = new Set(cours.flatMap(c => c.notions.flatMap(n => n.gens)));
for (const g of appeles) if (!GEN[g]) noter(g, 'appelé par un cours mais absent');
for (const g of Object.keys(GEN)) if (!appeles.has(g)) noter(g, 'jamais appelé');

for (const g of seul ? [seul] : Object.keys(GEN)) {
  const vus = new Set();
  for (let s = 1; s <= N; s++) for (const dur of [false, true]) {
    let q; try { q = fabriquer(g, s * 7919, dur); } catch (e) { noter(g, 'plante : ' + e.message); continue; }
    if (seul && !dur) console.log(JSON.stringify({ ...q, fig: q.fig ? q.fig.length + ' car.' : undefined }, null, 1));
    const textes = [q.q, q.e, ...(q.options || []).map(o => o.t)];
    vus.add(q.q);
    if (textes.some(t => typeof t !== 'string' || !t || /undefined|NaN|Infinity|\[object|\bnull\b/.test(t))) noter(g, 'texte cassé');
    if (/∞/.test(textes.join())) noter(g, 'infini affiché');
    if (/\d\.\d/.test(textes.join(' ').replace(/`[^`]*`|```[\s\S]*?```/g, ''))) noter(g, 'point décimal anglais : ' + (textes.join(' ').replace(/`[^`]*`|```[\s\S]*?```/g, '').match(/.{0,30}\d\.\d.{0,20}/) || [''])[0]);
    for (const t of textes) {
      const s2 = String(t).replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
      for (const m of s2.matchAll(/\$\$([^$]+)\$\$|\$([^$\n]+)\$/g)) { try { katex.renderToString(m[1] || m[2], { throwOnError: true, strict: 'error' }); } catch (e) { noter(g, 'formule ' + (m[1] || m[2]).slice(0, 60) + ' ' + e.message.slice(0, 60)); } }
      if (s2.replace(/\$\$[^$]+\$\$|\$[^$\n]+\$/g, '').includes('$')) noter(g, 'dollar isolé');
    }
    if (q.type === 'choix') {
      const bons = q.options.filter(o => o.ok).length, on = q.options.map(o => o.t);
      if (bons !== 1) noter(g, bons + ' bonnes réponses');
      if (new Set(on).size !== on.length) noter(g, 'options identiques');
      if (on.length < 3 && !/oui|non|accepté|refusé/.test(on.join())) noter(g, 'seulement ' + on.length + ' options');
    } else if (q.type === 'nombre') { if (!Number.isFinite(q.rep)) noter(g, 'réponse non finie'); }
    else if (q.type === 'texte') { if (!q.acceptes.length) noter(g, 'aucune réponse'); }
    else noter(g, 'type ' + q.type);
  }
  vues.set(g, vus.size);
}
if (!seul) {
  const peu = [...vues].filter(([, n]) => n < 12).map(([g, n]) => `${g} ${n}`);
  console.log(`${vues.size} générateurs dont ${enJeu} en jeu, médiane ${[...vues.values()].sort((a, b) => a - b)[vues.size >> 1]} énoncés différents sur ${N} tirages`);
  if (peu.length) console.log('peu variés :', peu.join(', '));
}
if (pb.size) { console.log(`\n${pb.size} problèmes`); [...pb].slice(0, 60).forEach(([k, n]) => console.log(` - ${k}  ×${n}`)); process.exit(1); }
console.log('générateurs : tout est bon');
