// Le plan : une carte perforée. 12 lignes = 12 cours, une colonne par notion.
// Trou = notion découverte ; sa lumière monte du gris au vert, puis à l'or.
import { statut, ecartJours, ORDRE as CARTES } from './moteur.js';
import { echap, brut } from './rendu.js';

const RANGEES = ['12', '11', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
export const DIRE = { fermee: 'pas encore découverte', neuve: 'dans le paquet, jamais vue', grise: 'à peine vue', rouge: 'fragile', ambre: 'en progrès', verte: 'sue', acquise: 'acquise : retrouvée 3 jours différents' };

export function plan(e, C, j, { vise = null, titre = true } = {}) {
  const col = Math.max(...C.cours.map(c => c.notions.length));
  const compte = Object.keys(e.n).filter(id => !e.n[id].neuf).length, acq = Object.keys(e.n).filter(id => e.n[id].a).length;
  const lignes = C.cours.map((c, i) => {
    const r = RANGEES[i], imprime = +i < 2 ? '' : r;
    const cases = Array.from({ length: col }, (_, k) => {
      const n = c.notions[k]; if (!n) return '<span class="case vide"></span>';
      const s = statut(e, n.id), x = e.n[n.id];
      if (s === 'fermee' || s === 'neuve') return `<span class="case ferme" aria-hidden="true">${imprime || '·'}</span>`;
      const du = x.du ? ecartJours(j, x.du) : null, h = Math.round(18 + 82 * x.c);
      const info = `${brut(n.nom)}|${DIRE[s]}, confiance ${Math.round(100 * x.c)} %${du === null ? '' : du <= 0 ? ', rappel aujourd\'hui' : `, rappel dans ${du} j`}`;
      return `<a class="case trou ${s}${n.id === vise ? ' vise' : ''}" href="#collection/${n.id}" data-id="${n.id}" data-info="${echap(info)}" aria-label="${echap(c.court + ' : ' + info.replace('|', ', '))}"><i style="--h:${h}%"></i></a>`;
    }).join('');
    return `<div class="rang" data-cours="${c.id}"><span class="nom-rang">${echap(c.court)}</span>${cases}</div>`;
  }).join('');
  return `<section class="plan" aria-label="Plan des notions" style="--col:${col}">
    ${titre ? `<header class="plan-tete"><span>${compte} découverte${compte > 1 ? 's' : ''} sur ${C.notions.size}</span><span>${acq} acquise${acq > 1 ? 's' : ''}</span></header>` : ''}
    <div class="plan-corps">${lignes}</div>
    <footer class="plan-pied"><span class="legende"><b class="case trou grise"><i style="--h:40%"></i></b>peu vue</span><span class="legende"><b class="case trou rouge"><i style="--h:35%"></i></b>fragile</span><span class="legende"><b class="case trou ambre"><i style="--h:65%"></i></b>en progrès</span><span class="legende"><b class="case trou verte"><i style="--h:90%"></i></b>sue</span><span class="legende"><b class="case trou acquise"><i style="--h:100%"></i></b>acquise</span><span class="legende"><b class="case ferme">7</b>inconnue</span></footer>
  </section>`;
}

// La ligne d'un cours, imprimée sur la carte d'une nouvelle notion, avec son trou tout frais.
export function bande(e, c, neuve) {
  const i = CARTES.indexOf(c.id), chiffre = +i < 2 ? '·' : RANGEES[i];
  return `<div class="bande" aria-hidden="true">${c.notions.map(n => e.n[n.id] && !e.n[n.id].neuf ? `<span class="perce${n.id === neuve ? ' frais' : ''}"></span>` : `<span class="non-perce">${chiffre}</span>`).join('')}</div>`;
}

// Bulle au survol ou au focus.
export function animerPlan(racine) {
  let bulle = null;
  const montrer = ev => {
    const t = ev.target.closest?.('[data-info]'); if (!t) return cacher();
    const [nom, etat] = t.dataset.info.split('|');
    bulle ??= racine.appendChild(Object.assign(document.createElement('div'), { className: 'bulle' }));
    bulle.innerHTML = `<strong>${echap(nom)}</strong><span>${echap(etat)}</span>`; bulle.hidden = false;
    const a = t.getBoundingClientRect(), b = racine.getBoundingClientRect(), l = bulle.offsetWidth;
    bulle.style.left = Math.max(4, Math.min(b.width - l - 4, a.left - b.left + a.width / 2 - l / 2)) + 'px'; bulle.style.top = a.top - b.top - bulle.offsetHeight - 8 + 'px';
  };
  const cacher = () => { if (bulle) bulle.hidden = true; };
  racine.addEventListener('pointerover', montrer); racine.addEventListener('focusin', montrer);
  racine.addEventListener('pointerleave', cacher); racine.addEventListener('focusout', cacher);
}

// Code Hollerith : chaque caractère, une ou deux perforations. Sert d'en-tête aux cartes.
const HOL = c => { if (c >= '0' && c <= '9') return [c]; const i = c.charCodeAt(0) - 65; if (i < 0 || i > 25) return []; return i < 9 ? ['12', String(i + 1)] : i < 18 ? ['11', String(i - 8)] : ['0', String(i - 16)]; };
export function hollerith(texte) {
  const t = texte.toUpperCase(), w = t.length * 9;
  return `<svg class="hollerith" viewBox="0 0 ${w} 60" width="${w}" height="60" aria-hidden="true">${[...t].flatMap((c, i) => HOL(c).map(r => `<rect x="${i * 9 + 2}" y="${RANGEES.indexOf(r) * 5}" width="4.4" height="4"/>`)).join('')}</svg>`;
}
