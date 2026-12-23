import type { Quartier, Rond } from '../quartier';
import { m } from './cendres';

const arbre = (x: number, y: number): Rond => ({ x, y, r: 12, type: 'arbre' });

/** La Grand-Place : le milieu de la ville, où mènent toutes les rues. On n'y descend que pour la dernière nuit. */
export const PLACE: Quartier = {
  id: 'place',
  nom: 'La Grand-Place',
  phrase: 'Cette nuit, personne ne dort.',
  ou: 'sur la Grand-Place',
  danger: 'La dernière nuit',
  gardien: 'veilleur',
  ouverture: 115,
  nuit: [152, 160, 222],
  largeur: 2600,
  hauteur: 2500,
  depart: { x: 1300, y: 2225 },

  batiments: [
    // au sud, de part et d'autre du pont
    m(120, 2180, 260, 230), m(650, 2190, 240, 230), m(980, 2060, 200, 260), m(1440, 2060, 220, 260), m(1750, 2170, 230, 240), m(2260, 2180, 240, 230),
    m(110, 1760, 230, 240), m(680, 1720, 250, 220), m(1010, 1690, 220, 200), m(1390, 1690, 220, 200), m(1700, 1730, 220, 210), m(2290, 1790, 220, 240),
    // autour de la place : la Halle, le beffroi, Sainte-Veille
    m(630, 1180, 250, 300, 'halle'), m(1720, 1120, 176, 236, 'beffroi'), m(1090, 690, 420, 220, 'eglise'),
    // à l'ouest, le petit théâtre ; à l'est, la maison du guet
    m(100, 910, 200, 260, 'halle'), m(560, 830, 240, 210), m(120, 1330, 250, 240), m(2310, 920, 190, 260), m(1930, 750, 220, 180), m(2040, 1290, 240, 230), m(2400, 1350, 130, 270),
    // au nord, l'observatoire et les hautes rues
    m(1180, 80, 240, 190), m(860, 360, 220, 240), m(1540, 340, 240, 240), m(110, 120, 260, 230), m(480, 110, 240, 240), m(830, 80, 210, 190),
    m(1560, 80, 240, 180), m(1900, 120, 250, 230), m(2270, 110, 210, 260), m(130, 500, 240, 240), m(500, 480, 230, 220), m(1870, 470, 220, 190), m(2250, 520, 230, 240),
  ],

  ronds: [
    arbre(980, 1000), arbre(1630, 1000), arbre(980, 1560), arbre(1630, 1560), arbre(1060, 960), arbre(1550, 960),
    arbre(450, 2090), arbre(600, 1880), arbre(2010, 1830), arbre(2170, 2090), arbre(400, 1240), arbre(2200, 1210), arbre(1140, 560), arbre(1460, 560),
    arbre(430, 820), arbre(2190, 830), arbre(780, 660), arbre(1800, 660), arbre(1230, 2170), arbre(1390, 2170), arbre(560, 1560), arbre(1980, 1610),
    { x: 760, y: 1600, r: 27, type: 'puits' }, { x: 1960, y: 1080, r: 27, type: 'puits' },
  ],

  reverberes: [
    { x: 510, y: 1980, nom: 'Blanche sort de la cirerie', murmure: '« J’en avais gardé une pour moi. Je l’ai allumée toute seule. »', fiole: { x: 572, y: 2020 } },
    { x: 2090, y: 1960, nom: 'Anselme sort de la fonderie', murmure: '« Elle pèse, cette lampe. C’est bien. On sait qu’on la tient. »', fiole: { x: 2030, y: 2004 } },
    { x: 2160, y: 1060, nom: 'Mahaut sort de la maison du guet', murmure: '« C’était sa lanterne de rechange. Je sais la tenir. »', fiole: { x: 2100, y: 1106 } },
    { x: 430, y: 1060, nom: 'Séraphine sort du petit théâtre', murmure: '« Par la grande porte. Pour une fois que la rue est éclairée. »', fiole: { x: 490, y: 1106 } },
    { x: 1300, y: 420, nom: 'Honoré descend de l’observatoire', murmure: '« Je ne devrais pas quitter mon poste. Mais il faut bien vérifier. »', fiole: { x: 1360, y: 466 } },
  ],

  mimes: [{ x: 960, y: 1640 }, { x: 1660, y: 1650 }, { x: 1830, y: 960 }, { x: 830, y: 1110 }, { x: 1160, y: 630 }, { x: 1300, y: 1990 }],

  coffrets: [
    { x: 60, y: 2440 }, { x: 2540, y: 2440 }, { x: 60, y: 1660 }, { x: 2350, y: 1240 }, { x: 60, y: 60 }, { x: 2540, y: 60 },
    { x: 425, y: 420 }, { x: 1490, y: 60 }, { x: 2160, y: 700 }, { x: 1000, y: 650 },
  ],
  porches: [{ x: 780, y: 1640 }, { x: 1960, y: 1240 }],
};
