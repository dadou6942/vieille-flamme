import type { Regard } from './effets';
import type { Pinceau } from './outils';

/** Ce qu'un quartier ajoute à la rue : au sol, debout parmi les passants, et ce qui y luit. */
export interface Lieu {
  sol(R: Regard): void;
  /** `ajouter(y, f)` : ce qui se tient debout, trié par profondeur avec tout le reste. */
  debout(R: Regard, ajouter: (y: number, f: (c: Pinceau) => void) => void): void;
  lueurs(R: Regard): void;
}
