// Écrit css/repli.css : les couleurs claires et sombres pour les navigateurs d'avant mai 2024, qui ne connaissent pas light-dark().
// Lancé par horsligne.mjs, il suit donc toujours css/style.css.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const source = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// Remplace chaque light-dark(a, b) par a ou b ; les deux peuvent contenir des parenthèses.
function choisir(v, sombre) {
  for (let i; (i = v.indexOf('light-dark(')) >= 0;) {
    let p = 0, k = i + 11; const morceaux = []; let debut = k;
    for (; p >= 0; k++) { const c = v[k]; if (c === '(') p++; else if (c === ')') p--; if ((c === ',' && !p) || p < 0) { morceaux.push(v.slice(debut, k).trim()); debut = k + 1; } }
    v = v.slice(0, i) + morceaux[+sombre] + v.slice(k);
  }
  return v;
}
const regles = [...source.matchAll(/([^{}]+)\{([^{}]*light-dark\([^{}]*)\}/g)].map(([, s, corps]) => [s.trim(), corps.split(';').map(d => d.trim()).filter(d => d.includes('light-dark('))]);
const ecrire = (sombre, prefixe) => regles.map(([s, l]) => `  ${s.split(',').map(x => x.trim()).map(x => !prefixe ? x : x.startsWith(':root') ? x.replace(':root', prefixe) : `:where(${prefixe}) ${x}`).join(', ')} { ${l.map(d => choisir(d, sombre)).join('; ')}; }`).join('\n');
const css = `/* Écrit par outils/repli.mjs : ne pas modifier à la main. */
@supports not (color: light-dark(#000, #fff)) {
${ecrire(false, '')}
${ecrire(true, ":root[data-theme='dark']")}
  @media (prefers-color-scheme: dark) {
${ecrire(true, ":root:not([data-theme='light'])")}
  }
}
`;
const chemin = new URL('../css/repli.css', import.meta.url), avant = existsSync(chemin) ? readFileSync(chemin, 'utf8') : '';
if (avant !== css) {
  if (process.argv.includes('--verifier')) { console.log('css/repli.css n\'est plus à jour : lance « npm run version »'); process.exit(1); }
  writeFileSync(chemin, css); console.log(`repli.css : ${regles.length} règles, ${css.length} octets`);
}
