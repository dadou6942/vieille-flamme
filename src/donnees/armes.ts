import type { IdPassif } from './passifs';

export type IdArme =
  | 'lanterne' | 'encensoir' | 'cloche' | 'perche' | 'cierges' | 'phalenes' | 'chien' | 'soufflet'
  | 'artifice' | 'cerceau' | 'cerfvolant' | 'boite' | 'soldats' | 'marionnettes';

/** Au-delà du dernier niveau, une arme évolue si l'on porte l'objet qui lui répond. */
export const NIVEAU_MAX_ARME = 5;
export const NIVEAU_EVOLUE = NIVEAU_MAX_ARME + 1;

/** Ce qu'on peut porter en une nuit. La Bandoulière ajoute une arme. */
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
  /** Nuits à avoir vécues pour la trouver en chemin. Absent : dès la première. */
  des?: number;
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
      effet: 'Treize papillons, et chacun laisse une brûlure',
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
    depart: 18, des: 1,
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
    depart: 26, des: 3,
  },

  /* Les jouets restés dans la rue. Chacun est une autre façon de marcher. */

  artifice: {
    nom: 'Feu d’artifice',
    texte: 'C’était pour la fête. On l’avait gardé au sec.',
    effet: 'Une fusée éclate là où les ombres sont le plus serrées',
    progres: ['Elle éclate plus large', 'Elle frappe 65 % plus fort', 'Une deuxième fusée', 'Elles partent plus souvent, et frappent 45 % plus fort'],
    evolution: {
      nom: 'Bouquet final',
      texte: 'Toute la ville était montée sur les toits. Elle y est peut-être encore.',
      effet: 'Trois fusées, et chacune en lâche cinq autres',
      avec: 'allumettes',
    },
    depart: 44, des: 8,
  },
  cerceau: {
    nom: 'Cerceau',
    texte: 'Un enfant courait derrière. On entend encore le bâton.',
    effet: 'Roule dans ton cercle et renverse les ombres. Chaque mur le rend plus fort',
    progres: ['Il roule plus vite', 'Il frappe 50 % plus fort', 'Un deuxième cerceau', 'Un troisième cerceau, et 30 % plus fort'],
    evolution: {
      nom: 'Cerceau de feu',
      texte: 'Le lion passait dedans tous les soirs. Il fermait les yeux.',
      effet: 'Quatre grands cerceaux, qui mettent le feu à tout ce qu’ils renversent',
      avec: 'briquet',
    },
    depart: 32, des: 5,
  },
  cerfvolant: {
    nom: 'Cerf-volant',
    texte: 'Quelqu’un tenait l’autre bout. La ficelle est encore tiède.',
    effet: 'Vole derrière toi au bout de sa ficelle, et fauche quand tu tournes',
    progres: ['Sa ficelle est plus longue', 'Il fauche 50 % plus fort', 'Un deuxième cerf-volant', 'Ils sont plus grands, et fauchent 40 % plus fort'],
    evolution: {
      nom: 'Dragon de papier',
      texte: 'Les enfants lui avaient peint des dents. Par prudence.',
      effet: 'Un long dragon te suit, et met le feu à tout ce qu’il frôle',
      avec: 'semelles',
    },
    depart: 60, des: 12,
  },
  boite: {
    nom: 'Boîte à musique',
    texte: 'Il manque trois notes. On les chante à sa place.',
    effet: 'Se pose dans la rue, attire les ombres, puis claque',
    progres: ['On l’entend de plus loin', 'Elle claque 60 % plus fort', 'Elle joue plus souvent', 'Elle claque plus large, et 50 % plus fort'],
    evolution: {
      nom: 'Le dernier bal',
      texte: 'Elles ne savent plus qui elles étaient. Elles savent encore danser.',
      effet: 'Toute la rue vient danser, et elle claque deux fois',
      avec: 'neige',
    },
    depart: 96, des: 18,
  },
  soldats: {
    nom: 'Soldats de plomb',
    texte: 'Il en manque un. Les autres lui gardent sa place.',
    effet: 'Montent la garde là où tu passes, et tirent sur les ombres',
    progres: ['Un soldat de plus', 'Ils tirent 50 % plus fort', 'Un soldat de plus, et ils tirent plus souvent', 'Un soldat de plus, et 50 % plus fort'],
    evolution: {
      nom: 'Petite armée',
      texte: 'Personne ne leur a dit que c’était fini.',
      effet: 'Huit soldats qui tirent ensemble, et leurs balles traversent tout',
      avec: 'bandouliere',
    },
    depart: 76, des: 15,
  },
  marionnettes: {
    nom: 'Marionnettes',
    texte: 'Personne ne tient les fils. Elles s’en sortent très bien.',
    effet: 'Une se bat à tes côtés, et des ombres vaincues la rejoignent',
    progres: ['Les ombres la rejoignent plus souvent', 'Elles frappent 50 % plus fort', 'Une deuxième reste avec toi, et la troupe s’agrandit', 'Elles tiennent plus longtemps, et frappent 40 % plus fort'],
    evolution: {
      nom: 'Théâtre d’ombres',
      texte: 'Le rideau se lève. Cette fois, elles jouent les gentils.',
      effet: 'Toute une troupe, et chacune éclate en quittant la scène',
      avec: 'veilleuse',
    },
    depart: 110, des: 21,
  },
};

export const IDS_ARMES = Object.keys(ARMES) as IdArme[];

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
    { nombre: 13, degats: 26, brulure: 14 },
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
  /** Sur un grand, les crocs s'usent : ce qu'il reste de leur force. */
  grand: 0.5,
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

/** Le Feu d'artifice : une fusée monte, hésite, et retombe au plus serré de la foule. */
export const ARTIFICE = {
  /** Temps de vol (s). */
  vol: 0.72,
  recul: 130,
  /** Ce qu'il reste de sa force au bord de l'éclat. */
  bord: 0.5,
  /** À foule égale, la plus proche de toi compte tant de fois plus que celle du bord du cercle. */
  proche: 3,
  /** Les gerbes du Bouquet : taille, force, distance du premier éclat, et retard (s). */
  gerbe: { rayon: 0.6, force: 0.45, ecart: 0.95, vol: 0.3 },
  niveaux: [
    { fusees: 1, delai: 2.4, rayon: 66, degats: 26, gerbes: 0 },
    { fusees: 1, delai: 2.4, rayon: 84, degats: 26, gerbes: 0 },
    { fusees: 1, delai: 2.4, rayon: 84, degats: 43, gerbes: 0 },
    { fusees: 2, delai: 2.4, rayon: 84, degats: 43, gerbes: 0 },
    { fusees: 2, delai: 2, rayon: 90, degats: 62, gerbes: 0 },
    { fusees: 3, delai: 1.9, rayon: 98, degats: 88, gerbes: 5 },
  ],
} as const;

/** Le Cerceau : il ne quitte pas ton cercle, et un mur ne l'arrête pas, il le lance. */
export const CERCEAU = {
  recul: 170,
  /** Ce qu'ajoute chaque mur, et combien de fois de suite. */
  mur: 0.3, murs: 3,
  /** En revenant du bord, il vise à cette distance de toi. */
  visee: 74,
  dureeBrulure: 2.2,
  niveaux: [
    { nombre: 1, vitesse: 215, taille: 19, degats: 17, brulure: 0 },
    { nombre: 1, vitesse: 285, taille: 19, degats: 17, brulure: 0 },
    { nombre: 1, vitesse: 285, taille: 20, degats: 26, brulure: 0 },
    { nombre: 2, vitesse: 285, taille: 20, degats: 26, brulure: 0 },
    { nombre: 3, vitesse: 290, taille: 21, degats: 34, brulure: 0 },
    { nombre: 4, vitesse: 320, taille: 29, degats: 50, brulure: 18 },
  ],
} as const;

/** Le Cerf-volant : un poids au bout d'une ficelle. Il revient derrière toi ; plus tu tournes, plus il fauche. */
export const CERFVOLANT = {
  /** Ce qui le ramène derrière toi, ce que l'air en retient, et le vent qui le berce (rad/s²). */
  rappel: 30, frein: 2.3, vent: 11,
  /** Quand on s'arrête, le vent tourne, et lui avec (rad/s). */
  tourne: 3.3,
  /** Écart entre deux cerfs-volants (rad). */
  ecart: 0.8,
  recul: 200,
  /** Temps avant qu'une même ombre soit fauchée de nouveau (s). */
  rechute: 0.32,
  /** Sa force à peine bercé, et la vitesse à laquelle il l'a tout entière (unités par seconde). */
  mou: 0.6, elan: 420,
  /** La ficelle coupe aussi : part de sa force. */
  ficelle: 0.6,
  /** Un grand ne s'écarte pas : il prend toute la voile. */
  poids: 3,
  dureeBrulure: 2,
  /** Le corps du Dragon : écart entre deux anneaux. */
  anneau: 17,
  niveaux: [
    { nombre: 1, corde: 92, taille: 21, degats: 17, anneaux: 0, brulure: 0 },
    { nombre: 1, corde: 116, taille: 21, degats: 17, anneaux: 0, brulure: 0 },
    { nombre: 1, corde: 116, taille: 22, degats: 25.5, anneaux: 0, brulure: 0 },
    { nombre: 2, corde: 118, taille: 22, degats: 25.5, anneaux: 0, brulure: 0 },
    { nombre: 2, corde: 122, taille: 28, degats: 36, anneaux: 0, brulure: 0 },
    { nombre: 1, corde: 104, taille: 27, degats: 48, anneaux: 10, brulure: 18 },
  ],
} as const;

/** La Boîte à musique : tant qu'elle joue, les ombres n'ont d'yeux que pour elle. Puis le couvercle tombe. */
export const BOITE = {
  /** À combien de pas elle se pose, du côté de la foule : du plus loin au plus près. */
  pas: [118, 88, 58],
  recul: 210,
  /** Chaque note pique celles qui dansent tout près : tous les combien (s), et jusqu'où (part de l'éclat). */
  note: { tous: 0.5, rayon: 0.72 },
  /** Entre les deux coups du Dernier bal (s). */
  echo: 0.45,
  /** Les grands n'écoutent pas, mais le couvercle leur tombe dessus de tout son poids. */
  poids: 3.5,
  niveaux: [
    { delai: 3.4, joue: 3, appel: 165, rayon: 90, degats: 36, note: 5, fige: 0, coups: 1 },
    { delai: 3.4, joue: 3, appel: 210, rayon: 90, degats: 36, note: 5, fige: 0, coups: 1 },
    { delai: 3.4, joue: 3, appel: 210, rayon: 92, degats: 58, note: 8, fige: 0, coups: 1 },
    { delai: 2, joue: 3, appel: 215, rayon: 92, degats: 58, note: 8, fige: 0, coups: 1 },
    { delai: 2, joue: 3.2, appel: 220, rayon: 118, degats: 87, note: 12, fige: 0, coups: 1 },
    { delai: 1.6, joue: 3.6, appel: 300, rayon: 150, degats: 125, note: 18, fige: 0.8, coups: 2 },
  ],
} as const;

/** Les Soldats de plomb : ils restent à leur poste, et le dernier relevé rejoint le nouveau. */
export const SOLDATS = {
  /** Place que chacun garde autour de lui, et distance à laquelle on ne les attend plus. */
  ecart: 40, loin: 400,
  /** Portée d'une balle, comparée à celle du regard. */
  balle: 1.35,
  niveaux: [
    { nombre: 3, delai: 1.6, tir: 0.9, degats: 13, portee: 135, perce: false },
    { nombre: 4, delai: 1.6, tir: 0.9, degats: 13, portee: 135, perce: false },
    { nombre: 4, delai: 1.6, tir: 0.9, degats: 19.5, portee: 140, perce: false },
    { nombre: 5, delai: 1.4, tir: 0.68, degats: 19.5, portee: 145, perce: false },
    { nombre: 6, delai: 1.2, tir: 0.62, degats: 29.5, portee: 155, perce: false },
    { nombre: 8, delai: 0.9, tir: 0.72, degats: 33, portee: 175, perce: true },
  ],
} as const;

/** Les Marionnettes : celles qui restent avec toi, et celles qui changent de camp, le temps d'un acte. */
export const MARIONNETTES = {
  vitesse: 200,
  repos: 0.42,
  recul: 90,
  /** Une qui reste, si elle tombe des mains : temps avant qu'elle se relève loin de toi. */
  laisse: 1.5,
  /** L'adieu du Théâtre d'ombres. */
  adieu: { rayon: 74, degats: 1.6, recul: 160 },
  niveaux: [
    { restent: 1, troupe: 4, une: 8, degats: 13, joue: 7, adieu: false },
    { restent: 1, troupe: 5, une: 5, degats: 13, joue: 7, adieu: false },
    { restent: 1, troupe: 5, une: 5, degats: 19.5, joue: 7, adieu: false },
    { restent: 2, troupe: 8, une: 4.5, degats: 19.5, joue: 7, adieu: false },
    { restent: 2, troupe: 9, une: 4, degats: 27, joue: 9, adieu: false },
    { restent: 4, troupe: 16, une: 3, degats: 40, joue: 10, adieu: true },
  ],
} as const;
