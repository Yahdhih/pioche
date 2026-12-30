// Lit les fichiers de cours/*.txt. Fonctions pures : utilisées par le site et par les tests.

export function empreinte(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

const nombreFr = t => Number(t.replace(/[\s\u202f]/g, '').replace(',', '.'));

// « 16 ; tol=0.02 ; u=Å »
function lireNombre(t) {
  const [val, ...reste] = t.split(' ; ');
  const r = { rep: nombreFr(val) };
  for (const x of reste) {
    const [k, v] = x.split('=');
    if (k.trim() === 'tol') r.tol = nombreFr(v);
    if (k.trim() === 'u') r.u = v.trim();
  }
  return r;
}

// Donne son type à une question une fois toutes ses lignes lues.
export function finir(b, cle) {
  const q = { q: b.texte.join('\n').trim(), e: b.expl.join(' ').trim() };
  if (b.ref) q.ref = b.ref;
  if (b.vf !== undefined) { q.type = 'vf'; q.vrai = b.vf; }
  else if (b.nombre) { q.type = 'nombre'; Object.assign(q, b.nombre); }
  else if (b.acceptes) { q.type = 'texte'; q.acceptes = b.acceptes; }
  else if (b.etapes.length) { q.type = 'ordre'; q.etapes = b.etapes; }
  else if (b.paires.length) { q.type = 'paires'; q.paires = b.paires; }
  else if (b.code.length) { q.type = 'bug'; q.code = b.code.map(l => l.t); q.fautes = b.code.flatMap((l, i) => l.faux ? [i] : []); }
  else if (b.points.length) { q.type = 'recite'; q.points = b.points; }
  else { q.options = b.options; q.type = b.options.filter(o => o.ok).length > 1 ? 'multi' : 'choix'; }
  q.id = empreinte(cle + '|' + q.type + '|' + q.q + (q.code ? q.code.join('\n') : ''));
  return q;
}

const vide = () => ({ texte: [], expl: [], options: [], etapes: [], paires: [], code: [], points: [] });

// Lit une suite de lignes de questions ; appelle « autre(ligne) » pour ce qu'elle ne connaît pas.
export function lireQuestions(lignes, cle, autre = () => {}) {
  const questions = [], gens = [];
  let b = null, enTexte = false, cloture = false;
  const clore = () => { if (b) questions.push(finir(b, cle())); b = null; enTexte = false; };
  for (const l of lignes) {
    if (enTexte && cloture) { b.texte.push(l); if (l.startsWith('```')) cloture = false; continue; }
    if (enTexte && l.startsWith('```')) { b.texte.push(l); cloture = true; continue; }
    let m;
    if (l.startsWith('? ')) { clore(); b = vide(); b.texte.push(l.slice(2)); enTexte = true; cloture = l.startsWith('? ```'); continue; }
    if ((m = /^! ([VF]) (.*)$/.exec(l))) { clore(); b = vide(); b.vf = m[1] === 'V'; b.texte.push(m[2]); continue; }
    if ((m = /^% (\w+)$/.exec(l))) { clore(); gens.push(m[1]); continue; }
    if (b) {
      if (l.startsWith('+ ') || l.startsWith('- ')) { enTexte = false; b.options.push({ ok: l[0] === '+', t: l.slice(2) }); continue; }
      if (l.startsWith('= ')) { enTexte = false; b.nombre = lireNombre(l.slice(2)); continue; }
      if (l.startsWith('~ ')) { enTexte = false; b.acceptes = l.slice(2).split(' | ').map(s => s.trim()); continue; }
      if ((m = /^\d+\) (.*)$/.exec(l))) { enTexte = false; b.etapes.push(m[1]); continue; }
      if (l.startsWith('& ')) { enTexte = false; const i = l.indexOf(' => '); b.paires.push([l.slice(2, i).trim(), l.slice(i + 4).trim()]); continue; }
      if (l.startsWith('|> ')) { enTexte = false; b.code.push({ t: l.slice(3), faux: true }); continue; }
      if (l === '|' || l.startsWith('| ')) { enTexte = false; b.code.push({ t: l.slice(2), faux: false }); continue; }
      if (l.startsWith('* ')) { enTexte = false; b.points.push(l.slice(2)); continue; }
      if (l.startsWith('> ')) { enTexte = false; b.expl.push(l.slice(2)); continue; }
      if (l.startsWith('@ ')) { b.ref = l.slice(2).trim(); continue; }
      if (enTexte) { b.texte.push(l); continue; }
    }
    if (!l.trim()) continue;
    clore();
    autre(l);
  }
  clore();
  return { questions, gens };
}

export function lireCours(texte) {
  const cours = { notions: [] }, erreurs = [];
  let n = null, tampon = [];
  const verser = () => {
    if (!n) return;
    const r = lireQuestions(tampon, () => n.id, l => {
      const m = /^(une|casse|ref): (.*)$/.exec(l);
      if (m) n[m[1]] = m[2]; else erreurs.push(`${n.id} : ${l}`);
    });
    n.questions = r.questions; n.gens = r.gens; tampon = [];
  };
  let cloture = false;
  for (const l of texte.split('\n')) {
    if (/^(\? )?```/.test(l)) cloture = !cloture;
    let m;
    if (!cloture && (m = /^@@ (\w+) \| ([^|]+) \| ([^|]+) \| (.+)$/.exec(l))) {
      Object.assign(cours, { id: m[1], court: m[2].trim(), nom: m[3].trim(), sous: m[4].trim() }); continue;
    }
    if (!cloture && (m = /^# ([\w-]+) \| (.+)$/.exec(l))) {
      verser(); n = { id: cours.id + '.' + m[1], cours: cours.id, nom: m[2].trim() }; cours.notions.push(n); continue;
    }
    tampon.push(l);
  }
  verser();
  cours.erreurs = erreurs;
  return cours;
}

export function lireMissions(texte) {
  const missions = [];
  for (const bloc of texte.split(/^(?=# )/m)) {
    if (!bloc.trim()) continue;
    const [tete, ...lignes] = bloc.split('\n');
    const [id, titre, min, type, langue, url] = tete.slice(2).split(' | ').map(s => s.trim());
    const m = { id, titre, min: Number(min), type, langue, url, cherche: [] };
    const r = lireQuestions(lignes, () => 'mission.' + id, l => {
      const x = /^(de|cours|notions|cherche): (.*)$/.exec(l);
      if (!x) throw new Error(`mission ${id} : ${l}`);
      if (x[1] === 'cherche') m.cherche.push(x[2]);
      else m[x[1]] = x[2];
    });
    m.questions = r.questions;
    m.notions = m.notions.split(', ').map(n => m.cours + '.' + n);
    missions.push(m);
  }
  return missions;
}
