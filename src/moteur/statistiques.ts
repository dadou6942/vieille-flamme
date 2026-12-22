import { AMELIORATIONS, IDS_AMELIORATIONS, type Effets, type IdAmelioration } from '../donnees/ameliorations';
import { LANTERNE } from '../donnees/armes';
import { HALO, JOUEUR } from '../donnees/lampiste';

export type Niveaux = Record<IdAmelioration, number>;

export interface Statistiques {
  braises: number;
  degats: number;
  /** Rayon du halo, et donc portée de la lanterne. */
  halo: number;
  ralentiHalo: number;
  /** Délai entre deux salves (s). */
  cadence: number;
  vieMax: number;
  vitesse: number;
}

export const niveauxVides = (): Niveaux =>
  Object.fromEntries(IDS_AMELIORATIONS.map((id) => [id, 0])) as Niveaux;

export function calculerStatistiques(niveaux: Niveaux): Statistiques {
  const total = (cle: keyof Effets): number =>
    IDS_AMELIORATIONS.reduce((s, id) => s + (AMELIORATIONS[id].effets[cle] ?? 0) * niveaux[id], 0);
  return {
    braises: LANTERNE.braises + total('braises'),
    degats: LANTERNE.degats * (1 + total('degats')),
    halo: HALO.rayon * (1 + total('portee')),
    ralentiHalo: total('ralenti'),
    cadence: LANTERNE.cadence / (1 + total('cadence')),
    vieMax: JOUEUR.vie + total('vieMax'),
    vitesse: JOUEUR.vitesse,
  };
}
