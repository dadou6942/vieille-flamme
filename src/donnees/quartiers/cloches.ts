import type { Batiment, Quartier, Rond } from '../quartier';
import { m } from './cendres';

/** Une tour dont la cloche est tombée. */
const tour = (x: number, y: number): Batiment => m(x, y, 176, 236, 'beffroi');
/** Une murette de pierres sèches, couchée ou debout. */
const mur = (x: number, y: number, long: number): Batiment => m(x, y, long, 28, 'muret');
const murDebout = (x: number, y: number, long: number): Batiment => m(x, y, 28, long, 'muret');
const cloche = (x: number, y: number): Rond => ({ x, y, r: 44, type: 'cloche' });
const arbre = (x: number, y: number): Rond => ({ x, y, r: 12, type: 'arbre' });

/** Le Champ des cloches : elles sont tombées ici, une par une. Elles écoutent encore. */
export const CLOCHES: Quartier = {
  id: 'cloches',
  nom: 'Tombeglas',
  phrase: 'Les cloches sont tombées en une nuit. On n’a jamais su qui les écoutait.',
  ou: 'à Tombeglas',
  danger: 'Les cloches tombées répondent aux combats',
  gardien: 'bourdon',
  ouverture: 75, apresAube: 45,
  nuit: [76, 144, 204],
  sol: 'pre',
  largeur: 2800,
  hauteur: 2600,
  depart: { x: 1400, y: 2380 },

  batiments: [
    // au nord : la fonderie
    m(120, 130, 260, 210), m(520, 110, 230, 210), tour(1180, 180), m(1640, 120, 280, 200), m(2080, 100, 180, 220), tour(2470, 190),
    mur(860, 330, 220), mur(1540, 560, 260), mur(110, 570, 270), mur(2090, 580, 180),
    // les enclos
    m(110, 760, 230, 220), murDebout(560, 980, 220), m(900, 820, 240, 210, 'halle'), mur(1180, 1110, 260), m(1620, 780, 230, 220), murDebout(1910, 1010, 230),
    m(2350, 900, 270, 220), mur(2400, 1220, 220),
    // les moules
    tour(166, 1420), m(700, 1420, 250, 210), murDebout(1080, 1480, 240), m(1420, 1500, 260, 220), mur(1800, 1640, 200), m(2160, 1230, 190, 210), m(2570, 1330, 150, 230),
    // au sud : le hameau
    m(130, 2060, 280, 220), mur(520, 2180, 240), m(1000, 2070, 230, 220), murDebout(1740, 2250, 220), m(1870, 2060, 240, 220), tour(2360, 2110), mur(540, 2470, 290), mur(2280, 2490, 200),
  ],

  ronds: [
    cloche(760, 900), cloche(700, 620), cloche(1500, 960), cloche(2330, 720), cloche(1900, 1400), cloche(820, 1760), cloche(300, 1800),
    cloche(1710, 1960), cloche(2430, 1600), cloche(1130, 1880), cloche(1960, 470), cloche(1290, 1330), cloche(2560, 2430), cloche(470, 2380),
    arbre(450, 200), arbre(1080, 560), arbre(1520, 380), arbre(2380, 560), arbre(420, 860), arbre(1240, 900), arbre(2060, 1080), arbre(2700, 1180),
    arbre(430, 1340), arbre(620, 1960), arbre(1560, 1820), arbre(2180, 1860), arbre(2660, 2060), arbre(1300, 2200), arbre(70, 1960), arbre(2720, 640),
    { x: 1010, y: 1230, r: 27, type: 'puits' }, { x: 2210, y: 2400, r: 27, type: 'puits' },
  ],

  reverberes: [
    { x: 1400, y: 1850, nom: 'Clairière du Battant', murmure: 'Il est couché dans l’herbe. Il a tremblé, rien qu’une fois.', fiole: { x: 1460, y: 1890 } },
    { x: 560, y: 1840, nom: 'Fosse du Fondeur', murmure: 'Le bronze avait pris l’empreinte d’une main. Elle s’est ouverte.', fiole: { x: 510, y: 1880 } },
    { x: 440, y: 1120, nom: 'Le Moule Brisé', murmure: 'On n’a jamais refait la même. On a bien fait.', fiole: { x: 390, y: 1160 } },
    { x: 1300, y: 700, nom: 'Pré des Muettes', murmure: 'Personne ne les a baptisées. Tu en nommes une, tout bas.', fiole: { x: 1350, y: 660 } },
    { x: 2080, y: 830, nom: 'Chemin des Sonneurs', murmure: 'Douze cordes pendent. L’une d’elles remonte.', fiole: { x: 2130, y: 870 } },
    // les autres places
    { x: 450, y: 440, nom: 'La Fonderie Froide', murmure: 'Le four a claqué des dents, puis il s’est tu.', fiole: { x: 400, y: 480 } },
    { x: 950, y: 560, nom: 'Pré aux Carillons', murmure: 'L’herbe penche du même côté. Quelque chose vient de sonner.', fiole: { x: 890, y: 600 } },
    { x: 1500, y: 450, nom: 'Beffroi sans Corde', murmure: 'Un pigeon est rentré. Il a trouvé la place libre.', fiole: { x: 1450, y: 490 } },
    { x: 2360, y: 470, nom: 'Butte des Baptêmes', murmure: 'Trois noms sont gravés. Tu connais le dernier.', fiole: { x: 2300, y: 500 } },
    { x: 2710, y: 830, nom: 'Haie des Cordiers', murmure: 'Un nœud s’est défait. Il tenait depuis ta naissance.', fiole: { x: 2680, y: 760 } },
    { x: 1590, y: 1240, nom: 'Croix du Carême', murmure: 'Elles étaient parties à Rome. On les a crues.', fiole: { x: 1640, y: 1200 } },
    { x: 2110, y: 1670, nom: 'Mare de Bronze', murmure: 'Sous l’eau, une cloche a fait un rond parfait.', fiole: { x: 2150, y: 1730 } },
    { x: 2680, y: 1800, nom: 'Tombe du Bedeau', murmure: 'Il voulait du silence. Il s’en est lassé.', fiole: { x: 2630, y: 1840 } },
    { x: 850, y: 2330, nom: 'Ferme des Matines', murmure: 'Un coq a chanté. Il avait un peu honte.', fiole: { x: 900, y: 2370 } },
    { x: 2010, y: 2430, nom: 'Fossé des Vêpres', murmure: 'Quelqu’un comptait les coups. Il a repris à un.', fiole: { x: 1960, y: 2390 } },
    { x: 190, y: 2420, nom: 'Chapelle Basse', murmure: 'La porte s’est ouverte vers le dedans. C’est bon signe.', fiole: { x: 240, y: 2460 } },
  ],

  mimes: [
    { x: 1200, y: 1700 }, { x: 620, y: 1300 }, { x: 1780, y: 1080 }, { x: 980, y: 720 }, { x: 2220, y: 1980 }, { x: 1480, y: 660 },
  ],

  coffrets: [
    { x: 60, y: 60 }, { x: 2740, y: 60 }, { x: 60, y: 2540 }, { x: 2740, y: 2540 }, { x: 1450, y: 70 }, { x: 60, y: 1240 }, { x: 2740, y: 1640 },
    { x: 1010, y: 1130 }, { x: 1330, y: 1440 }, { x: 1620, y: 2540 },
  ],

  porches: [
    { x: 250, y: 374 }, { x: 635, y: 354 }, { x: 1780, y: 354 }, { x: 1268, y: 450 }, { x: 225, y: 1014 }, { x: 1020, y: 1064 },
    { x: 1735, y: 1034 }, { x: 825, y: 1664 }, { x: 1550, y: 1754 }, { x: 2645, y: 1594 }, { x: 270, y: 2314 }, { x: 1990, y: 2314 }, { x: 2448, y: 2380 },
  ],
};
