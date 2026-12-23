import type { TypeEnnemi } from '../donnees/ennemis';
import type { FicheReverbere } from '../donnees/quartier';

/** Ce que le pouce (ou le clavier) demande pendant un pas. */
export interface Entree {
  /** Direction, de norme 0 à 1. (0, 0) = à l'arrêt. */
  x: number;
  y: number;
}

export type EtatEnnemi =
  | 'emerge' // elle sort des pavés : visible, encore inoffensive
  | 'marche'
  | 'inspire' | 'fonce' | 'essouffle' // Moucheur
  | 'feinte' | 'reveil' // Mime
  | 'pleure' // Veuve
  | 'geste'; // Veilleur Creux

export interface Ennemi {
  id: number;
  type: TypeEnnemi;
  x: number;
  y: number;
  /** Position au pas précédent, pour lisser l'affichage. */
  ox: number;
  oy: number;
  /** Recul en cours. */
  rx: number;
  ry: number;
  vie: number;
  vieMax: number;
  etat: EtatEnnemi;
  /** Temps écoulé dans l'état courant. */
  t: number;
  dirX: number;
  dirY: number;
  /** Direction visée par la charge du Moucheur. */
  viseX: number;
  viseY: number;
  delaiMorsure: number;
  /** Éclair de blessure (1 → 0). */
  choc: number;
  /** Est-il dans le halo, sans mur entre lui et la lanterne ? Recalculé quelques fois par seconde. */
  eclaire: boolean;
  vueLibre: boolean;
  aSouffle: boolean;
  /** Temps avant qu'un encensoir puisse la cogner de nouveau (s). */
  rechute: number;
  /** Temps restant sans pouvoir bouger (s). */
  fige: number;
  /** Brûlure en cours : dégâts par seconde, et temps restant. */
  brulure: number;
  brulureReste: number;
  /** Lissage d’affichage : 0 = liseré de nuit, 1 = liseré d’ambre. Sans effet sur les règles. */
  lum: number;
  phase: number;
  taille: number;
  mort: boolean;
}

export interface Projectile {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  reste: number;
  degats: number;
  /** Ombres déjà traversées, pour une braise qui perce. Absent : elle s'arrête à la première. */
  perces?: Set<number>;
}

export interface Cire {
  x: number;
  y: number;
  ox: number;
  oy: number;
  valeur: number;
  attiree: boolean;
  v: number;
  age: number;
}

export interface Onde {
  x: number;
  y: number;
  r: number;
  rMax: number;
  degats: number;
  recul: number;
  touches: Set<number>;
  /** Temps où les ombres touchées restent figées (s). */
  fige?: number;
  type: 'fiole' | 'cloche' | 'cierge' | 'reverbere' | 'souffle' | 'montre';
}

/** Un encensoir en orbite, situé par rapport au Lampiste. */
export interface Encensoir {
  dx: number;
  dy: number;
  /** Direction du mouvement, pour dessiner la traîne. */
  a: number;
  exterieur: boolean;
}

export interface Cierge {
  x: number;
  y: number;
  t: number;
  duree: number;
  rayon: number;
  brulure: number;
  eclat: number;
  tic: number;
}

export interface Phalene {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  cible: Ennemi | null;
  repos: number;
  phase: number;
}

/** Le geste de la perche, le temps de le voir. */
export interface Fauche {
  angle: number;
  demi: number;
  portee: number;
  t: number;
}

/** Une larme de Veuve : lente, et séchée par la lumière d'un réverbère. */
export interface Larme {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  age: number;
}

/** Un coup annoncé au sol : on a `delai` secondes pour en sortir. */
export interface Danger {
  forme: 'cone' | 'rond';
  x: number;
  y: number;
  r: number;
  angle: number;
  demi: number;
  t: number;
  delai: number;
  degats: number;
  frappe: boolean;
}

export interface Coffret {
  x: number;
  y: number;
  pris: boolean;
}

export interface Reverbere extends FicheReverbere {
  allume: boolean;
  /** 0 → 1 pendant qu'on le rallume. */
  progres: number;
  enCours: boolean;
  /** Secondes de protection que le refuge peut encore offrir. */
  reserve: number;
  allumeDepuis: number;
}

/** Une fiole d'huile posée au sol. */
export interface Fiole {
  x: number;
  y: number;
  age: number;
}

export type Evenement =
  | { type: 'salve'; x: number; y: number }
  | { type: 'impact'; x: number; y: number }
  | { type: 'mort'; x: number; y: number; ennemi: TypeEnnemi; taille: number }
  | { type: 'touche'; perte: number; x: number; y: number; souffle: boolean }
  | { type: 'pare'; x: number; y: number }
  | { type: 'arret'; x: number; y: number }
  | { type: 'cire'; x: number; y: number }
  | { type: 'inspire'; x: number; y: number }
  | { type: 'charge'; x: number; y: number }
  | { type: 'reveilMime'; x: number; y: number }
  | { type: 'embrasement'; x: number; y: number; r: number }
  | { type: 'cloche'; x: number; y: number; r: number; echo: boolean }
  | { type: 'fauche'; x: number; y: number }
  | { type: 'cogne'; x: number; y: number }
  | { type: 'larme'; x: number; y: number }
  | { type: 'coffret'; x: number; y: number }
  | { type: 'silence' }
  | { type: 'veilleur'; x: number; y: number }
  | { type: 'geste'; geste: 'fauche' | 'suie' | 'creux' | 'appel'; x: number; y: number }
  | { type: 'fracas'; x: number; y: number; r: number }
  | { type: 'phase'; phase: number; x: number; y: number }
  | { type: 'mortVeilleur'; x: number; y: number }
  | { type: 'renaissance'; x: number; y: number }
  | { type: 'evolution'; x: number; y: number }
  | { type: 'fioleTombee'; x: number; y: number }
  | { type: 'sursaut'; indice: number }
  | { type: 'debutTenue'; indice: number }
  | { type: 'allume'; indice: number }
  | { type: 'niveau'; niveau: number; flammes: number }
  | { type: 'defaite' }
  | { type: 'victoire' };

export type Phase = 'jeu' | 'choix' | 'defaite' | 'victoire';
