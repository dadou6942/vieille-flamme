import type { IdArme } from './donnees/armes';
import { HABITANTS, IDS_HABITANTS, IDS_MONUMENTS, type IdHabitant, type IdMonument } from './donnees/cite';
import { GRADE_MAX, IDS_EMPLACEMENTS, IDS_OBJETS, OBJETS, OBJETS_CONFIES, type Emplacement, type Grade, type IdObjet, type Piece } from './donnees/objets';
import type { IdPresage } from './donnees/presages';
import { IDS_TALENTS, TALENTS, talentsVides, type RangsTalents } from './donnees/talents';
import { INDICES, type IdIndice } from './donnees/textes';
import { armesOuvertes, presagesOuverts } from './moteur/cite';

export const VERSION = 5;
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
  /** Les objets, par grade, et celui qu'on porte à chaque emplacement (il compte aussi dans la malle). */
  malle: Record<IdObjet, [number, number, number, number]>;
  portes: Record<Emplacement, Piece | null>;
  /** Où en est chaque habitant : demandes satisfaites, avancée de la suivante, et s'il a déjà été salué. */
  habitants: Record<IdHabitant, { etape: number; progres: number; vu: boolean }>;
  /** Grandes silhouettes rallumées dont on a reçu le don. */
  monuments: IdMonument[];
  presage: IdPresage | null;
}

const malleVide = (): Sauvegarde['malle'] => Object.fromEntries(IDS_OBJETS.map((id) => [id, [0, 0, 0, 0]])) as Sauvegarde['malle'];
const rienPorte = (): Sauvegarde['portes'] => Object.fromEntries(IDS_EMPLACEMENTS.map((e) => [e, null])) as Sauvegarde['portes'];
const absents = (): Sauvegarde['habitants'] => Object.fromEntries(IDS_HABITANTS.map((id) => [id, { etape: 0, progres: 0, vu: false }])) as Sauvegarde['habitants'];

export const sauvegardeVide = (): Sauvegarde => ({
  version: VERSION, son: true, nuits: 0, victoires: 0, record: 0, meilleurTemps: null, indicesVus: [],
  etincelles: 0, talents: talentsVides(), lampes: 0, arme: 'lanterne', profondeurMax: 1, profondeur: 1,
  malle: malleVide(), portes: rienPorte(), habitants: absents(), monuments: [], presage: null,
});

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
  // l'équipement est arrivé : chaque nuit déjà traversée a laissé un objet sur le seuil, jusqu'à un de chaque
  4: (s) => {
    const trouvables = IDS_OBJETS.filter((id) => !OBJETS_CONFIES.includes(id));
    const n = IDS_EMPLACEMENTS.length;
    const parPlace = IDS_EMPLACEMENTS.map((e) => trouvables.filter((id) => OBJETS[id].emplacement === e));
    const malle: Brut = {};
    const portes: Brut = {};
    for (let i = 0; i < Math.min(trouvables.length, nombre(s.nuits, 0)); i++) {
      const id = parPlace[i % n]![Math.floor(i / n)]!; // un par emplacement d'abord
      malle[id] = [1, 0, 0, 0];
      portes[OBJETS[id].emplacement] ??= { id, grade: 0 };
    }
    return { ...s, malle, portes };
  },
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
  const objet = (v: unknown): Brut => (typeof v === 'object' && v !== null ? (v as Brut) : {});
  const malle = malleVide();
  for (const id of IDS_OBJETS) {
    const lu = objet(s.malle)[id];
    if (Array.isArray(lu)) malle[id] = malle[id].map((_, g) => Math.floor(nombre(lu[g], 0))) as typeof malle[IdObjet];
  }
  const portes = rienPorte();
  for (const e of IDS_EMPLACEMENTS) {
    const lu = objet(objet(s.portes)[e]);
    const id = IDS_OBJETS.find((k) => k === lu.id && OBJETS[k].emplacement === e);
    const grade = lu.grade;
    if (id && typeof grade === 'number' && Number.isInteger(grade) && grade >= 0 && grade <= GRADE_MAX && malle[id][grade]! > 0) portes[e] = { id, grade: grade as Grade };
  }
  const habitants = absents();
  for (const id of IDS_HABITANTS) {
    const lu = objet(objet(s.habitants)[id]);
    const etape = Math.min(HABITANTS[id].demandes.length, Math.floor(nombre(lu.etape, 0)));
    habitants[id] = { etape, progres: Math.min(HABITANTS[id].demandes[etape]?.but ?? 0, nombre(lu.progres, 0)), vu: lu.vu === true };
  }
  const profondeurMax = Math.max(1, Math.floor(nombre(s.profondeurMax, 1)));
  const lue: Sauvegarde = {
    version: VERSION,
    son: typeof s.son === 'boolean' ? s.son : vide.son,
    nuits: nombre(s.nuits, 0),
    victoires: nombre(s.victoires, 0),
    record: nombre(s.record, 0),
    meilleurTemps: typeof s.meilleurTemps === 'number' && s.meilleurTemps > 0 ? s.meilleurTemps : null,
    indicesVus: Array.isArray(s.indicesVus) ? s.indicesVus.filter((i): i is IdIndice => typeof i === 'string' && i in INDICES) : [],
    etincelles: Math.floor(nombre(s.etincelles, 0)),
    talents, malle, portes, habitants, profondeurMax,
    lampes: Math.floor(nombre(s.lampes, 0)),
    profondeur: Math.min(profondeurMax, Math.max(1, Math.floor(nombre(s.profondeur, 1)))),
    monuments: IDS_MONUMENTS.filter((id) => Array.isArray(s.monuments) && s.monuments.includes(id)),
    arme: vide.arme,
    presage: null,
  };
  // ce qu'on a choisi doit encore être ouvert
  lue.arme = armesOuvertes(lue).find((id) => id === s.arme) ?? vide.arme;
  lue.presage = presagesOuverts(lue).find((id) => id === s.presage) ?? null;
  return lue;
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
