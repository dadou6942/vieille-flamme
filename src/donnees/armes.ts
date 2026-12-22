/** Étape 1 : une seule arme, la lanterne. Elle vise ce qui entre dans son halo. */
export const LANTERNE = {
  degats: 10,
  cadence: 0.66,
  braises: 1,
  vitesse: 360,
  rayon: 6,
  /** Écart angulaire entre deux braises sans cible propre (rad). */
  eventail: 0.2,
  recul: 90,
} as const;
