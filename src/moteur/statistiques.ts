import type { Niveaux } from '../donnees/ameliorations';
import { HALO, JOUEUR } from '../donnees/lampiste';
import { IDS_PASSIFS, PASSIFS, type Effets } from '../donnees/passifs';
import { IDS_TALENTS, TALENTS, type RangsTalents } from '../donnees/talents';

export interface Statistiques {
  /** Multiplicateurs communs à toutes les armes. */
  degats: number;
  cadence: number;
  /** Rayon du cercle, et donc portée de la lanterne. */
  halo: number;
  /** Agrandissement de tout ce que font les armes (1 = taille d'origine). */
  zone: number;
  vieMax: number;
  vitesse: number;
  aimant: number;
  cire: number;
  /** Vitesse à laquelle un réverbère prend. */
  tenue: number;
}

/** `enPlus` : ce qu'on porte d'une nuit à l'autre, et ce que la nuit y ajoute. */
export function calculerStatistiques(niveaux: Niveaux, talents?: RangsTalents, enPlus: Effets = {}): Statistiques {
  const total = (cle: keyof Effets): number =>
    (enPlus[cle] ?? 0) +
    IDS_PASSIFS.reduce((s, id) => s + (PASSIFS[id].effets[cle] ?? 0) * niveaux[id], 0) +
    (talents ? IDS_TALENTS.reduce((s, id) => s + (TALENTS[id].effets?.[cle] ?? 0) * talents[id], 0) : 0);
  const zone = 1 + total('portee');
  return {
    degats: 1 + total('degats'),
    cadence: 1 + total('cadence'),
    halo: HALO.rayon * zone,
    zone,
    vieMax: JOUEUR.vie + total('vieMax'),
    vitesse: JOUEUR.vitesse * (1 + total('vitesse')),
    aimant: JOUEUR.aimant * (1 + total('aimant')),
    cire: 1 + total('cire'),
    tenue: 1 + total('tenue'),
  };
}
