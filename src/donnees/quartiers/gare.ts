import type { Batiment, Quartier } from '../quartier';
import { m } from './cendres';

/** Une voiture qui n'a plus bougé depuis. */
const wagon = (x: number, y: number): Batiment => m(x, y, 230, 84, 'wagon');

/** La Gare morte : trois voies où tout passe encore, et une grande horloge arrêtée. */
export const GARE: Quartier = {
  id: 'gare',
  nom: 'Sifflenoir',
  phrase: 'Le dernier train est parti plein. Il n’est arrivé nulle part.',
  ou: 'à Sifflenoir',
  danger: 'Des trains passent encore, à l’heure',
  gardien: 'chef',
  ouverture: 45, apresAube: 27,
  nuit: [96, 108, 226],
  largeur: 2800,
  hauteur: 2560,
  depart: { x: 1400, y: 2350 },

  voies: [{ axe: 'x', c: 620, sens: 1 }, { axe: 'x', c: 1290, sens: -1 }, { axe: 'x', c: 1960, sens: 1 }],
  rails: [{ x: 840, y: 196, l: 860, h: 0 }, { x: 860, y: 1086, l: 860, h: 0 }, { x: 500, y: 2476, l: 640, h: 0 }],

  batiments: [
    // au nord : le dépôt
    m(100, 90, 280, 220), m(520, 80, 240, 260), wagon(890, 120), wagon(1150, 120), wagon(1430, 120), m(960, 320, 220, 190), m(1330, 310, 260, 200),
    m(1800, 90, 260, 230), m(2200, 80, 220, 280), m(2540, 120, 180, 240), m(120, 400, 200, 130), m(1860, 420, 190, 120), m(2480, 440, 220, 110),
    // les ateliers
    m(110, 740, 240, 220), m(480, 720, 300, 200), m(120, 1060, 220, 150), m(500, 1020, 240, 180), wagon(900, 1010), wagon(1170, 1010), wagon(1450, 1010),
    m(930, 740, 280, 170), m(1350, 720, 220, 200), m(1710, 740, 240, 190), m(1800, 1040, 250, 170), m(2100, 720, 260, 240, 'halle'), m(2200, 1060, 210, 150), m(2520, 740, 170, 300),
    // la gare, et sa place
    m(1120, 1390, 560, 290, 'gare'), m(120, 1400, 260, 220), m(540, 1390, 230, 250), m(880, 1400, 130, 280), m(130, 1730, 220, 150), m(480, 1750, 300, 130),
    m(1800, 1400, 240, 210), m(2180, 1390, 280, 230), m(2580, 1420, 130, 300), m(1780, 1730, 200, 150), m(2130, 1740, 260, 140),
    // au sud : l'hôtel des Voyageurs, et le quai de rebut
    m(110, 2080, 260, 220), m(510, 2070, 240, 260), m(890, 2080, 220, 200), m(1660, 2080, 240, 210), m(2050, 2080, 280, 230, 'halle'), m(2490, 2070, 200, 260),
    wagon(560, 2400), wagon(840, 2400),
  ],

  ronds: [
    { x: 440, y: 420, r: 12, type: 'arbre' }, { x: 1700, y: 480, r: 12, type: 'arbre' }, { x: 2130, y: 450, r: 12, type: 'arbre' },
    { x: 410, y: 860, r: 12, type: 'arbre' }, { x: 1640, y: 760, r: 12, type: 'arbre' }, { x: 2460, y: 1000, r: 12, type: 'arbre' },
    { x: 440, y: 1480, r: 12, type: 'arbre' }, { x: 1150, y: 1800, r: 12, type: 'arbre' }, { x: 1650, y: 1800, r: 12, type: 'arbre' },
    { x: 2110, y: 1500, r: 12, type: 'arbre' }, { x: 1230, y: 2230, r: 12, type: 'arbre' }, { x: 1560, y: 2230, r: 12, type: 'arbre' },
    { x: 1990, y: 2470, r: 27, type: 'puits' }, { x: 2420, y: 2470, r: 12, type: 'arbre' }, { x: 440, y: 2180, r: 12, type: 'arbre' },
    { x: 2740, y: 1100, r: 12, type: 'arbre' }, { x: 60, y: 1010, r: 12, type: 'arbre' },
  ],

  reverberes: [
    { x: 1400, y: 1800, nom: 'Parvis des Départs', murmure: 'Quelqu’un a posé sa valise. Il n’attend plus.', fiole: { x: 1460, y: 1770 } },
    { x: 430, y: 1690, nom: 'Rue du Buffet', murmure: 'Deux couverts sont mis. Le café est encore chaud.', fiole: { x: 420, y: 1640 } },
    { x: 420, y: 1000, nom: 'Cour des Aiguilleurs', murmure: 'Un levier s’est abaissé. Quelque part, une voie s’est ouverte.', fiole: { x: 390, y: 1050 } },
    { x: 1255, y: 425, nom: 'Le Dépôt', murmure: 'La plaque tournante a fait un tour, pour voir.', fiole: { x: 1290, y: 380 } },
    { x: 2110, y: 1020, nom: 'Impasse des Retards', murmure: 'Quelqu’un s’est excusé. On ne lui en voulait plus.', fiole: { x: 2150, y: 1060 } },
    // les autres places
    { x: 430, y: 370, nom: 'Passage du Charbon', murmure: 'Sous la suie, le mur était blanc.', fiole: { x: 480, y: 330 } },
    { x: 830, y: 440, nom: 'Signal Neuf', murmure: 'Il était au rouge depuis toujours. Il hésite.', fiole: { x: 880, y: 400 } },
    { x: 1720, y: 400, nom: 'Rue des Porteurs', murmure: 'Une malle s’est ouverte. Dedans, il y avait la mer.', fiole: { x: 1760, y: 350 } },
    { x: 2320, y: 450, nom: 'Poste de Triage', murmure: 'Les lettres perdues ont bougé dans leurs casiers.', fiole: { x: 2280, y: 410 } },
    { x: 840, y: 960, nom: 'Voie de Garage', murmure: 'Dans le wagon, on a tiré un rideau.', fiole: { x: 860, y: 900 } },
    { x: 1640, y: 960, nom: 'La Vieille Lampisterie', murmure: 'Tes outils étaient là. Tu ne les avais pas laissés.', fiole: { x: 1680, y: 900 } },
    { x: 2460, y: 1120, nom: 'Château d’Eau', murmure: 'Une goutte est tombée. On l’a entendue dans toute la gare.', fiole: { x: 2500, y: 1080 } },
    { x: 830, y: 1700, nom: 'Quai Treize', murmure: 'Il n’existe pas sur le plan. Il s’est excusé d’être là.', fiole: { x: 820, y: 1640 } },
    { x: 2085, y: 1670, nom: 'Rue de l’Horloge', murmure: 'La grande aiguille a tremblé. C’est déjà beaucoup.', fiole: { x: 2110, y: 1610 } },
    { x: 2500, y: 1790, nom: 'Consigne', murmure: 'Un parapluie a été rendu à son propriétaire.', fiole: { x: 2540, y: 1830 } },
    { x: 440, y: 2380, nom: 'Hôtel des Voyageurs', murmure: 'La chambre sept a sonné. Personne n’y dort, mais on monte.', fiole: { x: 440, y: 2310 } },
    { x: 820, y: 2320, nom: 'Quai de Rebut', murmure: 'Un wagon a grincé, comme on s’étire.', fiole: { x: 860, y: 2270 } },
    { x: 1980, y: 2360, nom: 'Halle aux Messageries', murmure: 'Un colis porte ton nom. Il est arrivé trop tard, bien à l’heure.', fiole: { x: 1950, y: 2300 } },
    { x: 2410, y: 2380, nom: 'Bout de Ligne', murmure: 'Après, il n’y a plus de rails. Il y a encore de la place.', fiole: { x: 2440, y: 2310 } },
  ],

  mimes: [
    { x: 860, y: 2020 }, { x: 1060, y: 960 }, { x: 1740, y: 1680 }, { x: 430, y: 700 }, { x: 2160, y: 460 }, { x: 2420, y: 1700 },
  ],

  coffrets: [
    { x: 60, y: 60 }, { x: 2740, y: 60 }, { x: 60, y: 2500 }, { x: 2740, y: 2500 }, { x: 1650, y: 70 }, { x: 2740, y: 1300 },
    { x: 60, y: 1240 }, { x: 1060, y: 1880 }, { x: 1300, y: 940 }, { x: 1200, y: 2490 },
  ],

  porches: [
    { x: 240, y: 344 }, { x: 640, y: 374 }, { x: 1930, y: 354 }, { x: 1460, y: 954 }, { x: 640, y: 954 },
    { x: 1400, y: 1714 }, { x: 250, y: 1654 }, { x: 2320, y: 1654 }, { x: 1000, y: 2314 }, { x: 1780, y: 2324 }, { x: 240, y: 2334 },
  ],
};
