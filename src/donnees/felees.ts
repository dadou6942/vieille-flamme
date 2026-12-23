import type { Effets } from './passifs';

/** Les cartes fêlées : un gros avantage, un vrai prix. Chacune une fois par nuit, et jamais imposée. */
export type IdFelee = 'coeur' | 'folle' | 'loupe' | 'percee' | 'pendu' | 'dette';

export interface FicheFelee {
  nom: string;
  texte: string;
  gain: string;
  prix: string;
  effets: Effets;
  /** Coups reçus plus forts, soins des lampes réduits (parts). */
  fragile?: number;
  sevrage?: number;
  /** Niveaux donnés tout de suite à l'arme la moins avancée. */
  niveaux?: number;
}

export const FELEES: Record<IdFelee, FicheFelee> = {
  coeur: {
    nom: 'Cœur à brûler', texte: 'Il brûle mieux que l’huile. Tu sais très bien pourquoi.',
    gain: 'Toutes tes armes frappent 50 % plus fort', prix: '30 de vie en moins', effets: { degats: 0.5, vieMax: -30 },
  },
  folle: {
    nom: 'Mèche folle', texte: 'Elle ne tient plus en place. Toi non plus.',
    gain: 'Toutes tes armes frappent 40 % plus souvent', prix: 'Ton cercle rétrécit de 14 %', effets: { cadence: 0.4, portee: -0.14 },
  },
  loupe: {
    nom: 'Verre fendu', texte: 'On y voit très loin. On t’y voit aussi.',
    gain: 'Ton cercle et tes armes s’agrandissent de 28 %', prix: 'Chaque coup te coûte 25 % de plus', effets: { portee: 0.28 }, fragile: 0.25,
  },
  percee: {
    nom: 'Main percée', texte: 'Tout y tombe. Rien n’y reste.',
    gain: 'Les gouttes comptent moitié plus', prix: 'Les lampes te soignent deux fois moins', effets: { cire: 0.5 }, sevrage: 0.5,
  },
  pendu: {
    nom: 'Souliers du pendu', texte: 'Il n’en avait plus l’usage. Ils courent encore.',
    gain: 'Tu marches 22 % plus vite', prix: 'Tes armes frappent 15 % moins fort', effets: { vitesse: 0.22, degats: -0.15 },
  },
  dette: {
    nom: 'Dette de flamme', texte: 'Elle a dit : tu me rendras ça à l’aube.',
    gain: 'Deux niveaux tout de suite pour ta plus jeune arme', prix: '25 de vie en moins', effets: { vieMax: -25 }, niveaux: 2,
  },
};

export const IDS_FELEES = Object.keys(FELEES) as IdFelee[];

export const TIRAGE_FELEES = {
  /** Niveau à partir duquel il en paraît, chance à chaque choix, et nombre par nuit. */
  niveau: 4, chance: 0.24, maximum: 3,
} as const;
