/** Les présages de la veuve du guet : une nuit plus rude sur un point, et mieux payée. */
export type IdPresage = 'ailes' | 'anciens' | 'voiles' | 'avare';

export interface FichePresage {
  nom: string;
  texte: string;
  effet: string;
  /** Demandes de la veuve à avoir satisfaites pour qu'elle le lise. */
  etape: number;
  /** Étincelles multipliées par ceci, et objets en plus. */
  etincelles: number;
  objets: number;
  /** Multiplicateurs. Absent : inchangé. */
  moucheurs?: number;
  veuves?: number;
  debit?: number;
  cire?: number;
  /** Temps entre deux Anciens. */
  anciens?: number;
  /** Vie rendue par les lampes, au moment où elles prennent et comme refuges. */
  soin?: number;
  /** Charges de Moucheurs simultanées en plus. */
  charges?: number;
}

export const PRESAGES: Record<IdPresage, FichePresage> = {
  ailes: {
    nom: 'Nuit des Souffleurs', texte: 'Ils ont senti la chaleur jusqu’à la mer.',
    effet: 'Deux fois plus de Souffleurs, et ils chargent à trois', etape: 0,
    etincelles: 1.3, objets: 1, moucheurs: 2.1, charges: 1,
  },
  anciens: {
    nom: 'Nuit des Géants', texte: 'Ils se lèvent quand on prononce leur rue.',
    effet: 'Les Géants viennent deux fois plus souvent', etape: 0,
    etincelles: 1.3, objets: 1, anciens: 0.5,
  },
  voiles: {
    nom: 'Nuit des Pleureuses', texte: 'Ce soir, tout le monde a perdu quelqu’un.',
    effet: 'Bien plus de Pleureuses, et la foule est plus dense', etape: 1,
    etincelles: 1.4, objets: 1, veuves: 2.6, debit: 1.15, cire: 1.1,
  },
  avare: {
    nom: 'Nuit avare', texte: 'Les lampes éclairent. Elles ne consolent plus.',
    effet: 'Les lampes ne te soignent presque plus', etape: 2,
    etincelles: 1.6, objets: 2, soin: 0.2,
  },
};

export const IDS_PRESAGES = Object.keys(PRESAGES) as IdPresage[];
