import type { IdHabitant } from './cite';
import type { TypeEnnemi } from './ennemis';

/**
 * La dernière nuit. Elle ne s'ouvre que quand toute la cité est rallumée et que les cinq quartiers ont vu l'aube.
 * À chaque lampe, quelqu'un sort avec la sienne. À la fin, c'est la leur qui tient la Nuit à distance.
 */
export const DERNIERE = {
  /** Elle n'a pas de profondeur au choix : elle vaut une nuit profonde de ce rang. */
  profondeur: 3,
  /** Les gardiens des autres quartiers reviennent, un par lampe : un écho, avec une part de leur vie, qui grandit. */
  echos: ['passeur', 'tailleuse', 'bourdon', 'chef'] as TypeEnnemi[],
  vieEcho: [0.13, 0.22, 0.34, 0.46],
  /** Entre une lampe et l'écho qui lui répond (s). */
  attente: 7,
  /** Chaque lumière dehors attire un peu plus de monde. */
  debit: 0.14,

  /** Un habitant et sa lampe. */
  compagnon: {
    /** Il marche à cette distance du Lampiste, et sa lumière porte jusque-là. */
    ecart: 112, lumiere: 92,
    /** Vitesse, comparée à celle du Lampiste. */
    allure: 1.12,
    /** Part de leur vie que perdent les ombres par seconde dans sa lumière, et poussée. */
    brulure: 0.34, brulureAncien: 0.1, poussee: 46,
  },
  /** Une nuit perdue ici n'est pas perdue : les autres reviennent mieux préparés. Par essai, jusqu'à `essais`. */
  aide: { essais: 4, lumiere: 11, brulure: 0.07, debit: 0.09 },
  /** Un Mime qu'on allume enfin. */
  mime: { portee: 120, lumiere: 120 },

  /** Le Veilleur parti, la Nuit se défait : une ombre toutes les… (s). */
  defaite: 0.07,
  /** Le ciel pâlit jusque-là avant que la lampe soit posée, en combien de temps (s). */
  paleur: 0.42, dureePaleur: 26,
  /** Le poteau vide, au milieu de la place : où se tenir, et combien de temps. */
  poteau: { x: 1300, y: 1270, rayon: 74, duree: 3.4 },
} as const;

/** Qui sort à chaque lampe, dans l'ordre des lampes du plan. */
export const PORTEURS: readonly IdHabitant[] = ['ciriere', 'fondeur', 'veuve', 'actrice', 'astronome'];
