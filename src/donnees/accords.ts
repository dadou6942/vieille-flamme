import type { IdArme } from './armes';

/** Chaque arme a une voix. Deux armes évoluées, portées ensemble, en réveillent une troisième selon leurs voix. */
export type Voix = 'feu' | 'airain' | 'main' | 'cire';

export const VOIX: Record<IdArme, Voix> = {
  lanterne: 'feu', soufflet: 'feu', encensoir: 'airain', cloche: 'airain', perche: 'main', chien: 'main', cierges: 'cire', phalenes: 'cire',
  artifice: 'feu', boite: 'airain', soldats: 'airain', cerceau: 'main', cerfvolant: 'main', marionnettes: 'cire',
};

export type IdAccord = 'midi' | 'moisson' | 'lactee' | 'tocsin' | 'vepres' | 'follets' | 'unisson';

export interface FicheAccord {
  nom: string;
  texte: string;
  effet: string;
}

export const ACCORDS: Record<IdAccord, FicheAccord> = {
  midi: { nom: 'Midi', texte: 'Il est midi. Personne n’y croit, mais il est midi.', effet: 'Une couronne de braises part de toi, toutes les trois secondes' },
  moisson: { nom: 'La Moisson', texte: 'On a semé des lampes. Voilà ce qui pousse.', effet: 'Une vague de feu balaie la rue autour de toi' },
  lactee: { nom: 'La Voie lactée', texte: 'Elles tombent une à une. Il en restait donc.', effet: 'Des étoiles tombent sur les ombres de ton cercle' },
  tocsin: { nom: 'L’Alarme', texte: 'Tout ce qui bougeait a écouté.', effet: 'Fige et frappe tout ton cercle, toutes les six secondes' },
  vepres: { nom: 'La Veillée', texte: 'Huit flammes en rond. Tu es au milieu, tu chantes faux.', effet: 'Un cercle de bougies se plante autour de toi' },
  follets: { nom: 'Les Feux follets', texte: 'Ce qui s’éteint rallume le suivant.', effet: 'Une ombre vaincue sur trois éclate et brûle ses voisines' },
  unisson: { nom: 'L’Unisson', texte: 'Deux voix pareilles n’en font qu’une, mais quelle voix.', effet: 'Toutes tes armes frappent 30 % plus fort' },
};
export const IDS_ACCORDS = Object.keys(ACCORDS) as IdAccord[];

const PAIRES: Record<string, IdAccord> = {
  'airain+feu': 'midi', 'feu+main': 'moisson', 'cire+feu': 'lactee', 'airain+main': 'tocsin', 'airain+cire': 'vepres', 'cire+main': 'follets',
};

export const accordDe = (a: IdArme, b: IdArme): IdAccord =>
  VOIX[a] === VOIX[b] ? 'unisson' : PAIRES[[VOIX[a], VOIX[b]].sort().join('+')]!;

/** Réglages de ces troisièmes armes. Dégâts, délais et rayons sont modulés comme ceux des autres. */
export const ACCORD = {
  midi: { delai: 3, braises: 16, degats: 24 },
  moisson: { delai: 3.2, rayon: 270, degats: 46, recul: 200 },
  lactee: { delai: 0.42, rayon: 44, degats: 40 },
  tocsin: { delai: 6, rayon: 240, degats: 80, fige: 1.3 },
  vepres: { delai: 5.5, nombre: 8, orbite: 100, duree: 4.5, rayon: 46, brulure: 44 },
  follets: { chance: 0.34, rayon: 78, degats: 40 },
  unisson: { degats: 0.3 },
} as const;
