/** Débit d'ombres (par seconde) et composition selon le temps. Interpolé entre deux lignes. */
export interface EtapeVague {
  t: number;
  debit: number;
  /** Part de Moucheurs parmi les apparitions (le reste : Rampants). */
  moucheurs: number;
}

export const VAGUES: EtapeVague[] = [
  { t: 0, debit: 0.7, moucheurs: 0 },
  { t: 30, debit: 1.4, moucheurs: 0 },
  { t: 60, debit: 2.4, moucheurs: 0.07 },
  { t: 100, debit: 4, moucheurs: 0.1 },
  { t: 150, debit: 6, moucheurs: 0.12 },
  { t: 220, debit: 8.5, moucheurs: 0.15 },
  { t: 300, debit: 11.5, moucheurs: 0.18 },
  { t: 420, debit: 15, moucheurs: 0.22 },
];

/** La Nuit respire : chaque vague monte, puis laisse un creux pour souffler et ramasser. */
export const RYTHME = { periode: 30, creux: 0.3, crete: 1.7 } as const;

/** Assaut pendant qu'on rallume un réverbère, selon le nombre déjà allumés. */
export const ASSAUTS: { debit: number; moucheurs: number }[] = [
  { debit: 1, moucheurs: 0 },
  { debit: 2, moucheurs: 0.1 },
  { debit: 4, moucheurs: 0.14 },
];

/** Les ombres sortent des pavés, jamais dans le halo. `emergence` : le temps qu'elles mettent à se lever (s). */
export const APPARITION = { margeHalo: 80, min: 270, max: 460, oubli: 780, emergence: 0.7 } as const;
