export type IdAmelioration = 'eclats' | 'flambee' | 'huile' | 'verre' | 'meche' | 'recueil';

/** Effets additifs, par niveau. Les parts sont relatives (0.35 = +35 %). */
export interface Effets {
  braises?: number;
  coutSalve?: number;
  degats?: number;
  halo?: number;
  attrait?: number;
  flammeMax?: number;
  consommation?: number;
  brulure?: number;
  reprise?: number;
  vitesse?: number;
}

export interface FicheAmelioration {
  id: IdAmelioration;
  nom: string;
  /** Murmuré à l'écran quand on la choisit pour la première fois. */
  texte: string;
  /** Ce que l'on gagne, ce que l'on paie : toujours les deux. */
  gain: string;
  prix: string;
  niveauMax: number;
  effets: Effets;
}

const pc = (v: number): string => `${Math.round(Math.abs(v) * 100)} %`;

const E = {
  eclats: { braises: 1, coutSalve: 0.22 },
  huile: { degats: 0.4, halo: -0.07 },
  verre: { halo: 0.14, attrait: 0.14 },
  meche: { flammeMax: 20, consommation: 0.2 },
  recueil: { brulure: 0.6, reprise: 0.4, vitesse: -0.05 },
} satisfies Record<string, Effets>;

export const AMELIORATIONS: Record<IdAmelioration, FicheAmelioration> = {
  eclats: {
    id: 'eclats',
    nom: 'Éclats jumeaux',
    texte: 'Ouvrir la lanterne un peu plus grand. Laisser partir ce qui veut partir.',
    gain: 'Une braise de plus à chaque salve',
    prix: 'Chaque salve coûte un peu de flamme',
    niveauMax: 4,
    effets: E.eclats,
  },
  flambee: {
    id: 'flambee',
    nom: 'Grande Flambée',
    texte: 'Une seconde de plein jour. La Nuit s’en souviendra, toi aussi.',
    gain: 'Quand les ombres te cernent, une onde de feu les emporte',
    prix: 'Chaque onde coûte plus de flamme qu’une morsure',
    niveauMax: 3,
    effets: {},
  },
  huile: {
    id: 'huile',
    nom: 'Huile lourde',
    texte: 'Elle brûle bas, elle brûle noir, elle brûle longtemps.',
    gain: `Tes braises frappent ${pc(E.huile.degats)} plus fort`,
    prix: `Le halo se resserre de ${pc(E.huile.halo)}`,
    niveauMax: 4,
    effets: E.huile,
  },
  verre: {
    id: 'verre',
    nom: 'Verre clair',
    texte: 'Tu as essuyé la suie. Maintenant on te voit de loin.',
    gain: `Ta lumière porte ${pc(E.verre.halo)} plus loin, tes braises aussi`,
    prix: `Elle attire ${pc(E.verre.attrait)} d’ombres en plus`,
    niveauMax: 4,
    effets: E.verre,
  },
  meche: {
    id: 'meche',
    nom: 'Mèche longue',
    texte: 'Tressée avec les lacets de ceux qui ne marcheront plus.',
    gain: `La flamme peut monter ${E.meche.flammeMax} % plus haut, et grandit aussitôt d’autant`,
    prix: `Elle se consume ${pc(E.meche.consommation)} plus vite`,
    niveauMax: 4,
    effets: E.meche,
  },
  recueil: {
    id: 'recueil',
    nom: 'Recueillement',
    texte: 'Se taire autour d’une flamme est une manière de la nourrir.',
    gain: `À l’arrêt, la flamme brûle ${pc(E.recueil.brulure)} plus fort et reprend ${pc(E.recueil.reprise)} plus vite`,
    prix: `Tu marches ${pc(E.recueil.vitesse)} moins vite`,
    niveauMax: 4,
    effets: E.recueil,
  },
};

export const IDS_AMELIORATIONS = Object.keys(AMELIORATIONS) as IdAmelioration[];
