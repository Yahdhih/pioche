// Dessine l'icône (une carte perforée dont les trous forment un « ? ») en SVG et en PNG, sans dépendance.
//   node outils/icones.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const FOND = '#161b1d', CARTE = '#ecd9a0', T = 512;
const TROUS = ['0110', '1001', '0001', '0010', '0000', '0010'];
// Carte de 400 × 300 au centre, coin coupé de 64.
const x0 = 56, y0 = 106, L = 400, H = 300, coin = 64, tl = 44, th = 33, ex = 10, ey = 9;
const gx = T / 2 - (4 * tl + 3 * ex) / 2, gy = T / 2 - (6 * th + 5 * ey) / 2;
const trous = TROUS.flatMap((r, j) => [...r].flatMap((c, i) => c === '1' ? [[gx + i * (tl + ex), gy + j * (th + ey)]] : []));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${T} ${T}"><rect width="${T}" height="${T}" fill="${FOND}"/><path fill="${CARTE}" d="M${x0 + coin} ${y0}H${x0 + L}V${y0 + H}H${x0}V${y0 + coin}Z"/><path fill="${FOND}" d="${trous.map(([x, y]) => `M${x} ${y}h${tl}v${th}h-${tl}z`).join('')}"/></svg>\n`;

const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const surCarte = (x, y) => x >= x0 && x < x0 + L && y >= y0 && y < y0 + H && (x - x0) + (y - y0) >= coin && !trous.some(([a, b]) => x >= a && x < a + tl && y >= b && y < b + th);
function png(n, echelle = 1) {
  const S = 6, f = rvb(FOND), c = rvb(CARTE), lignes = Buffer.alloc(n * (1 + 3 * n));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let k = 0;
    for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) k += surCarte(((i + (a + 0.5) / S) / n * T - T / 2) / echelle + T / 2, ((j + (b + 0.5) / S) / n * T - T / 2) / echelle + T / 2);
    for (let v = 0; v < 3; v++) lignes[j * (1 + 3 * n) + 1 + 3 * i + v] = Math.round(f[v] + (c[v] - f[v]) * k / (S * S));
  }
  const bloc = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)) >>> 0, 8 + d.length); return b; };
  const tete = Buffer.alloc(13); tete.writeUInt32BE(n, 0); tete.writeUInt32BE(n, 4); tete[8] = 8; tete[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', tete), bloc('IDAT', deflateSync(lignes, { level: 9 })), bloc('IEND', Buffer.alloc(0))]);
}

const d = new URL('../icones/', import.meta.url); mkdirSync(d, { recursive: true });
writeFileSync(new URL('icone.svg', d), svg);
for (const [nom, n, e] of [['icone-180.png', 180, 1], ['icone-192.png', 192, 1], ['icone-512.png', 512, 1], ['icone-masque-512.png', 512, 0.84]]) writeFileSync(new URL(nom, d), png(n, e));
console.log('icônes : écrites');
