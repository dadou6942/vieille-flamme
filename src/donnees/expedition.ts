import type { IdAccord } from './accords';
import type { Niveaux } from './ameliorations';
import type { IdBut } from './buts';
import type { IdFelee } from './felees';
import type { IdSavoir } from './personnages';
import type { IdPresage } from './presages';
import type { IdQuartier } from './quartier';

/**
 * L'expédition : plusieurs nuits courtes d'affilée, sur un chemin qu'on choisit étape par étape, du quai jusqu'en haut de la ville.
 * Ce qu'on a en main suit d'une nuit à l'autre. Les blessures aussi.
 */
export const EXPEDITION = {
  /** Quartiers ouverts pour pouvoir partir : en dessous, la carte n'aurait rien à proposer. */
  ouverture: 3,
  /** Lampes d'une étape, selon ce qu'elle demande : une flamme volée se fait courir après. */
  lampes: { ronde: 3, escorte: 3, siege: 3, chasse: 2 },
  /** Celles de la dernière nuit, où attend un gardien. */
  finale: 2,
  /** Cartes à choisir dès les premiers pas de la première nuit. */
  avance: 2,
  /** Rang par rang : l'heure qu'il est déjà pour la Nuit quand on arrive (s), et les lampes qu'elle compte d'avance. */
  heures: [15, 75, 140, 215, 285, 0, 340],
  acquises: [0, 1, 2, 3, 4, 0, 4],
  /** Ce que chaque rang ajoute à la difficulté : la Nuit se fâche à mesure qu'on monte. */
  durete: [0, 0.2, 0.5, 0.9, 1.3, 0, 1.6],
  /** La part de cette colère qu'on reçoit en difficulté 1, puis ce qu'y ajoute chaque difficulté. */
  pente: { depart: 0.7, parProfondeur: 0.15 },
  /** Une nuit rude vient plus tard encore (s). */
  rude: 25,
  /** Part des soins que rendent les lampes. Les blessures suivent : c'est au chemin de les refermer. */
  soin: 0.2,
  /** Ce que chaque niveau coûte de plus que dans une nuit normale (part, par niveau). */
  cherte: 0.08,
  /** Ce que rend un niveau, ou un coffre, quand il n'y a plus rien à prendre (vie). */
  plein: { niveau: 5, coffre: 12 },
  /** Coffres cachés dans chaque nuit. */
  coffres: 1,
  /** Temps avant le premier Géant, et le premier visiteur, au plus tôt (s). */
  geant: 22, visiteur: 16,
  /** Ce que rapporte une étape franchie, puis le dernier gardien, en lucioles. */
  etincelles: { etape: 6, finale: 45 },
  /** Objets proposés au bout, pour en garder un. */
  butin: 3,
} as const;

/** Ce qu'une expédition réussie a de remarquable, et qu'on ne peut plus relire une fois rentré. */
export const IDS_EXPLOITS = ['sansRepos', 'cinqQuartiers', 'deuxRudes', 'troisFlammes'] as const;
export type IdExploit = (typeof IDS_EXPLOITS)[number];

/** Ce qui suit d'une nuit à l'autre. Des nombres et des listes : la sauvegarde le garde tel quel. */
export interface Bagage {
  niveaux: Niveaux;
  felees: IdFelee[];
  accords: IdAccord[];
  savoirs: IdSavoir[];
  proposes: number;
  niveau: number;
  cire: number;
  vie: number;
  relances: number;
  souffles: number;
  /** Vie maximale cédée au marchand. Négative : gagnée en route. */
  cedee: number;
  /** Ce que le marchand a vendu pour la prochaine nuit : une lampe plus rapide, son plan, et des fioles. */
  veille: boolean;
  plan: boolean;
  fioles: number;
}

/** Ce qu'une nuit doit savoir de l'expédition. */
export interface Etape {
  lampes: number;
  gardien: boolean;
  /** Voir EXPEDITION.heures et EXPEDITION.acquises. */
  heure: number;
  acquises: number;
  /** S'ajoute à la difficulté choisie. */
  durete: number;
  /** Le même pour toute l'expédition : ce qu'on peut trouver ne change pas d'une nuit à l'autre. */
  sort: number;
  bagage: Bagage | null;
  /** Une halte : personne ne vient, on choisit seulement. */
  escale?: true;
}

// ───────────────────────── les étapes ─────────────────────────

export const IDS_HALTES = ['repos', 'marchand', 'coffre', 'pacte'] as const;
export type IdHalte = (typeof IDS_HALTES)[number];
export type GenreEtape = 'nuit' | 'rude' | 'gardien' | IdHalte;
export const estHalte = (g: GenreEtape): g is IdHalte => g !== 'nuit' && g !== 'rude' && g !== 'gardien';

export interface FicheHalte {
  nom: string;
  /** En deux ou trois mots, là où la place manque. */
  court: string;
  /** Dit en arrivant. */
  texte: string;
  /** Ce qu'on y trouve, sur la carte. */
  effet: string;
}

export const HALTES: Record<IdHalte, FicheHalte> = {
  repos: { nom: 'Chez Alice', court: 'Soins ou coffre', texte: 'La porte n’était pas fermée. Il y a de la soupe, et une chaise qui a l’air d’être la tienne.', effet: 'Reprends des forces, ou améliore ce que tu portes' },
  marchand: { nom: 'Le marchand', court: 'Se paie en vie', texte: 'Il a fini par connaître ton pas. Il n’a pas changé ses prix.', effet: 'Trois offres, qui se paient en vie' },
  coffre: { nom: 'Un coffre', court: 'Amélioration', texte: 'Quelqu’un l’a posé là, bien au sec. Il y a ton nom dessus, mal écrit.', effet: 'Une amélioration, sans te battre' },
  pacte: { nom: 'Chez Rose', court: 'Un pacte', texte: 'Elle a déjà étalé les cartes. Elle attend que tu en retournes une.', effet: 'Un pacte : un gros avantage, et son prix' },
};

/** Au repos, il faut choisir. */
export const REPOS = {
  dormir: { nom: 'Dormir une heure', effet: (v: number): string => `Tu retrouves ${v} de vie`, part: 0.4 },
  veiller: { nom: 'Rester près du feu', effet: 'Une amélioration au choix' },
} as const;

/** Offres étalées par le marchand d'une halte. */
export const ETAL = 3;
/** Pactes que Rose retourne. */
export const PACTES = 3;

// ───────────────────────── ce qu'on gagne ─────────────────────────

/** Ce qu'une nuit laisse une fois franchie. On le lit sur la carte avant d'y aller. */
export const IDS_PRIX = ['coffre', 'soin', 'vie', 'relances', 'lucioles', 'objet', 'souffle'] as const;
export type IdPrix = (typeof IDS_PRIX)[number];

/** En plus gros au bout d'une nuit rude. */
export const PRIX = {
  coffre: { flammes: [1, 2] },
  soin: { part: [0.35, 0.6] },
  vie: { valeur: [15, 25] },
  relances: { nombre: [2, 3] },
  lucioles: { nombre: [30, 60] },
  /** Grade de l'objet. */
  objet: { grade: [0, 1] },
  souffle: { nombre: [1, 1] },
} as const;

/** Ce que promet une nuit simple, et ce que seule une nuit rude peut promettre. */
export const PRIX_SIMPLES: readonly IdPrix[] = ['coffre', 'soin', 'vie', 'relances', 'lucioles', 'objet'];
export const PRIX_RUDES: readonly IdPrix[] = ['coffre', 'vie', 'objet', 'souffle'];

export interface FichePrix {
  nom: string;
  /** En un mot, là où la place manque. */
  court: string;
  /** `n` : la quantité, déjà calculée. */
  effet: (n: number) => string;
}
export const FICHES_PRIX: Record<IdPrix, FichePrix> = {
  coffre: { nom: 'Un coffre', court: 'Coffre', effet: (n) => (n > 1 ? `${n} améliorations au choix` : 'Une amélioration au choix') },
  soin: { nom: 'Des soins', court: 'Soins', effet: (n) => `Tu retrouves ${n} de vie` },
  vie: { nom: 'Du cœur', court: 'Vie en plus', effet: (n) => `${n} de vie en plus jusqu’au bout` },
  relances: { nom: 'Des relances', court: 'Relances', effet: (n) => `${n} fois de plus, tu peux changer les cartes` },
  lucioles: { nom: 'Des lucioles', court: 'Lucioles', effet: (n) => `${n} lucioles` },
  objet: { nom: 'Un objet', court: 'Objet', effet: (n) => (n > 0 ? 'Un objet Rare ou mieux, pour l’armoire' : 'Un objet pour l’armoire') },
  souffle: { nom: 'Une seconde chance', court: 'Seconde chance', effet: () => 'Si tu tombes, tu te relèves une fois' },
};

// ───────────────────────── la carte ─────────────────────────

/** Une étape, sur la carte. */
export interface Noeud {
  /** Sa place dans la carte. */
  id: number;
  /** De 0, au bord du quai, à 6, tout en haut. */
  rang: number;
  /** Où elle est dessinée : de -1 à 1 en largeur, et de combien elle s'écarte de son rang. */
  x: number;
  y: number;
  genre: GenreEtape;
  quartier?: IdQuartier;
  but?: IdBut;
  presage?: IdPresage;
  prix?: IdPrix;
  /** Où l'on peut aller ensuite. */
  vers: number[];
}

/**
 * Le dessin de la carte, rang par rang : des nuits, puis un vrai choix entre une nuit de plus et une halte, et ainsi de suite.
 * On traverse donc de trois à cinq nuits avant le gardien, selon le chemin.
 */
export const RANGS = ['nuits', 'mixte', 'rudes', 'mixte', 'rudes', 'haltes', 'gardiens'] as const;
export const RANG_FINAL = RANGS.length - 1;

export const TRACE = {
  /** Chance qu'un rang à choix n'ait que deux étapes, que deux haltes sur trois s'y trouvent, et que le repos en soit. */
  deux: 0.3, haltes: 0.5, repos: 0.35,
  /** Chance qu'un trait monte droit sans rien laisser d'autre à choisir. */
  droit: 0.18,
  /** Écart entre deux étapes voisines, et ce que chacune bouge autour de sa place. */
  ecart: 0.84, bouge: [0.1, 0.15],
} as const;
