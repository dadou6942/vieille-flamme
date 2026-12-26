import type { IdAccord } from '../donnees/accords';
import type { IdAmelioration } from '../donnees/ameliorations';
import type { IdArme } from '../donnees/armes';
import type { IdBut } from '../donnees/buts';
import type { IdHabitant } from '../donnees/cite';
import type { IdHalte, IdPrix } from '../donnees/expedition';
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

export const ICONES: Record<IdAmelioration, string> = lot('', [
  'lanterne', 'encensoir', 'cloche', 'perche', 'cierges', 'phalenes', 'chien', 'soufflet', 'artifice', 'cerceau', 'cerfvolant', 'boite', 'soldats', 'marionnettes',
  'semelles', 'gant', 'huile', 'verre', 'meche', 'manteau', 'briquet', 'neige', 'allumettes', 'bouillotte', 'chardon', 'veilleuse', 'bandouliere', 'poches',
]);
/** Une arme évoluée a sa propre image : on ne la confond plus avec ce qu'elle était. */
export const ICONES_EVOLUES: Record<IdArme, string> = lot('e_', [
  'lanterne', 'encensoir', 'cloche', 'perche', 'cierges', 'phalenes', 'chien', 'soufflet', 'artifice', 'cerceau', 'cerfvolant', 'boite', 'soldats', 'marionnettes',
]);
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
export const ICONES_OBJETS: Record<IdObjet, string> = lot('', [
  'chapeau', 'miroir', 'capuche', 'couronne', 'gabardine', 'redingote', 'tablier', 'dompteur', 'burette', 'mouchettes', 'cle', 'tisonnier', 'montre', 'medaillon', 'alliance', 'diapason',
]);
/** Ce qu'on compte. */
export const LUCIOLE = image('u_luciole');
export const REVERBERE = image('u_lampe');
/** Ce que la nuit demande : cinq lampes, Lou, la Grande Lampe, une pie et sa flamme. */
export const ICONES_BUTS: Record<IdBut, string> = { ronde: REVERBERE, ...lot('b_', ['escorte', 'siege', 'chasse']) };

/** L'expédition : sa carte, ses haltes, le signe des nuits rudes, et ce que chaque nuit laisse. */
export const CARTE_VILLE = image('x_carte');
export const ICONES_HALTES: Record<IdHalte, string> = lot('x_', ['repos', 'marchand', 'coffre', 'pacte']);
export const RUDE = image('x_rude');
export const LETTRE = image('x_lettre');
export const MEDAILLE = image('x_medaille');
export const ICONES_PRIX: Record<IdPrix, string> = {
  coffre: ICONES_HALTES.coffre, soin: ICONES_HALTES.repos, vie: ICONES_TALENTS.coeur, relances: ICONES_TALENTS.relance, lucioles: LUCIOLE, objet: image('n_armoire'), souffle: ICONES_OFFRES.souffle,
};
/** Le coffret de la scène d'ouverture : le couvercle se lève à part. */
export const COFFRE = '<i class="dedans"></i><i class="fond"></i><i class="couvercle"></i>';

/** Une fenêtre, et quelqu'un derrière. Éteinte, elle attend. */
const fenetre = (corps: string, feu: string): string =>
  `<svg viewBox="0 0 72 92" aria-hidden="true"><defs><radialGradient id="${feu}" cx="0.5" cy="0.62" r="0.75"><stop offset="0" stop-color="#ffe6b4"/><stop offset="0.45" stop-color="#ffb257"/><stop offset="1" stop-color="#a34f1d"/></radialGradient></defs>
  <path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="url(#${feu})"/>${corps}
  <path d="M36 3v85M6 46h60" stroke="#120d14" stroke-width="2" opacity="0.8"/><path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="none" stroke="#0a0d1a" stroke-width="5"/>
  <path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="none" stroke="#5f77b8" stroke-width="1.4"/><path d="M1 89h70" stroke="#5f77b8" stroke-width="3"/></svg>`;
const N = 'fill="#0d0b14"';
/** Un pli, une couture : la lumière de la pièce passe au travers. */
const pli = (d: string, l = 1.3): string => `<path d="${d}" stroke="#7a4524" stroke-width="${l}" fill="none"/>`;
/** Une flamme, posée en (x, y), haute de h. */
const flammeche = (x: number, y: number, h: number): string => `<path d="M${x} ${y}c${-h * 0.34} ${-h * 0.2} ${-h * 0.26} ${-h * 0.6} 0 ${-h} ${h * 0.26} ${h * 0.4} ${h * 0.34} ${h * 0.8} 0 ${h}z" fill="#fff6dc"/>`;
const CIRE = 'fill="#f7e3bd"';
export const PORTRAITS: Record<IdHabitant, string> = {
  // un capuchon pointu, une tresse, et sa hotte de cierges
  ciriere: fenetre(`<path ${CIRE} d="M11 62V48h5v14zM17.500 62V41h5v21z"/>${flammeche(13.5, 47, 10)}${flammeche(20, 40, 11)}<path ${N} d="M8 60h18l-2 28H10z"/>${pli('M10 68h16M10 77h15M16 61v27')}
    <path ${N} d="M18 88c1-13 6-22 14-27h17c8 5 11 14 12 27z"/><path ${N} d="M27 19c-1 7-7 12-8 23-1 10 2 18 8 23 8 3 19 3 26 0 4-5 6-11 5-19-1-13-11-22-31-27z"/>
    <path d="M45 30c-7 4-11 10-11 17 0 6 4 11 10 11s10-5 10-11c0-7-3-13-9-17z" fill="none" stroke="#e08a3a" stroke-width="1.500"/>${pli('M32 63c4 4 0 6 2 9s-1 5 1 8', 3)}`, 'feu-ciriere'),
  // un fourneau pour tête, un marteau sur l'épaule
  fondeur: fenetre(`<path ${N} d="M12 33l12-11 8 9-12 11z"/><path ${N} d="M20 36l5-4 14 17-5 4z"/><path ${N} d="M8 88c0-15 5-25 14-29h31c8 4 12 14 12 29z"/><path ${N} d="M25 31c0-5 3-7 5-8l1-7h13l1 7c2 1 5 3 5 8v26c-3 4-8 6-12 6s-10-2-13-6z"/>
    <path d="M28 57c-1-14 2-21 9.500-21S48 43 47 57c-5 2-14 2-19 0z" fill="#c9571f" stroke="#e08a3a" stroke-width="1.400"/>${flammeche(37.5, 57, 17)}${flammeche(32, 57, 9)}${flammeche(43, 57, 9)}${pli('M14 74h45M37 68v20')}`, 'feu-fondeur'),
  // un croissant de lune sur la tête, une boule qui flotte au-dessus de sa main
  veuve: fenetre(`<path ${N} d="M10 88c3-20 8-34 13-47h15c5 13 10 27 12 47z"/><path ${N} d="M16 17c-3.500 13 3.500 24 14.500 24S48.500 30 45 17c0 9-5 15-14.500 15S16 26 16 17z"/><path ${N} d="M30.500 16q1 5 5.500 6-4.500 1-5.500 6-1-5-5.500-6 4.500-1 5.500-6z"/>
    <path d="M30.500 43c-5 3-7.500 7-7.500 11.500 0 5.500 3 9 7.500 11 4.500-2 7.500-5.500 7.500-11 0-4.500-2.500-8.500-7.500-11.500z" fill="none" stroke="#e08a3a" stroke-width="1.400"/><path d="M26 54.500c3-3 6-3 9 0-3 3-6 3-9 0z" fill="#ffd894"/>${pli('M20 61c-1 10-3 18-5 27M41 61c1 10 3 18 5 27M30.500 72v16')}
    <path ${N} d="M38 69c6-2 11-1 19-3l2 3c-3 5-8 7-14 8l-6-1z"/><circle cx="53.500" cy="52.500" r="8" fill="#ffe9bd" stroke="#0d0b14" stroke-width="1.800"/><path d="M53.500 58c-3.700-2.200-2.900-6.600 0-11 2.900 4.400 3.700 8.800 0 11z" fill="#f0a03c"/>`, 'feu-veuve'),
  // un grand chapeau à plume, une fraise, un chandelier à trois flammes
  actrice: fenetre(`<path ${N} d="M9 88c1-13 6-20 13-23h14c7 3 11 10 12 23z"/><path ${N} d="M16 60c-1-4 2-5 4-6h19c3 1 5 2 4 6-1 5-6 7-13 7s-13-2-14-7z"/><path ${N} d="M22 40h15v15H22z"/><path ${N} d="M10 45c0-5 6-6 12-6 9 1 16-2 22-8 4-3 8-1 7 4-2 6-10 12-20 14s-20 1-21-4z"/><path ${N} d="M21 28c5-5 12-7 19-4l3 11c-6 5-14 8-21 6z"/>
    <path ${N} d="M22 33C19 21 12 18 8 25c4-1 6 0 7 2-3 1-5 3-5 7 4-3 8-3 12-1z"/>${pli('M20 57l2 7M26 57l1 8M33 57l-1 8M39 57l-2 7')}
    <path d="M53 88V62M46 60c0 7 14 7 14 0" stroke="#0d0b14" stroke-width="2.400" fill="none"/><path ${CIRE} d="M44.300 60v-8h3.400v8zM51.300 60V49h3.400v11zM58.300 60v-8h3.400v8z"/>${flammeche(46, 51, 8)}${flammeche(53, 48, 9)}${flammeche(60, 51, 8)}<path ${N} d="M38 71c5-1 11-1 18 0l1 6c-6 2-13 2-19 0z"/>`, 'feu-actrice'),
  // le visage du soleil qu'il attend
  astronome: fenetre(`<path ${N} d="M9 88c1-15 6-24 14-28h26c8 4 13 13 14 28z"/><path ${N} d="M36 12l3.500 9.500 6.700-7.200-1 9.700 9-4-4 9 10-1-8 6.500 9.500 4-9.500 3.500 8 6.500-10-1 4 9-9-4 1 9.700-6.700-7.200L36 65l-3.500-9.500-6.700 7.200 1-9.700-9 4 4-9-10 1 8-6.500-9.500-3.500 9.500-4-8-6.500 10 1-4-9 9 4-1-9.700 6.700 7.200z"/>
    <circle cx="36" cy="38.500" r="12.500" fill="none" stroke="#e08a3a" stroke-width="1.500"/><path d="M31 33.500q.8 3.400 3.800 4.200-3 .8-3.800 4.200-.8-3.400-3.800-4.200 3-.8 3.800-4.200zM41 33.500q.8 3.400 3.800 4.200-3 .8-3.800 4.200-.8-3.400-3.800-4.200 3-.8 3.800-4.200z" fill="#fff6dc"/><path d="M33 45.500h6" stroke="#e08a3a" stroke-width="1.500"/>${pli('M22 66c8 5 20 5 28 0M36 72v16')}`, 'feu-astronome'),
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
