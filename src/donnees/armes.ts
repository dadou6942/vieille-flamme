/**
 * Étape 1 : une seule arme, la lanterne.
 * Elle ne vise que ce qu'elle éclaire : un petit halo, c'est aussi une petite portée.
 */
export const LANTERNE = {
  degats: 10,
  cadence: 0.66,
  braises: 1,
  vitesse: 340,
  rayon: 6,
  /** Écart angulaire entre deux braises sans cible propre (rad). */
  eventail: 0.2,
  recul: 90,
} as const;

/** La Grande Flambée, par niveau : une onde de feu payée en flamme. */
export const FLAMBEE = [
  { degats: 34, rayon: 135, cout: 6, delai: 7.5 },
  { degats: 52, rayon: 155, cout: 7, delai: 6.6 },
  { degats: 78, rayon: 180, cout: 8, delai: 5.8 },
] as const;

/** Elle attend qu'il y ait assez d'ombres pour que le sacrifice en vaille la peine. */
export const FLAMBEE_OMBRES_MIN = 4;
