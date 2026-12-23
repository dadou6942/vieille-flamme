/*
 * Les gardiens des autres quartiers. Le Veilleur Creux reste aux Cendres ; ailleurs, quelqu'un d'autre attend
 * sous la cinquième lampe. Même vie, mêmes repos : seuls leurs gestes changent, et tous s'annoncent au sol.
 */

const RONDE = { entree: 2.4, phases: [0.66, 0.33], repos: [1.9, 1.5, 1.1] } as const;

/** Le Passeur, aux Canaux : il a gardé sa barque. L'eau le suit. */
export const PASSEUR = {
  ...RONDE,
  /** Sa perche s'abat de tout son long. */
  rame: { nombre: [1, 3, 3], ecart: 0.42, portee: 345, demi: 29, preavis: 1.05, reprise: 0.8, degats: 19 },
  /** Des mains en cercle autour de toi, avec une issue ; puis une au milieu. */
  nasse: { places: 9, trous: [3, 2, 2], cercle: 100, rayon: 42, preavis: 1.35, coeur: 0.8, degats: 13 },
  /** Il s'enfonce, et ressort sous tes pieds. */
  plonge: { dessous: 1.1, rayon: 116, preavis: 1.05, degats: 21 },
  /** Des vagues en cercles : on passe derrière celle qui vient de tomber. */
  vagues: { nombre: [3, 4, 5], largeur: 58, depart: 34, preavis: 1.15, intervalle: 0.46, degats: 14 },
} as const;

/** Le Chef de gare : il n'a plus de trains, alors il les invente. */
export const CHEF = {
  ...RONDE,
  /** Coup de sifflet : des trains traversent là où tu es. */
  sifflet: { nombre: [1, 2, 3], longueur: 460, demi: 34, preavis: 1.2, intervalle: 0.6, degats: 20 },
  /** L'aiguille fait le tour du cadran. */
  aiguille: { crans: 12, portee: 250, demi: 21, preavis: 1.1, pas: [0.2, 0.17, 0.17], degats: 16 },
  /** « Écartez-vous de la bordure du quai » : tout un côté de la ligne. */
  quai: { largeur: 190, longueur: 330, preavis: 1.45, degats: 22 },
  /** Des voyageurs descendent. */
  appel: { nombre: [0, 7, 10], duree: 1.1 },
} as const;

/** Le Bourdon : la plus grosse cloche, tombée avec son sonneur dedans. */
export const BOURDON = {
  ...RONDE,
  /** Il sonne : un anneau sur deux, puis les autres. */
  glas: { coups: [2, 3, 4], largeur: 62, anneaux: 4, preavis: 1.2, intervalle: 1, degats: 16 },
  /** Il saute, et retombe. */
  bond: { air: 0.9, rayon: 112, preavis: 1.05, souffle: 74, degats: 22 },
  /** Des éclats de bronze, en étoile. */
  tessons: { nombre: 7, demi: 0.21, portee: 270, preavis: 1.05, reprise: 0.75, degats: 15 },
  /** Toutes les cloches tombées lui répondent. */
  repons: { duree: 1.3, portee: 700 },
} as const;

/** La Tailleuse : elle entretient un jardin où plus rien ne pousse. */
export const TAILLEUSE = {
  ...RONDE,
  /** Une lame, puis l'autre. */
  taille: { portee: 215, demi: 0.62, ecart: 0.52, preavis: 0.95, reprise: 0.5, degats: 17, proche: 225 },
  /** Des ronces en étoile autour d'elle. */
  ronces: { nombre: [5, 6, 7], longueur: 330, demi: 21, preavis: 1.2, reprise: 0.85, degats: 15 },
  /** Des graines jetées autour de toi : elles lèvent d'un coup. */
  semis: { nombre: [6, 8, 11], rayon: 34, autour: 120, preavis: 1.1, intervalle: 0.09, degats: 12 },
  /** La haie se referme : il faut entrer. */
  haie: { dedans: 92, dehors: 300, preavis: 1.7, degats: 20 },
} as const;
