export type IdAmelioration = 'eclats' | 'huile' | 'verre' | 'meche' | 'flambee' | 'manteau';

/** Chaque choix pèse entre frapper (Puissance), embraser (Lumière) et tenir (Vie). */
export type Famille = 'puissance' | 'lumiere' | 'vie';

/** Effets additifs, par niveau. Les parts sont relatives (0.3 = +30 %). */
export interface Effets {
  braises?: number;
  degats?: number;
  portee?: number;
  /** Ralentissement des ombres dans le halo. */
  ralenti?: number;
  gainFlamme?: number;
  degatsEmbrasement?: number;
  rayonEmbrasement?: number;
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
  niveauMax: number;
  effets: Effets;
}

const pc = (v: number): string => `${Math.round(Math.abs(v) * 100)} %`;

const E = {
  huile: { degats: 0.3 },
  verre: { portee: 0.12, ralenti: 0.1 },
  meche: { gainFlamme: 0.3 },
  flambee: { degatsEmbrasement: 0.45, rayonEmbrasement: 0.14 },
  manteau: { vieMax: 20 },
} satisfies Record<string, Effets>;

export const AMELIORATIONS: Record<IdAmelioration, FicheAmelioration> = {
  eclats: {
    id: 'eclats',
    famille: 'puissance',
    nom: 'Éclats jumeaux',
    texte: 'Ouvrir la lanterne un peu plus grand. Laisser partir ce qui veut partir.',
    effet: 'Une braise de plus à chaque tir',
    niveauMax: 4,
    effets: { braises: 1 },
  },
  huile: {
    id: 'huile',
    famille: 'puissance',
    nom: 'Huile lourde',
    texte: 'Elle brûle bas, elle brûle noir, elle brûle longtemps.',
    effet: `Tes braises frappent ${pc(E.huile.degats)} plus fort`,
    niveauMax: 5,
    effets: E.huile,
  },
  verre: {
    id: 'verre',
    famille: 'puissance',
    nom: 'Verre clair',
    texte: 'Tu as essuyé la suie. Maintenant on te voit de loin.',
    effet: `Ton halo porte ${pc(E.verre.portee)} plus loin et y ralentit les ombres de ${pc(E.verre.ralenti)}`,
    niveauMax: 4,
    effets: E.verre,
  },
  meche: {
    id: 'meche',
    famille: 'lumiere',
    nom: 'Mèche vive',
    texte: 'Tressée avec les lacets de ceux qui ne marcheront plus.',
    effet: `Ta flamme se remplit ${pc(E.meche.gainFlamme)} plus vite`,
    niveauMax: 4,
    effets: E.meche,
  },
  flambee: {
    id: 'flambee',
    famille: 'lumiere',
    nom: 'Grande Flambée',
    texte: 'Une seconde de plein jour. La Nuit s’en souviendra, toi aussi.',
    effet: `Ton embrasement brûle ${pc(E.flambee.degatsEmbrasement)} plus fort et ${pc(E.flambee.rayonEmbrasement)} plus loin`,
    niveauMax: 4,
    effets: E.flambee,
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
