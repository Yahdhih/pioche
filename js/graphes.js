// Graphiques de la page « Avancement », en SVG, redessinés à la largeur disponible.
// Une seule échelle par graphique, étiquettes en encre de texte, lecture au survol et au clavier.
import { echap } from './rendu.js';
import { fr, jourCourt, jourLong } from './commun.js';
import { ecartJours, plusJours } from './moteur.js';

const veiller = (el, dessiner) => {
  let l = 0; const o = new ResizeObserver(() => requestAnimationFrame(() => { const w = Math.round(el.clientWidth); if (w && Math.abs(w - l) > 1) { l = w; dessiner(w); } }));
  o.observe(el); return () => o.disconnect();
};
function bulleDans(el) {
  const b = el.appendChild(Object.assign(document.createElement('div'), { className: 'bulle', hidden: true }));
  return {
    montrer(x, y, titre, lignes) {
      b.replaceChildren(Object.assign(document.createElement('span'), { textContent: titre }), ...lignes.map(([v, n]) => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('strong'), { textContent: v }), ' ' + n); return d; }));
      b.hidden = false; const w = b.offsetWidth, h = b.offsetHeight; b.style.left = Math.max(0, Math.min(el.clientWidth - w, x - w / 2)) + 'px'; b.style.top = (y - h - 10 < -30 ? y + 16 : y - h - 10) + 'px';
    }, cacher() { b.hidden = true; }
  };
}
const pasPropre = (etendue, n) => { const b = etendue / n, p = 10 ** Math.floor(Math.log10(b)); return [1, 2, 5, 10].map(k => k * p).find(k => k >= b); };

// Courbes au fil des jours. series : [{ nom, cl, val: point => nombre }], points : [{ j, … }] triés.
export function courbes(el, { points, series, min = 0, max, fmt = x => fr(x), suffixe = '', repere, hauteur = 170, titre }) {
  const plot = el.appendChild(Object.assign(document.createElement('div'), { className: 'plot' })), b = bulleDans(el);
  const d0 = points[0].j, d1 = points.at(-1).j, etendue = Math.max(1, ecartJours(d0, d1)), haut = max ?? Math.max(...points.flatMap(p => series.map(s => s.val(p))), repere?.v ?? 0, 1);
  let i = points.length - 1;
  const dessiner = w => {
    const g = 40, d = 78, h = 12, bas = 24, H = hauteur, L = Math.max(60, w - g - d), pas = pasPropre(haut - min, 3), sommet = max ?? Math.ceil(haut / pas) * pas;
    const X = j => g + (points.length === 1 ? L : L * ecartJours(d0, j) / etendue), Y = v => h + (H - h - bas) * (1 - (v - min) / (sommet - min));
    const reperes = []; for (let v = min; v <= sommet + 1e-9; v += pas) reperes.push(v);
    const nT = Math.min(etendue, Math.max(1, Math.floor(L / 90))), dates = [...new Set(Array.from({ length: nT + 1 }, (_, k) => plusJours(d0, Math.round(etendue * k / nT))))];
    // étiquettes de fin écartées de 15 px au moins
    const fins = series.map(s => ({ s, y: Y(s.val(points.at(-1))) })).sort((a, c) => a.y - c.y); for (let k = 1; k < fins.length; k++) if (fins[k].y - fins[k - 1].y < 28) fins[k].y = fins[k - 1].y + 28;
    plot.innerHTML = `<svg class="graphe" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" role="img" tabindex="0" aria-label="${echap(titre)}. Flèches gauche et droite pour lire les jours.">
      ${reperes.map(v => `<line class="${v === min ? 'axe' : 'grille'}" x1="${g}" x2="${g + L}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="grad" x="${g - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${fmt(v)}</text>`).join('')}
      ${dates.map((j, k) => `<text class="grad" x="${X(j).toFixed(1)}" y="${H - 6}" text-anchor="${dates.length === 1 ? 'middle' : k === 0 ? 'start' : k === dates.length - 1 ? 'end' : 'middle'}">${jourCourt(j)}</text>`).join('')}
      ${repere ? `<line class="repere" x1="${g}" x2="${g + L}" y1="${Y(repere.v).toFixed(1)}" y2="${Y(repere.v).toFixed(1)}"/><text class="grad" x="${g + L + 8}" y="${(Y(repere.v) + 4).toFixed(1)}">${echap(repere.nom)}</text>` : ''}
      ${series.map(s => points.length > 1 ? `<path class="serie ${s.cl}" d="M${points.map(p => X(p.j).toFixed(1) + ' ' + Y(s.val(p)).toFixed(1)).join('L')}"/>` : '').join('')}
      <line class="viseur" y1="${h}" y2="${H - bas}" hidden/>
      ${series.map(s => `<circle class="point ${s.cl}" r="5" cx="${X(d1).toFixed(1)}" cy="${Y(s.val(points.at(-1))).toFixed(1)}"/>`).join('')}
      ${repere ? '' : ''}${fins.map(({ s, y }) => `<text class="fin" x="${g + L + 10}" y="${(y + 1).toFixed(1)}"><tspan class="fin-v">${fmt(s.val(points.at(-1)))}${suffixe}</tspan>${s.nom ? `<tspan x="${g + L + 10}" dy="13">${echap(s.nom)}</tspan>` : ''}</text>`).join('')}
      ${series.map(s => `<circle class="point mobile ${s.cl}" r="4.5" hidden/>`).join('')}
    </svg>`;
    const svg = plot.firstChild;
    const viser = k => {
      i = Math.max(0, Math.min(points.length - 1, k)); const p = points[i], x = X(p.j), v = svg.querySelector('.viseur'); v.setAttribute('x1', x); v.setAttribute('x2', x); v.removeAttribute('hidden');
      svg.querySelectorAll('.mobile').forEach((c, n) => { c.setAttribute('cx', x); c.setAttribute('cy', Y(series[n].val(p))); c.removeAttribute('hidden'); });
      b.montrer(x, Math.min(...series.map(s => Y(s.val(p)))), jourLong(p.j), series.map(s => [fmt(s.val(p)) + suffixe, s.nom || '']));
    };
    const fini = () => { b.cacher(); svg.querySelector('.viseur').setAttribute('hidden', ''); svg.querySelectorAll('.mobile').forEach(c => c.setAttribute('hidden', '')); };
    svg.addEventListener('pointermove', ev => { const x = ev.clientX - svg.getBoundingClientRect().left; let k = 0, m = 1e9; points.forEach((p, n) => { const e = Math.abs(X(p.j) - x); if (e < m) { m = e; k = n; } }); viser(k); });
    svg.addEventListener('pointerleave', fini); svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) viser(points.length - 1); }); svg.addEventListener('blur', fini);
    svg.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') viser(i - 1); else if (ev.key === 'ArrowRight') viser(i + 1); else return; ev.preventDefault(); });
  };
  return veiller(el, dessiner);
}

// Calendrier : une colonne par semaine, du lundi au dimanche. valeur(j) en minutes.
export function calendrier(el, { jour, premier, valeur, detail, seuils, titre }) {
  const plot = el.appendChild(Object.assign(document.createElement('div'), { className: 'plot' })), b = bulleDans(el);
  const dessiner = w => {
    const t = w < 520 ? 14 : 16, g = 3, marge = 26, n = Math.min(53, Math.max(18, 2 + Math.ceil(ecartJours(premier, jour) / 7)), Math.floor((w - marge + g) / (t + g))), rang = (new Date(...jour.split('-').map((x, k) => k === 1 ? x - 1 : +x), 12).getDay() + 6) % 7, debut = plusJours(jour, -rang - 7 * (n - 1));
    let cases = '', mois = '', dernier = '', dernierX = -99;
    for (let s = 0; s < n; s++) for (let k = 0; k < 7; k++) {
      const j = plusJours(debut, 7 * s + k); if (j > jour) break; const v = valeur(j), c = v <= 0 ? 0 : 1 + seuils.filter(x => v >= x).length, x = marge + s * (t + g), y = 18 + k * (t + g);
      if (k === 0) { const m = j.slice(0, 7); if (m !== dernier && x - dernierX > 34) { if (dernier || s === 0) { mois += `<text class="grad" x="${x}" y="11">${new Date(+j.slice(0, 4), +j.slice(5, 7) - 1, 15).toLocaleDateString('fr-FR', { month: 'short' })}</text>`; dernierX = x; } dernier = m; } }
      cases += `<rect class="jour n${c}${j === jour ? ' ce-jour' : ''}" data-j="${j}" x="${x}" y="${y}" width="${t}" height="${t}" rx="2.5"/>`;
    }
    plot.innerHTML = `<svg class="graphe" width="${w}" height="${18 + 7 * (t + g)}" role="img" tabindex="0" aria-label="${echap(titre)}. Flèches pour parcourir les jours.">${mois}${['lun', '', 'mer', '', 'ven', '', ''].map((x, k) => x ? `<text class="grad" x="0" y="${18 + k * (t + g) + t - 3}">${x}</text>` : '').join('')}${cases}</svg>`;
    const svg = plot.firstChild; let vu = null;
    const viser = r => { svg.querySelector('.vu')?.classList.remove('vu'); if (!r) return b.cacher(); vu = r.dataset.j; r.classList.add('vu'); b.montrer(+r.getAttribute('x') + t / 2, +r.getAttribute('y'), jourLong(vu), detail(vu)); };
    svg.addEventListener('pointerover', ev => viser(ev.target.closest('.jour'))); svg.addEventListener('pointerleave', () => viser(null)); svg.addEventListener('blur', () => viser(null));
    svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) viser(svg.querySelector(`[data-j="${jour}"]`)); });
    svg.addEventListener('keydown', ev => { const p = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[ev.key]; if (!p) return; ev.preventDefault(); const r = svg.querySelector(`[data-j="${plusJours(vu || jour, p)}"]`); if (r) viser(r); });
  };
  return veiller(el, dessiner);
}

// Colonnes : rappels des jours à venir.
export function colonnes(el, { donnees, titre, unite }) {
  const plot = el.appendChild(Object.assign(document.createElement('div'), { className: 'plot' })), b = bulleDans(el);
  const dessiner = w => {
    const H = 150, h = 20, bas = 24, L = w, n = donnees.length, bande = L / n, ep = Math.min(24, bande - 4), haut = Math.max(1, ...donnees.map(d => d.v)), Y = v => h + (H - h - bas) * (1 - v / haut), sommet = donnees.findIndex(d => d.v === haut);
    plot.innerHTML = `<svg class="graphe" width="${w}" height="${H}" role="img" aria-label="${echap(titre)}">
      <line class="axe" x1="0" x2="${L}" y1="${H - bas}" y2="${H - bas}"/>
      ${donnees.map((d, i) => { const x = i * bande + (bande - ep) / 2, y = Y(d.v), r = Math.min(4, H - bas - y); return `<g class="colonne" data-i="${i}" tabindex="${d.v ? 0 : -1}" role="img" aria-label="${echap(jourLong(d.j))} : ${d.v} ${unite}"><rect class="zone" x="${i * bande}" y="0" width="${bande}" height="${H}"/>${d.v ? `<path class="fut ${i ? '' : 'fort'}" d="M${x} ${H - bas}V${y + r}q0 ${-r} ${r} ${-r}h${ep - 2 * r}q${r} 0 ${r} ${r}V${H - bas}z"/>` : ''}${d.v && (i === 0 || i === sommet) ? `<text class="fin-v" x="${x + ep / 2}" y="${y - 6}" text-anchor="middle">${d.v}</text>` : ''}</g>${i % Math.ceil(n * 46 / L) === 0 ? `<text class="grad" x="${i * bande + bande / 2}" y="${H - 6}" text-anchor="middle">${i === 0 ? 'auj.' : i === 1 ? 'dem.' : jourCourt(d.j).replace('.', '')}</text>` : ''}`; }).join('')}
    </svg>`;
    const viser = g => { if (!g) return b.cacher(); const d = donnees[+g.dataset.i]; b.montrer((+g.dataset.i + 0.5) * bande, Y(d.v), jourLong(d.j), [[String(d.v), unite]]); };
    plot.firstChild.addEventListener('pointerover', ev => viser(ev.target.closest('.colonne'))); plot.firstChild.addEventListener('pointerleave', () => viser(null));
    plot.firstChild.addEventListener('focusin', ev => viser(ev.target.closest('.colonne'))); plot.firstChild.addEventListener('focusout', () => viser(null));
  };
  return veiller(el, dessiner);
}
