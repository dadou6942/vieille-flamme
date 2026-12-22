export type TypeEnnemi = 'rampant' | 'moucheur' | 'mime';

export interface FicheEnnemi {
  vie: number;
  vitesse: number;
  rayon: number;
  /** Flamme arrachée au contact. */
  morsure: number;
  /** Délai entre deux morsures du même ennemi (s). */
  delaiMorsure: number;
  /** Gouttes de cire lâchées. */
  cire: number;
  /** Résistance au recul (1 = normal, 0 = immobile). */
  recul: number;
}

export const ENNEMIS: Record<TypeEnnemi, FicheEnnemi> = {
  rampant: { vie: 10, vitesse: 50, rayon: 11, morsure: 4, delaiMorsure: 0.9, cire: 1, recul: 1 },
  moucheur: { vie: 26, vitesse: 76, rayon: 12, morsure: 5, delaiMorsure: 1, cire: 3, recul: 0.5 },
  mime: { vie: 120, vitesse: 86, rayon: 15, morsure: 13, delaiMorsure: 1.1, cire: 10, recul: 0.15 },
};

/** Le Moucheur : il approche, inspire, puis fonce pour souffler la flamme. */
export const MOUCHEUR = {
  distanceCharge: 178,
  inspiration: 0.8,
  /** Fin de l'inspiration où la direction est verrouillée : la fenêtre d'esquive. */
  verrou: 0.3,
  vitesseCharge: 440,
  dureeCharge: 0.46,
  souffle: 13,
  essoufflement: 1.5,
} as const;

/** Le Mime : une fausse lueur. On le reconnaît parce qu'il cligne. */
export const MIME = {
  distanceReveil: 96,
  dureeReveil: 0.65,
  /** Distance à laquelle sa fausse lueur apparaît au bord de l'écran. */
  distanceLeurre: 760,
  /** Il cligne deux fois toutes les N secondes. */
  periodeClignement: 3.4,
} as const;

/** Endurcissement des ombres : vie × (1 + parMinute × minutes + parReverbere × allumés). */
export const ENDURCISSEMENT = { parMinute: 0.3, parReverbere: 0.14 } as const;

export const PLAFOND_ENNEMIS = 300;
