// Écrit css/repli.css, la liste des fichiers du jeu dans index.html, puis sw.js : ce qu'il faut garder hors ligne, avec l'empreinte de chaque fichier.
// À relancer après chaque modification, sinon les visiteurs gardent l'ancienne version.
//   node outils/horsligne.mjs             écrit tout
//   node outils/horsligne.mjs --verifier  échoue si quelque chose n'est plus à jour
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ORDRE } from '../js/moteur.js';
import './repli.mjs';

const racine = new URL('../', import.meta.url), fichiers = ['index.html', 'manifest.webmanifest'], verifier = process.argv.includes('--verifier');
const ecrire = (nom, texte) => {
  const f = new URL(nom, racine); if (existsSync(f) && readFileSync(f, 'utf8') === texte) return;
  if (verifier) { console.log(`${nom} n'est plus à jour : lance « npm run version »`); process.exit(1); }
  writeFileSync(f, texte);
};
const parcourir = d => { for (const f of readdirSync(new URL(d, racine), { withFileTypes: true })) { if (f.name.startsWith('.')) continue; f.isDirectory() ? parcourir(d + f.name + '/') : fichiers.push(d + f.name); } };
['cours/', 'css/', 'icones/', 'js/', 'lib/katex/', 'polices/'].forEach(parcourir);

// Seulement ce que le jeu charge : les modules atteints depuis js/main.js et les cours en jeu. Les cours en réserve restent dans le dépôt.
const charges = new Set(['missions', 'eclats', ...ORDRE].map(c => `cours/${c}.txt`));
const suivre = f => { if (charges.has(f)) return; charges.add(f); for (const [, m] of readFileSync(new URL(f, racine), 'utf8').matchAll(/^(?:import|export)\b[^;]*?\bfrom '(\.[^']+)'/gm)) suivre(new URL(m, new URL(f, racine)).href.slice(racine.href.length)); };
suivre('js/main.js');
const garder = fichiers.filter(f => !/LICENSE$/.test(f) && (charges.has(f) || !/^(js|cours)\//.test(f))).sort();
for (const f of charges) if (!garder.includes(f)) throw new Error(`${f} : chargé par le jeu, mais absent`);

// Les noms les plus souvent arrêtés par les bloqueurs de publicité ; le contrôle complet est dans outils/bloqueurs.mjs.
const risque = garder.filter(f => /(^|\/)(ads?|analytics?|banners?|beacon|collect(or)?|counter|ga|gtm|log(ger)?|metrics?|pixel|pub|quant(cast)?|stats?|telemetry|track(er|ing)?|visit(or)?s?)\.js$/i.test(f));
if (risque.length) { console.log(`nom arrêté par les bloqueurs de publicité, à changer : ${risque.join(', ')}`); process.exit(1); }

// Le navigateur demande tous les fichiers d'un coup, et la garde du démarrage sait lesquels vérifier.
const lire = f => readFileSync(new URL(f, racine)), resumer = l => { const h = createHash('sha256'); for (const f of l) h.update(f).update(lire(f)); return h.digest('hex').slice(0, 12); };
const liens = [`<meta name="version" content="${resumer(garder.filter(f => f !== 'index.html'))}">`, ...garder.flatMap(f => f.startsWith('js/') ? `<link rel="modulepreload" href="${f}">` : f.startsWith('cours/') ? `<link rel="preload" href="${f}" as="fetch" crossorigin>` : [])];
const page = readFileSync(new URL('index.html', racine), 'utf8'), bloc = /(<!-- fichiers du jeu[^>]*-->\n)[\s\S]*?(<!-- fin des fichiers du jeu -->)/;
if (!bloc.test(page)) throw new Error('index.html : la zone « fichiers du jeu » a disparu');
ecrire('index.html', page.replace(bloc, (_, a, b) => a + liens.join('\n') + '\n' + b));

const version = resumer(garder), empreintes = Object.fromEntries(garder.map(f => [f, 'sha256-' + createHash('sha256').update(lire(f)).digest('base64')]));

ecrire('sw.js', `// Fichier écrit par outils/horsligne.mjs : ne pas modifier à la main.
const VERSION = 'pioche-${version}';
const FICHIERS = ${JSON.stringify(empreintes, null, 1).replace(/\n\s*/g, ' ')};

// Une page figée ne demandera jamais la mise à jour. On interroge chaque page de Pioche : sans réponse en 3 secondes, elle est figée.
const figees = async () => {
  const pages = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(p => p.url.startsWith(registration.scope));
  const vives = await Promise.all(pages.map(p => new Promise(f => { const m = new MessageChannel(); m.port1.onmessage = () => f(true); setTimeout(f, 3000, false); p.postMessage('en marche ?', [m.port2]); })));
  return pages.filter((_, i) => !vives[i]);
};
let arelancer = [];

// L'empreinte garantit que tous les fichiers viennent de la même version. Sinon l'installation échoue, et le navigateur la refera.
self.addEventListener('install', ev => ev.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await Promise.all(Object.entries(FICHIERS).map(async ([f, integrity]) => { const r = await fetch(f, { cache: 'reload', integrity }); if (!r.ok) throw new Error(f + ' : ' + r.status); await c.put(f, r); }));
  if (registration.active) arelancer = await figees();
  if (arelancer.length) self.skipWaiting();
})()));

// On ne touche qu'aux caches de Pioche : d'autres sites partagent la même adresse github.io.
self.addEventListener('activate', ev => ev.waitUntil((async () => {
  for (const nom of await caches.keys()) if (nom.startsWith('pioche-') && nom !== VERSION) await caches.delete(nom);
  await self.clients.claim();
  for (const p of arelancer) p.navigate(p.url.split('#')[0]).catch(() => {});   // sans le # : avec lui, le navigateur resterait sur place. Et sans attendre : la page relancée attend elle-même la fin de cette étape
})()));

self.addEventListener('message', ev => { if (ev.data === 'maintenant') self.skipWaiting(); });

self.addEventListener('fetch', ev => {
  const u = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  ev.respondWith((async () => {
    const c = await caches.open(VERSION);
    const cle = ev.request.mode === 'navigate' && u.pathname === new URL(registration.scope).pathname ? 'index.html' : ev.request;
    return await c.match(cle, { ignoreSearch: true }) || fetch(ev.request);
  })());
});
`);
console.log(verifier ? `hors ligne : à jour (${garder.length} fichiers, ${version})` : `index.html et sw.js : ${garder.length} fichiers, version ${version}`);
