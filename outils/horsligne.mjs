// Écrit css/repli.css, puis sw.js : la liste des fichiers à garder hors ligne et leur empreinte.
// À relancer après chaque modification, sinon les visiteurs gardent l'ancienne version.
//   node outils/horsligne.mjs             écrit sw.js
//   node outils/horsligne.mjs --verifier  échoue si sw.js n'est plus à jour
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import './repli.mjs';

const racine = new URL('../', import.meta.url), fichiers = ['index.html', 'manifest.webmanifest'];
const parcourir = d => { for (const f of readdirSync(new URL(d, racine), { withFileTypes: true })) { if (f.name.startsWith('.')) continue; f.isDirectory() ? parcourir(d + f.name + '/') : fichiers.push(d + f.name); } };
['cours/', 'css/', 'icones/', 'js/', 'lib/katex/', 'polices/'].forEach(parcourir);
const garder = fichiers.filter(f => !/LICENSE$/.test(f)).sort();
const h = createHash('sha256'); for (const f of garder) h.update(f).update(readFileSync(new URL(f, racine)));
const version = h.digest('hex').slice(0, 12);

const sw = `// Fichier écrit par outils/horsligne.mjs : ne pas modifier à la main.
const VERSION = 'pioche-${version}';
const FICHIERS = ${JSON.stringify(garder, null, 1).replace(/\n\s*/g, ' ')};

self.addEventListener('install', ev => ev.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await Promise.all(FICHIERS.map(async f => { const r = await fetch(f, { cache: 'reload' }); if (!r.ok) throw new Error(f + ' : ' + r.status); await c.put(f, r); }));
})()));

// On ne touche qu'aux caches de Pioche : d'autres sites partagent la même adresse github.io.
self.addEventListener('activate', ev => ev.waitUntil((async () => {
  for (const nom of await caches.keys()) if (nom.startsWith('pioche-') && nom !== VERSION) await caches.delete(nom);
  await self.clients.claim();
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
`;
const chemin = new URL('sw.js', racine), avant = existsSync(chemin) ? readFileSync(chemin, 'utf8') : '';
if (process.argv.includes('--verifier')) { if (avant !== sw) { console.log('sw.js n\'est plus à jour : lance « npm run version »'); process.exit(1); } console.log(`hors ligne : à jour (${garder.length} fichiers, ${version})`); }
else { writeFileSync(chemin, sw); console.log(`sw.js : ${garder.length} fichiers, version ${version}`); }
