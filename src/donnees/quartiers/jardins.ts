import type { Batiment, Quartier, Rond } from '../quartier';
import { m } from './cendres';

const serre = (x: number, y: number, l: number, h: number): Batiment => m(x, y, l, h, 'serre');
/** Une haie taillée, couchée ou debout. */
const haie = (x: number, y: number, long: number): Batiment => m(x, y, long, 34, 'haie');
const haieDebout = (x: number, y: number, long: number): Batiment => m(x, y, 34, long, 'haie');
const statue = (x: number, y: number): Rond => ({ x, y, r: 17, type: 'statue' });
const arbre = (x: number, y: number): Rond => ({ x, y, r: 12, type: 'arbre' });

/** Les Hauts Jardins : des serres vides, des haies au cordeau, et des statues qu'on croyait avoir laissées derrière. */
export const JARDINS: Quartier = {
  id: 'jardins',
  nom: 'Hauteronce',
  phrase: 'On y venait pour l’ombre. Compte les statues en entrant.',
  ou: 'à Hauteronce',
  danger: 'Des statues bougent, hors de ta lumière',
  gardien: 'tailleuse',
  ouverture: 110, apresAube: 66,
  nuit: [114, 116, 226],
  sol: 'gravier',
  largeur: 2800,
  hauteur: 2600,
  depart: { x: 1400, y: 2420 },

  pelouses: [
    { x: 160, y: 590, l: 220, h: 130 }, { x: 640, y: 780, l: 260, h: 220 }, { x: 1900, y: 780, l: 260, h: 220 }, { x: 2420, y: 590, l: 220, h: 130 },
    { x: 1130, y: 960, l: 180, h: 160 }, { x: 1490, y: 960, l: 180, h: 160 }, { x: 640, y: 1400, l: 230, h: 200 }, { x: 1930, y: 1400, l: 230, h: 200 },
    { x: 1150, y: 1890, l: 170, h: 280 }, { x: 1480, y: 1890, l: 170, h: 280 }, { x: 180, y: 2270, l: 180, h: 220 }, { x: 2440, y: 2270, l: 180, h: 220 },
  ],

  batiments: [
    // au nord : l'orangerie et ses serres
    m(1120, 110, 560, 230, 'halle'), serre(160, 140, 300, 250), serre(630, 120, 270, 230), serre(1900, 120, 270, 230), serre(2340, 140, 300, 250),
    haie(160, 520, 240), haie(650, 460, 250), haie(1900, 460, 250), haie(2400, 520, 240),
    // les cabinets de verdure
    haieDebout(420, 660, 240), m(120, 780, 210, 210), haie(610, 710, 220), haieDebout(980, 620, 260), haieDebout(1786, 620, 260), haie(1970, 710, 220), haieDebout(2346, 660, 240), m(2470, 780, 210, 210),
    haie(570, 1050, 290), haie(1940, 1050, 290), haie(1150, 860, 180), haie(1470, 860, 180),
    // autour du grand bassin
    serre(130, 1260, 280, 250), haieDebout(560, 1250, 270), haieDebout(910, 1200, 220), haieDebout(1856, 1200, 220), haieDebout(2206, 1250, 270), serre(2390, 1260, 280, 250),
    haie(1120, 1600, 200), haie(1480, 1600, 200), haie(650, 1660, 250), haie(1900, 1660, 250),
    // au sud : la grille
    m(150, 1760, 220, 210), m(2430, 1760, 220, 210), serre(560, 1870, 280, 230), serre(1960, 1870, 280, 230), haieDebout(1070, 1830, 240), haieDebout(1696, 1830, 240),
    haie(160, 2190, 250), haie(2390, 2190, 250), haie(610, 2330, 270), haie(1920, 2330, 270), haie(1120, 2250, 180), haie(1500, 2250, 180),
  ],

  ronds: [
    { x: 1400, y: 1300, r: 62, type: 'fontaine' },
    statue(1190, 1190), statue(1610, 1190), statue(1190, 1440), statue(1610, 1440), statue(1400, 660), statue(770, 870), statue(2030, 870),
    statue(760, 1520), statue(2040, 1520), statue(1400, 2060), statue(500, 2090), statue(2300, 2090), statue(540, 600), statue(2260, 600),
    arbre(60, 460), arbre(560, 220), arbre(1010, 420), arbre(1790, 420), arbre(2250, 220), arbre(2740, 460), arbre(340, 1080), arbre(2460, 1080),
    arbre(480, 1560), arbre(2320, 1560), arbre(960, 1540), arbre(1840, 1540), arbre(440, 2320), arbre(2360, 2320), arbre(960, 2060), arbre(1840, 2060),
  ],

  reverberes: [
    { x: 1400, y: 1780, nom: 'Rond-Point des Adieux', murmure: 'Deux personnes se sont lâché la main. Elles la reprennent.', fiole: { x: 1460, y: 1820 } },
    { x: 735, y: 1330, nom: 'Cabinet des Buis', murmure: 'Un secret était resté pris dans les feuilles. Il est sans gravité.', fiole: { x: 690, y: 1290 } },
    { x: 770, y: 600, nom: 'Allée des Soupirs', murmure: 'Le gravier a crissé derrière toi. Il n’y avait que ton ombre.', fiole: { x: 830, y: 560 } },
    { x: 2030, y: 600, nom: 'Allée des Promesses', murmure: 'Un cœur est gravé dans l’écorce. La date est demain.', fiole: { x: 1970, y: 560 } },
    { x: 2065, y: 1330, nom: 'Cabinet des Ifs', murmure: 'On jouait à cache-cache ici. Quelqu’un vient de gagner.', fiole: { x: 2110, y: 1290 } },
    // les autres places
    { x: 1400, y: 480, nom: 'Terrasse de l’Orangerie', murmure: 'Une orange est tombée. Elle a roulé jusqu’à toi.', fiole: { x: 1340, y: 440 } },
    { x: 545, y: 430, nom: 'Serre aux Orchidées', murmure: 'La buée est revenue sur les vitres. Quelqu’un y a dessiné.', fiole: { x: 590, y: 390 } },
    { x: 2255, y: 430, nom: 'Serre aux Palmes', murmure: 'Il y fait chaud comme dans un souvenir.', fiole: { x: 2210, y: 390 } },
    { x: 1400, y: 960, nom: 'Escalier des Nymphes', murmure: 'Il en manque une. Les autres regardent ailleurs.', fiole: { x: 1400, y: 1040 } },
    { x: 460, y: 1160, nom: 'Potager Muré', murmure: 'Une rangée de poireaux, très droite. Voilà une bonne nouvelle.', fiole: { x: 510, y: 1200 } },
    { x: 2340, y: 1160, nom: 'Carré des Simples', murmure: 'Ça sent la sauge. On soignait, ici.', fiole: { x: 2290, y: 1200 } },
    { x: 480, y: 1700, nom: 'Le Bassin Vide', murmure: 'Au fond, des pièces. Chacun redemande la sienne.', fiole: { x: 530, y: 1740 } },
    { x: 2320, y: 1700, nom: 'Verger Noir', murmure: 'Une branche a craqué sous le poids d’un fruit.', fiole: { x: 2270, y: 1740 } },
    { x: 960, y: 2230, nom: 'Banc des Amoureux', murmure: 'Il reste la marque de deux manteaux.', fiole: { x: 1000, y: 2180 } },
    { x: 1840, y: 2230, nom: 'Banc du Jardinier', murmure: 'Son arrosoir est plein. Il n’a pas plu.', fiole: { x: 1800, y: 2180 } },
    { x: 510, y: 2470, nom: 'Grille d’Honneur', murmure: 'Elle grince encore, pour la forme.', fiole: { x: 570, y: 2440 } },
    { x: 2290, y: 2470, nom: 'Fosse aux Feuilles', murmure: 'Tout un automne est là-dessous. Il se retourne.', fiole: { x: 2230, y: 2440 } },
  ],

  mimes: [
    { x: 1400, y: 1500 }, { x: 500, y: 960 }, { x: 2300, y: 960 }, { x: 960, y: 1760 }, { x: 1840, y: 1760 }, { x: 1080, y: 560 },
  ],

  coffrets: [
    { x: 60, y: 60 }, { x: 2740, y: 60 }, { x: 60, y: 2540 }, { x: 2740, y: 2540 }, { x: 60, y: 1120 }, { x: 2740, y: 1120 },
    { x: 1010, y: 70 }, { x: 1790, y: 70 }, { x: 1230, y: 780 }, { x: 1580, y: 2540 },
  ],

  porches: [
    { x: 1400, y: 374 }, { x: 310, y: 424 }, { x: 765, y: 384 }, { x: 2035, y: 384 }, { x: 2490, y: 424 }, { x: 225, y: 1024 }, { x: 2575, y: 1024 },
    { x: 270, y: 1544 }, { x: 2530, y: 1544 }, { x: 260, y: 2004 }, { x: 2540, y: 2004 }, { x: 700, y: 2134 }, { x: 2100, y: 2134 },
  ],
};
