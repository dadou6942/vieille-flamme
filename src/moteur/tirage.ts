import { TIRAGE, type FicheReverbere, type Quartier } from '../donnees/quartier';
import type { Alea } from './alea';

interface Point { x: number; y: number }

const ecart = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Longueur de la ronde qui va toujours à la lampe la plus proche. */
export function ronde(depart: Point, lampes: readonly Point[]): number {
  const reste = [...lampes];
  let ici = depart;
  let total = 0;
  while (reste.length) {
    reste.sort((a, b) => ecart(a, ici) - ecart(b, ici));
    const suivante = reste.shift()!;
    total += ecart(ici, suivante);
    ici = suivante;
  }
  return total;
}

const premieres = (q: Quartier): FicheReverbere[] => q.reverberes.slice(0, TIRAGE.lampes);

/** Cinq lampes parmi toutes les places du quartier. Toujours une ronde comparable à celle de la première nuit. */
export function tirerLampes(q: Quartier, alea: Alea): FicheReverbere[] {
  const T = TIRAGE;
  const reference = ronde(q.depart, premieres(q));
  const loin = q.reverberes.filter((r) => ecart(r, q.depart) >= T.depart);
  for (let essai = 0; essai < 60; essai++) {
    const choix: FicheReverbere[] = [];
    for (const r of alea.tirer(loin, loin.length)) {
      if (choix.length < T.lampes && choix.every((c) => ecart(c, r) >= T.ecart)) choix.push(r);
    }
    const part = ronde(q.depart, choix) / reference;
    if (choix.length === T.lampes && part >= T.ronde[0] && part <= T.ronde[1]) return choix;
  }
  return premieres(q);
}

/** Les Mimes se tiennent là où une lampe aurait pu être. */
export function tirerMimes(q: Quartier, lampes: readonly Point[], alea: Alea): Point[] {
  const choix: Point[] = [];
  for (const m of alea.tirer([...q.mimes, ...q.reverberes], q.mimes.length + q.reverberes.length)) {
    if (choix.length >= TIRAGE.mimes) break;
    if ([...lampes, ...choix, q.depart].every((c) => ecart(c, m) >= TIRAGE.ecartMime)) choix.push({ x: m.x, y: m.y });
  }
  return choix;
}
