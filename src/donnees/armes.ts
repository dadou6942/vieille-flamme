import type { IdPassif } from './passifs';

export type IdArme = 'lanterne' | 'encensoir' | 'cloche' | 'perche' | 'cierges' | 'phalenes';

/** Au-delà du dernier niveau, une arme évolue si l'on porte l'objet qui lui répond. */
export const NIVEAU_MAX_ARME = 5;
export const NIVEAU_EVOLUE = NIVEAU_MAX_ARME + 1;

/** Ce qu'on peut porter en une nuit. */
export const EMPLACEMENTS = { armes: 3, passifs: 3 } as const;

export interface FicheArme {
  nom: string;
  /** Murmuré quand on la prend pour la première fois de la nuit. */
  texte: string;
  /** Ce qu'elle fait, en une phrase. */
  effet: string;
  /** Ce qu'apporte chaque niveau suivant (2, 3, 4, 5). */
  progres: [string, string, string, string];
  evolution: { nom: string; texte: string; effet: string; avec: IdPassif };
  /** Réverbères à rallumer, toutes nuits confondues, pour pouvoir commencer avec. Absent : elle se trouve seulement en chemin. */
  depart?: number;
}

export const ARMES: Record<IdArme, FicheArme> = {
  lanterne: {
    nom: 'Lanterne',
    texte: 'Elle a connu trois porteurs. Tu es le quatrième.',
    effet: 'Lance des braises sur l’ombre la plus proche',
    progres: ['Une braise de plus', 'Ses braises frappent 40 % plus fort', 'Une braise de plus', 'Une braise de plus, et 20 % plus fort'],
    evolution: {
      nom: 'Phare des Noyés',
      texte: 'On le voyait de la mer, quand il y avait la mer.',
      effet: 'Cinq braises lourdes, qui traversent tout',
      avec: 'huile',
    },
    depart: 0,
  },
  encensoir: {
    nom: 'Encensoir',
    texte: 'Il tourne encore. Personne ne l’a poussé.',
    effet: 'Tourne autour de toi et cogne ce qu’il touche',
    progres: ['Un deuxième encensoir', 'Ils cognent 50 % plus fort', 'Un troisième encensoir', 'Un quatrième, et 35 % plus fort'],
    evolution: {
      nom: 'Ronde des Comètes',
      texte: 'Le ciel est vide. Alors on en fait un, à hauteur d’homme.',
      effet: 'Deux rondes de feu qui se croisent autour de toi',
      avec: 'semelles',
    },
    depart: 3,
  },
  cloche: {
    nom: 'Cloche',
    texte: 'Elle dit l’heure à une ville qui n’en a plus.',
    effet: 'Sonne toutes les deux secondes : frappe et repousse tout autour',
    progres: ['Elle porte plus loin', 'Elle frappe 60 % plus fort', 'Elle sonne plus souvent', 'Elle emplit presque ton cercle, et frappe 50 % plus fort'],
    evolution: {
      nom: 'Bourdon de Sainte-Veille',
      texte: 'Elle ne sonnait que pour les morts. Elle a changé d’avis.',
      effet: 'Sonne deux fois, bien au-delà du cercle, et fige les ombres',
      avec: 'verre',
    },
    depart: 7,
  },
  perche: {
    nom: 'Perche',
    texte: 'Faite pour atteindre les lampes hautes. Le reste aussi.',
    effet: 'Fauche en arc devant toi et repousse',
    progres: ['Son arc s’élargit', 'Elle fauche 45 % plus fort', 'Elle fauche plus souvent', 'Elle s’allonge, et fauche 40 % plus fort'],
    evolution: {
      nom: 'Faux de l’Aurore',
      texte: 'Le premier rayon coupe toujours.',
      effet: 'Fauche en cercle complet, à longue portée',
      avec: 'meche',
    },
    depart: 12,
  },
  cierges: {
    nom: 'Cierges',
    texte: 'Un pour chacun. Il en manque beaucoup.',
    effet: 'Pose derrière toi des cierges qui brûlent les ombres',
    progres: ['Ils brûlent plus large', 'Tu en poses plus souvent', 'Ils brûlent 60 % plus fort', 'Ils durent plus longtemps, et brûlent 40 % plus fort'],
    evolution: {
      nom: 'Chapelle ardente',
      texte: 'On n’y pleure plus. On y attend le jour.',
      effet: 'Des cierges plus grands, qui éclatent en s’éteignant',
      avec: 'manteau',
    },
  },
  phalenes: {
    nom: 'Phalènes',
    texte: 'Elles cherchaient une lumière. Tu feras l’affaire.',
    effet: 'Deux papillons de feu chassent les ombres de ton cercle',
    progres: ['Une phalène de plus', 'Elles brûlent 50 % plus fort', 'Deux phalènes de plus', 'Une phalène de plus, et 35 % plus fort'],
    evolution: {
      nom: 'Nuée de la Saint-Jean',
      texte: 'La plus courte des nuits. Elles s’en souviennent.',
      effet: 'Onze phalènes, et chacune laisse une brûlure',
      avec: 'gant',
    },
  },
};

export const IDS_ARMES = Object.keys(ARMES) as IdArme[];

/* Tables de réglage : une ligne par niveau, la sixième est l'évolution.
   Dégâts, délais et rayons sont ensuite modulés par ce que porte le Lampiste. */

export const LANTERNE = {
  vitesse: 360,
  rayon: 6,
  /** Écart angulaire entre deux braises sans cible propre (rad). */
  eventail: 0.2,
  recul: 90,
  niveaux: [
    { braises: 1, degats: 10, delai: 0.66, perce: false },
    { braises: 2, degats: 10, delai: 0.66, perce: false },
    { braises: 2, degats: 14, delai: 0.66, perce: false },
    { braises: 3, degats: 14, delai: 0.66, perce: false },
    { braises: 4, degats: 17, delai: 0.66, perce: false },
    { braises: 5, degats: 27, delai: 0.6, perce: true },
  ],
} as const;

export const ENCENSOIR = {
  /** Rayon d'un encensoir, délai avant qu'une même ombre soit cognée de nouveau (s). */
  taille: 15,
  rechute: 0.42,
  recul: 120,
  niveaux: [
    { nombre: 1, exterieur: 0, degats: 15, orbite: 82, tour: 3.6 },
    { nombre: 2, exterieur: 0, degats: 15, orbite: 82, tour: 3.6 },
    { nombre: 2, exterieur: 0, degats: 22.5, orbite: 86, tour: 3.6 },
    { nombre: 3, exterieur: 0, degats: 22.5, orbite: 86, tour: 3.6 },
    { nombre: 4, exterieur: 0, degats: 30.5, orbite: 90, tour: 3.6 },
    { nombre: 3, exterieur: 5, degats: 48, orbite: 74, tour: 3.4 },
  ],
  /** Orbite de la deuxième ronde. */
  orbiteExterieure: 138,
} as const;

export const CLOCHE = {
  niveaux: [
    { delai: 2, rayon: 118, degats: 12, recul: 210, fige: 0, coups: 1 },
    { delai: 2, rayon: 140, degats: 12, recul: 220, fige: 0, coups: 1 },
    { delai: 2, rayon: 140, degats: 19, recul: 230, fige: 0, coups: 1 },
    { delai: 1.6, rayon: 145, degats: 19, recul: 240, fige: 0, coups: 1 },
    { delai: 1.6, rayon: 162, degats: 29, recul: 250, fige: 0, coups: 1 },
    { delai: 1.8, rayon: 215, degats: 34, recul: 260, fige: 0.7, coups: 2 },
  ],
  /** Un grand corps creux résonne : l'Ancien et le Veilleur en prennent bien plus. */
  resonance: 2.5,
  /** Temps entre les deux coups du Bourdon (s). */
  echo: 0.4,
} as const;

export const PERCHE = {
  /** Durée du geste à l'écran (s). */
  geste: 0.24,
  niveaux: [
    { delai: 1.1, portee: 116, demi: 0.85, degats: 21, recul: 240 },
    { delai: 1.1, portee: 118, demi: 1.25, degats: 21, recul: 240 },
    { delai: 1.1, portee: 118, demi: 1.25, degats: 31, recul: 250 },
    { delai: 0.85, portee: 122, demi: 1.3, degats: 31, recul: 250 },
    { delai: 0.85, portee: 142, demi: 1.4, degats: 43, recul: 260 },
    { delai: 0.8, portee: 168, demi: Math.PI, degats: 58, recul: 280 },
  ],
} as const;

export const CIERGES = {
  /** Fréquence des brûlures (s), nombre maximal de cierges au sol. */
  tic: 0.25,
  maximum: 14,
  niveaux: [
    { delai: 2.2, rayon: 50, brulure: 20, duree: 5, eclat: 0 },
    { delai: 2.2, rayon: 62, brulure: 20, duree: 5, eclat: 0 },
    { delai: 1.6, rayon: 62, brulure: 20, duree: 5, eclat: 0 },
    { delai: 1.6, rayon: 64, brulure: 32, duree: 5, eclat: 0 },
    { delai: 1.6, rayon: 66, brulure: 45, duree: 7, eclat: 0 },
    { delai: 1.4, rayon: 78, brulure: 58, duree: 6, eclat: 70 },
  ],
} as const;

export const PHALENES = {
  vitesse: 250,
  /** Repos entre deux morsures (s). */
  repos: 0.3,
  niveaux: [
    { nombre: 2, degats: 9, brulure: 0 },
    { nombre: 3, degats: 9, brulure: 0 },
    { nombre: 3, degats: 13.5, brulure: 0 },
    { nombre: 5, degats: 13.5, brulure: 0 },
    { nombre: 6, degats: 18, brulure: 0 },
    { nombre: 11, degats: 22, brulure: 10 },
  ],
} as const;
