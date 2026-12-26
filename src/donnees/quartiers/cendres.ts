import type { Batiment, Quartier, TypeBatiment } from '../quartier';

export const m = (x: number, y: number, l: number, h: number, type: TypeBatiment = 'maison'): Batiment => ({ x, y, l, h, type });

/** Le quartier des Cendres : larges places, rues qui se referment, une église au nord. */
export const CENDRES: Quartier = {
  id: 'cendres',
  nom: 'Cendrefond',
  phrase: 'Là où le dernier feu s’est éteint.',
  ou: 'à Cendrefond',
  danger: 'Rien que la Nuit',
  gardien: 'veilleur',
  ouverture: 0, apresAube: 0,
  nuit: [88, 122, 230],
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
  ],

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
  ],

  reverberes: [
    { x: 430, y: 1700, nom: 'Quai des Cendres', murmure: 'Derrière un volet, quelqu’un a cessé de pleurer.', fiole: { x: 488, y: 1742 } },
    { x: 1690, y: 1260, nom: 'Place du Puits-aux-Noms', murmure: 'Les pavés se souviennent d’avoir été tièdes.', fiole: { x: 1632, y: 1300 } },
    { x: 980, y: 450, nom: 'Parvis de Sainte-Veille', murmure: 'La cloche n’a pas sonné. Elle a respiré.', fiole: { x: 1040, y: 492 } },
    { x: 2490, y: 2020, nom: 'Cour des Teinturiers', murmure: 'L’eau des cuves a repris une couleur. Une seule.', fiole: { x: 2432, y: 2066 } },
    { x: 2420, y: 560, nom: 'La Vieille Porte', murmure: 'Quelqu’un devait la garder. Il la garde encore.', fiole: { x: 2364, y: 604 } },
    // les nuits suivantes, les lampes changent de place
    { x: 680, y: 1955, nom: 'Rue des Volets-Clos', murmure: 'Un volet s’est ouvert, juste assez pour un œil.', fiole: { x: 742, y: 1985 } },
    { x: 2090, y: 2510, nom: 'Berge des Lavandières', murmure: 'Le linge a séché d’un coup. Personne ne l’avait rentré.', fiole: { x: 2030, y: 2480 } },
    { x: 1700, y: 1965, nom: 'Cour du Vieux-Four', murmure: 'Ça sent le pain. Il n’y a pas de pain.', fiole: { x: 1760, y: 2010 } },
    { x: 2130, y: 1330, nom: 'Passage des Aveugles', murmure: 'Ils n’ont rien vu. Ils ont tourné la tête quand même.', fiole: { x: 2080, y: 1290 } },
    { x: 960, y: 950, nom: 'Escalier des Sœurs', murmure: 'L’une montait, l’autre descendait. Elles se croisent enfin.', fiole: { x: 915, y: 900 } },
    { x: 1450, y: 690, nom: 'Rue du Four-Banal', murmure: 'Quelqu’un a remis son enseigne droite.', fiole: { x: 1480, y: 750 } },
    { x: 430, y: 665, nom: 'Place aux Herbes', murmure: 'Entre deux pavés, un brin de menthe. Tu l’as vu.', fiole: { x: 364, y: 640 } },
    { x: 2770, y: 1505, nom: 'Impasse du Sel', murmure: 'Au fond, il y avait une porte. Il y en a de nouveau une.', fiole: { x: 2830, y: 1550 } },
    { x: 1640, y: 455, nom: 'Rue des Horlogers', murmure: 'Trois montres ont repris. Aucune ne dit la même heure.', fiole: { x: 1580, y: 480 } },
    { x: 225, y: 1130, nom: 'Cale aux Barques', murmure: 'L’eau a claqué contre la pierre, comme pour applaudir.', fiole: { x: 290, y: 1090 } },
  ],

  mimes: [
    { x: 1130, y: 1550 }, { x: 470, y: 1090 }, { x: 1470, y: 860 }, { x: 1560, y: 1980 },
    { x: 2090, y: 1540 }, { x: 2590, y: 960 },
  ],

  coffrets: [
    { x: 70, y: 2420 }, { x: 1780, y: 2440 }, { x: 60, y: 1140 }, { x: 1300, y: 80 }, { x: 2080, y: 60 },
    { x: 2850, y: 2540 }, { x: 2850, y: 1000 }, { x: 640, y: 1060 }, { x: 700, y: 80 }, { x: 2850, y: 80 },
  ],

  porches: [
    { x: 910, y: 1874 }, { x: 1330, y: 1942 }, { x: 240, y: 1544 }, { x: 1480, y: 1142 }, { x: 2020, y: 1244 },
    { x: 740, y: 1004 }, { x: 2395, y: 994 }, { x: 540, y: 354 }, { x: 2060, y: 862 }, { x: 2295, y: 1874 },
  ],
};
