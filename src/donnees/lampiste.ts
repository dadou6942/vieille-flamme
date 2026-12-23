/** Le Lampiste. Trois choses à savoir : le cœur est ta vie, le cercle est ta portée, la cire fait monter de niveau. */
export const JOUEUR = {
  vie: 100,
  vitesse: 122,
  rayon: 11,
  /** Répit après un coup (s). */
  repit: 0.8,
  /** Distance d'attraction puis de ramassage de la cire. */
  aimant: 80,
  ramassage: 17,
  /** Sous cette part de vie, le cœur s'entend et la jauge bat. */
  seuilAlerte: 0.3,
} as const;

/** Le halo est la portée de la lanterne. Il ne se referme jamais. */
export const HALO = { rayon: 172 } as const;

/** Une fiole d'huile, par terre. Marcher dessus embrase tout autour ; tant qu'on n'y touche pas, elle attend. */
export const FIOLE = {
  /** Distance à laquelle on la brise. */
  ramassage: 22,
  rayon: 215,
  degats: 70,
  recul: 300,
  /** Au-delà, les plus anciennes disparaissent. */
  maximum: 8,
} as const;

/** Un coffret de lampiste, caché dans un recoin : une amélioration offerte. */
export const COFFRET = {
  nombre: 3,
  ramassage: 26,
  /** Distance à laquelle sa lueur se devine au bord de l'écran. */
  lueur: 620,
  /** Chances qu'il renferme deux flammes au moins, puis trois : autant de cartes à prendre. */
  deux: 0.36,
  trois: 0.1,
} as const;

/** Une arme qui évolue souffle tout ce qui l'entoure. */
export const EVOLUTION = { rayon: 330, degats: 90, recul: 340, fige: 1.1 } as const;

/** Cire nécessaire pour passer du niveau n au niveau n+1. */
export const cirePourNiveau = (niveau: number): number => {
  const n = niveau - 1;
  return Math.round(5 + 3.2 * n + 0.62 * n * n);
};
