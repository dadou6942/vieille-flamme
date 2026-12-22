export type TypeEnnemi = 'rampant' | 'moucheur' | 'mime';

export interface FicheEnnemi {
  vie: number;
  vitesse: number;
  rayon: number;
  /** Vie arrachée au contact. */
  morsure: number;
  /** Délai entre deux morsures du même ennemi (s). */
  delaiMorsure: number;
  /** Gouttes de cire lâchées. */
  cire: number;
  /** Résistance au recul (1 = normal, 0 = immobile). */
  recul: number;
}

export const ENNEMIS: Record<TypeEnnemi, FicheEnnemi> = {
  rampant: { vie: 10, vitesse: 52, rayon: 11, morsure: 7, delaiMorsure: 0.9, cire: 1, recul: 1 },
  moucheur: { vie: 26, vitesse: 76, rayon: 12, morsure: 7, delaiMorsure: 1, cire: 3, recul: 0.5 },
  mime: { vie: 120, vitesse: 86, rayon: 15, morsure: 15, delaiMorsure: 1.1, cire: 10, recul: 0.15 },
};

/** Le Moucheur : il approche, inspire, puis fonce. Son souffle blesse ET mouche une part de la flamme. */
export const MOUCHEUR = {
  distanceCharge: 178,
  inspiration: 0.8,
  /** Fin de l'inspiration où la direction est verrouillée : la fenêtre d'esquive. */
  verrou: 0.3,
  vitesseCharge: 440,
  dureeCharge: 0.46,
  souffle: 14,
  flammeMouchee: 25,
  essoufflement: 1.5,
  /** Jamais plus de charges à la fois : un danger qu'on lit, pas un harcèlement. */
  simultanes: 2,
} as const;

/** Le Mime : un faux réverbère. On le reconnaît parce que sa lueur cligne. */
export const MIME = {
  distanceReveil: 96,
  dureeReveil: 0.65,
  /** Distance à laquelle sa fausse lueur apparaît au bord de l'écran. */
  distanceLeurre: 760,
  /** Il cligne deux fois toutes les N secondes. */
  periodeClignement: 3.4,
} as const;

/** Endurcissement des ombres : vie × (1 + parMinute × minutes + parReverbere × allumés). */
export const ENDURCISSEMENT = { parMinute: 0.35, parReverbere: 0.18 } as const;

export const PLAFOND_ENNEMIS = 300;
