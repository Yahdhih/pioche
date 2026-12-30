import compil from './compil.js';
import mpna from './mpna.js';
import ppcs from './ppcs.js';
import aoc from './aoc.js';
import quant from './qubits.js';   // surtout pas « quant.js » : les bloqueurs de publicité l'arrêtent
import ism from './ism.js';
import par from './par.js';
import dda from './dda.js';
import divers from './divers.js';
import { alea } from './outils.js';

export const GEN = { ...compil, ...mpna, ...ppcs, ...aoc, ...quant, ...ism, ...par, ...dda, ...divers };

export function fabriquer(nom, graine, dur = false) {
  const q = GEN[nom](alea(graine, dur));
  q.gen = nom; q.graine = graine; q.id = 'gen:' + nom;
  return q;
}
