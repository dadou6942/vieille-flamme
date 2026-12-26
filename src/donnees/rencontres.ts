/** Ce qu'on croise dans une nuit, une fois ou deux : une procession, un marchand. */
export const RENCONTRES = {
  /** Chance que les deux viennent la même nuit. */
  deux: 0.45,
} as const;

/**
 * La procession : cinq pleureuses mènent un coffret à travers le quartier. Elles ne voient rien, on ne peut pas les frapper.
 * Prendre le coffret les change en Veuves. Les accompagner un moment, et elles le laissent.
 */
export const PROCESSION = {
  /** Quand elle peut paraître (s). */
  debut: [70, 190],
  pleureuses: 5,
  /** Place du coffret dans la file, et écart entre deux pas. */
  rang: 2,
  ecart: 34,
  vitesse: 34,
  /** Distance d'où elle vient. */
  distance: 380,
  /** Longueur du chemin avant de se perdre dans la Nuit. */
  chemin: 1500,
  ramassage: 24,
  /** Rester à cette distance du coffret rallume leurs cierges, un par un. */
  escorte: 105,
  dureeEscorte: 13,
  veuves: 4,
} as const;

export type IdOffre = 'flamme' | 'souffle' | 'veille' | 'plan' | 'fioles';

export interface FicheOffre {
  nom: string;
  effet: string;
  /** Le même effet, acheté entre deux nuits d'une expédition. */
  halte?: string;
  /** Prix en vie. `toujours` : pris sur la vie maximale, jusqu'à l'aube, ou jusqu'au bout de l'expédition. */
  prix: number;
  toujours?: true;
}

/** Le marchand attend sous un porche. Il ne prend qu'une monnaie : la vie. */
export const OFFRES: Record<IdOffre, FicheOffre> = {
  flamme: { nom: 'Une flamme', effet: 'Une amélioration, tout de suite', prix: 35 },
  souffle: { nom: 'Un souffle de rechange', effet: 'Si tu tombes, tu te relèves une fois', prix: 25, toujours: true },
  veille: { nom: 'Une heure de veille', effet: 'La prochaine lampe prend deux fois plus vite', prix: 25 },
  plan: { nom: 'Un plan à moitié brûlé', effet: 'Tous les coffres de la nuit, et un de plus', halte: 'Les coffres de la prochaine nuit, et un de plus', prix: 20 },
  fioles: { nom: 'Trois fioles', effet: 'Posées à tes pieds, à briser quand tu veux', halte: 'À tes pieds dans la prochaine nuit, à briser quand tu veux', prix: 20 },
};
export const IDS_OFFRES = Object.keys(OFFRES) as IdOffre[];

export const MARCHAND = {
  offres: 3,
  /** Quand il s'installe (s), et à quelle distance on l'aborde. */
  debut: [45, 130],
  abord: 42,
  /** Il faut s'éloigner d'autant pour qu'il propose de nouveau. */
  retour: 90,
  /** Distance à laquelle sa lanterne, ou le cortège, se devine au bord de l'écran. */
  lueur: 760,
} as const;
