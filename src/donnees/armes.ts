/** La lanterne tire toute seule sur ce qui entre dans son cercle. */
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

/** La Grande Flambée, niveau par niveau : un cercle de feu qui part tout seul. */
export const FLAMBEE = [
  { delai: 7, degats: 18, rayon: 120, recul: 210 },
  { delai: 6, degats: 26, rayon: 135, recul: 220 },
  { delai: 5, degats: 36, rayon: 150, recul: 230 },
  { delai: 4, degats: 48, rayon: 165, recul: 240 },
] as const;
