import { AMELIORATIONS, IDS_AMELIORATIONS, type Effets, type IdAmelioration } from '../donnees/ameliorations';
import { LANTERNE } from '../donnees/armes';
import { EMBRASEMENT, FLAMME, HALO, JOUEUR } from '../donnees/lampiste';

export type Niveaux = Record<IdAmelioration, number>;

export interface Statistiques {
  braises: number;
  degats: number;
  /** Rayon du halo, et donc portée de la lanterne. */
  halo: number;
  ralentiHalo: number;
  flammeParCire: number;
  embrasement: { degats: number; rayon: number };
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
    flammeParCire: FLAMME.parCire * (1 + total('gainFlamme')),
    embrasement: {
      degats: EMBRASEMENT.degats * (1 + total('degatsEmbrasement')),
      rayon: EMBRASEMENT.rayon * (1 + total('rayonEmbrasement')),
    },
    vieMax: JOUEUR.vie + total('vieMax'),
    vitesse: JOUEUR.vitesse,
  };
}
