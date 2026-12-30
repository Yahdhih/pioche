// Vérifie qu'aucun fichier du site ne porte un nom arrêté par les bloqueurs de publicité. Demande le réseau.   node outils/bloqueurs.mjs
// Pourquoi : « js/gen/quant.js » portait le nom du mouchard de Quantcast. Avec un bloqueur, le jeu ne démarrait pas.
import { readFileSync } from 'node:fs';

const SITE = 'https://yahdhih.github.io/pioche/', hote = new URL(SITE).hostname;
const LISTES = {
  EasyPrivacy: 'https://easylist.to/easylist/easyprivacy.txt', EasyList: 'https://easylist.to/easylist/easylist.txt', 'Liste FR': 'https://easylist-downloads.adblockplus.org/liste_fr.txt',
  uBlock: 'https://ublockorigin.github.io/uAssets/filters/filters.txt', 'uBlock vie privée': 'https://ublockorigin.github.io/uAssets/filters/privacy.txt',
  'AdGuard base': 'https://filters.adtidy.org/extension/ublock/filters/2.txt', 'AdGuard pistage': 'https://filters.adtidy.org/extension/ublock/filters/3.txt', 'AdGuard français': 'https://filters.adtidy.org/extension/ublock/filters/16.txt'
};
const SANS_EFFET = /^(third-party|3p|strict3p|popup|document|doc|elemhide|generichide|ghide|specifichide|csp|cookie|removeparam|permissions|replace)(=|$)/;   // autres sites, ou règles qui n'arrêtent pas un fichier

const adresses = process.argv.length > 2 ? process.argv.slice(2).map(f => SITE + f) : [...Object.keys(JSON.parse(/FICHIERS = (\{.*?\});/s.exec(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'))[1])), 'sw.js'].map(f => SITE + f);
const estMotif = r => r.length > 2 && r.startsWith('/') && r.endsWith('/');

// Une règle devient une expression régulière : || début de domaine, | bord de l'adresse, * n'importe quoi, ^ séparateur.
function compiler(ligne) {
  if (!ligne || /^[![]|^@@/.test(ligne) || /#[@?$%]*#/.test(ligne)) return null;
  let r = ligne, options = []; const m = /\$([\w~,=|.*:/-]+)$/.exec(r);
  if (m && !estMotif(r)) { options = m[1].split(','); r = r.slice(0, m.index); }
  if (!r || r === '*' || options.some(o => SANS_EFFET.test(o))) return null;
  const domaines = options.find(o => /^(domain|from)=/.test(o))?.split('=')[1].split('|').filter(d => !d.startsWith('~')) ?? [];
  if (domaines.length && !domaines.some(d => hote === d || hote.endsWith('.' + d))) return null;
  const casse = options.includes('match-case') ? '' : 'i';
  if (estMotif(r)) { try { return { x: new RegExp(r.slice(1, -1), casse) }; } catch { return null; } }
  const debut = r.startsWith('||') ? '^https?://([^/]*\\.)?' : r.startsWith('|') ? '^' : '', fin = r.endsWith('|') ? '$' : ''; r = r.replace(/^\|\|?|\|$/g, '');
  const indice = r.split(/[*^]/).sort((a, b) => b.length - a.length)[0].toLowerCase();   // le plus long morceau fixe : écarte vite les règles sans rapport
  return { indice, faire: () => new RegExp(debut + r.replace(/[.+?${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\^/g, '(?:[^\\w.%-]|$)') + fin, casse) };
}

const resultats = await Promise.all(Object.entries(LISTES).map(async ([nom, url]) => {
  const rep = await fetch(url, { signal: AbortSignal.timeout(30000) }); if (!rep.ok) throw new Error(`${nom} : ${rep.status}`);
  let n = 0; const touches = [];
  for (const ligne of (await rep.text()).split('\n')) {
    const regle = compiler(ligne.trim()); if (!regle) continue; n++;
    const cibles = regle.x ? adresses : adresses.filter(a => a.toLowerCase().includes(regle.indice)); if (!cibles.length) continue;
    const x = regle.x ?? regle.faire(); for (const a of cibles) if (x.test(a)) touches.push(`${a.slice(SITE.length)} arrêté par « ${ligne.trim()} » (${nom})`);
  }
  return { nom, n, touches };
}));
const touches = resultats.flatMap(r => r.touches); touches.forEach(t => console.log(t));
console.log(`${adresses.length} adresses, ${resultats.reduce((a, r) => a + r.n, 0)} règles dans ${resultats.length} listes : ${touches.length ? touches.length + ' problème(s)' : 'aucun fichier arrêté'}`);
process.exit(touches.length ? 1 : 0);
