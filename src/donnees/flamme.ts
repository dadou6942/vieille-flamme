/**
 * LA FLAMME — la jauge unique : vie, portée de vision et ressource.
 * Toute la tension du jeu se règle ici.
 */
export const FLAMME = {
  /** Flamme au départ et maximum initial. */
  depart: 80,
  max: 100,

  /** Rayon du halo (en unités du monde) : base + amplitude × (flamme/100)^exposant. */
  halo: { base: 52, amplitude: 138, exposant: 0.8 },

  /** Ce que la Nuit mange par seconde tant qu'on marche. Une grande flamme a grand faim. */
  consommation: { base: 0.35, parFlamme: 0.011 },
  /** La Nuit seule ne tue pas : elle s'arrête à cette braise. Seules les ombres l'éteignent. */
  plancherConsommation: 8,
  /** En dessous, les attaques gourmandes se retiennent. */
  plancherPuissance: 14,

  /** Pouce levé : la lumière se concentre. */
  concentration: {
    /** Temps pour que la lumière se resserre entièrement (s). */
    montee: 0.45,
    /** Temps pour qu'elle se relâche (s). */
    descente: 0.2,
    /** Flamme regagnée par seconde, à pleine concentration. */
    reprise: 1.9,
    /** Le halo se resserre : voir moins loin est le prix du repos. */
    facteurHalo: 0.8,
    /** Rayon qui brûle = max(min, part × halo) : une grande flamme brûle plus loin. */
    brulure: { min: 46, part: 0.46, degats: 18 },
    /** Un coup reçu interrompt la reprise pendant ce temps (s). */
    interruption: 1.1,
  },

  /** La lumière attire : multiplicateur du débit d'ombres selon la flamme (0 → 100). */
  attrait: { basse: 0.62, haute: 1.25 },

  /** Sous ce seuil, le jeu passe en « flamme basse » (cœur, sons étouffés). */
  seuilAlerte: 28,

  /** Flamme rendue par une goutte de cire. */
  parCire: 1,
} as const;

export const JOUEUR = {
  vitesse: 118,
  rayon: 11,
  /** Répit après un coup (s). */
  repit: 0.7,
  /** Distance d'attraction puis de ramassage de la cire. */
  aimant: 74,
  ramassage: 17,
} as const;

/** Cire nécessaire pour passer du niveau n au niveau n+1. */
export const cirePourNiveau = (niveau: number): number => {
  const n = niveau - 1;
  return Math.round(5 + 3.5 * n + 0.9 * n * n);
};
