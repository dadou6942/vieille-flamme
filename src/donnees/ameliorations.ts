import { FLAMBEE } from './armes';

export type IdAmelioration = 'eclats' | 'huile' | 'verre' | 'meche' | 'flambee' | 'manteau';

/** Chaque choix pèse entre frapper plus fort (Puissance), régner plus loin (Lumière) et tenir (Vie). */
export type Famille = 'puissance' | 'lumiere' | 'vie';

/** Effets additifs, par niveau. Les parts sont relatives (0.3 = +30 %). */
export interface Effets {
  braises?: number;
  degats?: number;
  portee?: number;
  /** Ralentissement des ombres dans le halo. */
  ralenti?: number;
  /** Tirs par seconde en plus. */
  cadence?: number;
  vieMax?: number;
}

export interface FicheAmelioration {
  id: IdAmelioration;
  famille: Famille;
  nom: string;
  /** Murmuré à l'écran quand on la choisit pour la première fois. */
  texte: string;
  /** Ce qu'elle fait, en une phrase. */
  effet: string;
  /** La même chose à partir du deuxième niveau, si la phrase change. */
  effetSuivant?: string;
  niveauMax: number;
  effets: Effets;
}

const pc = (v: number): string => `${Math.round(Math.abs(v) * 100)} %`;

const E = {
  huile: { degats: 0.3 },
  verre: { portee: 0.12, ralenti: 0.1 },
  meche: { cadence: 0.2 },
  manteau: { vieMax: 20 },
} satisfies Record<string, Effets>;

export const AMELIORATIONS: Record<IdAmelioration, FicheAmelioration> = {
  eclats: {
    id: 'eclats',
    famille: 'puissance',
    nom: 'Éclats jumeaux',
    texte: 'Ouvrir la lanterne un peu plus grand. Laisser partir ce qui veut partir.',
    effet: 'Tu tires une braise de plus à chaque fois',
    niveauMax: 4,
    effets: { braises: 1 },
  },
  huile: {
    id: 'huile',
    famille: 'puissance',
    nom: 'Huile lourde',
    texte: 'Elle brûle bas, elle brûle noir, elle brûle longtemps.',
    effet: `Tes tirs frappent ${pc(E.huile.degats)} plus fort`,
    niveauMax: 5,
    effets: E.huile,
  },
  verre: {
    id: 'verre',
    famille: 'lumiere',
    nom: 'Verre clair',
    texte: 'Tu as essuyé la suie. Maintenant on te voit de loin.',
    effet: `Ton cercle de tir s’agrandit de ${pc(E.verre.portee)} et ralentit les ombres`,
    niveauMax: 4,
    effets: E.verre,
  },
  meche: {
    id: 'meche',
    famille: 'puissance',
    nom: 'Mèche vive',
    texte: 'Tressée avec les lacets de ceux qui ne marcheront plus.',
    effet: `Tu tires ${pc(E.meche.cadence)} plus vite`,
    niveauMax: 4,
    effets: E.meche,
  },
  flambee: {
    id: 'flambee',
    famille: 'lumiere',
    nom: 'Grande Flambée',
    texte: 'Une seconde de plein jour. La Nuit s’en souviendra, toi aussi.',
    effet: `Toutes les ${FLAMBEE[0].delai} secondes, un cercle de feu repousse les ombres`,
    effetSuivant: 'Ton cercle de feu revient plus vite, et brûle plus fort',
    niveauMax: FLAMBEE.length,
    effets: {}, // voir FLAMBEE dans armes.ts
  },
  manteau: {
    id: 'manteau',
    famille: 'vie',
    nom: 'Manteau doublé',
    texte: 'La doublure vient d’un drapeau. Personne ne sait plus lequel.',
    effet: `${E.manteau.vieMax} de vie en plus, et tu es soigné d’autant`,
    niveauMax: 4,
    effets: E.manteau,
  },
};

export const IDS_AMELIORATIONS = Object.keys(AMELIORATIONS) as IdAmelioration[];
