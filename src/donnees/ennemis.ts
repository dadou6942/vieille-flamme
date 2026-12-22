export type TypeEnnemi = 'rampant' | 'moucheur' | 'mime' | 'veuve' | 'ancien' | 'veilleur';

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
  /** Chance de lâcher une fiole d'huile (0 à 1). */
  fiole: number;
  /** Résistance au recul (1 = normal, 0 = immobile). */
  recul: number;
}

export const ENNEMIS: Record<TypeEnnemi, FicheEnnemi> = {
  rampant: { vie: 10, vitesse: 52, rayon: 11, morsure: 5, delaiMorsure: 0.9, cire: 1, fiole: 0.006, recul: 1 },
  moucheur: { vie: 26, vitesse: 76, rayon: 12, morsure: 7, delaiMorsure: 1, cire: 3, fiole: 0.12, recul: 0.5 },
  mime: { vie: 120, vitesse: 86, rayon: 15, morsure: 12, delaiMorsure: 1.1, cire: 10, fiole: 1, recul: 0.15 },
  veuve: { vie: 34, vitesse: 46, rayon: 13, morsure: 6, delaiMorsure: 1, cire: 4, fiole: 0.12, recul: 0.4 },
  ancien: { vie: 190, vitesse: 42, rayon: 25, morsure: 11, delaiMorsure: 1, cire: 14, fiole: 1, recul: 0.08 },
  veilleur: { vie: 9200, vitesse: 50, rayon: 30, morsure: 14, delaiMorsure: 1.2, cire: 0, fiole: 0, recul: 0 },
};

/** Le Moucheur : il approche, inspire, puis fonce. Il ne charge jamais qui se tient près d'un réverbère. */
export const MOUCHEUR = {
  distanceCharge: 178,
  inspiration: 0.8,
  /** Fin de l'inspiration où la direction est verrouillée : la fenêtre d'esquive. */
  verrou: 0.3,
  vitesseCharge: 440,
  dureeCharge: 0.46,
  souffle: 14,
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

/** La Veuve de suie : elle garde ses distances et pleure. Ses larmes sont lentes, et la lumière d'un réverbère les sèche. */
export const VEUVE = {
  /** Elle s'arrête à cette distance, juste au-delà du cercle de départ. */
  distance: 205,
  portee: 330,
  /** Temps entre deux larmes, et temps où elle lève son voile avant de pleurer (s). */
  delai: 3.4,
  preavis: 0.7,
  vitesseLarme: 112,
  rayonLarme: 8,
  dureeLarme: 4,
  degats: 9,
  /** Jamais plus à la fois. */
  maximum: 5,
} as const;

/** Un Ancien vient de temps en temps : gros, lent, et bien rempli. */
export const ANCIEN = { premier: 110, intervalle: 55 } as const;

/** Endurcissement des ombres : vie × (1 + parMinute × minutes + parReverbere × allumés). */
export const ENDURCISSEMENT = { parMinute: 0.3, parReverbere: 0.15 } as const;

/**
 * Le Veilleur Creux. Il vient quand la cinquième lampe prend, et fait sa ronde vers toi.
 * Tous ses coups s'annoncent au sol. La lumière d'un réverbère allumé le brûle : il y perd plus de vie.
 */
export const VEILLEUR = {
  /** Silence avant son arrivée, puis durée de son entrée (s). */
  attente: 2.6,
  entree: 2.4,
  distance: 220,
  /** Dégâts reçus en plus à portée d'une lampe allumée. */
  brulure: 0.5,
  /** Débit des ombres ordinaires pendant le combat. */
  debit: 0.35,
  /** Part de vie où commencent la deuxième et la troisième phase. */
  phases: [0.66, 0.33],
  /** Repos entre deux gestes, par phase (s). */
  repos: [1.9, 1.5, 1.1],
  fauche: { portee: 205, demi: 0.78, preavis: 1.05, degats: 20, proche: 215 },
  suie: { nombre: [3, 4, 6], rayon: 50, preavis: 1.15, intervalle: 0.42, degats: 13 },
  creux: { rayon: 190, preavis: 2.1, attraction: 42, degats: 24 },
  appel: { nombre: [0, 7, 10], duree: 1.1 },
} as const;

export const PLAFOND_ENNEMIS = 300;
