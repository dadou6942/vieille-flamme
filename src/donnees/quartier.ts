export type TypeBatiment = 'maison' | 'halle' | 'eglise';

export interface Batiment {
  x: number;
  y: number;
  l: number;
  h: number;
  type: TypeBatiment;
}

export interface Rond {
  x: number;
  y: number;
  r: number;
  type: 'arbre' | 'puits';
}

export interface FicheReverbere {
  x: number;
  y: number;
  nom: string;
  /** Phrase dite quand il se rallume. */
  murmure: string;
}

const m = (x: number, y: number, l: number, h: number, type: TypeBatiment = 'maison'): Batiment => ({ x, y, l, h, type });

/** Le quartier des Cendres : larges places, rues qui se referment, une église au nord. */
export const QUARTIER = {
  nom: 'Le quartier des Cendres',
  largeur: 2200,
  hauteur: 2600,
  depart: { x: 1100, y: 2270 },

  batiments: [
    // sud
    m(120, 2080, 300, 240), m(560, 2060, 260, 300), m(1400, 2100, 320, 260), m(1860, 2040, 220, 380),
    // faubourg
    m(760, 1600, 300, 250), m(1200, 1700, 260, 220), m(1640, 1640, 340, 220), m(100, 1260, 240, 260),
    // milieu
    m(520, 1180, 320, 240), m(980, 1120, 280, 300, 'halle'), m(1380, 940, 200, 180), m(1920, 1000, 200, 220),
    m(1360, 1430, 180, 170),
    // haut
    m(140, 780, 300, 260), m(620, 760, 240, 220), m(1080, 700, 260, 220), m(1560, 560, 300, 220), m(1980, 640, 160, 200),
    // nord
    m(770, 50, 420, 220, 'eglise'), m(140, 300, 280, 260), m(480, 110, 180, 220), m(1320, 160, 240, 260), m(1700, 120, 320, 240),
  ] as Batiment[],

  ronds: [
    { x: 1810, y: 1400, r: 27, type: 'puits' },
    { x: 260, y: 1880, r: 12, type: 'arbre' }, { x: 610, y: 1900, r: 12, type: 'arbre' },
    { x: 950, y: 2140, r: 12, type: 'arbre' }, { x: 1260, y: 2130, r: 12, type: 'arbre' },
    { x: 1800, y: 1960, r: 12, type: 'arbre' }, { x: 420, y: 1420, r: 12, type: 'arbre' },
    { x: 1500, y: 1250, r: 12, type: 'arbre' }, { x: 1140, y: 1010, r: 12, type: 'arbre' },
    { x: 780, y: 360, r: 12, type: 'arbre' }, { x: 1230, y: 350, r: 12, type: 'arbre' },
    { x: 720, y: 560, r: 12, type: 'arbre' }, { x: 1220, y: 580, r: 12, type: 'arbre' },
    { x: 1960, y: 480, r: 12, type: 'arbre' }, { x: 520, y: 660, r: 12, type: 'arbre' },
  ] as Rond[],

  reverberes: [
    { x: 430, y: 1700, nom: 'Quai des Cendres', murmure: 'Derrière un volet, quelqu’un a cessé de pleurer.' },
    { x: 1690, y: 1260, nom: 'Place du Puits-aux-Noms', murmure: 'Les pavés se souviennent d’avoir été tièdes.' },
    { x: 980, y: 450, nom: 'Parvis de Sainte-Veille', murmure: 'La cloche n’a pas sonné. Elle a respiré.' },
  ] as FicheReverbere[],

  /** Les fausses lueurs. */
  mimes: [
    { x: 1130, y: 1550 }, { x: 470, y: 1090 }, { x: 1470, y: 860 }, { x: 1560, y: 1980 },
  ],
};

export const REVERBERE = {
  /** Rayon où il faut tenir pour le rallumer. */
  rayonTenue: 92,
  /** Durée selon le nombre déjà allumés (s). Un embrasement sur place l'écourte. */
  duree: [18, 25, 32],
  /** Vitesse à laquelle l'effort se perd si l'on s'éloigne (part par seconde). */
  oubli: 0.035,
  /** La lumière naissante aide déjà : ralenti et brûlure, proportionnels au progrès. */
  naissance: { rayon: 130, ralenti: 0.3, brulure: 6 },
  /** Le souffle au moment où il se rallume, et la vie qu'il rend. */
  souffle: { rayon: 280, degats: 90, recul: 230, vie: 25 },

  /** Une fois allumé : un refuge, tant que sa réserve dure. On y souffle, on ne s'y installe pas. */
  refuge: {
    rayon: 150,
    brulure: 7,
    ralenti: 0.45,
    /** Vie rendue par seconde. */
    soin: 4,
    /** Secondes de protection avant que la lampe ne faiblisse, et recharge par seconde d'absence. */
    reserve: 9,
    recharge: 0.2,
  },
} as const;
