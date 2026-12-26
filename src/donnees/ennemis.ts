export type TypeEnnemi = 'rampant' | 'moucheur' | 'mime' | 'veuve' | 'ancien' | 'sonneur' | 'jumelle' | 'porteur' | 'mere' | 'veilleur' | 'passeur' | 'chef' | 'bourdon' | 'tailleuse';

export interface FicheEnnemi {
  vie: number;
  vitesse: number;
  rayon: number;
  /** Vie arrachée au contact. */
  morsure: number;
  /** Délai entre deux morsures du même ennemi (s). */
  delaiMorsure: number;
  /** Gouttes de cire lâchées. */
  cire: number;
  /** Chance de lâcher une fiole d'huile (0 à 1). */
  fiole: number;
  /** Résistance au recul (1 = normal, 0 = immobile). */
  recul: number;
  /** Un grand : il a sa jauge, ses gestes, et rien ne l'arrête. La lumière d'une lampe allumée le brûle. */
  grand?: true;
}

export const ENNEMIS: Record<TypeEnnemi, FicheEnnemi> = {
  rampant: { vie: 10, vitesse: 52, rayon: 11, morsure: 5, delaiMorsure: 0.9, cire: 1, fiole: 0.006, recul: 1 },
  moucheur: { vie: 26, vitesse: 76, rayon: 12, morsure: 7, delaiMorsure: 1, cire: 3, fiole: 0.12, recul: 0.5 },
  mime: { vie: 120, vitesse: 86, rayon: 15, morsure: 12, delaiMorsure: 1.1, cire: 10, fiole: 1, recul: 0.15 },
  veuve: { vie: 34, vitesse: 46, rayon: 13, morsure: 6, delaiMorsure: 1, cire: 4, fiole: 0.12, recul: 0.4 },
  ancien: { vie: 190, vitesse: 42, rayon: 25, morsure: 11, delaiMorsure: 1, cire: 14, fiole: 1, recul: 0.08 },
  sonneur: { vie: 95, vitesse: 44, rayon: 14, morsure: 6, delaiMorsure: 1, cire: 10, fiole: 0.4, recul: 0.4 },
  jumelle: { vie: 60, vitesse: 62, rayon: 12, morsure: 5, delaiMorsure: 1, cire: 5, fiole: 0.2, recul: 0.35 },
  porteur: { vie: 260, vitesse: 30, rayon: 27, morsure: 10, delaiMorsure: 1.1, cire: 12, fiole: 1, recul: 0.05 },
  mere: { vie: 5400, vitesse: 44, rayon: 30, morsure: 12, delaiMorsure: 1.2, cire: 30, fiole: 1, recul: 0, grand: true },
  veilleur: { vie: 9200, vitesse: 50, rayon: 30, morsure: 14, delaiMorsure: 1.2, cire: 0, fiole: 0, recul: 0, grand: true },
  passeur: { vie: 9200, vitesse: 50, rayon: 30, morsure: 14, delaiMorsure: 1.2, cire: 0, fiole: 0, recul: 0, grand: true },
  chef: { vie: 9200, vitesse: 50, rayon: 30, morsure: 14, delaiMorsure: 1.2, cire: 0, fiole: 0, recul: 0, grand: true },
  bourdon: { vie: 9200, vitesse: 50, rayon: 36, morsure: 14, delaiMorsure: 1.2, cire: 0, fiole: 0, recul: 0, grand: true },
  tailleuse: { vie: 9200, vitesse: 50, rayon: 30, morsure: 14, delaiMorsure: 1.2, cire: 0, fiole: 0, recul: 0, grand: true },
};

/** Le Moucheur : il approche, inspire, puis fonce. Il ne charge jamais qui se tient près d'un réverbère. */
export const MOUCHEUR = {
  distanceCharge: 178,
  inspiration: 0.8,
  /** Fin de l'inspiration où la direction est verrouillée : la fenêtre d'esquive. */
  verrou: 0.3,
  vitesseCharge: 440,
  dureeCharge: 0.46,
  souffle: 14,
  essoufflement: 1.5,
  /** Jamais plus de charges à la fois : un danger qu'on lit, pas un harcèlement. */
  simultanes: 2,
} as const;

/** Le Mime : un faux réverbère. On le reconnaît parce que sa lueur cligne. */
export const MIME = {
  distanceReveil: 96,
  dureeReveil: 0.65,
  /** Distance à laquelle sa fausse lueur apparaît au bord de l'écran. */
  distanceLeurre: 760,
  /** Il cligne deux fois toutes les N secondes. */
  periodeClignement: 3.4,
} as const;

/** La Veuve de suie : elle garde ses distances et pleure. Ses larmes sont lentes, et la lumière d'un réverbère les sèche. */
export const VEUVE = {
  /** Elle s'arrête à cette distance, juste au-delà du cercle de départ. */
  distance: 205,
  portee: 330,
  /** Temps entre deux larmes, et temps où elle lève son voile avant de pleurer (s). */
  delai: 3.4,
  preavis: 0.7,
  vitesseLarme: 112,
  rayonLarme: 8,
  dureeLarme: 4,
  degats: 9,
  /** Jamais plus à la fois. */
  maximum: 5,
} as const;

/** Un Ancien vient de temps en temps : gros, lent, et bien rempli. */
export const ANCIEN = { premier: 110, intervalle: 55 } as const;

/**
 * Le Sonneur : il reste en retrait et sonne. Tout ce que sa cloche atteint accourt plus vite, tant qu'il vit.
 * Il faut aller le chercher.
 */
export const SONNEUR = {
  /** Il se tient entre ces deux distances. */
  recule: 190,
  approche: 290,
  /** Premier coup après son arrivée, puis entre deux coups ; il lève sa cloche avant (s). */
  premier: 1.6,
  delai: 4,
  preavis: 0.8,
  portee: 420,
  /** Vitesse en plus, et durée : un coup manqué, et elles ralentissent. */
  hate: 0.42,
  duree: 4.6,
} as const;

/** Les Jumelles : un fil entre elles. Elles le tendent, puis balaient la rue. En vaincre une le rompt. */
export const JUMELLES = {
  /** Écart entre elles quand le fil est tendu. */
  ecart: 200,
  /** Distance à laquelle elles tendent le fil, puis préavis, balayage et répit (s). */
  distance: 250,
  preavis: 0.9,
  balayage: 2.6,
  vitesse: 104,
  repit: 2.2,
  degats: 11,
  /** Épaisseur du fil. */
  rayon: 4,
} as const;

/** Le Porteur : un cercueil qui marche. Quand il cède, ce qu'il portait en sort. */
export const PORTEUR = { contenu: 7, cercle: 46 } as const;

/**
 * Les visiteurs : Sonneur, Jumelles et Porteur viennent à leur tour, à la place d'une partie de la foule.
 * La toute première nuit n'en a pas ; ensuite, ils se présentent l'un après l'autre.
 */
export const VISITEURS = {
  premier: 70,
  intervalle: 30,
  /** Temps gagné par nuit profonde, et plancher (s). */
  presse: 3,
  plancher: 18,
  /** Ombres ordinaires qui ne viennent pas, pour chacun. */
  poids: { sonneur: 2, jumelle: 3, porteur: 6 },
  /** Nuits à avoir vécues pour croiser chacun. */
  des: { sonneur: 1, jumelle: 4, porteur: 7 },
} as const;

/** La Mère des Veuves : elle vient sous la troisième lampe. Vaincue, elle laisse un coffret. */
export const MERE = {
  /** La lampe qui l'appelle, et le silence avant elle (s). */
  lampe: 3,
  attente: 3,
  entree: 1.8,
  distance: 230,
  /** Débit des ombres ordinaires pendant le combat. */
  debit: 0.6,
  colere: 0.55,
  repos: [1.5, 0.9],
  /** Un éventail de larmes, lentes. */
  larmes: { nombre: [6, 8], ouverture: 1.6, preavis: 0.9, salves: [1, 2], intervalle: 0.7 },
  /** Son voile s'abat tout autour. */
  voile: { rayon: 165, preavis: 1.5, degats: 17 },
  /** Elle appelle ses filles. */
  filles: { nombre: 2, duree: 1.2, maximum: 4 },
} as const;

/**
 * La foule. La plupart des Rôdeurs ne viennent pas seuls : ils arrivent par grappes de petites, à peine formées.
 * Une petite n'a qu'une part de la vie, des gouttes et de la morsure d'un Rôdeur, et son coup ne laisse qu'un court répit :
 * la rue est pleine, sans que la nuit soit plus dure.
 */
export const NUEE = {
  /** Chance qu'un Rôdeur soit une grappe : nulle au tout début, quand une arme ne touche qu'une ombre à la fois. */
  debut: 30, plein: 190, chance: 0.62,
  nombre: [4, 6],
  /** Part de vie, chance de laisser une goutte, part de morsure, et répit que laisse un coup (s). */
  vie: 0.28, goutte: 0.12, morsure: 0.4, repit: 0.4,
  taille: [0.56, 0.72], vitesse: [1.02, 1.24],
  /** Écart entre elles, à la sortie des pavés. */
  ecart: 34,
  /** Ce que vaut leur mort pour ce qui compte les morts : cloches tombées, feux follets. */
  poids: 0.35,
} as const;

/**
 * La ruée : quand la rue vient de se vider, une foule arrive d'un seul côté. Elle s'annonce, on peut l'attendre ou la fuir.
 * Rompue, elle rend d'un coup toutes les gouttes laissées par terre.
 */
export const RUEE = {
  /** Après ces lampes-là. La toute première nuit n'en a qu'une. */
  lampes: [2, 4],
  /** Temps après la lampe, préavis, et temps qu'elle met à sortir (s). */
  attente: 7, preavis: 3, duree: 5,
  nombre: { 2: 40, 4: 62 } as Record<number, number>,
  /** Part de vrais Rôdeurs parmi les petites. */
  grandes: 0.16,
  /** Demi-ouverture du front (rad), et distance. */
  front: 0.62, distance: [330, 520],
  /** Part à dissiper pour la rompre, et temps au bout duquel elle s'éparpille (s). */
  rompre: 0.85, oubli: 45,
} as const;

/** Endurcissement des ombres : vie × (1 + parMinute × minutes + parReverbere × allumés). */
export const ENDURCISSEMENT = { parMinute: 0.3, parReverbere: 0.15 } as const;

/**
 * Le Veilleur Creux. Il vient quand la cinquième lampe prend, et fait sa ronde vers toi.
 * Tous ses coups s'annoncent au sol. La lumière d'un réverbère allumé le brûle : il y perd plus de vie.
 */
export const VEILLEUR = {
  /** Silence avant son arrivée, puis durée de son entrée (s). */
  attente: 2.6,
  entree: 2.4,
  distance: 220,
  /** Dégâts reçus en plus à portée d'une lampe allumée. */
  brulure: 0.5,
  /** Débit des ombres ordinaires pendant le combat. */
  debit: 0.35,
  /** Part de vie où commencent la deuxième et la troisième phase. */
  phases: [0.66, 0.33],
  /** Repos entre deux gestes, par phase (s). */
  repos: [1.9, 1.5, 1.1],
  fauche: { portee: 205, demi: 0.78, preavis: 1.05, degats: 20, proche: 215 },
  suie: { nombre: [3, 4, 6], rayon: 50, preavis: 1.15, intervalle: 0.42, degats: 13 },
  creux: { rayon: 190, preavis: 2.1, attraction: 42, degats: 24 },
  appel: { nombre: [0, 7, 10], duree: 1.1 },
} as const;

/** Ce que tous les gardiens ont en commun. */
export const GARDIEN = {
  /** Plus la flamme est forte, plus son ombre est grande : vie en plus selon le nombre d'armes évoluées. */
  ombre: [0, 0.1, 0.65, 1.2, 1.8],
  /** Part des grappes de petites pendant le combat : assez pour remplir la rue, pas pour lui servir de mur. */
  nuees: 0.4,
  /** Entre deux phases, il se referme : rien ne l'atteint, et des petites sortent autour de lui. */
  releve: { duree: 2, nombre: 8, rayon: 105 },
} as const;

export const PLAFOND_ENNEMIS = 300;
