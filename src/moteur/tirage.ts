import { ESCORTE, SIEGE } from '../donnees/buts';
import { COFFRET } from '../donnees/lampiste';
import { TIRAGE, type FicheReverbere, type Quartier } from '../donnees/quartier';
import type { Alea } from './alea';
import { ecartSegment } from './geometrie';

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

/** Cinq lampes parmi toutes les places du quartier, ou moins pour une nuit courte. Toujours une ronde comparable à celle de la première nuit. */
export function tirerLampes(q: Quartier, alea: Alea, nombre: number = TIRAGE.lampes): FicheReverbere[] {
  const T = TIRAGE;
  const reference = ronde(q.depart, premieres(q)) * (nombre / T.lampes);
  const loin = q.reverberes.filter((r) => ecart(r, q.depart) >= T.depart);
  for (let essai = 0; essai < 60; essai++) {
    const choix: FicheReverbere[] = [];
    for (const r of alea.tirer(loin, loin.length)) {
      if (choix.length < nombre && choix.every((c) => ecart(c, r) >= T.ecart)) choix.push(r);
    }
    const part = ronde(q.depart, choix) / reference;
    if (choix.length === nombre && part >= T.ronde[0] && part <= T.ronde[1]) return choix;
  }
  return premieres(q).slice(0, nombre);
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

/** Le chemin de Lou : cinq lampes, dans l'ordre, et la dernière est à sa porte, loin du départ. Une nuit courte la prend plus près de chez elle. */
export function tirerTraversee(q: Quartier, alea: Alea, nombre: number = TIRAGE.lampes): FicheReverbere[] {
  const E = ESCORTE;
  const part = nombre / TIRAGE.lampes;
  let mieux: FicheReverbere[] = premieres(q).slice(0, nombre);
  let ecartMieux = Infinity;
  for (let essai = 0; essai < 120; essai++) {
    const chemin: FicheReverbere[] = [];
    let ici: Point = q.depart;
    let total = 0;
    while (chemin.length < nombre) {
      const porte = chemin.length === nombre - 1;
      const suite = q.reverberes.filter((r) => {
        const d = ecart(r, ici);
        return d >= E.etape[0] && d <= E.etape[1] && chemin.every((c) => ecart(c, r) >= E.ecart) && (!porte || ecart(r, q.depart) >= E.loin * part);
      });
      if (!suite.length) break;
      const r = suite[alea.entier(suite.length)]!;
      total += ecart(ici, r);
      chemin.push(r);
      ici = r;
    }
    if (chemin.length < nombre) continue;
    const hors = Math.max(0, E.chemin[0] * part - total, total - E.chemin[1] * part);
    if (hors < ecartMieux) {
      mieux = chemin;
      ecartMieux = hors;
    }
    if (!hors) break;
  }
  return mieux;
}

/** Ce qui se trouve à portée d'un chemin, sans trop s'en écarter. */
export function leLong(chemin: readonly Point[], choses: readonly Point[]): Point[] {
  const loin = (c: Point): number => Math.min(...chemin.slice(1).map((b, i) => ecartSegment(c.x, c.y, chemin[i]!.x, chemin[i]!.y, b.x, b.y)));
  const tri = [...choses].sort((a, b) => loin(a) - loin(b));
  return tri.filter((c, i) => i < COFFRET.nombre + 1 || loin(c) < ESCORTE.compagnie);
}

/** Où attend l'huile de la Grande Lampe : à bonne distance d'elle, et jamais deux fois de suite du même côté. */
export function tirerJarres(q: Quartier, lampe: Point, alea: Alea): FicheReverbere[] {
  const J = SIEGE.jarre;
  const possibles = q.reverberes.filter((r) => ecart(r, lampe) >= J.distance[0] && ecart(r, lampe) <= J.distance[1]);
  const angle = (r: Point): number => Math.atan2(r.y - lampe.y, r.x - lampe.x);
  const choix: FicheReverbere[] = [];
  let reste = alea.tirer(possibles, possibles.length);
  while (reste.length) {
    const avant = choix.at(-1);
    const r = reste.find((k) => !avant || Math.cos(angle(k) - angle(avant)) < Math.cos(J.ecart)) ?? reste[0]!;
    choix.push(r);
    reste = reste.filter((k) => k !== r);
  }
  return choix;
}
