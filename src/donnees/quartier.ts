import type { TypeEnnemi } from './ennemis';
import { CANAUX } from './quartiers/canaux';
import { CENDRES } from './quartiers/cendres';
import { CLOCHES } from './quartiers/cloches';
import { GARE } from './quartiers/gare';
import { JARDINS } from './quartiers/jardins';
import { PLACE } from './quartiers/place';

export type TypeBatiment = 'maison' | 'halle' | 'eglise' | 'gare' | 'wagon' | 'beffroi' | 'muret' | 'serre' | 'haie';

export interface Batiment {
  x: number;
  y: number;
  l: number;
  h: number;
  type: TypeBatiment;
}

export interface Rond {
  x: number;
  y: number;
  r: number;
  type: 'arbre' | 'puits' | 'cloche' | 'statue' | 'fontaine';
}

/** Un canal, ou un pont qui l'enjambe. */
export interface Bande {
  x: number;
  y: number;
  l: number;
  h: number;
}

export interface Pont extends Bande {
  /** Dans quel sens on le traverse. */
  sens: 'x' | 'y';
}

/** Une voie ferrée, d'un bord à l'autre du quartier. */
export interface Voie {
  /** Le train court le long de cet axe. */
  axe: 'x' | 'y';
  /** Sa position sur l'autre axe. */
  c: number;
  sens: 1 | -1;
}

interface Point {
  x: number;
  y: number;
}

export interface FicheReverbere extends Point {
  nom: string;
  /** Phrase dite quand il se rallume. */
  murmure: string;
  /** Une fiole d'huile attend près de chaque réverbère : de quoi se dégager une fois. */
  fiole: Point;
}

export const IDS_QUARTIERS = ['cendres', 'canaux', 'gare', 'cloches', 'jardins'] as const;
export type IdQuartier = (typeof IDS_QUARTIERS)[number];
/** Partout où l'on peut descendre : les quartiers, et la Grand-Place pour la dernière nuit. */
export type IdLieu = IdQuartier | 'place';

/** Un lieu de la ville : ses murs, et tout ce que la Nuit peut y poser. */
export interface Quartier {
  id: IdLieu;
  nom: string;
  /** Ce qu'on en lit avant de partir : une phrase, puis ce qui y guette. */
  phrase: string;
  /** « aux Cendres », « à la Gare morte » : pour finir une phrase. */
  ou: string;
  danger: string;
  /** Qui attend sous la cinquième lampe. */
  gardien: TypeEnnemi;
  /** Lampes à rallumer, toutes nuits comptées, pour y entrer ; et combien, une fois qu'une aube s'est levée sur le quartier d'avant. */
  ouverture: number;
  apresAube: number;
  /** Couleur de la nuit, multipliée sur les pierres. */
  nuit: readonly [number, number, number];
  /** Sur quoi l'on marche. Des pavés, sauf mention contraire. */
  sol?: 'pre' | 'gravier';
  largeur: number;
  hauteur: number;
  depart: Point;
  batiments: Batiment[];
  ronds: Rond[];
  /** Les endroits où une lampe peut se dresser. Les cinq premiers sont ceux de la toute première nuit. */
  reverberes: FicheReverbere[];
  /** Les fausses lueurs de la première nuit. Les suivantes, elles se tiennent aussi là où il n'y a pas de lampe. */
  mimes: Point[];
  /** Recoins où peut se cacher un coffret. La nuit en choisit trois. */
  coffrets: Point[];
  /** Porches où peut attendre le marchand. */
  porches: Point[];
  /** L'eau où l'on ne marche pas, et les ponts. */
  eaux?: Bande[];
  ponts?: Pont[];
  /** Les voies où passe le train. */
  voies?: Voie[];
  /** Des carrés d'herbe : un décor. */
  pelouses?: Bande[];
  /** Des voies mortes : un décor, à la hauteur y, de x à x + l. */
  rails?: Bande[];
}

export const QUARTIERS: Record<IdLieu, Quartier> = { cendres: CENDRES, canaux: CANAUX, gare: GARE, cloches: CLOCHES, jardins: JARDINS, place: PLACE };

/** Les cinq lampes d'une nuit : ni l'une sur l'autre, ni trop près du départ, et jamais une ronde interminable. */
export const TIRAGE = {
  lampes: 5, ecart: 620, depart: 470,
  /** Longueur de la ronde, de la plus proche en plus proche, comparée à celle de la première nuit. */
  ronde: [0.8, 1.12],
  mimes: 6, ecartMime: 330,
} as const;


export const REVERBERE = {
  /** Rayon du cercle où il faut se tenir. Dedans, on peut rester immobile. */
  rayonTenue: 96,
  /** Durée selon le nombre déjà allumés (s). L'effort n'est jamais perdu : on peut sortir et revenir. */
  duree: [15, 20, 25, 29, 33],
  /** Tant qu'on est dans le cercle, la lumière naissante protège : les ombres y ralentissent et y brûlent. */
  naissance: { ralenti: 0.35, brulure: 3 },
  /** À chaque quart du chemin, la lampe repousse tout ce qui s'est approché. */
  sursauts: { nombre: 4, rayon: 190, degats: 22, recul: 360 },
  /** Le souffle au moment où il se rallume, et la vie qu'il rend. */
  souffle: { rayon: 280, degats: 90, recul: 230, vie: 30 },

  /** Une fois allumé : un refuge, tant que sa réserve dure. On y souffle, on ne s'y installe pas. */
  refuge: {
    rayon: 150,
    brulure: 7,
    ralenti: 0.45,
    /** Vie rendue par seconde. */
    soin: 4,
    /** Secondes de protection avant que la lampe ne faiblisse, et recharge par seconde d'absence. */
    reserve: 9,
    recharge: 0.2,
  },
} as const;
