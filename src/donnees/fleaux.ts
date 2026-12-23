/* Le danger propre à chaque quartier : ce que la rue elle-même fait à ceux qui passent. */

/** Les Canaux : l'eau monte à heures fixes, et des mains en sortent. */
export const MAREE = {
  /** Première montée, puis d'une montée à la suivante (s). */
  premier: 38,
  periode: 44,
  /** Annonce, montée, plein, descente (s). */
  annonce: 3,
  montee: 3.5,
  haute: 10,
  descente: 3,
  /** Largeur de quai que l'eau recouvre. */
  berge: 74,
  /** On y marche moins vite, les ombres aussi. */
  ralenti: 0.3,
  /** Eau basse, seul qui longe le bord les réveille. */
  bord: 38,
  /** Secondes au bord de l'eau avant la première main, puis d'une main à l'autre : eau basse, eau haute. */
  patience: [1.3, 0.7],
  intervalle: [2.6, 1.5],
  main: { rayon: 40, preavis: 0.95, degats: 10, ombres: 60 },
} as const;

/** La Gare morte : des trains que plus personne n'attend, à l'heure. */
export const TRAIN = {
  premier: 32,
  periode: 34,
  /** Les rails chantent avant le passage (s). */
  annonce: 4,
  vitesse: 1050,
  longueur: 820,
  /** Demi-largeur de la voie. */
  demi: 34,
  degats: 28,
  ombres: 500,
  grands: 320,
  audible: 520,
} as const;

/** Le Champ des cloches : elles écoutent ce qui tombe près d'elles, et finissent par répondre. */
export const BOURDONS = {
  /** Distance à laquelle une cloche entend tomber une ombre, et combien il lui en faut. */
  ecoute: 230,
  seuil: 9,
  repos: 7,
  rayon: 190,
  preavis: 1.5,
  degats: 16,
  ombres: 95,
  recul: 420,
} as const;

/** Les Hauts Jardins : des statues qui ne bougent que hors de ta lumière. */
export const STATUES = {
  vitesse: 74,
  /** Elles se figent dans le cercle de lumière, et à cette distance de lui. */
  marge: 10,
  /** Elles ne viennent que de là, et rentrent chez elles si on les sème. */
  vue: 640,
  /** Pas plus de tant à la fois : les autres rentrent sur leur socle. */
  meute: 4,
  /** Assez près, elles frappent. */
  portee: 104,
  demi: 0.62,
  preavis: 1.15,
  repos: 3.6,
  premier: 1.4,
  degats: 14,
  ombres: 70,
  rayon: 17,
} as const;
