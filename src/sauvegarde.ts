import { INDICES, type IdIndice } from './donnees/textes';

export const VERSION = 3;
const CLE = 'dernier-lampiste';

export interface Sauvegarde {
  version: typeof VERSION;
  son: boolean;
  nuits: number;
  victoires: number;
  /** Plus de réverbères tenus en une nuit. */
  record: number;
  /** Meilleur temps d'une nuit gagnée (s), ou null. */
  meilleurTemps: number | null;
  indicesVus: IdIndice[];
}

export const sauvegardeVide = (): Sauvegarde => ({
  version: VERSION, son: true, nuits: 0, victoires: 0, record: 0, meilleurTemps: null, indicesVus: [],
});

type Brut = Record<string, unknown>;

/**
 * Migrations : MIGRATIONS[n] fait passer une sauvegarde de la version n à n+1.
 * Ne jamais modifier une migration déjà publiée ; en ajouter une.
 */
const MIGRATIONS: Record<number, (s: Brut) => Brut> = {
  // la vie s'est séparée de la flamme : les indices sont à relire, et l'ancien temps ne se compare plus
  1: (s) => ({ ...s, indicesVus: [], meilleurTemps: null }),
  // la flamme à remplir a disparu et les réverbères protègent : mêmes raisons
  2: (s) => ({ ...s, indicesVus: [], meilleurTemps: null }),
};

const nombre = (v: unknown, defaut: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : defaut);

/** Lit une sauvegarde, même abîmée ou ancienne. Ne lève jamais d'erreur. */
export function decoder(texte: string | null): Sauvegarde {
  const vide = sauvegardeVide();
  if (!texte) return vide;
  let s: Brut;
  try {
    const lu: unknown = JSON.parse(texte);
    if (typeof lu !== 'object' || lu === null || Array.isArray(lu)) return vide;
    s = lu as Brut;
  } catch {
    return vide;
  }
  let v = nombre(s.version, 0);
  while (v < VERSION && MIGRATIONS[v]) {
    s = MIGRATIONS[v]!(s);
    v++;
  }
  return {
    version: VERSION,
    son: typeof s.son === 'boolean' ? s.son : vide.son,
    nuits: nombre(s.nuits, 0),
    victoires: nombre(s.victoires, 0),
    record: nombre(s.record, 0),
    meilleurTemps: typeof s.meilleurTemps === 'number' && s.meilleurTemps > 0 ? s.meilleurTemps : null,
    indicesVus: Array.isArray(s.indicesVus) ? s.indicesVus.filter((i): i is IdIndice => typeof i === 'string' && i in INDICES) : [],
  };
}

export function charger(): Sauvegarde {
  try {
    return decoder(localStorage.getItem(CLE));
  } catch {
    return sauvegardeVide(); // stockage interdit (navigation privée stricte)
  }
}

export function enregistrer(s: Sauvegarde): void {
  try {
    localStorage.setItem(CLE, JSON.stringify(s));
  } catch {
    // tant pis : la nuit reste jouable sans mémoire
  }
}
