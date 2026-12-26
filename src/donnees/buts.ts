import type { IdQuartier } from './quartier';

/**
 * Ce qu'une nuit demande. La ronde est celle de toujours : cinq lampes à rallumer, dans l'ordre qu'on veut.
 * Les autres gardent les cinq lampes, le gardien et l'aube, mais on n'y fait pas la même chose de ses pas :
 * accompagner, tenir une place, poursuivre.
 */
export const IDS_BUTS = ['ronde', 'escorte', 'siege', 'chasse'] as const;
export type IdBut = (typeof IDS_BUTS)[number];

export interface FicheBut {
  nom: string;
  /** Ce qu'il faut faire, en une ligne. */
  texte: string;
  /** La même chose dans une étape d'expédition, où la nuit est plus courte. Absent : rien ne change. */
  court?: string;
  /** Nuits vécues avant qu'il s'ouvre. */
  ouverture: number;
}

export const BUTS: Record<IdBut, FicheBut> = {
  ronde: { nom: 'La ronde', texte: 'Rallume cinq lampes, dans l’ordre que tu veux.', court: 'Rallume trois lampes, dans l’ordre que tu veux.', ouverture: 0 },
  escorte: { nom: 'L’escorte', texte: 'Lou marche en dormant. Ramène-la chez elle.', ouverture: 2 },
  siege: { nom: 'Le siège', texte: 'Une seule lampe. Va chercher son huile, et garde-la.', ouverture: 5 },
  chasse: { nom: 'La chasse', texte: 'Des pies ont volé les flammes. Reprends-les.', ouverture: 9 },
};

/** Ce que les ombres font à une flamme qu'on garde. Les petites s'y consument en la touchant ; les grosses y reviennent. */
export const GARDE = {
  /** Part de la flamme que prend chacune. */
  souffle: { petite: 0.01, rampant: 0.025, moucheur: 0.035, charge: 0.1, mime: 0.06, ancien: 0.05, porteur: 0.06 },
  /** Une foule ne l'éteint pas d'un coup : temps entre deux souffles (s). */
  repit: 0.1,
  /** Sans rien qui la touche pendant ce temps (s), elle remonte d'elle-même, par seconde. */
  calme: 2, reprise: 0.05,
} as const;

/**
 * L'escorte. Lou est somnambule : elle marche sans rien voir, sa lanterne de papier à la main, et rallume une lampe à chaque étape.
 * Rien ne la blesse. Les ombres veulent sa lanterne ; éteinte, elle s'arrête, et il faut rester près d'elle pour la rallumer.
 */
export const ESCORTE = {
  /** Allure de Lou, puis quand elle court vers sa porte (unités par seconde). */
  marche: 31, course: 84,
  /** Elle n'avance que si quelqu'un marche avec elle : distance au plus. */
  compagnie: 235,
  /** La traversée : du départ jusqu'à sa porte, d'un bout à l'autre du quartier. Étapes, longueur, et distance de la porte au départ. */
  etape: [480, 1180], chemin: [3500, 4500], loin: 1250, ecart: 460,
  /** Temps qu'elle met à rallumer chaque lampe (s). La dernière, celle de sa porte, prend tout de suite. */
  lampes: [13, 16, 19, 22, 0.2],
  /** Elle s'arrête un instant après chaque lampe (s), et ralentit quand on touche sa lanterne : combien de temps, et de combien. */
  pause: 1.4, sursaut: 0.6, hesite: 0.5,
  /** Les ombres la préfèrent au Lampiste quand elles sont plus près d'elle, dans ce rayon. */
  attrait: 250,
  rayon: 11,
  /** Le papier de sa lanterne la protège : part de souffle qui l'atteint. */
  papier: 0.6,
  /** Dans sa lumière, elles ralentissent, et l'on reprend un peu de vie. */
  lumiere: { rayon: 124, ralenti: 0.35, soin: 2.4 },
  /** Lanterne éteinte : où se tenir, combien de temps (s), et ce qu'elle retrouve. */
  rallumer: { rayon: 74, duree: 3.6, flamme: 0.7 },
  /** Ce qui arrive après chaque lampe : une ruée, sauf après la troisième, où le gardien barre la rue. */
  ruees: [22, 40, 0, 74],
  gardien: 3,
  /** Part de sa vie de gardien : il vient au milieu de la nuit, pas à la fin. */
  vieGardien: 0.4,
  /** Ce que la Nuit envoie, comparé à une ronde, puis pendant qu'elle court. */
  debit: 1.1, debitCourse: 1.8,
  /** Sa porte : à quelle distance de la dernière lampe, au plus, et le temps de la voir s'ouvrir (s). */
  seuil: 330, porte: 1.2,
} as const;

/**
 * Le siège. Une seule lampe, à cinq branches, sur une place. Entre deux assauts, on va chercher de quoi allumer la branche suivante ;
 * pendant ce temps, personne ne la garde. À bout de flamme, elle perd une branche.
 */
export const SIEGE = {
  /** Les places assez ouvertes pour en faire le tour, par le rang de leur lampe. */
  places: { cendres: [1, 9, 10], canaux: [1, 13], gare: [0], cloches: [10, 0, 3], jardins: [0, 8, 4] } as Record<IdQuartier, readonly number[]>,
  rayon: 20,
  /** Où l'on commence : à deux pas d'elle. */
  depart: 74,
  /** Temps à rester près d'elle pour allumer chaque branche (s). */
  branches: [10, 12, 14, 16, 18],
  /** Les ombres venues pour elle ne se laissent détourner que de tout près. Les autres n'en ont qu'après le Lampiste. */
  detour: 135,
  /** Les assauts : ombres, côtés d'où elles viennent, et parmi elles Souffleurs et Géants. */
  assauts: [
    { nombre: 40, cotes: 1, souffleurs: 2, geants: 0 },
    { nombre: 80, cotes: 2, souffleurs: 5, geants: 1 },
    { nombre: 125, cotes: 3, souffleurs: 9, geants: 2 },
    { nombre: 175, cotes: 3, souffleurs: 14, geants: 3 },
  ],
  /** Avant chacun (s), et le temps qu'il met à sortir de la Nuit. */
  attente: 4.4, duree: [8, 10, 13, 16],
  distance: [430, 590],
  /** Pendant qu'on est parti, elles viennent quand même, une à une (par seconde) ; une sur tant est un Souffleur. Seule, la lampe tient aussi longtemps à toutes les difficultés. */
  filet: [0.6, 0.9, 1.2, 1.5], souffleur: 8,
  /** La foule ordinaire, comparée à une ronde, et la part de sa vie qu'a le gardien : la nuit est plus courte. */
  debit: 0.9, vieGardien: 0.85,
  /** L'huile : à quelle distance de la lampe, et de combien elle change de côté d'une sortie à l'autre (rad). */
  jarre: { distance: [600, 1080], ecart: 0.9, ramassage: 28 },
  /** Ce qui reste de flamme quand une branche vient de s'éteindre. */
  sauvee: 0.6,
  /** Une branche qu'on avait déjà se rallume plus vite, et appelle moins de monde ; personne, si son assaut avait été rompu. Une perte coûte un détour, pas la nuit. */
  encore: { duree: 0.5, ombres: 0.6 },
  /** À chaque branche perdue, un voisin sort abriter les autres d'un verre : part de chaque souffle qui les atteint encore. La nuit finit donc toujours par avancer. */
  verre: 0.7,
} as const;

/**
 * La chasse. Des pies ont pris les flammes, et chacune s'est posée sur une lampe éteinte. Rien ne les blesse : il faut courir.
 * Au pied de sa lampe avant qu'elle ait repris son souffle, on l'attrape ; trop tard, elle change de rue.
 */
export const CHASSE = {
  /** On l'attrape en arrivant à cette distance de sa lampe. */
  prise: 40,
  /** Reposée, elle voit venir de là, hésite un instant (s), puis s'envole. */
  guet: 190, hesite: 0.45,
  /** Vitesse de vol, et longueur de marche jusqu'à la lampe suivante. */
  vitesse: 330, vol: [480, 900],
  /** Envols que chacune a en elle, selon les lampes déjà rallumées. */
  envols: [3, 3, 4, 4, 5],
  /** Temps qu'elle met à reprendre son souffle, plus long à chaque envol (s). */
  repos: [2.4, 3.4, 4.4, 5.4, 6.4],
  /** Son cri réveille la rue : jusqu'où, et combien de temps les ombres se hâtent (s). */
  cri: { portee: 420, hate: 2.4 },
  /** Temps à rester près de sa lampe pour que la flamme y reprenne (s). */
  lampes: [12, 15, 18, 21, 24],
  /** Ce qu'elle avait ramassé d'autre, en gouttes. */
  butin: [14, 30, 52, 80, 110],
  /** La foule ordinaire, comparée à une ronde, et la part de sa vie qu'a le gardien : la nuit est plus courte. */
  debit: 1.15, vieGardien: 0.8,
} as const;

/**
 * Ces nuits finissent avant les heures les plus dures d'une ronde. Aux premières difficultés, c'est bien ainsi ; aux suivantes, un personnage
 * bien équipé n'y risquerait plus rien. Pour elles, la nuit vieillit plus vite : de cette part en plus, par difficulté au-dessus de la première.
 */
export const HATE_DES_HEURES: Record<IdBut, number> = { ronde: 0, escorte: 0.1, siege: 0.05, chasse: 0.12 };

/** Chaque branche a son mot, comme les autres lampes de la ville. */
export const BRANCHES: readonly { nom: string; murmure: string }[] = [
  { nom: 'Première flamme', murmure: 'On la voit de toutes les rues. Les ombres aussi.' },
  { nom: 'Deuxième flamme', murmure: 'Quelqu’un a rouvert un volet, pour compter avec toi.' },
  { nom: 'Troisième flamme', murmure: 'Il fait assez clair pour lire une lettre. Quelqu’un le fait.' },
  { nom: 'Quatrième flamme', murmure: 'La place a de nouveau une ombre à elle.' },
  { nom: 'Cinquième flamme', murmure: 'Elle tient toute seule. Presque.' },
];
