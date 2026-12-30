// Petites fonctions partagées par les pages.
import { echap } from './rendu.js';

export const fr = (x, d = 0) => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const signe = x => (x > 0 ? '+' : x < 0 ? '−' : '') + fr(Math.abs(x));
export const pl = (n, mot, suite = '') => `${fr(n)} ${n > 1 ? mot.replace(/(\S+)/g, '$1s') : mot}${suite}`;   // 3 notions acquises
export const minutes = s => { const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
const midi = j => { const [a, m, d] = j.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const jourCourt = j => midi(j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export const jourLong = j => midi(j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
export const doux = matchMedia('(prefers-reduced-motion: reduce)');
export const souris = matchMedia('(pointer: fine)');
// Énoncé raccourci pour une liste : sans bloc de code, coupé à un mot, jamais au milieu d'une formule.
export function court(t, max = 170) {
  const s = String(t).replace(/```[\s\S]*?```/g, ' … ').replace(/\s+/g, ' ').trim(); if (s.length <= max) return s;
  let i = s.lastIndexOf(' ', max); while (i > 0 && ((s.slice(0, i).match(/\$/g) || []).length % 2 || (s.slice(0, i).match(/`/g) || []).length % 2 || (s.slice(0, i).match(/\*\*/g) || []).length % 2)) i = s.lastIndexOf(' ', i - 1);
  return (i > 0 ? s.slice(0, i) : s.slice(0, max).replace(/[$`*]/g, '')) + '…';
}
// Quelques choix côte à côte, un seul actif.
export const radios = (nom, options, val) => `<div class="segments" role="radiogroup" aria-label="${echap(nom)}">${options.map(([v, t]) => `<label><input type="radio" name="${echap(nom)}" value="${v}"${String(v) === String(val) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
// Espaces insécables avant la ponctuation double, dans un morceau de HTML.
export const typo = h => h.replace(/ ([?!:;»%])/g, '\u202f$1').replace(/« /g, '«\u202f');
export async function copier(texte) { try { await navigator.clipboard.writeText(texte); return true; } catch { return false; } }
