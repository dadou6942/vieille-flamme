/** Le Lampiste : une VIE qu'on perd, une FLAMME qu'on remplit et qu'on dépense. */
export const JOUEUR = {
  vie: 100,
  vitesse: 122,
  rayon: 11,
  /** Répit après un coup (s). */
  repit: 0.7,
  /** Distance d'attraction puis de ramassage de la cire. */
  aimant: 80,
  ramassage: 17,
  /** Sous cette part de vie, le cœur s'entend et la jauge bat. */
  seuilAlerte: 0.3,
} as const;

/** Le halo est la portée de la lanterne. Il ne se referme jamais. */
export const HALO = { rayon: 172 } as const;

export const FLAMME = {
  max: 100,
  /** Assez pour goûter vite au premier embrasement. */
  depart: 45,
  /** Flamme gagnée par goutte de cire. */
  parCire: 3,
  /** Tant qu'on la garde pleine, la lanterne tire plus vite. */
  ardeur: 1.25,
} as const;

/** Flamme pleine + pouce levé : tout ce qui est proche s'embrase, et la flamme retombe à zéro. */
export const EMBRASEMENT = {
  rayon: 205,
  degats: 60,
  recul: 300,
  /** Lancé dans le cercle d'un réverbère, il avance l'allumage d'autant. */
  avanceReverbere: 0.2,
} as const;

/** Les Mains de suie : la Nuit pousse sous les pieds de qui ne bouge plus. */
export const MAINS = {
  /** Rester dans ce rayon compte comme ne pas bouger. */
  ecart: 30,
  patience: 2.6,
  /** Temps entre l'avertissement au sol et la frappe (s). */
  preavis: 0.95,
  intervalle: 1.5,
  rayon: 36,
  degats: 13,
  /** Rien dans les premières secondes d'une nuit : on lit, on comprend. */
  sursis: 12,
} as const;

/** Cire nécessaire pour passer du niveau n au niveau n+1. */
export const cirePourNiveau = (niveau: number): number => {
  const n = niveau - 1;
  return Math.round(5 + 3.5 * n + 0.9 * n * n);
};
