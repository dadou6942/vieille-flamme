import type { TypeEnnemi } from './ennemis';

/** Débit d'ombres (par seconde) et composition selon le temps. Interpolé entre deux lignes. */
export interface EtapeVague {
  t: number;
  debit: number;
  /** Part de Moucheurs parmi les apparitions (le reste : Rampants). */
  moucheurs: number;
}

export const VAGUES: EtapeVague[] = [
  { t: 0, debit: 0.5, moucheurs: 0 },
  { t: 20, debit: 1.0, moucheurs: 0 },
  { t: 45, debit: 1.4, moucheurs: 0.07 },
  { t: 90, debit: 1.9, moucheurs: 0.1 },
  { t: 150, debit: 2.7, moucheurs: 0.13 },
  { t: 220, debit: 3.8, moucheurs: 0.16 },
  { t: 300, debit: 5.5, moucheurs: 0.2 },
  { t: 420, debit: 8, moucheurs: 0.24 },
];

/** Assaut pendant qu'on rallume un réverbère, selon le nombre déjà allumés. */
export const ASSAUTS: { debit: number; moucheurs: number }[] = [
  { debit: 1.1, moucheurs: 0 },
  { debit: 1.6, moucheurs: 0.1 },
  { debit: 2.1, moucheurs: 0.15 },
];

/**
 * Une flamme qui stagne attire les Moucheurs : on ne campe pas dans la Nuit.
 * Compté tant que le joueur reste à moins de `rayon` du même endroit.
 */
export const STAGNATION = { rayon: 170, debut: 12, plein: 34, moucheurs: 0.5, debit: 0.6 } as const;

/** Où naissent les ombres, par rapport au joueur : toujours dans le noir. */
export const APPARITION = { margeHalo: 70, min: 250, max: 430, oubli: 780 } as const;

export const TYPES_VAGUE: TypeEnnemi[] = ['rampant', 'moucheur'];
