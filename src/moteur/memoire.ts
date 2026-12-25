/*
  Mettre une nuit de côté, et la reprendre au pas près.

  Un téléphone ferme un jeu sans prévenir dès qu'on regarde ailleurs. On grave donc tout ce qu'une partie a en tête,
  liens compris (une phalène garde sa cible, une onde se souvient de qui elle a touché), dans un texte qu'on peut ranger.
  Pour la reprendre, on refait la même nuit avec la même graine, puis on repose par-dessus tout ce qui a changé.
*/
import { QUARTIERS } from '../donnees/quartier';
import { Abords } from './abords';
import { Champ } from './champ';
import { Grille } from './grille';
import { Chef, GrandBourdon, Passeur, Tailleuse } from './meneurs';
import { Mere } from './mere';
import { Partie, type Preparatifs } from './partie';
import { Veilleur } from './veilleur';

/** Ceux qui naissent au milieu d'une nuit : le nom gravé ne dépend pas de ce que devient le code une fois construit. */
const MENEURS = { passeur: Passeur, chef: Chef, bourdon: GrandBourdon, tailleuse: Tailleuse, veilleur: Veilleur, mere: Mere } as const;
type Meneur = keyof typeof MENEURS;

type Objet = Record<string, unknown>;
type Lien = { $: number };
/** o : un objet · a : une liste · s : un ensemble · m : un meneur · f : une pièce de la partie, déjà là · q : une donnée du quartier */
type Trait = { o: Objet } | { a: unknown[] } | { s: unknown[] } | { m: Meneur; o: Objet } | { f: string; o: Objet } | { q: number };

export interface NuitGravee {
  graine: number;
  preparatifs: Preparatifs;
  traits: Trait[];
}

const estObjet = (v: unknown): v is Objet => typeof v === 'object' && v !== null;
const estNu = (v: Objet): boolean => Object.getPrototypeOf(v) === Object.prototype;

/** Tout ce que décrit un quartier, dans un ordre qui ne change pas : la partie y renvoie, elle ne le recopie pas. */
function donnees(p: Partie): Objet[] {
  const vus = new Set<Objet>();
  const voir = (v: unknown): void => {
    if (!estObjet(v) || vus.has(v)) return;
    vus.add(v);
    Object.values(v).forEach(voir);
  };
  voir(QUARTIERS[p.quartier.id]);
  return [...vus];
}

/** Les pièces que toute partie fabrique en commençant, par leur chemin. */
function pieces(p: Partie): Map<Objet, string> {
  const m = new Map<Objet, string>([[p as unknown as Objet, '']]);
  for (const [nom, v] of Object.entries(p)) if (estObjet(v) && !Array.isArray(v) && !(v instanceof Set) && !estNu(v) && !nomDuMeneur(v)) m.set(v, nom);
  return m;
}

const nomDuMeneur = (v: Objet): Meneur | undefined => (Object.keys(MENEURS) as Meneur[]).find((k) => Object.getPrototypeOf(v) === MENEURS[k].prototype);

/** Une carte des chemins, une grille ou les murs rangés se recalculent tout seuls : rien à en garder. */
const seRefait = (v: unknown): boolean => v instanceof Champ || v instanceof Grille || v instanceof Abords;

export function graver(p: Partie): NuitGravee {
  const fixes = new Map(donnees(p).map((v, i) => [v, i]));
  const chemins = pieces(p);
  const rangs = new Map<Objet, number>();
  const traits: Trait[] = [];
  const ecrire = (v: unknown): unknown => {
    if (typeof v === 'number' && !Number.isFinite(v)) return { $n: String(v) };
    if (typeof v === 'function' || typeof v === 'symbol') throw new Error('Une partie ne garde ni fonction ni symbole');
    if (!estObjet(v)) return v;
    const connu = rangs.get(v);
    if (connu !== undefined) return { $: connu } satisfies Lien;
    const i = traits.push({ o: {} }) - 1;
    rangs.set(v, i);
    const champs = (): Objet => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && !seRefait(x)).map(([k, x]) => [k, ecrire(x)]));
    const q = fixes.get(v);
    const meneur = nomDuMeneur(v);
    if (q !== undefined) traits[i] = { q };
    else if (Array.isArray(v)) traits[i] = { a: v.map(ecrire) };
    else if (v instanceof Set) traits[i] = { s: [...v].map(ecrire) };
    else if (meneur) traits[i] = { m: meneur, o: champs() };
    else if (chemins.has(v)) traits[i] = { f: chemins.get(v)!, o: champs() };
    else if (estNu(v)) traits[i] = { o: champs() };
    else throw new Error('Une chose que la mémoire ne connaît pas');
    return { $: i } satisfies Lien;
  };
  ecrire(p);
  return { graine: p.graine, preparatifs: p.preparatifs, traits };
}

export function reprendre({ graine, preparatifs, traits }: NuitGravee): Partie {
  const p = new Partie(graine, preparatifs);
  const fixes = donnees(p);
  const parNom = new Map([...pieces(p)].map(([v, nom]) => [nom, v]));
  // d'abord toutes les choses, vides ; ensuite ce qu'elles contiennent, pour que les liens tombent juste
  const choses = traits.map((t): Objet | unknown[] | Set<unknown> => {
    if ('q' in t) return fixes[t.q]!;
    if ('a' in t) return [];
    if ('s' in t) return new Set();
    if ('m' in t) return Object.create(MENEURS[t.m].prototype as object) as Objet;
    if ('f' in t) return parNom.get(t.f)!;
    return {};
  });
  if (choses.some((c) => c === undefined)) throw new Error('Cette nuit a perdu un morceau');
  const lire = (v: unknown): unknown => (!estObjet(v) ? v : '$n' in v ? Number(v.$n) : choses[(v as Lien).$]);
  traits.forEach((t, i) => {
    const c = choses[i]!;
    if ('a' in t) (c as unknown[]).push(...t.a.map(lire));
    else if ('s' in t) for (const v of t.s) (c as Set<unknown>).add(lire(v));
    else if ('o' in t) {
      // ce qui n'est plus là ne doit pas revenir de la partie neuve
      for (const k of Object.keys(c)) if (!(k in t.o) && !seRefait((c as Objet)[k])) (c as Objet)[k] = undefined;
      for (const [k, v] of Object.entries(t.o)) (c as Objet)[k] = lire(v);
    }
  });
  p.rencontres.retracer();
  return p;
}
