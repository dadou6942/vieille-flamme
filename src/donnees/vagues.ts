/** Débit d'ombres (par seconde) et composition selon le temps. Interpolé entre deux lignes. */
export interface EtapeVague {
  t: number;
  debit: number;
  /** Part de Moucheurs et de Veuves parmi les apparitions (le reste : Rampants). */
  moucheurs: number;
  veuves: number;
}

export const VAGUES: EtapeVague[] = [
  { t: 0, debit: 0.6, moucheurs: 0, veuves: 0 },
  { t: 30, debit: 1, moucheurs: 0, veuves: 0 },
  { t: 60, debit: 1.9, moucheurs: 0.07, veuves: 0 },
  { t: 100, debit: 3, moucheurs: 0.1, veuves: 0 },
  { t: 150, debit: 4.2, moucheurs: 0.11, veuves: 0.03 },
  { t: 220, debit: 5.6, moucheurs: 0.12, veuves: 0.05 },
  { t: 300, debit: 7.2, moucheurs: 0.14, veuves: 0.06 },
  { t: 420, debit: 9.5, moucheurs: 0.16, veuves: 0.07 },
  { t: 600, debit: 13, moucheurs: 0.2, veuves: 0.08 },
  // la nuit ne se prolonge pas : qui s'attarde finit submergé
  { t: 900, debit: 26, moucheurs: 0.26, veuves: 0.09 },
];

/** La Nuit respire : chaque vague monte, puis laisse un creux pour souffler et ramasser. */
export const RYTHME = { periode: 30, creux: 0.3, crete: 1.7 } as const;

/** Assaut pendant qu'on rallume un réverbère, selon le nombre déjà allumés. */
export const ASSAUTS: { debit: number; moucheurs: number }[] = [
  { debit: 2, moucheurs: 0 },
  { debit: 3.8, moucheurs: 0.08 },
  { debit: 5.6, moucheurs: 0.12 },
  { debit: 7.4, moucheurs: 0.14 },
  { debit: 9.2, moucheurs: 0.16 },
];

/**
 * S'arrêter est permis. S'installer loin d'un réverbère, non : passé quelques secondes, les ombres affluent,
 * de plus en plus coriaces. Dans le cercle d'un réverbère, ce compteur reste à zéro.
 */
export const STAGNATION = {
  /** Rester dans ce rayon compte comme ne pas bouger. */
  rayon: 70,
  /** Rien avant `debut` ; plein effet à `plein` (s). */
  debut: 6,
  plein: 18,
  /** Débit multiplié par 1 + ceci, vie des ombres aussi. */
  debit: 2,
  vie: 1,
  /** Moucheurs en plus, et charges simultanées en plus. */
  moucheurs: 0.25,
  charges: 3,
  /** Part du recul perdue : la foule tient debout, même sous la cloche. */
  aplomb: 0.92,
  /** Elles accourent plus vite. */
  hate: 0.6,
  /** Passé `plein`, chaque seconde de plus les endurcit encore : aucun équipement ne tient indéfiniment sans bouger. */
  insistance: 0.3,
} as const;

/** Les ombres sortent des pavés, jamais dans le halo. `emergence` : le temps qu'elles mettent à se lever (s). */
export const APPARITION = { margeHalo: 80, min: 270, max: 460, oubli: 780, emergence: 0.7 } as const;
