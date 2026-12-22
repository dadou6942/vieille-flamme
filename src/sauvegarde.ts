import { ARMES, IDS_ARMES, type IdArme } from './donnees/armes';
import { IDS_TALENTS, TALENTS, talentsVides, type RangsTalents } from './donnees/talents';
import { INDICES, type IdIndice } from './donnees/textes';

export const VERSION = 4;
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
  /** Monnaie de l'atelier, et ce qu'on y a appris. */
  etincelles: number;
  talents: RangsTalents;
  /** Réverbères rallumés, toutes nuits confondues : ils ouvrent les armes de départ. */
  lampes: number;
  arme: IdArme;
  /** Nuit la plus profonde ouverte, et celle où l'on compte aller. */
  profondeurMax: number;
  profondeur: number;
}

export const sauvegardeVide = (): Sauvegarde => ({
  version: VERSION, son: true, nuits: 0, victoires: 0, record: 0, meilleurTemps: null, indicesVus: [],
  etincelles: 0, talents: talentsVides(), lampes: 0, arme: 'lanterne', profondeurMax: 1, profondeur: 1,
});

/** Cette arme peut-elle ouvrir la nuit ? */
export const armeOuverte = (id: IdArme, lampes: number): boolean => ARMES[id].depart !== undefined && lampes >= ARMES[id].depart!;

type Brut = Record<string, unknown>;
const nombre = (v: unknown, defaut: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : defaut);

/**
 * Migrations : MIGRATIONS[n] fait passer une sauvegarde de la version n à n+1.
 * Ne jamais modifier une migration déjà publiée ; en ajouter une.
 */
const MIGRATIONS: Record<number, (s: Brut) => Brut> = {
  // la vie s'est séparée de la flamme : les indices sont à relire, et l'ancien temps ne se compare plus
  1: (s) => ({ ...s, indicesVus: [], meilleurTemps: null }),
  // la flamme à remplir a disparu et les réverbères protègent : mêmes raisons
  2: (s) => ({ ...s, indicesVus: [], meilleurTemps: null }),
  // la nuit a cinq lampes et un gardien : personne n'a encore vu l'aube. Les nuits passées valent un peu d'avance.
  3: (s) => ({
    ...s, meilleurTemps: null, victoires: 0,
    lampes: nombre(s.record, 0),
    etincelles: Math.min(40, nombre(s.nuits, 0) * 4),
  }),
};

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
  const rangs = (typeof s.talents === 'object' && s.talents !== null ? s.talents : {}) as Brut;
  const talents = talentsVides();
  for (const id of IDS_TALENTS) talents[id] = Math.min(TALENTS[id].prix.length, Math.floor(nombre(rangs[id], 0)));
  const lampes = Math.floor(nombre(s.lampes, 0));
  const arme = IDS_ARMES.find((id) => id === s.arme && armeOuverte(id, lampes)) ?? vide.arme;
  const profondeurMax = Math.max(1, Math.floor(nombre(s.profondeurMax, 1)));
  return {
    version: VERSION,
    son: typeof s.son === 'boolean' ? s.son : vide.son,
    nuits: nombre(s.nuits, 0),
    victoires: nombre(s.victoires, 0),
    record: nombre(s.record, 0),
    meilleurTemps: typeof s.meilleurTemps === 'number' && s.meilleurTemps > 0 ? s.meilleurTemps : null,
    indicesVus: Array.isArray(s.indicesVus) ? s.indicesVus.filter((i): i is IdIndice => typeof i === 'string' && i in INDICES) : [],
    etincelles: Math.floor(nombre(s.etincelles, 0)),
    talents, lampes, arme, profondeurMax,
    profondeur: Math.min(profondeurMax, Math.max(1, Math.floor(nombre(s.profondeur, 1)))),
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
