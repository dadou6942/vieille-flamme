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
  largeur: 2900,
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
    // est : les teinturiers, puis la vieille porte
    m(2250, 2180, 270, 270), m(2660, 2240, 150, 230), m(2190, 1610, 210, 240), m(2610, 1600, 200, 270),
    m(2300, 1130, 240, 250, 'halle'), m(2680, 1080, 140, 330), m(2280, 770, 230, 200), m(2640, 660, 170, 260),
    m(2160, 110, 170, 260), m(2570, 130, 240, 240),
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
    { x: 2600, y: 2140, r: 12, type: 'arbre' }, { x: 2160, y: 2110, r: 12, type: 'arbre' },
    { x: 2130, y: 1420, r: 12, type: 'arbre' }, { x: 2600, y: 1490, r: 12, type: 'arbre' },
    { x: 2210, y: 560, r: 12, type: 'arbre' }, { x: 2560, y: 480, r: 12, type: 'arbre' },
    { x: 2610, y: 1010, r: 27, type: 'puits' },
  ] as Rond[],

  reverberes: [
    { x: 430, y: 1700, nom: 'Quai des Cendres', murmure: 'Derrière un volet, quelqu’un a cessé de pleurer.' },
    { x: 1690, y: 1260, nom: 'Place du Puits-aux-Noms', murmure: 'Les pavés se souviennent d’avoir été tièdes.' },
    { x: 980, y: 450, nom: 'Parvis de Sainte-Veille', murmure: 'La cloche n’a pas sonné. Elle a respiré.' },
    { x: 2490, y: 2020, nom: 'Cour des Teinturiers', murmure: 'L’eau des cuves a repris une couleur. Une seule.' },
    { x: 2420, y: 560, nom: 'La Vieille Porte', murmure: 'Quelqu’un devait la garder. Il la garde encore.' },
  ] as FicheReverbere[],

  /** Une fiole d'huile attend près de chaque réverbère : de quoi se dégager une fois. */
  fioles: [
    { x: 488, y: 1742 }, { x: 1632, y: 1300 }, { x: 1040, y: 492 }, { x: 2432, y: 2066 }, { x: 2364, y: 604 },
  ],

  /** Les fausses lueurs. */
  mimes: [
    { x: 1130, y: 1550 }, { x: 470, y: 1090 }, { x: 1470, y: 860 }, { x: 1560, y: 1980 },
    { x: 2090, y: 1540 }, { x: 2590, y: 960 },
  ],

  /** Recoins où peut se cacher un coffret. La nuit en choisit trois. */
  coffrets: [
    { x: 70, y: 2420 }, { x: 1780, y: 2440 }, { x: 60, y: 1140 }, { x: 1300, y: 80 }, { x: 2080, y: 60 },
    { x: 2850, y: 2540 }, { x: 2850, y: 1000 }, { x: 640, y: 1060 }, { x: 700, y: 80 }, { x: 2850, y: 80 },
  ],
};

export const REVERBERE = {
  /** Rayon du cercle où il faut se tenir. Dedans, on peut rester immobile. */
  rayonTenue: 96,
  /** Durée selon le nombre déjà allumés (s). L'effort n'est jamais perdu : on peut sortir et revenir. */
  duree: [15, 20, 25, 29, 33],
  /** Tant qu'on est dans le cercle, la lumière naissante protège : les ombres y ralentissent et y brûlent. */
  naissance: { ralenti: 0.35, brulure: 3 },
  /** À chaque quart du chemin, la lampe repousse tout ce qui s'est approché. */
  sursauts: { nombre: 4, rayon: 190, degats: 22, recul: 360 },
  /** Le souffle au moment où il se rallume, et la vie qu'il rend. */
  souffle: { rayon: 280, degats: 90, recul: 230, vie: 30 },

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
