import type { NuitGravee } from './moteur/memoire';
import { IDS_ARMES, type IdArme } from './donnees/armes';
import { IDS_BUTS, type IdBut } from './donnees/buts';
import { CARNET } from './donnees/carnet';
import { HABITANTS, IDS_HABITANTS, IDS_MONUMENTS, type IdHabitant, type IdMonument } from './donnees/cite';
import type { TypeEnnemi } from './donnees/ennemis';
import { NOMBRE_ETOILES } from './donnees/etoiles';
import { GRADE_MAX, IDS_EMPLACEMENTS, IDS_OBJETS, OBJETS, OBJETS_CONFIES, type Emplacement, type Grade, type IdObjet, type Piece } from './donnees/objets';
import { IDS_PERSOS, type IdPerso } from './donnees/personnages';
import type { IdPresage } from './donnees/presages';
import { IDS_QUARTIERS, type IdLieu, type IdQuartier } from './donnees/quartier';
import { IDS_TALENTS, TALENTS, talentsVides, type RangsTalents } from './donnees/talents';
import { INDICES, type IdIndice } from './donnees/textes';
import { appuis, VERRES } from './donnees/vitrail';
import { armesOuvertes, butOuvert, persoOuvert, presagesOuverts, lieuOuvert } from './moteur/cite';
import { aucuneExpedition, relire, relireExpeditions, type Expedition, type Expeditions } from './moteur/expedition';

export const VERSION = 13;
const CLE = 'dernier-lampiste';
/** La partie remplacée par un code collé : de quoi revenir en arrière. */
const CLE_AVANT = 'dernier-lampiste-avant';
/** La nuit en cours, si le téléphone ferme le jeu au milieu. */
const CLE_NUIT = 'dernier-lampiste-nuit';

/** Ce qui se règle, et reste sur ce téléphone. */
export interface Reglages {
  /** Volumes, de 0 à 1. */
  musique: number;
  effets: number;
  grandsTextes: boolean;
  /** Ni secousse ni éclat, et moins de particules. */
  calme: boolean;
  /** Un trait clair autour des ombres, et une ligne de portée plus forte. */
  contours: boolean;
  /** Moins de pixels et ni brume ni halos : pour un téléphone qui chauffe. */
  leger: boolean;
}

export const reglagesDeBase = (): Reglages => ({ musique: 0.7, effets: 0.9, grandsTextes: false, calme: false, contours: false, leger: false });

export interface Sauvegarde {
  version: typeof VERSION;
  son: boolean;
  reglages: Reglages;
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
  /** Qui portera la lampe, et combien d'aubes chacun a vues. */
  perso: IdPerso;
  aubesDe: Record<IdPerso, number>;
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
  /** Où l'on compte descendre, et ce qu'on a vécu dans chaque quartier. */
  quartier: IdLieu;
  rues: Record<IdQuartier, { nuits: number; aubes: number }>;
  /** Ce que demandera la prochaine nuit, et combien on en a vécu de chaque sorte. */
  but: IdBut;
  buts: Record<IdBut, { nuits: number; aubes: number }>;
  /** Verres posés à Sainte-Veille, par leur place. */
  vitrail: number[];
  /** Étoiles remises dans le ciel, et combien on en avait vu la dernière fois qu'on a levé la tête. */
  etoiles: number[];
  etoilesVues: number;
  /** Ombres dissipées, toutes nuits comptées : une page s'ouvre à la première. */
  carnet: Partial<Record<TypeEnnemi, number>>;
  /** Armes avec lesquelles on est parti, les nuits qui ont vu l'aube. */
  armesAube: IdArme[];
  /** Le plus longtemps qu'on ait tenu après l'aube (s). */
  blanche: number;
  /** Fois où l'on a posé la lampe : 0 tant que l'histoire n'est pas finie. */
  fin: number;
  /** Nuits passées sur la Grand-Place sans voir le jour : la suivante sera un peu plus claire. */
  veilles: number;
  /** Qui jouait quand tout se découvrait en quatre nuits n'a rien perdu : ses nuits d'avance sur les découvertes, et les quartiers qu'il avait ouverts. */
  avance: number;
  acquis: IdQuartier[];
  /** L'expédition en route, ou null ; et ce que la ville garde de toutes les autres. */
  expedition: Expedition | null;
  expeditions: Expeditions;
}

const malleVide = (): Sauvegarde['malle'] => Object.fromEntries(IDS_OBJETS.map((id) => [id, [0, 0, 0, 0]])) as Sauvegarde['malle'];
const rienPorte = (): Sauvegarde['portes'] => Object.fromEntries(IDS_EMPLACEMENTS.map((e) => [e, null])) as Sauvegarde['portes'];
const absents = (): Sauvegarde['habitants'] => Object.fromEntries(IDS_HABITANTS.map((id) => [id, { etape: 0, progres: 0, vu: false }])) as Sauvegarde['habitants'];

const sansAubes = (): Sauvegarde['aubesDe'] => Object.fromEntries(IDS_PERSOS.map((id) => [id, 0])) as Sauvegarde['aubesDe'];
const butsVides = (): Sauvegarde['buts'] => Object.fromEntries(IDS_BUTS.map((id) => [id, { nuits: 0, aubes: 0 }])) as Sauvegarde['buts'];
const ruesVides = (): Sauvegarde['rues'] => Object.fromEntries(IDS_QUARTIERS.map((id) => [id, { nuits: 0, aubes: 0 }])) as Sauvegarde['rues'];

export const sauvegardeVide = (): Sauvegarde => ({
  version: VERSION, son: true, reglages: reglagesDeBase(), nuits: 0, victoires: 0, record: 0, meilleurTemps: null, indicesVus: [],
  etincelles: 0, talents: talentsVides(), lampes: 0, arme: 'lanterne', perso: 'noctambre', aubesDe: sansAubes(), profondeurMax: 1, profondeur: 1,
  malle: malleVide(), portes: rienPorte(), habitants: absents(), monuments: [], presage: null, quartier: 'cendres', rues: ruesVides(), but: 'ronde', buts: butsVides(),
  vitrail: [], etoiles: [], etoilesVues: 0, carnet: {}, armesAube: [], blanche: 0, fin: 0, veilles: 0, avance: 0, acquis: [],
  expedition: null, expeditions: aucuneExpedition(),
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
  // les réglages sont arrivés : ceux de base conviennent à toutes les parties
  5: (s) => s,
  // d'autres quartiers se sont ouverts : jusque-là, toutes les nuits se passaient aux Cendres
  6: (s) => ({ ...s, quartier: 'cendres', rues: { cendres: { nuits: nombre(s.nuits, 0), aubes: nombre(s.victoires, 0) } } }),
  // le vitrail, les étoiles, le carnet et la nuit blanche : tout reste à faire
  7: (s) => s,
  // la dernière nuit s'est ouverte : personne n'a encore posé sa lampe
  8: (s) => s,
  // les habitants peuvent porter la lampe : jusque-là, toutes les aubes étaient celles du Noctambre
  9: (s) => ({ ...s, aubesDe: { noctambre: nombre(s.victoires, 0) } }),
  // les nuits ont plusieurs buts : toutes celles d'avant étaient des rondes, et le premier des nouveaux est proposé d'abord
  10: (s) => {
    const rues = Object.values((s.rues ?? {}) as Record<string, Brut | null>);
    const somme = (k: string): number => rues.reduce((n, r) => n + nombre(r?.[k], 0), 0);
    return { ...s, but: 'escorte', buts: { ronde: { nuits: somme('nuits'), aubes: somme('aubes') } } };
  },
  // les découvertes s'étalent jusqu'à la fin de l'histoire : tout ce que les règles d'avant avaient ouvert le reste
  11: (s) => {
    const nuits = Math.floor(nombre(s.nuits, 0));
    const lampes = nombre(s.lampes, 0);
    const rues = (s.rues ?? {}) as Record<string, Brut | null>;
    const ouverts = ([['canaux', 'cendres', 20], ['gare', 'canaux', 45], ['cloches', 'gare', 75], ['jardins', 'cloches', 110]] as const)
      .filter(([, avant, seuil]) => lampes >= seuil || nombre(rues[avant]?.aubes, 0) > 0);
    return { ...s, avance: Math.max(0, [0, 6, 8, 18, 21][Math.min(4, nuits)]! - nuits), acquis: ouverts.map(([id]) => id) };
  },
  // les expéditions s'ouvrent : personne n'en a encore fait
  12: (s) => s,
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
  const rues = ruesVides();
  for (const id of IDS_QUARTIERS) {
    const lu = objet(objet(s.rues)[id]);
    rues[id] = { nuits: Math.floor(nombre(lu.nuits, 0)), aubes: Math.floor(nombre(lu.aubes, 0)) };
  }
  const buts = butsVides();
  for (const id of IDS_BUTS) {
    const lu = objet(objet(s.buts)[id]);
    buts[id] = { nuits: Math.floor(nombre(lu.nuits, 0)), aubes: Math.floor(nombre(lu.aubes, 0)) };
  }
  const aubesDe = sansAubes();
  for (const id of IDS_PERSOS) aubesDe[id] = Math.floor(nombre(objet(s.aubesDe)[id], 0));
  const r = objet(s.reglages);
  const base = reglagesDeBase();
  const reglages: Reglages = {
    musique: Math.min(1, nombre(r.musique, base.musique)),
    effets: Math.min(1, nombre(r.effets, base.effets)),
    grandsTextes: r.grandsTextes === true, calme: r.calme === true, contours: r.contours === true, leger: r.leger === true,
  };
  const entiers = (v: unknown, fin: number): number[] => (Array.isArray(v) ? [...new Set(v)].filter((i): i is number => Number.isInteger(i) && i >= 0 && i < fin) : []);
  // un verre ne tient que si ceux qui le portent sont là
  const vitrail: number[] = [];
  for (const i of entiers(s.vitrail, VERRES.length).sort((a, b) => a - b)) if (appuis(i).every((k) => vitrail.includes(k))) vitrail.push(i);
  const etoiles = entiers(s.etoiles, NOMBRE_ETOILES);
  const carnet: Sauvegarde['carnet'] = {};
  for (const { type } of CARNET) {
    const n = Math.floor(nombre(objet(s.carnet)[type], 0));
    if (n > 0) carnet[type] = n;
  }
  const profondeurMax = Math.max(1, Math.floor(nombre(s.profondeurMax, 1)));
  const lue: Sauvegarde = {
    version: VERSION,
    son: typeof s.son === 'boolean' ? s.son : vide.son,
    reglages,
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
    perso: vide.perso,
    aubesDe,
    presage: null,
    quartier: vide.quartier,
    but: vide.but,
    rues, buts, vitrail, etoiles, carnet,
    etoilesVues: Math.min(etoiles.length, Math.floor(nombre(s.etoilesVues, 0))),
    armesAube: IDS_ARMES.filter((id) => Array.isArray(s.armesAube) && s.armesAube.includes(id)),
    blanche: nombre(s.blanche, 0),
    fin: Math.floor(nombre(s.fin, 0)),
    veilles: Math.floor(nombre(s.veilles, 0)),
    avance: Math.floor(nombre(s.avance, 0)),
    acquis: IDS_QUARTIERS.filter((id) => Array.isArray(s.acquis) && s.acquis.includes(id)),
    expedition: relire(s.expedition),
    expeditions: relireExpeditions(s.expeditions),
  };
  // ce qu'on a choisi doit encore être ouvert
  lue.arme = armesOuvertes(lue).find((id) => id === s.arme) ?? vide.arme;
  lue.perso = IDS_PERSOS.find((id) => id === s.perso && persoOuvert(lue, id)) ?? vide.perso;
  lue.presage = presagesOuverts(lue).find((id) => id === s.presage) ?? null;
  lue.quartier = ([...IDS_QUARTIERS, 'place'] as const).find((id) => id === s.quartier && lieuOuvert(lue, id)) ?? vide.quartier;
  lue.but = IDS_BUTS.find((id) => id === s.but && butOuvert(lue, id)) ?? vide.but;
  return lue;
}

/** Une nuit interrompue, gravée par le moteur. Elle ne vaut que pour la version du jeu qui l'a écrite, et tant que cette nuit n'est pas comptée. */
interface NuitRangee { version: string; nuits: number; /** L'étape d'expédition qu'elle est, ou null. */ etape: string | null; /** Le jeu est tombé en la jouant : une deuxième chute, et on l'oublie. */ chute?: boolean; nuit: NuitGravee }

/** Une étape se reconnaît à son expédition et à sa place sur la carte : ni l'une ni l'autre ne se comptent en nuits. */
const etapeDe = ({ preparatifs }: NuitGravee, s: Sauvegarde): string | null => (preparatifs.etape ? `${s.expedition?.graine}/${s.expedition?.ici}` : null);

export function rangerNuit(s: Sauvegarde, nuit: NuitGravee): void {
  try {
    localStorage.setItem(CLE_NUIT, JSON.stringify({ version: __VERSION__, nuits: s.nuits, etape: etapeDe(nuit, s), nuit } satisfies NuitRangee));
  } catch {
    // sans place pour elle, la nuit reste jouable tant que le jeu est ouvert
  }
}

export function oublierNuit(): void {
  try {
    localStorage.removeItem(CLE_NUIT);
  } catch {
    // rien n'avait pu être rangé
  }
}

export function nuitRangee(s: Sauvegarde): NuitGravee | null {
  try {
    const n = JSON.parse(localStorage.getItem(CLE_NUIT) ?? 'null') as NuitRangee | null;
    if (n && n.version === __VERSION__ && n.nuits === s.nuits && n.etape === etapeDe(n.nuit, s) && (!n.etape || (s.expedition !== null && !s.expedition.prix))) return n.nuit;
  } catch {
    // illisible : on repart du bourg
  }
  oublierNuit();
  return null;
}

/** Le jeu vient de tomber. La nuit rangée resservira une fois ; si elle le fait tomber encore, elle était la cause. */
export function noterChute(): void {
  try {
    const n = JSON.parse(localStorage.getItem(CLE_NUIT) ?? 'null') as NuitRangee | null;
    if (n?.chute) oublierNuit();
    else if (n) localStorage.setItem(CLE_NUIT, JSON.stringify({ ...n, chute: true }));
  } catch {
    oublierNuit();
  }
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

// ───────── le code de sauvegarde : une partie qui tient dans un texte ─────────

const somme = (t: string): string => {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36).padStart(7, '0');
};
const enTexte = (o: Uint8Array): string => btoa(Array.from(o, (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enOctets = (t: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const passer = async (o: Uint8Array<ArrayBuffer>, par: GenericTransformStream): Promise<Uint8Array<ArrayBuffer>> =>
  new Uint8Array(await new Response(new Blob([o]).stream().pipeThrough(par)).arrayBuffer());

/** LAMPE.<z compressé ou j clair>.<contenu>.<somme de contrôle> */
export async function ecrireCode(s: Sauvegarde): Promise<string> {
  const { reglages: _, ...partie } = s; // les réglages restent au téléphone
  const clair = new TextEncoder().encode(JSON.stringify(partie));
  let genre = 'j';
  let corps = enTexte(clair);
  if (typeof CompressionStream === 'function') {
    try {
      corps = enTexte(await passer(clair, new CompressionStream('deflate')));
      genre = 'z';
    } catch {
      // trop ancien pour compresser : le code sera plus long, c'est tout
    }
  }
  return `LAMPE.${genre}.${corps}.${somme(corps)}`;
}

/** Lit un code collé, même entouré de texte ou coupé par des retours à la ligne. Null s'il est abîmé. */
export async function lireCode(texte: string): Promise<Sauvegarde | null> {
  const m = /LAMPE\.([zj])\.([\w-]+)\.([a-z0-9]{7})/.exec(texte.slice(0, 40_000).replace(/\s+/g, ''));
  if (!m || somme(m[2]!) !== m[3]) return null;
  try {
    const o = enOctets(m[2]!);
    const clair = m[1] === 'z' ? await passer(o, new DecompressionStream('deflate')) : o;
    if (clair.length > 200_000) return null;
    const t = new TextDecoder().decode(clair);
    if (typeof (JSON.parse(t) as Brut).nuits !== 'number') return null;
    return decoder(t);
  } catch {
    return null;
  }
}

/** Met `neuve` à la place de la partie en cours, qui reste de côté. Les réglages du téléphone ne changent pas. */
export function remplacer(s: Sauvegarde, neuve: Sauvegarde): void {
  try {
    localStorage.setItem(CLE_AVANT, JSON.stringify(s));
  } catch {
    // sans place pour la garder, on remplace quand même : la personne l'a demandé
  }
  Object.assign(s, neuve, { reglages: s.reglages });
  enregistrer(s);
}

/** La partie mise de côté par le dernier remplacement, ou null. */
export function partieDAvant(): Sauvegarde | null {
  try {
    const t = localStorage.getItem(CLE_AVANT);
    return t ? decoder(t) : null;
  } catch {
    return null;
  }
}
