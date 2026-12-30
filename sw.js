// Fichier écrit par outils/horsligne.mjs : ne pas modifier à la main.
const VERSION = 'pioche-de78373ef32b';
const FICHIERS = [ "cours/aoc.txt", "cours/compil.txt", "cours/csc.txt", "cours/cuda.txt", "cours/dda.txt", "cours/eclats.txt", "cours/edp.txt", "cours/immc.txt", "cours/ism.txt", "cours/missions.txt", "cours/mpna.txt", "cours/par.txt", "cours/ppcs.txt", "cours/quant.txt", "css/repli.css", "css/style.css", "icones/icone-180.png", "icones/icone-192.png", "icones/icone-512.png", "icones/icone-masque-512.png", "icones/icone.svg", "index.html", "js/avancement.js", "js/carte.js", "js/collection.js", "js/commun.js", "js/correction.js", "js/etat.js", "js/gen/aoc.js", "js/gen/compil.js", "js/gen/dda.js", "js/gen/divers.js", "js/gen/index.js", "js/gen/ism.js", "js/gen/mpna.js", "js/gen/outils.js", "js/gen/par.js", "js/gen/ppcs.js", "js/gen/quant.js", "js/graphes.js", "js/jeu.js", "js/main.js", "js/missions.js", "js/moteur.js", "js/parse.js", "js/plan.js", "js/reglages.js", "js/rendu.js", "js/saisie.js", "js/son.js", "js/textes.js", "lib/katex/fonts/KaTeX_AMS-Regular.woff2", "lib/katex/fonts/KaTeX_Caligraphic-Bold.woff2", "lib/katex/fonts/KaTeX_Caligraphic-Regular.woff2", "lib/katex/fonts/KaTeX_Fraktur-Bold.woff2", "lib/katex/fonts/KaTeX_Fraktur-Regular.woff2", "lib/katex/fonts/KaTeX_Main-Bold.woff2", "lib/katex/fonts/KaTeX_Main-BoldItalic.woff2", "lib/katex/fonts/KaTeX_Main-Italic.woff2", "lib/katex/fonts/KaTeX_Main-Regular.woff2", "lib/katex/fonts/KaTeX_Math-BoldItalic.woff2", "lib/katex/fonts/KaTeX_Math-Italic.woff2", "lib/katex/fonts/KaTeX_SansSerif-Bold.woff2", "lib/katex/fonts/KaTeX_SansSerif-Italic.woff2", "lib/katex/fonts/KaTeX_SansSerif-Regular.woff2", "lib/katex/fonts/KaTeX_Script-Regular.woff2", "lib/katex/fonts/KaTeX_Size1-Regular.woff2", "lib/katex/fonts/KaTeX_Size2-Regular.woff2", "lib/katex/fonts/KaTeX_Size3-Regular.woff2", "lib/katex/fonts/KaTeX_Size4-Regular.woff2", "lib/katex/fonts/KaTeX_Typewriter-Regular.woff2", "lib/katex/katex.min.css", "lib/katex/katex.min.js", "manifest.webmanifest", "polices/ibm-plex-mono-latin-400-normal.woff2", "polices/ibm-plex-mono-latin-600-normal.woff2", "polices/ibm-plex-sans-condensed-latin-600-normal.woff2", "polices/ibm-plex-sans-latin-400-italic.woff2", "polices/ibm-plex-sans-latin-400-normal.woff2", "polices/ibm-plex-sans-latin-600-normal.woff2" ];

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
