import type { IdPassif } from './passifs';

export type IdArme = 'lanterne' | 'encensoir' | 'cloche' | 'perche' | 'cierges' | 'phalenes' | 'chien' | 'soufflet';

/** Au-delà du dernier niveau, une arme évolue si l'on porte l'objet qui lui répond. */
export const NIVEAU_MAX_ARME = 5;
export const NIVEAU_EVOLUE = NIVEAU_MAX_ARME + 1;

/** Ce qu'on peut porter en une nuit. */
export const EMPLACEMENTS = { armes: 3, passifs: 3 } as const;

export interface FicheArme {
  nom: string;
  /** Murmuré quand on la prend pour la première fois de la nuit. */
  texte: string;
  /** Ce qu'elle fait, en une phrase. */
  effet: string;
  /** Ce qu'apporte chaque niveau suivant (2, 3, 4, 5). */
  progres: [string, string, string, string];
  evolution: { nom: string; texte: string; effet: string; avec: IdPassif };
  /** Réverbères à rallumer, toutes nuits confondues, pour pouvoir commencer avec. Absent : elle se trouve seulement en chemin. */
  depart?: number;
}

export const ARMES: Record<IdArme, FicheArme> = {
  lanterne: {
    nom: 'Petite lampe',
    texte: 'Elle a connu trois porteurs. Tu es le quatrième.',
    effet: 'Lance des braises sur l’ombre la plus proche',
    progres: ['Une braise de plus', 'Ses braises frappent 40 % plus fort', 'Une braise de plus', 'Une braise de plus, et 20 % plus fort'],
    evolution: {
      nom: 'Phare du bout du monde',
      texte: 'On le voyait de la mer, quand il y avait la mer.',
      effet: 'Cinq braises lourdes, qui traversent tout',
      avec: 'huile',
    },
    depart: 0,
  },
  encensoir: {
    nom: 'Le Manège',
    texte: 'Il tourne encore. Personne ne l’a poussé.',
    effet: 'Tourne autour de toi et cogne ce qu’il touche',
    progres: ['Une deuxième nacelle', 'Il cogne 50 % plus fort', 'Une troisième nacelle', 'Une quatrième nacelle, et 35 % plus fort'],
    evolution: {
      nom: 'Le Grand Manège',
      texte: '« Dernier tour ! », avait dit le forain. C’était il y a longtemps.',
      effet: 'Deux rondes de feu qui se croisent autour de toi',
      avec: 'semelles',
    },
    depart: 3,
  },
  cloche: {
    nom: 'Cloche',
    texte: 'Elle dit l’heure à une ville qui n’en a plus.',
    effet: 'Sonne toutes les deux secondes : frappe et repousse tout autour',
    progres: ['Elle porte plus loin', 'Elle frappe 60 % plus fort', 'Elle sonne plus souvent', 'Elle emplit presque ton cercle, et frappe 50 % plus fort'],
    evolution: {
      nom: 'Grosse cloche',
      texte: 'Elle ne sonnait que pour les morts. Elle a changé d’avis.',
      effet: 'Sonne deux fois, bien au-delà du cercle, et fige les ombres',
      avec: 'verre',
    },
    depart: 7,
  },
  perche: {
    nom: 'Allume-étoiles',
    texte: 'On l’a taillé assez long pour les étoiles. Il est arrivé trop tard.',
    effet: 'Fauche en arc devant toi et repousse',
    progres: ['Son arc s’élargit', 'Il fauche 45 % plus fort', 'Il fauche plus souvent', 'Il s’allonge, et fauche 40 % plus fort'],
    evolution: {
      nom: 'Décroche-lune',
      texte: 'Il a failli l’avoir, une fois. Elle en est restée pâle.',
      effet: 'Fauche en cercle complet, à longue portée',
      avec: 'meche',
    },
    depart: 12,
  },
  cierges: {
    nom: 'Bougies oubliées',
    texte: 'Une pour chacun. Il en manque beaucoup.',
    effet: 'Pose derrière toi des bougies qui brûlent les ombres',
    progres: ['Elles brûlent plus large', 'Tu en poses plus souvent', 'Elles brûlent 60 % plus fort', 'Elles durent plus longtemps, et brûlent 40 % plus fort'],
    evolution: {
      nom: 'Mille bougies',
      texte: 'Quelqu’un les a comptées. Il en manquait une. Il l’a allumée.',
      effet: 'Des bougies plus grandes, qui éclatent en s’éteignant',
      avec: 'manteau',
    },
  },
  phalenes: {
    nom: 'Papillons',
    texte: 'Ils cherchaient une lumière. Tu feras l’affaire.',
    effet: 'Deux papillons de feu chassent les ombres de ton cercle',
    progres: ['Un papillon de plus', 'Ils brûlent 50 % plus fort', 'Deux papillons de plus', 'Un papillon de plus, et 35 % plus fort'],
    evolution: {
      nom: 'Nuée de papillons',
      texte: 'Ils avaient gardé un peu d’été. Ils te le rendent.',
      effet: 'Onze papillons, et chacun laisse une brûlure',
      avec: 'gant',
    },
  },
  soufflet: {
    nom: 'Souffle de feu',
    texte: 'Il ranimait la forge. Il ne sait pas qu’elle est morte.',
    effet: 'Souffle le feu là où tu marches, et les pavés brûlent un instant',
    progres: ['Son souffle porte plus loin', 'Il brûle 60 % plus fort', 'Son souffle s’élargit', 'Il souffle plus longtemps, et 40 % plus fort'],
    evolution: {
      nom: 'Lance-flammes',
      texte: 'Il a fondu des cloches. Il fondra la Nuit.',
      effet: 'Un souffle immense, qui ne s’arrête plus et laisse tout en flammes',
      avec: 'huile',
    },
    depart: 18,
  },
  chien: {
    nom: 'Chien',
    texte: 'Alice l’a fait avec un reste de bougie. Il s’est assis tout seul.',
    effet: 'Court devant, mord les ombres, et revient. Loin de toi, il fond',
    progres: ['Il mord cinq fois avant de revenir', 'Il mord 60 % plus fort', 'Un deuxième chien', 'Ils mordent plus large, et 35 % plus fort'],
    evolution: {
      nom: 'Meute',
      texte: 'Un par absent. Ils connaissent encore les adresses.',
      effet: 'Quatre chiens, et chaque morsure laisse une brûlure',
      avec: 'gant',
    },
    depart: 26,
  },
};

export const IDS_ARMES = Object.keys(ARMES) as IdArme[];
/** Celles qu'on ne trouve pas en chemin la toute première nuit. */
export const ARMES_TARDIVES: readonly IdArme[] = ['soufflet', 'chien'];

/* Tables de réglage : une ligne par niveau, la sixième est l'évolution.
   Dégâts, délais et rayons sont ensuite modulés par ce que porte le Lampiste. */

export const LANTERNE = {
  vitesse: 360,
  rayon: 6,
  /** Écart angulaire entre deux braises sans cible propre (rad). */
  eventail: 0.2,
  recul: 90,
  niveaux: [
    { braises: 1, degats: 10, delai: 0.66, perce: false },
    { braises: 2, degats: 10, delai: 0.66, perce: false },
    { braises: 2, degats: 14, delai: 0.66, perce: false },
    { braises: 3, degats: 14, delai: 0.66, perce: false },
    { braises: 4, degats: 17, delai: 0.66, perce: false },
    { braises: 5, degats: 27, delai: 0.6, perce: true },
  ],
} as const;

export const ENCENSOIR = {
  /** Rayon d'un encensoir, délai avant qu'une même ombre soit cognée de nouveau (s). */
  taille: 15,
  rechute: 0.42,
  recul: 120,
  niveaux: [
    { nombre: 1, exterieur: 0, degats: 15, orbite: 82, tour: 3.6 },
    { nombre: 2, exterieur: 0, degats: 15, orbite: 82, tour: 3.6 },
    { nombre: 2, exterieur: 0, degats: 22.5, orbite: 86, tour: 3.6 },
    { nombre: 3, exterieur: 0, degats: 22.5, orbite: 86, tour: 3.6 },
    { nombre: 4, exterieur: 0, degats: 30.5, orbite: 90, tour: 3.6 },
    { nombre: 3, exterieur: 5, degats: 48, orbite: 74, tour: 3.4 },
  ],
  /** Orbite de la deuxième ronde. */
  orbiteExterieure: 138,
} as const;

export const CLOCHE = {
  niveaux: [
    { delai: 2, rayon: 118, degats: 12, recul: 210, fige: 0, coups: 1 },
    { delai: 2, rayon: 140, degats: 12, recul: 220, fige: 0, coups: 1 },
    { delai: 2, rayon: 140, degats: 19, recul: 230, fige: 0, coups: 1 },
    { delai: 1.6, rayon: 145, degats: 19, recul: 240, fige: 0, coups: 1 },
    { delai: 1.6, rayon: 162, degats: 29, recul: 250, fige: 0, coups: 1 },
    { delai: 1.8, rayon: 215, degats: 34, recul: 260, fige: 0.7, coups: 2 },
  ],
  /** Un grand corps creux résonne : l'Ancien et le Veilleur en prennent bien plus. */
  resonance: 2.5,
  /** Temps entre les deux coups du Bourdon (s). */
  echo: 0.4,
} as const;

export const PERCHE = {
  /** Durée du geste à l'écran (s). */
  geste: 0.24,
  niveaux: [
    { delai: 1.1, portee: 116, demi: 0.85, degats: 21, recul: 240 },
    { delai: 1.1, portee: 118, demi: 1.25, degats: 21, recul: 240 },
    { delai: 1.1, portee: 118, demi: 1.25, degats: 31, recul: 250 },
    { delai: 0.85, portee: 122, demi: 1.3, degats: 31, recul: 250 },
    { delai: 0.85, portee: 142, demi: 1.4, degats: 43, recul: 260 },
    { delai: 0.8, portee: 168, demi: Math.PI, degats: 58, recul: 280 },
  ],
} as const;

export const CIERGES = {
  /** Fréquence des brûlures (s), nombre maximal de cierges au sol. */
  tic: 0.25,
  maximum: 14,
  niveaux: [
    { delai: 2.2, rayon: 50, brulure: 20, duree: 5, eclat: 0 },
    { delai: 2.2, rayon: 62, brulure: 20, duree: 5, eclat: 0 },
    { delai: 1.6, rayon: 62, brulure: 20, duree: 5, eclat: 0 },
    { delai: 1.6, rayon: 64, brulure: 32, duree: 5, eclat: 0 },
    { delai: 1.6, rayon: 66, brulure: 45, duree: 7, eclat: 0 },
    { delai: 1.4, rayon: 78, brulure: 58, duree: 6, eclat: 70 },
  ],
} as const;

export const PHALENES = {
  vitesse: 250,
  /** Repos entre deux morsures (s). */
  repos: 0.3,
  niveaux: [
    { nombre: 2, degats: 9, brulure: 0 },
    { nombre: 3, degats: 9, brulure: 0 },
    { nombre: 3, degats: 13.5, brulure: 0 },
    { nombre: 5, degats: 13.5, brulure: 0 },
    { nombre: 6, degats: 18, brulure: 0 },
    { nombre: 11, degats: 22, brulure: 10 },
  ],
} as const;

/** Le Soufflet : des bouffées dans la direction de la marche, la dernière connue si l'on s'arrête. */
export const SOUFFLET = {
  /** Fréquence des brûlures (s). */
  tic: 0.15,
  recul: 34,
  /** Temps pendant lequel la braise continue de ronger, une fois évolué (s). */
  dureeBrulure: 2.5,
  /** Le feu laissé au sol : fréquence, place le long du souffle, durée (s), rayon. */
  sol: { depot: 0.4, foyer: 0.5, brule: 2.4, rayon: 44 },
  /** `sol` : ce que brûle un foyer, par seconde. */
  niveaux: [
    { portee: 132, demi: 0.55, degats: 7, sol: 18, souffle: 1.1, delai: 0.8, brulure: 0 },
    { portee: 164, demi: 0.55, degats: 7, sol: 20, souffle: 1.1, delai: 0.8, brulure: 0 },
    { portee: 164, demi: 0.58, degats: 11, sol: 32, souffle: 1.1, delai: 0.8, brulure: 0 },
    { portee: 166, demi: 0.9, degats: 13, sol: 42, souffle: 1.1, delai: 0.7, brulure: 0 },
    { portee: 172, demi: 0.95, degats: 18, sol: 60, souffle: 1.8, delai: 0.6, brulure: 0 },
    { portee: 215, demi: 1.3, degats: 30, sol: 105, souffle: 9, delai: 0, brulure: 30 },
  ],
} as const;

/** Le Chien de cire : il chasse dans le cercle, revient souffler, et fond s'il s'éloigne. */
export const CHIEN = {
  vitesse: 330,
  /** Au-delà de cette part du cercle, sa cire coule : il tient `fonte` secondes, puis se refait près de toi. */
  laisse: 1.12,
  fonte: 0.8,
  refaire: 1.4,
  repos: 0.55,
  recul: 130,
  dureeBrulure: 2,
  niveaux: [
    { chiens: 1, degats: 15, morsures: 3, gueule: 28, brulure: 0 },
    { chiens: 1, degats: 15, morsures: 5, gueule: 28, brulure: 0 },
    { chiens: 1, degats: 24, morsures: 5, gueule: 30, brulure: 0 },
    { chiens: 2, degats: 24, morsures: 5, gueule: 30, brulure: 0 },
    { chiens: 2, degats: 33, morsures: 6, gueule: 37, brulure: 0 },
    { chiens: 4, degats: 48, morsures: 8, gueule: 44, brulure: 14 },
  ],
} as const;
