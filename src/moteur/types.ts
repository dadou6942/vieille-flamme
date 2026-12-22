import type { TypeEnnemi } from '../donnees/ennemis';
import type { FicheReverbere } from '../donnees/quartier';

/** Ce que le pouce (ou le clavier) demande : un vecteur de norme 0 à 1. (0,0) = pouce levé. */
export interface Entree {
  x: number;
  y: number;
}

export type EtatEnnemi =
  | 'marche'
  | 'inspire' | 'fonce' | 'essouffle' // Moucheur
  | 'feinte' | 'reveil'; // Mime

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
  /** Est-il dans une lumière ? Recalculé quelques fois par seconde. */
  eclaire: boolean;
  vueLibre: boolean;
  aSouffle: boolean;
  /** Lissage d’affichage : 0 = dans le noir, 1 = pleinement visible. Sans effet sur les règles. */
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
  touches: Set<number>;
  type: 'flambee' | 'embrasement';
}

export interface Reverbere extends FicheReverbere {
  allume: boolean;
  /** 0 → 1 pendant qu'on le rallume. */
  progres: number;
  enCours: boolean;
  bloque: boolean;
  /** Flamme que le refuge peut encore rendre. */
  reserve: number;
  allumeDepuis: number;
}

export type Evenement =
  | { type: 'salve'; x: number; y: number }
  | { type: 'impact'; x: number; y: number }
  | { type: 'mort'; x: number; y: number; ennemi: TypeEnnemi; taille: number }
  | { type: 'touche'; perte: number; x: number; y: number; souffle: boolean }
  | { type: 'cire'; x: number; y: number }
  | { type: 'inspire'; x: number; y: number }
  | { type: 'charge'; x: number; y: number }
  | { type: 'reveilMime'; x: number; y: number }
  | { type: 'flambee'; x: number; y: number; r: number }
  | { type: 'debutTenue'; indice: number }
  | { type: 'allume'; indice: number }
  | { type: 'niveau'; niveau: number }
  | { type: 'defaite' }
  | { type: 'victoire' };

export type Phase = 'jeu' | 'choix' | 'defaite' | 'victoire';
