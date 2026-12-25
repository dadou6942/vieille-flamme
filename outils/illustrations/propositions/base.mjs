// Ce que les trois familles partagent.
import { fil, flamme, gonfle, source, tour } from '../pieces.mjs';

export const n = (v) => Math.round(v * 100) / 100;
/** Une bougie : pied en (x, b), sommet en y, large de l ; f : hauteur de la flamme (0 : éteinte). */
export const bougie = (x, y, b, l = 4, f = 9, o = {}) => [
  tour(`M${n(x - l / 2)} ${n(y + 0.8)}q${n(l / 2)} -1.6 ${l} 0V${b}q${n(-l / 2)} 1.4 ${-l} 0z`, 'cire', o.c ? { c: o.c } : {}),
  gonfle(`M${n(x - l / 2)} ${n(y + 0.6)}q${n(l / 2)} -1.5 ${l} 0v${n(l * 0.7)}q${n(-l * 0.13)} 1.8 ${n(-l * 0.26)} 0q${n(-l * 0.1)} -2 ${n(-l * 0.22)} -.6q${n(-l * 0.1)} ${n(l * 0.8)} ${n(-l * 0.3)} ${n(l * 0.55)}q${n(-l * 0.22)} ${n(-l * 0.25)} ${n(-l * 0.22)} ${n(-l * 0.8)}z`, 'cire', { sansOmbre: true }),
  ...(f ? [flamme(x + 0.1, y - 0.6, f, { eclat: o.eclat ?? 0.5, halo: o.halo ?? 0.7 })] : [fil(`M${x} ${y + 0.4}v-1.6`, 0.7, 'noir', { sansOmbre: true })]),
];
/** Pose des pièces ailleurs : k fois, puis décalées. */
export const poser = (pieces, k, x, y) => pieces.filter((p) => !p.source).map((p) => ({ ...p, vue: p.vue ? [p.vue[0] * k, p.vue[1] * k + x, p.vue[2] * k + y] : [k, x, y] }));
/** La lampe de l'habitant, devant lui, d'où vient la lumière. */
export const VEILLE = source(54, 32, 13, 13);
export const NUITNOIRE = [0.045, 0.045, 0.1];
export const VIOLET = [0.32, 0.2, 0.66];
export const AUBERGINE = [0.24, 0.13, 0.42];
export const NUIT = [0.15, 0.19, 0.5];
