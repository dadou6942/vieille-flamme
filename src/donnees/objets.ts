import type { Effets } from './passifs';

/** Ce que le Lampiste porte d'une nuit à l'autre. Un objet par emplacement. */
export type Emplacement = 'coiffe' | 'habit' | 'outil' | 'souvenir';
/** Le nom d'une place, seule puis à plusieurs. */
export const EMPLACEMENTS_OBJETS: Record<Emplacement, readonly [string, string]> = { coiffe: ['Coiffe', 'Coiffes'], habit: ['Habit', 'Habits'], outil: ['Outil', 'Outils'], souvenir: ['Souvenir', 'Souvenirs'] };
export const OU_SE_PORTE: Record<Emplacement, string> = { coiffe: 'Une seule, sur la tête', habit: 'Un seul, sur le dos', outil: 'Un seul, dans la main', souvenir: 'Un seul, contre le cœur' };
export const IDS_EMPLACEMENTS = Object.keys(EMPLACEMENTS_OBJETS) as Emplacement[];

/** Le grade d'un objet, du plus froid au plus chaud. Trois objets identiques en font un du grade suivant. */
export type Grade = 0 | 1 | 2 | 3;
export const GRADES = ['Cendre', 'Braise', 'Flamme', 'Soleil'] as const;
export const GRADE_MAX = 3;
export const PAR_FONTE = 3;
/** Étincelles demandées par le fondeur pour remplacer le troisième objet, selon le grade de ceux qu'on a. */
export const PRIX_COMPLEMENT: readonly number[] = [40, 140, 450];

export type IdObjet =
  | 'chapeau' | 'miroir' | 'capuche'
  | 'gabardine' | 'redingote' | 'tablier'
  | 'burette' | 'mouchettes' | 'cle'
  | 'montre' | 'medaillon' | 'alliance';

/** Ce qu'un objet sait faire de plus, à partir du grade Braise. */
export type IdPouvoir = 'pare' | 'ville' | 'discret' | 'ressac' | 'chasse' | 'moisson' | 'huile' | 'aubaine' | 'verrou' | 'arret' | 'coffret' | 'serment';

type Quatre = [number, number, number, number];

export interface FicheObjet {
  nom: string;
  emplacement: Emplacement;
  texte: string;
  /** Effet permanent, grade par grade. */
  stat: keyof Effets;
  valeurs: Quatre;
  pouvoir: IdPouvoir;
  /** Force du pouvoir, grade par grade. Zéro : il dort encore. */
  forces: Quatre;
}

export const OBJETS: Record<IdObjet, FicheObjet> = {
  chapeau: {
    nom: 'Chapeau à large bord', emplacement: 'coiffe',
    texte: 'Il a gardé la forme de la pluie.',
    stat: 'vieMax', valeurs: [8, 16, 26, 40],
    pouvoir: 'pare', forces: [0, 50, 38, 26],
  },
  miroir: {
    nom: 'Coiffe à miroir', emplacement: 'coiffe',
    texte: 'Le miroir ne te montre pas. Il montre ce qu’il y a derrière.',
    stat: 'portee', valeurs: [0.02, 0.04, 0.07, 0.11],
    pouvoir: 'ville', forces: [0, 0.02, 0.03, 0.05],
  },
  capuche: {
    nom: 'Capuche de suie', emplacement: 'coiffe',
    texte: 'Taillée dans un voile. On ne demande pas lequel.',
    stat: 'vitesse', valeurs: [0.02, 0.04, 0.06, 0.1],
    pouvoir: 'discret', forces: [0, 0.3, 0.5, 0.7],
  },
  gabardine: {
    nom: 'Gabardine cirée', emplacement: 'habit',
    texte: 'La pluie glissait dessus. Le reste aussi, les bons soirs.',
    stat: 'vieMax', valeurs: [10, 20, 32, 50],
    pouvoir: 'ressac', forces: [0, 9, 7, 5],
  },
  redingote: {
    nom: 'Redingote du guet', emplacement: 'habit',
    texte: 'Il manque un bouton. Quelqu’un le cherche encore.',
    stat: 'degats', valeurs: [0.04, 0.08, 0.14, 0.22],
    pouvoir: 'chasse', forces: [0, 0.15, 0.25, 0.4],
  },
  tablier: {
    nom: 'Tablier de cirière', emplacement: 'habit',
    texte: 'Il sent le miel. Personne n’a revu d’abeille.',
    stat: 'cire', valeurs: [0.05, 0.1, 0.17, 0.27],
    pouvoir: 'moisson', forces: [0, 2, 3, 5],
  },
  burette: {
    nom: 'Burette à long bec', emplacement: 'outil',
    texte: 'Trois gouttes par lampe. Jamais quatre, disait le vieux.',
    stat: 'degats', valeurs: [0.03, 0.06, 0.11, 0.18],
    pouvoir: 'huile', forces: [0, 0.2, 0.35, 0.55],
  },
  mouchettes: {
    nom: 'Mouchettes d’argent', emplacement: 'outil',
    texte: 'Elles coupent les mèches trop longues. Les adieux aussi.',
    stat: 'cadence', valeurs: [0.03, 0.06, 0.1, 0.16],
    pouvoir: 'aubaine', forces: [0, 0.4, 0.7, 1.2],
  },
  cle: {
    nom: 'Clé de réverbère', emplacement: 'outil',
    texte: 'Elle ouvre toutes les lampes de la ville. Aucune porte.',
    stat: 'tenue', valeurs: [0.05, 0.1, 0.17, 0.27],
    pouvoir: 'verrou', forces: [0, 0.6, 1, 1.5],
  },
  montre: {
    nom: 'Montre arrêtée', emplacement: 'souvenir',
    texte: 'Un mardi, à cinq heures dix.',
    stat: 'cadence', valeurs: [0.02, 0.05, 0.09, 0.14],
    pouvoir: 'arret', forces: [0, 1.2, 1.8, 2.5],
  },
  medaillon: {
    nom: 'Médaillon vide', emplacement: 'souvenir',
    texte: 'Le portrait est parti. La place est restée.',
    stat: 'aimant', valeurs: [0.12, 0.25, 0.4, 0.6],
    pouvoir: 'coffret', forces: [0, 1, 2, 3],
  },
  alliance: {
    nom: 'Alliance de la veuve', emplacement: 'souvenir',
    texte: 'Elle dit qu’il ne reviendra pas. Elle la fait briller quand même.',
    stat: 'vieMax', valeurs: [6, 12, 20, 32],
    pouvoir: 'serment', forces: [0, 0.2, 0.35, 0.55],
  },
};

export const IDS_OBJETS = Object.keys(OBJETS) as IdObjet[];
/** Ceux qu'il faut mériter auprès d'un habitant. Les autres se trouvent dès la première nuit. */
export const OBJETS_CONFIES: readonly IdObjet[] = ['capuche', 'tablier', 'cle', 'alliance'];

/** Temps entre deux arrêts de la Montre (s), et ombres dissipées pour que le Tablier rende de la vie. */
export const POUVOIRS = { arret: 25, moisson: 50, ressac: { rayon: 135, recul: 340, degats: 18 } } as const;

const pc = (v: number): string => `${Math.round(v * 100)} %`;
const s = (v: number): string => `${String(v).replace('.', ',')} s`;

const DIRE_STAT: Record<keyof Effets, (v: number) => string> = {
  vieMax: (v) => `${v} de vie en plus`,
  degats: (v) => `Tes armes frappent ${pc(v)} plus fort`,
  cadence: (v) => `Tes armes frappent ${pc(v)} plus souvent`,
  portee: (v) => `Ton cercle s’agrandit de ${pc(v)}`,
  vitesse: (v) => `Tu marches ${pc(v)} plus vite`,
  aimant: (v) => `La cire vient de ${pc(v)} plus loin`,
  cire: (v) => `La cire compte ${pc(v)} de plus`,
  tenue: (v) => `Les réverbères prennent ${pc(v)} plus vite`,
};

const DIRE_POUVOIR: Record<IdPouvoir, (v: number) => string> = {
  pare: (v) => `Toutes les ${v} s, il arrête un coup à ta place`,
  ville: (v) => `Chaque réverbère rallumé agrandit ton cercle de ${pc(v)} pour la nuit`,
  discret: (v) => `Le souffle des Moucheurs et les larmes des Veuves font ${pc(v)} moins mal`,
  ressac: (v) => `Quand on te blesse, une onde repousse les ombres, toutes les ${v} s au plus`,
  chasse: (v) => `Tu frappes ${pc(v)} plus fort les Anciens et les gardiens`,
  moisson: (v) => `Toutes les ${POUVOIRS.moisson} ombres dissipées, tu retrouves ${v} de vie`,
  huile: (v) => `Les fioles embrasent ${pc(v)} plus large et plus fort`,
  aubaine: (v) => `Les ombres laissent ${pc(v)} de fioles en plus`,
  verrou: (v) => `Quand un réverbère sursaute, les ombres se figent ${s(v)}`,
  arret: (v) => `Toutes les ${POUVOIRS.arret} s, les ombres de ton cercle se figent ${s(v)}`,
  coffret: (v) => (v > 1 ? `${v} coffrets de plus se cachent dans chaque nuit` : 'Un coffret de plus se cache dans chaque nuit'),
  serment: (v) => `Sous un tiers de ta vie, tes armes frappent ${pc(v)} plus fort`,
};

export const direStat = (id: IdObjet, g: Grade): string => DIRE_STAT[OBJETS[id].stat](OBJETS[id].valeurs[g]);
/** Le pouvoir à ce grade ; au grade Cendre, ce qu'il deviendra. */
export const direPouvoir = (id: IdObjet, g: Grade): string => DIRE_POUVOIR[OBJETS[id].pouvoir](OBJETS[id].forces[Math.max(1, g)]!);

export interface Piece {
  id: IdObjet;
  grade: Grade;
}

/** Les effets permanents de ce qu'on porte, additionnés. */
export function effetsPortes(pieces: readonly Piece[]): Effets {
  const e: Effets = {};
  for (const { id, grade } of pieces) e[OBJETS[id].stat] = (e[OBJETS[id].stat] ?? 0) + OBJETS[id].valeurs[grade];
  return e;
}

const COURT: Record<keyof Effets, string> = {
  vieMax: 'vie', degats: 'force', cadence: 'cadence', portee: 'portée', vitesse: 'vitesse', aimant: 'aimant', cire: 'cire', tenue: 'allumage',
};
/** Tout ce que l'équipement ajoute, en quelques mots courts. */
export const direTotaux = (pieces: readonly Piece[]): string[] => direEffets(effetsPortes(pieces));
export const direEffets = (e: Effets): string[] =>
  (Object.entries(e) as [keyof Effets, number][]).map(([k, v]) => `+${k === 'vieMax' ? v : pc(v)} ${COURT[k]}`);

export type Pouvoirs = Record<IdPouvoir, number>;
export function pouvoirsPortes(pieces: readonly Piece[]): Pouvoirs {
  const p = Object.fromEntries(IDS_OBJETS.map((id) => [OBJETS[id].pouvoir, 0])) as Pouvoirs;
  for (const { id, grade } of pieces) p[OBJETS[id].pouvoir] = OBJETS[id].forces[grade];
  return p;
}

/**
 * Ce qu'une nuit laisse sur le seuil, gagnée ou perdue : un objet à la première, troisième et cinquième lampe,
 * un par coffret ouvert, et davantage à l'aube.
 */
export const TROUVAILLES = {
  lampes: [1, 3, 5],
  aube: 2,
  /** Grade garanti du premier objet de l'aube. */
  gradeAube: 1 as Grade,
  /** Chance de trouver mieux que de la Cendre, puis ce qu'ajoute chaque nuit plus profonde. */
  braise: 0.1, braiseParProfondeur: 0.14,
  flamme: 0, flammeParProfondeur: 0.04,
  /** Ce qu'on porte, et ce qu'on a déjà en double, revient un peu plus souvent. */
  poids: { porte: 0.8, double: 0.7 },
} as const;
