/**
 * La nuit blanche : après l'aube, on peut rester. La Nuit revient, et ne s'arrête plus.
 * On ne la gagne pas, on compte combien de temps on tient.
 */
export const BLANCHE = {
  /** Un gardien revient, puis un autre, de plus en plus tôt (s). */
  premierGrand: 40,
  intervalle: 62,
  plancher: 38,
  /** Part de sa vie de gardien, et ce qu'y ajoute chaque retour. */
  vieGrand: 0.4,
  vieParGrand: 0.16,
  /** Les lampes s'éteignent une à une, la plus ancienne d'abord (s). On peut les rallumer. */
  extinction: 34,
  extinctionPlancher: 20,
  /** Par minute : la foule grossit, et s'endurcit. */
  debit: 0.4,
  vie: 0.45,
  degats: 0.12,
  /** Chaque minute pèse un peu plus que la précédente : personne ne tient jusqu'au matin. */
  acceleration: 0.14,
  /** Une étincelle toutes les… (s). */
  etincelle: 5,
} as const;

export const etincellesBlanches = (t: number): number => Math.floor(t / BLANCHE.etincelle);
