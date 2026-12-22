export type IdPassif = 'huile' | 'meche' | 'verre' | 'manteau' | 'semelles' | 'gant';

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
  niveauMax: number;
  effets: Effets;
}

const pc = (v: number): string => `${Math.round(v * 100)} %`;

const E = {
  huile: { degats: 0.18 },
  meche: { cadence: 0.12 },
  verre: { portee: 0.09 },
  manteau: { vieMax: 20 },
  semelles: { vitesse: 0.07 },
  gant: { aimant: 0.45, cire: 0.08 },
} satisfies Record<IdPassif, Effets>;

export const PASSIFS: Record<IdPassif, FichePassif> = {
  huile: {
    famille: 'puissance',
    nom: 'Huile lourde',
    texte: 'Elle brûle bas, elle brûle noir, elle brûle longtemps.',
    effet: `Toutes tes armes frappent ${pc(E.huile.degats)} plus fort`,
    niveauMax: 4,
    effets: E.huile,
  },
  meche: {
    famille: 'puissance',
    nom: 'Mèche vive',
    texte: 'Tressée avec les lacets de ceux qui ne marcheront plus.',
    effet: `Toutes tes armes frappent ${pc(E.meche.cadence)} plus souvent`,
    niveauMax: 4,
    effets: E.meche,
  },
  verre: {
    famille: 'lumiere',
    nom: 'Verre clair',
    texte: 'Tu as essuyé la suie. Maintenant on te voit de loin.',
    effet: `Ton cercle et tes armes s’agrandissent de ${pc(E.verre.portee)}`,
    niveauMax: 4,
    effets: E.verre,
  },
  manteau: {
    famille: 'vie',
    nom: 'Manteau doublé',
    texte: 'La doublure vient d’un drapeau. Personne ne sait plus lequel.',
    effet: `${E.manteau.vieMax} de vie en plus, et tu es soigné d’autant`,
    niveauMax: 4,
    effets: E.manteau,
  },
  semelles: {
    famille: 'vie',
    nom: 'Semelles de feutre',
    texte: 'Pour passer devant les portes sans réveiller personne.',
    effet: `Tu marches ${pc(E.semelles.vitesse)} plus vite`,
    niveauMax: 4,
    effets: E.semelles,
  },
  gant: {
    famille: 'lumiere',
    nom: 'Gant de cirière',
    texte: 'Trop petit pour toi. La cire, elle, le reconnaît.',
    effet: `La cire vient de plus loin, et compte ${pc(E.gant.cire)} de plus`,
    niveauMax: 4,
    effets: E.gant,
  },
};

export const IDS_PASSIFS = Object.keys(PASSIFS) as IdPassif[];
