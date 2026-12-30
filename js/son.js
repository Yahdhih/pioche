// Trois petits sons fabriqués sur place. Coupés par défaut.
let ctx = null, actif = false;
export const reglerSon = b => { actif = b; if (b) { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.(); } };
const note = (f, t, d, v = 0.08, type = 'triangle') => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + d); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + d); };
const choc = (d, f, v) => { const n = ctx.sampleRate * d | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; g.gain.value = v; s.connect(l).connect(g).connect(ctx.destination); s.start(); };
const SONS = {
  perfore: () => { choc(0.05, 1900, 0.5); choc(0.09, 380, 0.5); }, juste: () => { note(660, 0, 0.12); note(990, 0.08, 0.2); }, faux: () => note(150, 0, 0.22, 0.1),
  coffre: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.07, 0.25)), carte: () => choc(0.12, 2600, 0.16)
};
export const son = n => { if (actif && ctx) try { SONS[n]?.(); } catch { /* sans son, tant pis */ } };
