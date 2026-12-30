// Sauvegarde de la progression dans le navigateur (localStorage), export et import.
import { etatNeuf, PRIORITES } from './moteur.js';

const CLE = 'pioche:v1', SECOURS = 'pioche:v1:secours';

export function completer(e) {
  const n = etatNeuf(), s = { ...n, ...e };
  s.reglages = { ...n.reglages, ...e.reglages, priorites: { ...PRIORITES, ...e.reglages?.priorites } };
  s.serie = { ...n.serie, ...e.serie }; s.ev = { ...n.ev, ...e.ev };
  return s;
}
const lire = c => { try { const t = localStorage.getItem(c); return t ? completer(JSON.parse(t)) : null; } catch { return null; } };
export const charger = () => lire(CLE) || lire(SECOURS) || etatNeuf();

export function sauver(e, jour) {
  try {
    localStorage.setItem(CLE, JSON.stringify(e));
    if (e.copie !== jour) { e.copie = jour; localStorage.setItem(SECOURS, JSON.stringify(e)); }
    return true;
  } catch { return false; }
}
export function valide(x) { return !!x && typeof x === 'object' && x.v === 1 && typeof x.n === 'object' && typeof x.j === 'object' && Array.isArray(x.front); }
export function importer(texte) { let x; try { x = JSON.parse(texte); } catch { return null; } return valide(x) ? completer(x) : null; }
export const surAutreOnglet = f => addEventListener('storage', ev => { if (ev.key === CLE && ev.newValue) f(charger()); });

// Retire de la progression ce qui n'existe plus dans le contenu.
export function nettoyer(e, C) {
  for (const id of Object.keys(e.n)) if (!C.notions.has(id)) delete e.n[id];
  e.front = e.front.filter(id => e.n[id]);
  e.file = e.file.filter(f => C.notions.has(f.n) && (f.q.startsWith('gen:') || C.questions.has(f.q)));
  for (const q of Object.keys(e.err)) if (!C.notions.has(e.err[q].n) || (!q.startsWith('gen:') && !C.questions.has(q))) delete e.err[q];
  for (const m of Object.keys(e.missions)) if (!C.parMission.has(m)) delete e.missions[m];
  return e;
}
