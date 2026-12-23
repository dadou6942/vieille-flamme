/** Un pan entier d'une image, en part de sa taille, et la pente qu'il a : un versant, une façade. */
export interface Pan { x0: number; y0: number; x1: number; y1: number; px: number; py: number; lustre: number }

/** Comment un dessin prend la lumière. Sans carte graphique, personne ne lit ces fiches. */
export interface Matiere {
  genre: 'pierre' | 'corps' | 'flaque';
  /** Pixels par unité du monde. */
  echelle: number;
  force?: number;
  /** 0 mat, 1 mouillé. */
  lustre?: number;
  /** Le motif se répète d'un bord à l'autre. */
  raccord?: boolean;
  pans?: Pan[];
}

const FICHES = new WeakMap<HTMLCanvasElement, Matiere>();

export function declarer(toile: HTMLCanvasElement, m: Matiere): HTMLCanvasElement {
  FICHES.set(toile, m);
  return toile;
}

export const matiereDe = (toile: HTMLCanvasElement): Matiere | undefined => FICHES.get(toile);

/** Vrai quand la carte graphique tient le pinceau : les silhouettes n'ont alors pas besoin de leurs liserés peints. */
export const CARTE = { active: false };
