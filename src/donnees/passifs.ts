export type IdPassif =
  | 'huile' | 'meche' | 'verre' | 'manteau' | 'semelles' | 'gant'
  | 'briquet' | 'neige' | 'allumettes' | 'bouillotte' | 'chardon' | 'veilleuse' | 'bandouliere' | 'poches';

/** Effets additifs, par niveau. Les parts sont relatives (0.2 = +20 %). */
export interface Effets {
  degats?: number;
  /** Toutes les armes frappent plus souvent. */
  cadence?: number;
  /** Rayon du cercle, et taille de tout ce que font les armes. */
  portee?: number;
  vieMax?: number;
  vitesse?: number;
  /** Distance à laquelle la cire vient toute seule. */
  aimant?: number;
  cire?: number;
  /** Les réverbères prennent plus vite. */
  tenue?: number;
}

/** Chaque objet pèse entre frapper plus fort (Puissance), régner plus loin (Lumière) et tenir (Vie). */
export type Famille = 'puissance' | 'lumiere' | 'vie';

export interface FichePassif {
  famille: Famille;
  nom: string;
  texte: string;
  effet: string;
  /** Ce qu'apporte chaque niveau après le premier, quand il ne fait pas qu'ajouter la même chose. */
  suite?: string;
  niveauMax: number;
  effets: Effets;
  /** Nuits à avoir vécues pour le trouver en chemin. Absent : dès la première. */
  des?: number;
}

const pc = (v: number): string => `${Math.round(v * 100)} %`;

const E = {
  huile: { degats: 0.18 },
  meche: { cadence: 0.12 },
  verre: { portee: 0.09 },
  manteau: { vieMax: 20 },
  semelles: { vitesse: 0.07 },
  gant: { aimant: 0.45, cire: 0.08 },
} satisfies Partial<Record<IdPassif, Effets>>;

/** Ceux qui ne changent pas un chiffre, mais une façon de tenir la nuit. Une valeur par niveau, ou pour chaque niveau. */
export const MANIERES = {
  /** Une étincelle par goutte ramassée : sa force, et jusqu'où elle va (part du cercle). */
  briquet: { degats: [16, 26, 38, 52], portee: 1.05 },
  /** Ce que la neige ôte à leur pas, par niveau ; après combien de temps dans ton cercle elles gèlent, et combien de temps (s). */
  neige: { pas: 0.1, gel: [3.2, 2.6, 2.1, 1.7], duree: 1.5, /** Une gelée se brise au premier coup ; un grand corps en prend seulement tant de fois plus. */ lourd: 2 },
  /** Chance qu'un coup mette le feu, par niveau ; ce qu'il en reste à brûler (part du coup, plus un fond), et ses voisines quand elle tombe. */
  allumettes: { chance: 0.1, part: 0.7, fond: 12, duree: 2.4, saut: { rayon: 58, nombre: 3 } },
  /** Vie rendue par seconde, par niveau. */
  bouillotte: 0.25,
  /** À qui le touche : dégâts, plus une part de la vie maximale de celui qui le porte, et recul. */
  chardon: { degats: [16, 28, 42, 58], vie: 0.12, recul: 260, rayon: 9, delai: 0.5 },
  /** Une lampe qui tire : à quelle distance de toi elle s'y met, jusqu'où, tous les combien (s), et sa force. */
  veilleuse: { veille: 320, portee: 240, delai: 0.4, degats: [18, 28, 40, 54] },
  /** Force en plus, par place d'arme vide et par niveau. */
  poches: 0.3,
} as const;

export const PASSIFS: Record<IdPassif, FichePassif> = {
  huile: {
    famille: 'puissance',
    nom: 'Huile de colère',
    texte: 'Elle brûle bas, elle brûle noir, elle brûle longtemps.',
    effet: `Toutes tes armes frappent ${pc(E.huile.degats)} plus fort`,
    niveauMax: 4,
    effets: E.huile,
  },
  meche: {
    famille: 'puissance',
    nom: 'Mèche rapide',
    texte: 'Tressée avec les lacets de ceux qui ne marcheront plus.',
    effet: `Toutes tes armes frappent ${pc(E.meche.cadence)} plus souvent`,
    niveauMax: 4,
    effets: E.meche,
  },
  verre: {
    famille: 'lumiere',
    nom: 'Verre de lune',
    texte: 'On l’a poli un soir où elle était pleine. Il s’en souvient.',
    effet: `Ton cercle et tes armes s’agrandissent de ${pc(E.verre.portee)}`,
    niveauMax: 4,
    effets: E.verre,
  },
  manteau: {
    famille: 'vie',
    nom: 'Doublure chaude',
    texte: 'Elle vient d’un drapeau. Personne ne sait plus lequel.',
    effet: `${E.manteau.vieMax} de vie en plus, et tu es soigné d’autant`,
    niveauMax: 4,
    effets: E.manteau,
  },
  semelles: {
    famille: 'vie',
    nom: 'Bonnes semelles',
    texte: 'Pour passer devant les portes sans réveiller personne.',
    effet: `Tu marches ${pc(E.semelles.vitesse)} plus vite`,
    niveauMax: 4,
    effets: E.semelles,
  },
  gant: {
    famille: 'lumiere',
    nom: 'Main tendue',
    texte: 'Tu la tends vide. Elle ne le reste jamais longtemps.',
    effet: `Les gouttes viennent de plus loin, et comptent ${pc(E.gant.cire)} de plus`,
    niveauMax: 4,
    effets: E.gant,
  },

  briquet: {
    famille: 'puissance',
    nom: 'Briquet',
    texte: 'Il prend au troisième essai. Toi aussi.',
    effet: 'Chaque goutte ramassée lance une étincelle sur une ombre proche',
    suite: 'Ses étincelles frappent plus fort',
    niveauMax: 4,
    effets: {},
    des: 2,
  },
  neige: {
    famille: 'lumiere',
    nom: 'Boule à neige',
    texte: 'Dedans, une ville dort sous la neige. Il y a une fenêtre allumée.',
    effet: 'Il neige dans ton cercle : les ombres y ralentissent, gèlent, et se brisent au premier coup',
    suite: 'Elles ralentissent encore, et gèlent plus vite',
    niveauMax: 4,
    effets: {},
    des: 6,
  },
  allumettes: {
    famille: 'puissance',
    nom: 'Allumettes',
    texte: 'Il en reste sept. Il en reste toujours sept.',
    effet: `${pc(MANIERES.allumettes.chance)} de tes coups mettent le feu, et il saute d’ombre en ombre`,
    suite: `${pc(MANIERES.allumettes.chance)} de tes coups en plus mettent le feu`,
    niveauMax: 4,
    effets: {},
    des: 7,
  },
  bouillotte: {
    famille: 'vie',
    nom: 'Bouillotte',
    texte: 'Encore tiède. Ne demande pas depuis quand.',
    effet: `Tu reprends 1 de vie toutes les ${1 / MANIERES.bouillotte} secondes`,
    suite: `1 de vie en plus toutes les ${1 / MANIERES.bouillotte} secondes`,
    niveauMax: 4,
    effets: {},
    des: 4,
  },
  chardon: {
    famille: 'vie',
    nom: 'Chardon',
    texte: 'Qui s’y frotte s’y pique. Il n’en est pas fier.',
    effet: 'Les ombres qui te touchent se blessent et reculent. Plus tu as de vie, plus il pique',
    suite: 'Il pique plus fort',
    niveauMax: 4,
    effets: {},
    des: 10,
  },
  veilleuse: {
    famille: 'lumiere',
    nom: 'Veilleuse',
    texte: 'Pour ceux qui ont peur du noir. Donc pour tout le monde.',
    effet: 'La lampe que tu tiens, et celles que tu as rallumées, tirent sur les ombres',
    suite: 'Les lampes tirent plus fort',
    niveauMax: 4,
    effets: {},
    des: 16,
  },
  bandouliere: {
    famille: 'puissance',
    nom: 'Bandoulière',
    texte: 'Une arme de plus. Ça tient chaud, aussi.',
    effet: 'Tu peux porter une quatrième arme',
    niveauMax: 1,
    effets: {},
    des: 13,
  },
  poches: {
    famille: 'puissance',
    nom: 'Poches vides',
    texte: 'On marche mieux quand on n’a plus rien.',
    effet: `Tu ne trouves plus d’armes. Chaque place d’arme vide rend les tiennes ${pc(MANIERES.poches)} plus fortes`,
    suite: `Chaque place d’arme vide compte ${pc(MANIERES.poches)} de plus`,
    niveauMax: 4,
    effets: {},
    des: 19,
  },
};

export const IDS_PASSIFS = Object.keys(PASSIFS) as IdPassif[];
