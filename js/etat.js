// Sauvegarde de la progression dans le navigateur (localStorage), export et import.
import { etatNeuf, borner, PRIORITES } from './moteur.js';

const CLE = 'pioche:v1', SECOURS = 'pioche:v1:secours';

export function completer(e) {
  const n = etatNeuf(), s = { ...n, ...e };
  s.reglages = { ...n.reglages, ...e.reglages, priorites: { ...PRIORITES, ...e.reglages?.priorites } }; s.reglages.objectif = borner(s.reglages.objectif);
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

// Accorde la progression au contenu. Un cours mis en réserve emporte la sienne dans e.reserve, et la rapporte quand il revient.
export function nettoyer(e, C) {
  const reserve = e.reserve ??= {};
  const ranger = (nom, enJeu) => {
    const ici = e[nom], la = reserve[nom] ??= {}, rendus = Object.keys(la).filter(k => enJeu(k, la[k]));
    for (const k of Object.keys(ici)) if (!enJeu(k, ici[k])) { la[k] = ici[k]; delete ici[k]; }
    for (const k of rendus) { ici[k] ??= la[k]; delete la[k]; }
    return rendus;
  };
  const revenues = ranger('n', id => C.notions.has(id)); ranger('err', (_, x) => C.notions.has(x.n)); ranger('missions', m => C.parMission.has(m));
  e.front = [...new Set([...e.front, ...revenues.filter(id => !e.n[id].du && !e.n[id].a)])].filter(id => e.n[id]);
  e.file = e.file.filter(f => C.notions.has(f.n) && (f.q.startsWith('gen:') || C.questions.has(f.q)));
  for (const q of Object.keys(e.err)) if (!q.startsWith('gen:') && !C.questions.has(q)) delete e.err[q];   // question réécrite ou retirée
  return e;
}
