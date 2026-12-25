import type { Quartier, Rond } from '../donnees/quartier';
import type { Rect } from './geometrie';

/** Côté d'un carreau, et ce qu'on regarde autour : bien plus que ce dont un mur peut repousser quelqu'un en un pas. */
const CARREAU = 100;
const MARGE = 100;

interface Carreau { rects: Rect[]; ronds: Rond[] }

/**
 * Ce qui arrête les pas, rangé par carreau. Trois cents ombres interrogeaient chacune les cinquante murs du quartier, à chaque pas :
 * elles ne regardent plus que ceux d'à côté, dans le même ordre.
 */
export class Abords {
  private readonly colonnes: number;
  private readonly lignes: number;
  private readonly carreaux: Carreau[];

  constructor(largeur: number, hauteur: number, rects: readonly Rect[], ronds: readonly Rond[]) {
    this.colonnes = Math.ceil(largeur / CARREAU);
    this.lignes = Math.ceil(hauteur / CARREAU);
    this.carreaux = Array.from({ length: this.colonnes * this.lignes }, (_, i) => {
      const x0 = (i % this.colonnes) * CARREAU - MARGE;
      const y0 = Math.floor(i / this.colonnes) * CARREAU - MARGE;
      const cote = CARREAU + 2 * MARGE;
      return {
        rects: rects.filter((r) => r.x < x0 + cote && r.x + r.l > x0 && r.y < y0 + cote && r.y + r.h > y0),
        ronds: ronds.filter((r) => r.x - r.r < x0 + cote && r.x + r.r > x0 && r.y - r.r < y0 + cote && r.y + r.r > y0),
      };
    });
  }

  /** Ce qui peut toucher quelqu'un qui se tient là. */
  pres(x: number, y: number): Carreau {
    const c = Math.min(this.colonnes - 1, Math.max(0, Math.floor(x / CARREAU)));
    const l = Math.min(this.lignes - 1, Math.max(0, Math.floor(y / CARREAU)));
    return this.carreaux[l * this.colonnes + c]!;
  }
}

const connus = new Map<string, Abords>();
/** Un quartier ne change pas : une fois rangé, il l'est pour toutes les nuits. */
export function abordsDe(q: Quartier, obstacles: readonly Rect[], fixes: readonly Rond[]): Abords {
  let a = connus.get(q.id);
  if (!a) connus.set(q.id, (a = new Abords(q.largeur, q.hauteur, obstacles, fixes)));
  return a;
}
