import type { IdAccord } from '../donnees/accords';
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
  | 'sonne' // Sonneur : il lève sa cloche
  | 'tend' | 'balaie' // Jumelles
  | 'geste'; // les grands

/** Un grand : le gardien d'un quartier, ou la Mère des Veuves. Il décide de ses gestes, le moteur le porte. */
export interface Grand {
  readonly e: Ennemi;
  readonly geste: string;
  /** Temps écoulé dans le geste, et durée du geste. */
  readonly t: number;
  readonly duree: number;
  readonly phase: number;
  /** Il sort des pavés, ou se referme entre deux phases : rien ne l'atteint. */
  readonly intouchable: boolean;
  /** Vie sous laquelle il ne peut pas tomber avant de s'être refermé. */
  readonly plancher?: number;
  /** Un écho n'est que le souvenir d'un gardien : il ne se referme pas entre deux phases. */
  echo?: boolean;
  /** Il a disparu, pour un instant : sous les pavés, ou dans le ciel. */
  readonly cache?: boolean;
  /** 0 → 1 : à quel point il est sorti du sol. */
  readonly leve?: number;
  /** Hauteur au-dessus du sol, pendant un saut. */
  readonly altitude?: number;
  /** Renvoie vrai s'il reste planté pendant ce pas. */
  avancer(dt: number, dx: number, dy: number, d: number): boolean;
}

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
  /** Rien ne l'empêche d'aller droit vers le joueur : ni mur, ni canal. */
  aGue: boolean;
  aSouffle: boolean;
  /** Temps avant qu'un encensoir puisse la cogner de nouveau (s), puis un cerf-volant. */
  rechute: number;
  fauchee: number;
  /** Temps restant sans pouvoir bouger (s). */
  fige: number;
  /** Temps passé sous la neige (s). Négatif : gelée, encore tant de temps. */
  froid: number;
  /** Brûlure en cours : dégâts par seconde, et temps restant. */
  brulure: number;
  brulureReste: number;
  /** Lissage d’affichage : 0 = liseré de nuit, 1 = liseré d’ambre. Sans effet sur les règles. */
  lum: number;
  phase: number;
  taille: number;
  /** Une petite : une part de Rôdeur, venue en grappe (voir NUEE). */
  petite: boolean;
  /** Sortie avec la ruée en cours. */
  ruee: boolean;
  mort: boolean;
  /** Temps restant sous l'effet d'une cloche de Sonneur (s) : elle va plus vite. */
  hate: number;
  /** Temps avant son prochain geste (s) : Sonneur, Jumelles. */
  repos: number;
  /** L'autre bout du fil, tant qu'il tient. */
  lien: Ennemi | null;
  /** Qui la mène, si c'est un grand. */
  maitre: Grand | null;
  /** La doublure, ou la boîte à musique, qui l'attire plus que le porteur de lampe. */
  leurre: Doublure | Boite | null;
  /** Sortie de la Nuit pour la Grande Lampe, pas pour lui. */
  assiege: boolean;
  /** Elle va à la flamme qu'on garde, et rien ne l'en sépare. Recalculés quelques fois par seconde. */
  proie: boolean;
  voitProie: boolean;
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
  /** Qui l'a tirée, si ce n'est pas la Petite lampe. */
  de?: 'soldat' | 'lampe';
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
  type: 'fiole' | 'cloche' | 'cierge' | 'reverbere' | 'souffle' | 'montre' | 'moisson' | 'follet' | 'choc' | 'boite' | 'note' | 'adieu';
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

/** Un Chien de cire. */
export interface Chien {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  cible: Ennemi | null;
  /** Morsures avant de revenir. */
  reste: number;
  repos: number;
  /** 1 = entier, 0 = fondu. */
  cire: number;
  fondu: boolean;
  phase: number;
}

/** Une fusée du Feu d'artifice : elle part de (x0, y0) et éclate en (x, y). Avant zéro, elle attend son tour. */
export interface Fusee {
  x0: number;
  y0: number;
  x: number;
  y: number;
  t: number;
  vol: number;
  rayon: number;
  degats: number;
  /** Gerbes qu'elle lâche en éclatant. */
  gerbes: number;
  /** C'en est une. */
  gerbe: boolean;
}

export interface Cerceau {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  /** Murs touchés depuis qu'il est revenu du bord, temps depuis le dernier rebond (s), et ombres déjà renversées. */
  murs: number;
  depuis: number;
  touches: Set<number>;
  /** Tour qu'il a fait sur lui-même (rad). */
  roule: number;
}

/** Un cerf-volant au bout de sa ficelle : son angle autour du Lampiste, et la vitesse à laquelle il tourne. */
export interface CerfVolant {
  x: number;
  y: number;
  ox: number;
  oy: number;
  a: number;
  w: number;
  corde: number;
  phase: number;
  /** Les anneaux du Dragon, de la tête à la queue. */
  corps: { x: number; y: number; ox: number; oy: number }[];
}

/** Un soldat de plomb à son poste. */
export interface Soldat {
  x: number;
  y: number;
  t: number;
  /** Temps avant qu'il tire (s), où il regarde, et depuis combien de temps il a tiré (s). */
  tir: number;
  a: number;
  coup: number;
}

export interface Marionnette {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  cible: Ennemi | null;
  repos: number;
  /** Depuis combien de temps elle joue, et pour combien de temps (s). Infini : elle reste. */
  t: number;
  duree: number;
  /** Laquelle : fou, loup, roi. */
  genre: number;
  phase: number;
  /** Depuis son dernier coup (s). */
  coup: number;
}

/** Une étoile qui tombe : elle frappe à la fin de sa chute. */
export interface Etoile {
  x: number;
  y: number;
  t: number;
  /** Une étoile de Jules : son rayon, sa force, et si le sol brûle après elle. Absents : celles de la Voie lactée. */
  rayon?: number;
  degats?: number;
  sol?: boolean;
}

/** Une doublure de Lila : les ombres la prennent pour elle, jusqu'au baisser de rideau. */
export interface Doublure {
  x: number;
  y: number;
  t: number;
  duree: number;
  sens: number;
}

/** Une Boîte à musique : elle attire comme une doublure, puis son couvercle tombe, une fois ou deux. */
export interface Boite extends Doublure {
  appel: number;
  rayon: number;
  degats: number;
  /** Ce que pique chaque note, et combien elle en a joué. */
  note: number;
  notes: number;
  fige: number;
  coups: number;
  /** Combien sont déjà tombés. */
  faits: number;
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
  /** Un couloir part de (x, y) sur une longueur r. Un anneau va de `demi` à r. */
  forme: 'cone' | 'rond' | 'couloir' | 'anneau';
  /** Qui frappe, pour le dessin. Absent : un grand, à la main. */
  genre?: 'main' | 'cloche' | 'statue' | 'rail' | 'quai' | 'ronce';
  x: number;
  y: number;
  r: number;
  angle: number;
  /** Demi-angle du cône, demi-largeur du couloir, rayon intérieur de l'anneau. */
  demi: number;
  t: number;
  delai: number;
  degats: number;
  /** Ce qu'il fait aux ombres, et de combien il les repousse. */
  ombres?: number;
  recul?: number;
  /** Secondes avant que la marque paraisse (à la création seulement). */
  dans?: number;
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
  | { type: 'mort'; x: number; y: number; ennemi: TypeEnnemi; taille: number; petite: boolean }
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
  | { type: 'gardien'; ennemi: TypeEnnemi; x: number; y: number }
  | { type: 'geste'; geste: string; x: number; y: number }
  | { type: 'fracas'; x: number; y: number; r: number; genre?: Danger['genre'] }
  | { type: 'plongeon'; x: number; y: number }
  | { type: 'maree' }
  | { type: 'main'; x: number; y: number }
  | { type: 'sifflet'; x: number; y: number }
  | { type: 'train'; x: number; y: number }
  | { type: 'frisson'; x: number; y: number }
  | { type: 'pierre'; x: number; y: number; frappe: boolean }
  | { type: 'phase'; phase: number; x: number; y: number }
  /** Rose : la carte prise en cachait une deuxième. */
  | { type: 'deuxAs' }
  | { type: 'contrecoup'; x: number; y: number; r: number }
  | { type: 'doublure'; x: number; y: number }
  | { type: 'rideau'; x: number; y: number; r: number }
  | { type: 'ruee'; x: number; y: number }
  | { type: 'rueeRompue'; x: number; y: number; gouttes: number }
  | { type: 'mortGardien'; ennemi: TypeEnnemi; x: number; y: number }
  | { type: 'glas'; x: number; y: number; r: number }
  | { type: 'tend'; x: number; y: number }
  | { type: 'rompu'; x: number; y: number; x2: number; y2: number }
  | { type: 'cede'; x: number; y: number }
  | { type: 'souffleFeu'; x: number; y: number }
  | { type: 'morsure'; x: number; y: number }
  | { type: 'etoile'; x: number; y: number }
  /** Les jouets : une fusée part, éclate ; un cerceau touche un mur ; une boîte joue, puis claque ; un soldat se poste, tire ; une ombre change de camp. */
  | { type: 'fusee'; x: number; y: number }
  | { type: 'eclat'; x: number; y: number; r: number; gerbe: boolean; grand: boolean }
  | { type: 'rebond'; x: number; y: number }
  | { type: 'boite'; x: number; y: number; bal: boolean }
  | { type: 'note'; x: number; y: number; rang: number }
  | { type: 'claque'; x: number; y: number; r: number; echo: boolean }
  | { type: 'soldat'; x: number; y: number }
  | { type: 'plomb'; x: number; y: number; volee: boolean }
  | { type: 'ralliee'; x: number; y: number }
  | { type: 'tape'; x: number; y: number }
  /** Les objets : une étincelle du Briquet, une ombre qui prend feu, une qui s'est piquée, une lampe qui tire. */
  | { type: 'etincelle'; x: number; y: number; x2: number; y2: number }
  | { type: 'prendFeu'; x: number; y: number }
  | { type: 'gele'; x: number; y: number }
  | { type: 'brise'; x: number; y: number }
  | { type: 'pique'; x: number; y: number }
  | { type: 'veilleuse'; x: number; y: number }
  | { type: 'tocsin'; x: number; y: number; r: number }
  | { type: 'procession'; x: number; y: number }
  | { type: 'cierge'; rang: number; x: number; y: number }
  | { type: 'offrande'; x: number; y: number }
  | { type: 'profanation'; x: number; y: number }
  | { type: 'marchand'; x: number; y: number }
  | { type: 'etal' }
  | { type: 'renaissance'; x: number; y: number }
  | { type: 'evolution'; x: number; y: number; accords: IdAccord[] }
  | { type: 'fioleTombee'; x: number; y: number }
  | { type: 'sursaut'; indice: number }
  | { type: 'debutTenue'; indice: number }
  | { type: 'allume'; indice: number }
  | { type: 'niveau'; niveau: number; flammes: number }
  | { type: 'defaite' }
  /** Il est resté après l'aube : la Nuit revient, et souffle les lampes une à une. */
  | { type: 'blanche' }
  | { type: 'eteint'; indice: number }
  /** Une flamme qu'on garde : une ombre la touche, elle s'éteint, on la rallume. */
  | { type: 'mord'; x: number; y: number; force: number }
  | { type: 'soufflee'; x: number; y: number }
  | { type: 'rallumee'; x: number; y: number }
  /** L'escorte : Lou s'est réveillée, et voit sa porte. */
  | { type: 'reveilLou'; x: number; y: number }
  /** Le siège : de l'huile attend quelque part, puis on l'a en main. */
  | { type: 'jarre'; x: number; y: number }
  | { type: 'huile'; x: number; y: number }
  /** La chasse : une pie change de lampe, ou se laisse prendre. */
  | { type: 'envol'; x: number; y: number; vx: number; vy: number }
  | { type: 'piePrise'; x: number; y: number }
  /** La dernière nuit : un Mime allumé, le Veilleur rentré chez lui, la lampe posée. */
  | { type: 'mimeAllume'; x: number; y: number }
  | { type: 'adieu' }
  | { type: 'pose'; x: number; y: number }
  /** Une étape de l'expédition est franchie : ce n'est pas encore l'aube. */
  | { type: 'franchie' }
  | { type: 'victoire' };

export type Phase = 'jeu' | 'choix' | 'defaite' | 'victoire';
