import type { IdAccord } from '../donnees/accords';
import type { IdAmelioration } from '../donnees/ameliorations';
import type { IdArme } from '../donnees/armes';
import type { IdBut } from '../donnees/buts';
import type { IdHabitant } from '../donnees/cite';
import type { IdFelee } from '../donnees/felees';
import type { Emplacement, IdObjet } from '../donnees/objets';
import type { IdPerso, IdSavoir } from '../donnees/personnages';
import type { IdOffre } from '../donnees/rencontres';
import type { IdTalent } from '../donnees/talents';
import { COLONNES, PLANCHE } from './planche';

const svg = (corps: string, vue = '0 0 64 64'): string =>
  `<svg viewBox="${vue}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${corps}</svg>`;

/**
 * Les illustrations sont peintes d'avance par `outils/illustrations`, toutes sur une planche.
 * Un <svg> vide porte l'image : les tailles de la feuille de style valent pour lui comme pour un dessin au trait.
 */
type Illustration = (typeof PLANCHE)[number];
const RANGS = Math.ceil(PLANCHE.length / COLONNES);
export const image = (nom: Illustration): string => {
  const i = PLANCHE.indexOf(nom);
  const part = (k: number, n: number): string => `${Math.round((k / (n - 1)) * 1e4) / 100}%`;
  return `<svg class="illu" viewBox="0 0 64 64" aria-hidden="true" style="background-size:${COLONNES * 100}% ${RANGS * 100}%;background-position:${part(i % COLONNES, COLONNES)} ${part(Math.floor(i / COLONNES), RANGS)}"></svg>`;
};
/** Un lot d'images de même préfixe. Le compilateur vérifie que chacune est sur la planche, et qu'il n'en manque pas. */
const lot = <const P extends string, const K extends string>(prefixe: P, ids: readonly K[] & (`${P}${K}` extends Illustration ? unknown : never)): Record<K, string> =>
  Object.fromEntries((ids as readonly K[]).map((id) => [id, image(`${prefixe}${id}` as Illustration)])) as Record<K, string>;

export const ICONES: Record<IdAmelioration, string> = lot('', ['lanterne', 'encensoir', 'cloche', 'perche', 'cierges', 'phalenes', 'chien', 'soufflet', 'semelles', 'gant', 'huile', 'verre', 'meche', 'manteau']);
/** Une arme évoluée a sa propre image : on ne la confond plus avec ce qu'elle était. */
export const ICONES_EVOLUES: Record<IdArme, string> = lot('e_', ['lanterne', 'encensoir', 'cloche', 'perche', 'cierges', 'phalenes', 'chien', 'soufflet']);
/** Les cartes fêlées. */
export const ICONES_FELEES: Record<IdFelee, string> = lot('f_', ['coeur', 'folle', 'loupe', 'percee', 'pendu', 'dette']);
/** Ce que vend le marchand. */
export const ICONES_OFFRES: Record<IdOffre, string> = lot('o_', ['flamme', 'souffle', 'veille', 'plan', 'fioles']);
/** Ce que réveillent deux armes évoluées. */
export const ICONES_ACCORDS: Record<IdAccord, string> = lot('a_', ['midi', 'moisson', 'lactee', 'tocsin', 'vepres', 'follets', 'unisson']);
/** Les savoir-faire, trois par porteur de lampe. */
export const ICONES_SAVOIRS: Record<IdSavoir, string> = lot('s_', ['tour', 'guet', 'geste', 'fonte', 'veillee', 'miel', 'enclume', 'cuir', 'rouge', 'marc', 'deuxAs', 'pressentiment', 'rappel', 'salut', 'coulisses', 'carteDuCiel', 'terreBrulee', 'longueVue']);
/** Ceux qui portent la lampe, vus de près. */
export const BUSTES: Record<IdPerso, string> = lot('p_', ['noctambre', 'ciriere', 'fondeur', 'veuve', 'actrice', 'astronome']);
/** L'atelier. */
export const ICONES_TALENTS: Record<IdTalent, string> = {
  ...lot('t_', ['coeur', 'poigne', 'patience', 'relance']), optique: ICONES.verre, jambes: ICONES.semelles, flair: ICONES.gant, souffle: ICONES.meche,
};
/** Ce que le Lampiste porte d'une nuit à l'autre. */
export const ICONES_OBJETS: Record<IdObjet, string> = lot('', ['chapeau', 'miroir', 'capuche', 'gabardine', 'redingote', 'tablier', 'burette', 'mouchettes', 'cle', 'montre', 'medaillon', 'alliance']);
/** Ce qu'on compte. */
export const LUCIOLE = image('u_luciole');
export const REVERBERE = image('u_lampe');
/** Ce que la nuit demande : cinq lampes, Lou, la Grande Lampe, une pie et sa flamme. */
export const ICONES_BUTS: Record<IdBut, string> = { ronde: REVERBERE, ...lot('b_', ['escorte', 'siege', 'chasse']) };

/** Le coffret de la scène d'ouverture : le couvercle se lève à part. */
export const COFFRE = '<i class="dedans"></i><i class="fond"></i><i class="couvercle"></i>';

/** Une fenêtre, et quelqu'un derrière. Éteinte, elle attend. */
const fenetre = (corps: string, feu: string): string =>
  `<svg viewBox="0 0 72 92" aria-hidden="true"><defs><radialGradient id="${feu}" cx="0.5" cy="0.62" r="0.75"><stop offset="0" stop-color="#ffe6b4"/><stop offset="0.45" stop-color="#ffb257"/><stop offset="1" stop-color="#a34f1d"/></radialGradient></defs>
  <path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="url(#${feu})"/>${corps}
  <path d="M36 3v85M6 46h60" stroke="#120d14" stroke-width="2" opacity="0.8"/><path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="none" stroke="#0a0d1a" stroke-width="5"/>
  <path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="none" stroke="#5f77b8" stroke-width="1.4"/><path d="M1 89h70" stroke="#5f77b8" stroke-width="3"/></svg>`;
const N = 'fill="#0d0b14"';
export const PORTRAITS: Record<IdHabitant, string> = {
  // un bonnet, un chignon, et un cierge qu'elle protège de la main
  ciriere: fenetre(`<path ${N} d="M12 88c1-17 7-25 17-28-6-4-9-10-8-18 1-9 8-14 16-13 9 1 14 8 13 16 0 7-3 12-8 15 10 3 16 11 17 28z"/><path ${N} d="M19 40c0-13 9-19 19-18 10 1 16 8 15 18-6-4-13-5-18-4-6 0-12 1-16 4zM49 26c5-4 11 0 9 6-1 4-6 5-9 2z"/>
    <path d="M20 88V68h7v20z" fill="#f7e3bd"/><path d="M23.5 66c-5-4-2-9 0-13 2 4 5 9 0 13z" fill="#fff6dc"/><path ${N} d="M28 72c5-3 9 0 9 4l-3 12h-8z"/>`, 'feu-ciriere'),
  // large d'épaules, une barbe, un marteau sur l'épaule
  fondeur: fenetre(`<path ${N} d="M6 88c0-16 8-24 20-27-3-3-5-7-5-12h30c0 5-2 9-5 12 12 3 20 11 20 27z"/><path ${N} d="M22 40c0-10 6-16 14-16s14 6 14 16c1 8-1 17-6 23-3 4-5 6-8 6s-5-2-8-6c-5-6-7-15-6-23z"/>
    <path d="M27 38c3-2 5-2 7 0M38 38c2-2 4-2 7 0" stroke="#e08a3a" stroke-width="1.4" fill="none"/><path ${N} d="M50 88l8-46 4 1-7 45zM49 34l17 4-2 9-17-4z"/>`, 'feu-fondeur'),
  // un voile, un visage qu'on devine, une lanterne éteinte contre elle
  veuve: fenetre(`<path ${N} d="M10 88c0-22 6-32 12-42 1-15 6-23 14-23s13 8 14 23c6 10 12 20 12 42z"/><path d="M30 42c0-6 3-9 6-9s6 3 6 9-3 11-6 11-6-5-6-11z" fill="#7a4a2a" opacity="0.750"/>
    <path d="M22 46c3 14 2 28-2 42M50 46c-3 14-2 28 2 42M36 56v32" stroke="#6b4128" stroke-width="1.1" fill="none"/><path d="M31 70h10l2 12H29zM33 70c0-5 6-5 6 0" fill="#0d0b14" stroke="#e0a25a" stroke-width="1.4"/>`, 'feu-veuve'),
  // une main levée, une plume au chapeau, un masque qu'elle vient d'ôter
  actrice: fenetre(`<path ${N} d="M9 88c1-15 7-23 17-27-7-3-10-9-9-18h29c1 8-2 14-8 18 11 4 17 12 18 27z"/><path ${N} d="M20 43c-1-10 5-17 12-17s13 6 13 17c-2 3-1 9-5 13-2 3-5 4-8 4s-6-2-8-5c-3-4-3-9-4-12z"/><path ${N} d="M9 34c10 2 38 2 46-5-2-3-8-4-12-4-2-6-8-9-14-8-6 0-10 5-11 11-4 1-8 3-9 6z"/>
    <path d="M42 20c7-9 15-9 20-5-7 0-12 5-17 11" fill="none" stroke="#0d0b14" stroke-width="3.4"/><path ${N} d="M49 88c-1-10 2-20 9-29l4 3c-4 8-5 17-4 26z"/><path d="M53 45c6-3 13-1 15 1 1 9-3 15-8 15s-8-7-7-16z" fill="#f7e3bd" stroke="#0d0b14" stroke-width="1.4"/><path d="M56 50l3 1M62 51l3-1M57 56c2 2 4 2 6 0" stroke="#0d0b14" stroke-width="1.4" fill="none"/>`, 'feu-actrice'),
  // penché sur sa lunette, le col relevé
  astronome: fenetre(`<path ${N} d="M7 88c0-18 7-27 20-31l22 1c9 5 13 14 14 30z"/><path ${N} d="M19 40c-1-13 6-19 15-19s15 6 14 18c0 8-3 14-7 17-3 3-9 3-13 0-5-3-8-9-9-16z"/><path ${N} d="M19 56c5-6 22-8 31 1l-5 8H24z"/><path d="M20 32c4-9 20-12 27-1M22 26l-5 4M45 24l4 4" stroke="#0d0b14" stroke-width="3" fill="none"/>
    <path ${N} d="M39 41l25-18 5 7-26 17z"/><path d="M62 24l5 7M47 36l4 7" stroke="#e08a3a" stroke-width="1.4"/><circle cx="38" cy="42" r="4.600" fill="#ffd894" stroke="#0d0b14" stroke-width="2"/><path d="M27 42a3.500 3.500 0 1 0 .1 0" fill="none" stroke="#e08a3a" stroke-width="1.3"/>`, 'feu-astronome'),
};
export const FENETRE_NOIRE = `<svg viewBox="0 0 72 92" aria-hidden="true"><path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="#0a0f22" stroke="#3d4f82" stroke-width="1.4"/><path d="M36 3v85M6 46h60M1 89h70" stroke="#3d4f82" stroke-width="1.6"/><path d="M12 80l16-22M44 34l14-18M44 82l10-13" stroke="#1b2543" stroke-width="1.4"/></svg>`;

/** Les onglets : des formes pleines, qu'on reconnaît du coin de l'œil. */
const plein = (corps: string): string => `<svg viewBox="0 0 28 28" fill="currentColor" stroke="none" aria-hidden="true">${corps}</svg>`;
/** La rosace, pour l'atelier qui y mène aussi. */
export const VITRAIL = plein('<path fill-rule="evenodd" d="M14 1a13 13 0 1 0 .01 0zM14 10a4 4 0 1 0 .01 0zM14 3.300l2 4.200a7 7 0 0 0-4 0zM22 7l-1.800 4.300a7 7 0 0 0-2.700-2.700zM24.700 14l-4.300 2a7 7 0 0 0 0-4zM22 21l-4.500-1.600a7 7 0 0 0 2.700-2.700zM14 24.700l-2-4.200a7 7 0 0 0 4 0zM6 21l1.800-4.300a7 7 0 0 0 2.700 2.700zM3.300 14l4.300-2a7 7 0 0 0 0 4zM6 7l4.500 1.600a7 7 0 0 0-2.700 2.700z"/>');
/** Une forme par place : ce qu'on y met se reconnaît sans lire. */
export const ICONES_PLACES: Record<Emplacement, string> = {
  coiffe: plein('<path d="M8.700 4.700c3.400-1.200 7.200-1.200 10.600 0l-.7 8.800c-3 .9-6.200.9-9.200 0z"/><path d="M9.200 15.300c3.200.9 6.400.9 9.600 0l.1 1.800c1.900.4 4.100.2 6.600-.6-1.700 4.200-6.200 6.300-11.500 6.300S4.200 20.700 2.500 16.500c2.500.8 4.700 1 6.600.6z"/>'),
  habit: plein('<path d="M10.200 2.500L14 6.800l3.800-4.300 5.300 2.700c1 .5 1.500 1.300 1.700 2.400l1.200 8.200-3.900.7-.9-4.600.8 13.600h-7.100V9.700h-1.800v15.800H6l.8-13.600-.9 4.600-3.900-.7 1.200-8.200c.2-1.100.7-1.900 1.700-2.400z"/>'),
  outil: plein('<path fill-rule="evenodd" d="M9.200 2.500a6.700 6.700 0 0 1 6.100 9.500l10 9.200-3.200 3.500-2.200-2-1.900 2-2.500-2.300 1.900-2-4.900-4.500A6.700 6.700 0 1 1 9.200 2.500zM9.200 6.200a3 3 0 1 0 .01 0z"/>'),
  souvenir: plein('<path fill-rule="evenodd" d="M4.500 2h2.700c1 3.800 3.500 6.200 6.800 6.200S19.800 5.800 20.800 2h2.700c-.9 4.700-3.900 7.900-7.900 8.700v1.100a7.300 7.300 0 1 1-3.200 0v-1.100C8.400 9.900 5.400 6.700 4.500 2zM14 14.900c-1.200-1.700-4.200-1.200-4.200 1.300 0 1.900 1.900 3.200 4.200 5 2.300-1.800 4.200-3.100 4.200-5 0-2.500-3-3-4.200-1.300z"/>'),
};
export const ONGLETS = {
  // la lanterne qu'on décroche en partant
  seuil: `<i class="disque">${image('lanterne')}</i>`,
  atelier: image('n_talents'),
  malle: image('n_armoire'),
  cite: image('n_bourg'),
  recueil: image('n_album'),
} as const;

const trait24 = (corps: string): string => svg(corps, '0 0 24 24');
export const CROIX = trait24('<path d="M6 6l12 12M18 6L6 18" stroke-width="2.4"/>');
export const CHEVRON = trait24('<path d="M9 5l7 7-7 7" stroke-width="2.4"/>');
export const HAUSSE = trait24('<path d="M5 15l7-7 7 7" stroke-width="2.6"/>');
export const FLECHE = trait24('<path d="M4 12h15M13 6l6 6-6 6" stroke-width="2.4"/>');
export const COCHE = trait24('<path d="M5 12.500l5 5L19.5 7" stroke-width="2.8"/>');
export const CHANGER = trait24('<path d="M4 9h14M14 5l4 4-4 4M20 15H6M10 11l-4 4 4 4" stroke-width="2.2"/>');
export const LUNE = trait24('<path d="M19.500 14.800A8.300 8.300 0 0 1 9.200 4.500a8.300 8.300 0 1 0 10.300 10.300z" fill="currentColor"/>');
export const HORLOGE = trait24('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.300l3.5 2" stroke-width="2.2"/>');
export const OMBRE = trait24('<path d="M4 20c-1-9 2-15.5 8-15.500S21 11 20 20l-3.2-2.400L14.4 20 12 17.6 9.6 20l-2.4-2.400z" fill="currentColor"/><path d="M9.3 11.300v.1M14.7 11.300v.1" stroke="#0d1430" stroke-width="2.8"/>');
export const ECHELON = trait24('<path d="M5 13.500l7-7 7 7M5 19.500l7-7 7 7" stroke-width="2.6"/>');

/** Ce qui a évolué, ou peut évoluer. */
export const ECLAT = svg('<path d="M8 .8c.7 4.2 2.9 6.5 7.2 7.2-4.3.7-6.5 3-7.2 7.2C7.3 11 5.1 8.7.8 8 5.1 7.3 7.3 5 8 .8z" fill="currentColor" stroke="none"/>', '0 0 16 16');
export const CADENAS = svg('<path d="M5 11h14v10H5zM8 11V8c0-5 8-5 8 0v3M12 15v2.5"/>', '0 0 24 24');
export const COEUR = svg('<path d="M8 14.500C3 10.5 1 8 1 5.2 1 1.5 6 .8 8 4.3 10 .8 15 1.5 15 5.200c0 2.8-2 5.3-7 9.300z" fill="currentColor" stroke="none"/>', '0 0 16 16');
export const PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.4"/><rect x="13.5" y="5" width="4" height="14" rx="1.4"/></svg>`;
const HAUT_PARLEUR = '<path d="M4 9.500h3.500L12.5 5v14l-5-4.500H4z" fill="currentColor"/>';
export const SON_OUI = trait24(`${HAUT_PARLEUR}<path d="M16 9c1.5 1.8 1.5 4.2 0 6M18.7 6.500c2.8 3.3 2.8 7.7 0 11"/>`);
export const SON_NON = trait24(`${HAUT_PARLEUR}<path d="M16.5 9.500l5 5M21.5 9.500l-5 5"/>`);
export const REGLAGES = trait24('<path d="M4 7h9M19 7h1M4 17h1M11 17h9" stroke-width="2.2"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>');
export const FILET = svg(
  '<path d="M2 8h66M112 8h66" stroke-width="1"/><path d="M72 8l4-3 4 3-4 3zM100 8l4-3 4 3-4 3z" stroke-width="1"/><path class="a" d="M90 15c-6-4-3-8 0-14 3 6 6 10 0 14z" fill="currentColor" stroke="none"/>',
  '0 0 180 16',
);
