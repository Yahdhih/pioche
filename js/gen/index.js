import compil from './compil.js';
import mpna from './mpna.js';
import ppcs from './ppcs.js';
import aoc from './aoc.js';
import quant from './qubits.js';   // surtout pas « quant.js » : les bloqueurs de publicité l'arrêtent
import ism from './ism.js';
import { alea } from './outils.js';

// En réserve avec leurs cours : par.js (par), dda.js (dda), divers.js (cuda, csc, edp, immc), qiskit.js (qiskit).
export const GEN = { ...compil, ...mpna, ...ppcs, ...aoc, ...quant, ...ism };

export function fabriquer(nom, graine, dur = false) {
  const q = GEN[nom](alea(graine, dur));
  q.gen = nom; q.graine = graine; q.id = 'gen:' + nom;
  return q;
}
