import type { Bande, Pont, Quartier } from '../quartier';
import { m } from './cendres';

/** Un canal couché : ses ponts (position, largeur) le coupent en morceaux d'eau. */
function canal(axe: 'x' | 'y', c: number, large: number, de: number, a: number, ponts: [number, number][]): { eaux: Bande[]; ponts: Pont[] } {
  const eaux: Bande[] = [];
  const faits: Pont[] = [];
  const bande = (u: number, long: number): Bande => (axe === 'x' ? { x: u, y: c, l: long, h: large } : { x: c, y: u, l: large, h: long });
  let u = de;
  for (const [p, l] of ponts) {
    eaux.push(bande(u, p - u));
    faits.push({ ...bande(p, l), sens: axe === 'x' ? 'y' : 'x' });
    u = p + l;
  }
  eaux.push(bande(u, a - u));
  return { eaux, ponts: faits };
}

const RESEAU = [
  // le Grand Canal, et ses cinq ponts
  canal('x', 1190, 150, 0, 2700, [[290, 104], [690, 100], [1180, 110], [1660, 100], [2280, 104]]),
  // au nord
  canal('y', 880, 116, 0, 1190, [[300, 100], [800, 100]]),
  canal('y', 1860, 116, 0, 1190, [[470, 100], [960, 100]]),
  // au sud
  canal('y', 1130, 116, 1340, 2500, [[1560, 100], [2120, 100]]),
  canal('y', 2010, 116, 1340, 2500, [[1800, 100], [2300, 100]]),
];

/** Les Canaux : six îles, treize ponts. L'eau y a gardé ceux qu'on n'a pas repêchés. */
export const CANAUX: Quartier = {
  id: 'canaux',
  nom: 'Noyelune',
  phrase: 'Six îles, treize ponts. L’eau a gardé ceux qu’on n’a pas repêchés.',
  ou: 'à Noyelune',
  danger: 'L’eau monte, et des mains en sortent',
  gardien: 'passeur',
  ouverture: 20, apresAube: 5,
  nuit: [66, 140, 214],
  largeur: 2700,
  hauteur: 2500,
  depart: { x: 640, y: 2230 },

  eaux: RESEAU.flatMap((r) => r.eaux),
  ponts: RESEAU.flatMap((r) => r.ponts),

  batiments: [
    // île du Lavoir (sud-ouest)
    m(110, 1470, 240, 230), m(500, 1450, 230, 210), m(880, 1470, 140, 230), m(110, 1840, 200, 260), m(470, 1830, 270, 210),
    m(900, 1880, 130, 180), m(120, 2230, 250, 180), m(820, 2230, 190, 200),
    // île des Merciers (sud)
    m(1360, 1450, 210, 220), m(1720, 1470, 190, 230), m(1350, 1880, 250, 200), m(1750, 1900, 150, 260), m(1370, 2230, 200, 190), m(1720, 2300, 190, 130),
    // île de la Douane (sud-est)
    m(2230, 1450, 210, 230), m(2540, 1560, 110, 300), m(2230, 1880, 190, 250, 'halle'), m(2510, 2010, 130, 260), m(2240, 2270, 180, 150),
    // île aux Moines (nord-ouest)
    m(110, 110, 250, 210), m(510, 100, 260, 230, 'halle'), m(110, 480, 190, 240), m(450, 500, 260, 210), m(120, 880, 260, 180), m(560, 860, 200, 200),
    // île Haute (nord)
    m(1110, 100, 200, 240), m(1450, 90, 300, 220, 'eglise'), m(1100, 500, 260, 200), m(1510, 470, 210, 250), m(1110, 850, 200, 220), m(1480, 880, 240, 190),
    // île du Passeur (nord-est)
    m(2090, 110, 220, 230), m(2440, 90, 160, 280), m(2090, 500, 170, 260), m(2400, 530, 230, 210), m(2100, 900, 260, 170), m(2490, 880, 140, 200),
  ],

  ronds: [
    { x: 420, y: 1770, r: 12, type: 'arbre' }, { x: 820, y: 1800, r: 12, type: 'arbre' }, { x: 700, y: 2120, r: 27, type: 'puits' },
    { x: 1660, y: 1790, r: 12, type: 'arbre' }, { x: 1660, y: 2200, r: 12, type: 'arbre' }, { x: 2480, y: 1770, r: 12, type: 'arbre' },
    { x: 2470, y: 2330, r: 12, type: 'arbre' }, { x: 420, y: 410, r: 27, type: 'puits' }, { x: 790, y: 640, r: 12, type: 'arbre' },
    { x: 450, y: 800, r: 12, type: 'arbre' }, { x: 1410, y: 410, r: 12, type: 'arbre' }, { x: 1430, y: 800, r: 12, type: 'arbre' },
    { x: 1770, y: 830, r: 12, type: 'arbre' }, { x: 2340, y: 440, r: 12, type: 'arbre' }, { x: 2330, y: 830, r: 27, type: 'puits' },
    { x: 60, y: 780, r: 12, type: 'arbre' }, { x: 1040, y: 2300, r: 12, type: 'arbre' },
  ],

  reverberes: [
    { x: 380, y: 1770, nom: 'Le Lavoir aux Veuves', murmure: 'Le savon a moussé. Il y avait quelqu’un au bout du linge.', fiole: { x: 330, y: 1810 } },
    { x: 1640, y: 1760, nom: 'Ruelle des Merciers', murmure: 'Un ruban s’est déroulé tout seul, jusqu’à la porte.', fiole: { x: 1690, y: 1820 } },
    { x: 2470, y: 1440, nom: 'Quai de la Douane', murmure: 'Rien à déclarer. On l’a dit deux fois, par habitude.', fiole: { x: 2520, y: 1490 } },
    { x: 1400, y: 780, nom: 'Cour Haute', murmure: 'Une marmite s’est remise à bouillir. On avait mis cinq couverts.', fiole: { x: 1345, y: 760 } },
    { x: 440, y: 420, nom: 'Puits des Moines', murmure: 'Ils ont repris l’office au mot où ils l’avaient laissé.', fiole: { x: 380, y: 370 } },
    // les autres places
    { x: 760, y: 1390, nom: 'Débarcadère des Fous', murmure: 'Une barque est arrivée. Vide, mais bien à l’heure.', fiole: { x: 830, y: 1410 } },
    { x: 1460, y: 2150, nom: 'Place du Dé d’Argent', murmure: 'On a retrouvé une aiguille. Pas la botte.', fiole: { x: 1520, y: 2180 } },
    { x: 2160, y: 2200, nom: 'Le Dernier Ponton', murmure: 'Une corde s’est tendue. Quelque chose tenait encore à l’autre bout.', fiole: { x: 2210, y: 2160 } },
    { x: 2470, y: 830, nom: 'Maison du Nocher', murmure: 'Il y a deux tasses sur la table. Une est encore chaude.', fiole: { x: 2540, y: 810 } },
    { x: 2370, y: 420, nom: 'Bassin aux Cygnes', murmure: 'Ils sont noirs. Ils l’ont toujours été, disent les gens.', fiole: { x: 2300, y: 390 } },
    { x: 1400, y: 380, nom: 'Parvis des Noyés', murmure: 'Sur la plaque, un nom s’est effacé. Il est rentré chez lui.', fiole: { x: 1345, y: 420 } },
    { x: 420, y: 800, nom: 'Jardin des Copistes', murmure: 'Une page s’est tournée. Le vent n’y est pour rien.', fiole: { x: 370, y: 830 } },
    { x: 1650, y: 1080, nom: 'Quai des Remous', murmure: 'L’eau s’est écartée un peu, pour laisser passer la lumière.', fiole: { x: 1590, y: 1110 } },
    { x: 1000, y: 1790, nom: 'Escalier de Vase', murmure: 'Il descend. Pour une fois, personne n’est remonté.', fiole: { x: 950, y: 1760 } },
  ],

  mimes: [
    { x: 800, y: 1740 }, { x: 1290, y: 1790 }, { x: 2180, y: 1760 }, { x: 1040, y: 760 }, { x: 760, y: 780 }, { x: 2040, y: 440 },
  ],

  coffrets: [
    { x: 60, y: 2440 }, { x: 1640, y: 2450 }, { x: 2650, y: 2450 }, { x: 60, y: 60 }, { x: 1800, y: 60 },
    { x: 2650, y: 60 }, { x: 60, y: 1130 }, { x: 2650, y: 1130 }, { x: 1060, y: 1420 }, { x: 1060, y: 60 },
  ],

  porches: [
    { x: 610, y: 1684 }, { x: 1460, y: 1694 }, { x: 1475, y: 2104 }, { x: 2330, y: 1704 }, { x: 240, y: 344 },
    { x: 580, y: 734 }, { x: 1230, y: 724 }, { x: 1210, y: 364 }, { x: 2200, y: 364 }, { x: 2515, y: 764 },
  ],
};
