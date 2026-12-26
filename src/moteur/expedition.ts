import { IDS_ARMES, NIVEAU_EVOLUE, type IdArme } from '../donnees/armes';
import { IDS_BUTS, type IdBut } from '../donnees/buts';
import { CARNET } from '../donnees/carnet';
import type { TypeEnnemi } from '../donnees/ennemis';
import {
  estHalte, ETAL, EXPEDITION, IDS_EXPLOITS, IDS_HALTES, IDS_PRIX, PACTES, PRIX, PRIX_RUDES, PRIX_SIMPLES, RANG_FINAL, RANGS, REPOS, TRACE,
  type Bagage, type GenreEtape, type IdExploit, type IdPrix, type Noeud,
} from '../donnees/expedition';
import { IDS_ACCORDS, type IdAccord } from '../donnees/accords';
import { IDS_AMELIORATIONS, niveauxVides } from '../donnees/ameliorations';
import { NOMBRE_ETOILES } from '../donnees/etoiles';
import { IDS_FELEES } from '../donnees/felees';
import { LETTRES } from '../donnees/lettres';
import { GRADE_MAX, IDS_OBJETS, type Grade, type Piece } from '../donnees/objets';
import { PASSIFS } from '../donnees/passifs';
import { IDS_PERSOS, IDS_SAVOIRS, TIRAGE_SAVOIRS, type IdPerso } from '../donnees/personnages';
import { IDS_PRESAGES } from '../donnees/presages';
import { IDS_QUARTIERS, type IdQuartier } from '../donnees/quartier';
import { IDS_OFFRES, type IdOffre } from '../donnees/rencontres';
import { ETINCELLES } from '../donnees/talents';
import type { Sauvegarde } from '../sauvegarde';
import { Alea } from './alea';
import { ajouter, butsOuverts, compterNuit, decouvertes, objetsTrouvables, portes, quartiersOuverts, releverEtoiles, remplirCarnet, trouvailles } from './cite';
import { Partie, type Preparatifs } from './partie';

/*
  L'expédition, sans affichage : la carte et ses chemins, ce qui suit d'une étape à l'autre, ce que chacune laisse, et la fin.
  Tout tient dans un objet que la sauvegarde garde tel quel. La carte y est écrite en entier : une mise à jour du jeu
  ne change pas le chemin de quelqu'un qui est déjà en route.
*/

export interface Expedition {
  graine: number;
  perso: IdPerso;
  arme: IdArme;
  profondeur: number;
  /** Ce qui était découvert le jour du départ : on ne trouvera rien d'autre en route. */
  decouvertes: number;
  carte: Noeud[];
  /** Les étapes faites, dans l'ordre. */
  chemin: number[];
  /** L'étape où l'on est entré, et dont on n'est pas encore sorti. */
  ici: number | null;
  /** La nuit de cette étape est gagnée : il reste à prendre ce qu'elle laisse. */
  prix: boolean;
  bagage: Bagage | null;
  bilan: BilanExpedition;
}

export interface BilanExpedition {
  temps: number;
  ombres: number;
  /** Lampes rallumées, et combien la ville en avait au départ. */
  lampes: number;
  avant: number;
  nuits: number;
  rudes: number;
  repos: number;
  quartiers: IdQuartier[];
  etincelles: number;
  objets: Piece[];
  pages: TypeEnnemi[];
  etoiles: number[];
}

/** Ce que la ville garde de toutes les expéditions. */
export interface Expeditions {
  parties: number;
  reussies: number;
  /** La plus haute difficulté menée au bout par chacun. */
  medailles: Record<IdPerso, number>;
  exploits: IdExploit[];
  /** Les objets trouvés au bout de la dernière, tant qu'on n'a pas choisi. */
  butin: Piece[];
}
export const aucuneExpedition = (): Expeditions => ({
  parties: 0, reussies: 0, medailles: Object.fromEntries(IDS_PERSOS.map((id) => [id, 0])) as Expeditions['medailles'], exploits: [], butin: [],
});

// ───────────────────────── la carte ─────────────────────────

/** Relie deux rangs par un escalier : les traits ne se croisent jamais, et personne ne reste seul. */
function relier(alea: Alea, n: number, m: number): [number, number][] {
  const traits: [number, number][] = [[0, 0]];
  let i = 0;
  let j = 0;
  while (i < n - 1 || j < m - 1) {
    const t = alea.suivant();
    if (i === n - 1) j++;
    else if (j === m - 1) i++;
    else if (t < TRACE.droit) {
      i++;
      j++;
    } else if (t < (1 + TRACE.droit) / 2) i++;
    else j++;
    traits.push([i, j]);
  }
  return traits;
}

/** Celui qui convient le mieux, au hasard parmi ses égaux. `gene` : ce qui lui est reproché. */
function meilleur<T>(alea: Alea, choses: readonly T[], gene: (c: T) => number): T {
  return choses.map((c) => ({ c, g: gene(c) + alea.suivant() * 0.9 })).sort((a, b) => a.g - b.g)[0]!.c;
}

/** Un tracé possible. Il peut enfermer quelqu'un dans une nuit rude : voir `tracerCarte`. */
function esquisser(alea: Alea, quartiers: readonly IdQuartier[], buts: readonly IdBut[]): Noeud[] {
  const carte: Noeud[] = [];
  const rangs: Noeud[][] = [];
  const poser = (rang: number, genres: readonly GenreEtape[]): Noeud[] => {
    const milieu = (genres.length - 1) / 2;
    const [bx, by] = rang === RANG_FINAL ? [0, 0] : TRACE.bouge;
    return genres.map((genre, i) => {
      const k: Noeud = { id: carte.length, rang, x: (i - milieu) * TRACE.ecart + alea.entre(-bx, bx), y: alea.entre(-by, by), genre, vers: [] };
      carte.push(k);
      return k;
    });
  };

  // ce qu'on trouve à chaque rang
  RANGS.forEach((quoi, rang) => {
    let genres: GenreEtape[];
    if (quoi === 'nuits') genres = ['nuit', 'nuit', 'nuit'];
    else if (quoi === 'rudes') genres = alea.tirer(['rude', 'nuit', 'nuit'] as const, 3);
    else if (quoi === 'gardiens') genres = ['gardien', 'gardien'];
    else if (quoi === 'haltes') {
      // le repos au milieu : tous les chemins y mènent, et personne n'est obligé de s'y arrêter
      const [a, b] = alea.tirer(['marchand', 'coffre', 'pacte'] as const, 2);
      genres = [a!, 'repos', b!];
    } else {
      const n = alea.suivant() < TRACE.deux ? 2 : 3;
      const haltes = n === 3 && alea.suivant() < TRACE.haltes ? 2 : 1;
      const possibles = rang > 1 && alea.suivant() < TRACE.repos ? IDS_HALTES : IDS_HALTES.filter((h) => h !== 'repos');
      genres = alea.tirer([...alea.tirer(possibles, haltes), ...Array<GenreEtape>(n - haltes).fill('nuit')], n);
    }
    rangs.push(poser(rang, genres));
  });

  // les chemins
  for (let r = 0; r < RANG_FINAL; r++) {
    const [ici, la] = [rangs[r]!, rangs[r + 1]!];
    const traits: [number, number][] = RANGS[r + 1] === 'haltes'
      ? ici.flatMap((_, i): [number, number][] => [...(i === 0 ? [[i, 0]] : []) as [number, number][], [i, 1], ...(i === ici.length - 1 ? [[i, 2]] : []) as [number, number][]])
      : RANGS[r + 1] === 'gardiens' ? [[0, 0], [1, 0], [1, 1], [2, 1]] : relier(alea, ici.length, la.length);
    for (const [i, j] of traits) ici[i]!.vers.push(la[j]!.id);
  }

  // où, quoi, et ce que ça laisse
  const presages = alea.tirer(IDS_PRESAGES, IDS_PRESAGES.length);
  for (const rang of rangs) {
    const faits: Noeud[] = [];
    for (const k of rang) {
      if (estHalte(k.genre)) continue;
      const avant = carte.filter((a) => a.vers.includes(k.id) && !estHalte(a.genre));
      k.quartier = meilleur(alea, quartiers, (q) => (faits.some((f) => f.quartier === q) ? 2 : 0) + (avant.some((a) => a.quartier === q) ? 3 : 0));
      if (k.genre !== 'gardien') {
        const simples = k.rang === 0 ? PRIX_SIMPLES.filter((p) => p !== 'soin') : PRIX_SIMPLES;
        k.but = meilleur(alea, buts, (b) => (faits.some((f) => f.but === b) ? 1 : 0) + (b !== 'ronde' && avant.some((a) => a.but === b) ? 2 : 0));
        k.prix = meilleur(alea, k.genre === 'rude' ? PRIX_RUDES : simples, (p) => (faits.some((f) => f.prix === p) ? 3 : 0) + (avant.some((a) => a.prix === p) ? 1 : 0));
        if (k.genre === 'rude') k.presage = presages.pop();
      }
      faits.push(k);
    }
  }
  return carte;
}

/** Personne ne doit être poussé dans une nuit rude, et chaque rang a de vrais choix. */
export function carteJuste(carte: readonly Noeud[]): boolean {
  const force = carte.some((k) => k.vers.length > 0 && k.vers.every((v) => carte[v]!.genre === 'rude'));
  const choix = (r: number): number => carte.filter((k) => k.rang === r && k.vers.length > 1).length;
  return !force && [0, 1, 2, 3].every((r) => choix(r) > 0) && [0, 1, 2, 3].reduce((n, r) => n + choix(r), 0) >= 6;
}

export function tracerCarte(alea: Alea, quartiers: readonly IdQuartier[], buts: readonly IdBut[]): Noeud[] {
  let carte = esquisser(alea, quartiers, buts);
  for (let i = 0; i < 200 && !carteJuste(carte); i++) carte = esquisser(alea, quartiers, buts);
  return carte;
}

// ───────────────────────── en route ─────────────────────────

export const expeditionOuverte = (s: Sauvegarde): boolean => s.expedition !== null || s.expeditions.parties > 0 || quartiersOuverts(s).length >= EXPEDITION.ouverture;

/** Les lettres du facteur arrivent dans l'ordre, une par expédition réussie. */
export const lettresLues = (s: Sauvegarde): number => Math.min(s.expeditions.reussies, LETTRES.length);

/** On part : la carte se dessine, et tout le reste du chemin se décidera en marchant. */
export function partir(s: Sauvegarde, graine: number): Expedition {
  s.expeditions.parties++;
  s.expedition = {
    graine, perso: s.perso, arme: s.arme, profondeur: s.profondeur, decouvertes: decouvertes(s),
    carte: tracerCarte(new Alea(graine), quartiersOuverts(s), butsOuverts(s)),
    chemin: [], ici: null, prix: false, bagage: null,
    bilan: { temps: 0, ombres: 0, lampes: 0, avant: s.lampes, nuits: 0, rudes: 0, repos: 0, quartiers: [], etincelles: 0, objets: [], pages: [], etoiles: [] },
  };
  return s.expedition;
}

/** L'étape où l'on est, ou null si l'on regarde la carte. */
export const etapeIci = (x: Expedition): Noeud | null => (x.ici === null ? null : x.carte[x.ici]!);
/** Les étapes où l'on peut aller maintenant. */
export function accessibles(x: Expedition): Noeud[] {
  if (x.ici !== null) return [];
  const derniere = x.chemin.at(-1);
  return derniere === undefined ? x.carte.filter((k) => k.rang === 0) : x.carte[derniere]!.vers.map((id) => x.carte[id]!);
}
/** Le chemin est allé jusqu'au bout. */
export const arrivee = (x: Expedition): boolean => x.chemin.some((id) => x.carte[id]!.genre === 'gardien');

export function entrer(x: Expedition, id: number): boolean {
  if (!accessibles(x).some((k) => k.id === id)) return false;
  x.ici = id;
  x.prix = false;
  return true;
}

/** Une graine par étape et par moment : revenir en arrière ne change ni la nuit, ni les cartes. Devant la carte, chaque niveau a la sienne. */
function graineDe(x: Expedition, quoi: number): number {
  const ou = x.ici ?? 100 * (1 + x.chemin.length) + (x.bagage?.niveau ?? 0);
  return (Math.imul(x.graine ^ (ou + 1), 0x9e3779b1) ^ Math.imul(quoi + 1, 0x85ebca6b)) >>> 0;
}

/** Ce qu'il a sur lui : on relit l'armoire et l'atelier à chaque nuit, un achat fait en route compte. */
const equipement = (x: Expedition, s: Sauvegarde): Preparatifs => ({
  arme: x.arme, perso: x.perso, talents: s.talents, profondeur: x.profondeur, vitrail: s.vitrail, pieces: portes(s), nuits: Math.max(1, s.nuits), decouvertes: x.decouvertes,
});

/** La nuit de l'étape où l'on vient d'entrer. */
export function nuitDe(x: Expedition, s: Sauvegarde): Partie {
  const k = etapeIci(x)!;
  const gardien = k.genre === 'gardien';
  return new Partie(graineDe(x, 0), {
    ...equipement(x, s), quartier: k.quartier!, but: k.but ?? 'ronde', presage: k.presage ?? null,
    etape: {
      lampes: gardien ? EXPEDITION.finale : EXPEDITION.lampes[k.but!], gardien,
      heure: EXPEDITION.heures[k.rang]! + (k.genre === 'rude' ? EXPEDITION.rude : 0), acquises: EXPEDITION.acquises[k.rang]!, durete: EXPEDITION.durete[k.rang]! * (EXPEDITION.pente.depart + EXPEDITION.pente.parProfondeur * (x.profondeur - 1)),
      sort: x.graine, bagage: x.bagage,
    },
  });
}

/** Une halte, ou le moment de prendre ce qu'une nuit laisse : la même main, mais personne en face. */
export function escaleDe(x: Expedition, s: Sauvegarde, moment = x.prix ? 2 : 1): Partie {
  const p = new Partie(graineDe(x, moment), { ...equipement(x, s), etape: { lampes: 1, gardien: false, heure: 0, acquises: 0, durete: 0, sort: x.graine, bagage: x.bagage, escale: true } });
  p.fioles = [];
  p.poserFioles(x.bagage?.fioles ?? 0);
  return p;
}

/** Ce que le marchand de cette halte a étalé. */
export const offresDe = (x: Expedition): IdOffre[] => new Alea(graineDe(x, 3)).tirer(IDS_OFFRES, ETAL);

/** Une halte est finie, ou le prix d'une nuit est pris : on range tout, et l'on regarde la carte. */
export function repartir(x: Expedition, p: Partie): void {
  const k = etapeIci(x);
  if (!k) return;
  x.bagage = p.bagage;
  if (k.genre === 'repos') x.bilan.repos++;
  x.chemin.push(k.id);
  x.ici = null;
  x.prix = false;
}

/** Au repos : une part de sa vie. */
export const vieDuRepos = (p: Partie): number => Math.round(p.stats.vieMax * REPOS.dormir.part);

/** Une amélioration ; ou de la vie, s'il n'y a plus rien à prendre. */
function ouvrirCoffre(p: Partie, flammes: number): boolean {
  if (p.offrir('coffret', flammes)) return true;
  p.soigner(EXPEDITION.plein.coffre * flammes);
  return false;
}

/** Un niveau de plus s'est choisi devant la carte : ses dernières gouttes n'attendent pas la nuit suivante. */
export function rangerSac(x: Expedition, p: Partie): void {
  x.bagage = p.bagage;
}

/** Prend ce que la halte propose. `dormir` : au repos, sa vie plutôt qu'une amélioration. Vrai s'il y a des cartes à regarder. */
export function profiterDeLaHalte(x: Expedition, p: Partie, dormir = false): boolean {
  switch (etapeIci(x)?.genre) {
    case 'repos':
      if (!dormir) return ouvrirCoffre(p, 1);
      p.soigner(vieDuRepos(p));
      return false;
    case 'coffre':
      return ouvrirCoffre(p, 1);
    case 'pacte':
      return p.offrir('pacte', PACTES);
    case 'marchand':
      p.ouvrirEtal(offresDe(x));
      return true;
    default:
      return false;
  }
}

// ───────────────────────── ce qu'une nuit laisse ─────────────────────────

/** Combien, pour cette étape-là. */
export function quantite(prix: IdPrix, k: Noeud, x: Expedition, vieMax: number): number {
  const i = k.genre === 'rude' ? 1 : 0;
  switch (prix) {
    case 'coffre': return PRIX.coffre.flammes[i];
    case 'soin': return Math.round(vieMax * PRIX.soin.part[i]);
    case 'vie': return PRIX.vie.valeur[i];
    case 'relances': return PRIX.relances.nombre[i];
    case 'lucioles': return Math.round(PRIX.lucioles.nombre[i] * (1 + ETINCELLES.parProfondeur * (x.profondeur - 1)));
    case 'objet': return PRIX.objet.grade[i];
    case 'souffle': return 1;
  }
}

/** Donne ce que la nuit promettait. `p` : l'escale où on le reçoit ; un coffre y ouvre un choix. */
export function recevoirPrix(x: Expedition, s: Sauvegarde, p: Partie): void {
  const k = etapeIci(x);
  if (!k?.prix) return;
  const n = quantite(k.prix, k, x, p.stats.vieMax);
  switch (k.prix) {
    case 'coffre':
      ouvrirCoffre(p, n);
      break;
    case 'soin':
      p.soigner(n);
      break;
    case 'vie':
      p.fortifier(n);
      break;
    case 'relances':
      p.relances += n;
      break;
    case 'souffle':
      p.souffles += n;
      break;
    case 'lucioles':
      s.etincelles += n;
      x.bilan.etincelles += n;
      break;
    case 'objet': {
      const objet = objetPromis(x, s)!;
      ajouter(s, objet);
      x.bilan.objets.push(objet);
    }
  }
}

/** L'objet que laisse cette nuit-là, si c'est ce qu'elle promettait : toujours le même, tant qu'on ne l'a pas pris. */
export function objetPromis(x: Expedition, s: Sauvegarde): Piece | null {
  const k = etapeIci(x);
  return k?.prix === 'objet' ? tirerObjet(new Alea(graineDe(x, 4)), s, x.profondeur, quantite('objet', k, x, 0) as Grade) : null;
}

/** Un objet pour l'armoire, d'un grade au moins égal à `grade` ; meilleur, parfois, dans les difficultés hautes. */
export function tirerObjet(alea: Alea, s: Sauvegarde, profondeur: number, grade: Grade, sauf: readonly Piece[] = []): Piece {
  const possibles = objetsTrouvables(s).filter((id) => !sauf.some((o) => o.id === id));
  const mieux = alea.suivant() < 0.12 + 0.05 * (profondeur - 1) ? 1 : 0;
  return { id: alea.tirer(possibles, 1)[0]!, grade: Math.min(GRADE_MAX, grade + mieux) as Grade };
}

/** Une nuit de l'expédition vient de finir, gagnée ou perdue : la ville compte ses lampes, et rien de ce qu'on a trouvé ne se perd. */
export function rapporter(x: Expedition, s: Sauvegarde, p: Partie): void {
  const k = etapeIci(x);
  if (!k) return;
  const b = x.bilan;
  const { nuit, etincelles } = p;
  compterNuit(s, nuit);
  const objets = trouvailles(new Alea(graineDe(x, 5)), nuit, s, p.presage.objets);
  for (const o of objets) ajouter(s, o);
  s.lampes += p.nbAllumes;
  s.etincelles += etincelles;
  b.pages.push(...remplirCarnet(s, p.bilan.tues));
  b.etoiles.push(...releverEtoiles(s, nuit));
  b.temps += p.temps;
  b.ombres += p.bilan.ombres;
  b.lampes += p.nbAllumes;
  b.etincelles += etincelles;
  b.objets.push(...objets);
  if (k.quartier && !b.quartiers.includes(k.quartier)) b.quartiers.push(k.quartier);
  x.bagage = p.bagage;
  if (p.phase !== 'victoire') return;
  b.nuits++;
  if (k.genre === 'rude') b.rudes++;
  x.prix = true;
}

// ───────────────────────── le bout du chemin ─────────────────────────

/** Trois objets, au bout : on en garde un. Rares au moins. */
export function butinDe(x: Expedition, s: Sauvegarde): Piece[] {
  const alea = new Alea(x.graine ^ 0x1b873593);
  const butin: Piece[] = [];
  while (butin.length < EXPEDITION.butin) butin.push(tirerObjet(alea, s, x.profondeur, 1, butin));
  return butin;
}

export interface Retour {
  reussie: boolean;
  /** Une difficulté de plus vient de s'ouvrir. */
  profondeur: boolean;
  /** C'est la plus haute qu'il ait franchie avec ce personnage. */
  medaille: boolean;
  /** La lettre trouvée au bout, par son rang, ou null. */
  lettre: number | null;
}

/** On rentre, du bout du chemin ou du milieu. L'expédition se referme, et la ville retient ce qu'elle a eu de remarquable. */
export function rentrer(s: Sauvegarde): Retour {
  const x = s.expedition!;
  const reussie = arrivee(x);
  const E = s.expeditions;
  const retour: Retour = { reussie, profondeur: false, medaille: false, lettre: null };
  if (reussie) {
    if (E.reussies < LETTRES.length) retour.lettre = E.reussies;
    E.reussies++;
    retour.medaille = x.profondeur > E.medailles[x.perso];
    E.medailles[x.perso] = Math.max(E.medailles[x.perso], x.profondeur);
    E.butin = butinDe(x, s);
    const n = x.bagage?.niveaux;
    const faits: Record<IdExploit, boolean> = {
      sansRepos: x.bilan.repos === 0, cinqQuartiers: x.bilan.quartiers.length >= IDS_QUARTIERS.length, deuxRudes: x.bilan.rudes >= 2,
      troisFlammes: n !== undefined && IDS_ARMES.filter((id) => n[id] >= NIVEAU_EVOLUE).length >= 3,
    };
    for (const id of IDS_EXPLOITS) if (faits[id] && !E.exploits.includes(id)) E.exploits.push(id);
    if (x.profondeur === s.profondeurMax) {
      s.profondeurMax++;
      retour.profondeur = true;
    }
  }
  s.expedition = null;
  x.bilan.etoiles.push(...releverEtoiles(s, null));
  return retour;
}

/** Il garde l'un des trois. */
export function garderDuButin(s: Sauvegarde, i: number): Piece | null {
  const piece = s.expeditions.butin[i];
  if (!piece) return null;
  ajouter(s, piece);
  s.expeditions.butin = [];
  return piece;
}

// ───────────────────────── relire ce qui était rangé ─────────────────────────

/*
  Une expédition abîmée ne se répare pas à moitié : au moindre doute, on l'oublie. Tout ce qu'elle avait rapporté est déjà compté.
*/
type Brut = Record<string, unknown>;
const estObjet = (v: unknown): v is Brut => typeof v === 'object' && v !== null && !Array.isArray(v);
const estNombre = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** Un entier de 0 à `fin`, sans l'atteindre. */
const estRang = (v: unknown, fin = 1e9): v is number => estNombre(v) && Number.isInteger(v) && v >= 0 && v < fin;
const parmi = <T extends string>(v: unknown, ids: readonly T[]): v is T => ids.includes(v as T);
const tous = <T extends string>(v: unknown, ids: readonly T[]): v is T[] => Array.isArray(v) && v.every((k) => parmi(k, ids));

export const lirePiece = (v: unknown): Piece | null => (estObjet(v) && parmi(v.id, IDS_OBJETS) && estRang(v.grade, GRADE_MAX + 1) ? { id: v.id, grade: v.grade as Grade } : null);
function lirePieces(v: unknown): Piece[] | null {
  if (!Array.isArray(v)) return null;
  const lues = v.map(lirePiece);
  return lues.some((p) => p === null) ? null : (lues as Piece[]);
}

function lireNoeud(v: unknown, id: number, fin: number): Noeud | null {
  if (!estObjet(v) || v.id !== id || !estRang(v.rang, RANGS.length) || !estNombre(v.x) || !estNombre(v.y) || Math.abs(v.x) > 1.5 || Math.abs(v.y) > 0.5) return null;
  if (!parmi(v.genre, ['nuit', 'rude', 'gardien', ...IDS_HALTES] as const) || (v.genre === 'gardien') !== (v.rang === RANG_FINAL)) return null;
  if (!Array.isArray(v.vers) || !v.vers.every((k) => estRang(k, fin) && k > id) || (v.vers.length === 0) !== (v.genre === 'gardien')) return null;
  const k: Noeud = { id, rang: v.rang, x: v.x, y: v.y, genre: v.genre, vers: [...v.vers] as number[] };
  if (estHalte(k.genre)) return k;
  if (!parmi(v.quartier, IDS_QUARTIERS)) return null;
  k.quartier = v.quartier;
  if (k.genre === 'gardien') return k;
  if (!parmi(v.but, IDS_BUTS) || !parmi(v.prix, IDS_PRIX)) return null;
  k.but = v.but;
  k.prix = v.prix;
  if (k.genre !== 'rude') return k;
  if (!parmi(v.presage, IDS_PRESAGES)) return null;
  k.presage = v.presage;
  return k;
}

function lireBagage(v: unknown): Bagage | null {
  if (!estObjet(v) || !estObjet(v.niveaux)) return null;
  const niveaux = niveauxVides();
  for (const id of IDS_AMELIORATIONS) {
    const n = v.niveaux[id] ?? 0;
    if (!estRang(n)) return null;
    niveaux[id] = Math.min(n, id in PASSIFS ? PASSIFS[id as keyof typeof PASSIFS].niveauMax : NIVEAU_EVOLUE);
  }
  if (!tous(v.felees, IDS_FELEES) || !tous(v.accords, IDS_ACCORDS) || !tous(v.savoirs, IDS_SAVOIRS)) return null;
  const { proposes, niveau, cire, vie, relances, souffles, cedee, fioles } = v;
  if (!estRang(proposes, TIRAGE_SAVOIRS.length + 1) || !estRang(niveau) || niveau < 1 || !estNombre(cire) || cire < 0 || !estNombre(vie) || vie <= 0) return null;
  if (!estRang(relances) || !estRang(souffles) || !estNombre(cedee) || !estRang(fioles, 50)) return null;
  return {
    niveaux, felees: [...v.felees], accords: [...v.accords] as IdAccord[], savoirs: [...v.savoirs], proposes, niveau, cire, vie, relances, souffles, cedee,
    veille: v.veille === true, plan: v.plan === true, fioles,
  };
}

function lireBilan(v: unknown): BilanExpedition | null {
  if (!estObjet(v)) return null;
  const { temps, ombres, lampes, avant, nuits, rudes, repos, etincelles, quartiers, pages, etoiles } = v;
  const objets = lirePieces(v.objets);
  if (![temps, ombres, lampes, avant, nuits, rudes, repos, etincelles].every((n) => estNombre(n) && n >= 0) || !objets) return null;
  if (!tous(quartiers, IDS_QUARTIERS) || !tous(pages, CARNET.map((p) => p.type)) || !Array.isArray(etoiles) || !etoiles.every((i) => estRang(i, NOMBRE_ETOILES))) return null;
  return { ...(v as unknown as BilanExpedition), objets, quartiers: [...quartiers], pages: [...pages], etoiles: [...etoiles] as number[] };
}

/** Relit une expédition en cours. Null si quoi que ce soit ne tient pas debout. */
export function relire(v: unknown): Expedition | null {
  if (!estObjet(v) || !Array.isArray(v.carte) || v.carte.length > 60) return null;
  const fin = v.carte.length;
  const carte = v.carte.map((k, i) => lireNoeud(k, i, fin));
  if (carte.some((k) => k === null) || !carte.length) return null;
  const { graine, perso, arme, profondeur, chemin, ici } = v;
  const bagage = v.bagage === null ? null : lireBagage(v.bagage);
  const bilan = lireBilan(v.bilan);
  if (!estNombre(graine) || !parmi(perso, IDS_PERSOS) || !parmi(arme, IDS_ARMES) || !estRang(profondeur) || profondeur < 1 || !estRang(v.decouvertes)) return null;
  if ((v.bagage !== null && !bagage) || !bilan || !Array.isArray(chemin) || !chemin.every((k) => estRang(k, fin)) || !(ici === null || estRang(ici, fin))) return null;
  const x: Expedition = {
    graine, perso, arme, profondeur, decouvertes: v.decouvertes, carte: carte as Noeud[], chemin: [], ici: null, prix: false, bagage, bilan,
  };
  // le chemin se refait pas à pas : chaque étape doit mener à la suivante
  for (const id of [...(chemin as number[]), ...(ici === null ? [] : [ici])]) {
    if (!entrer(x, id)) return null;
    if (id === ici && x.chemin.length === chemin.length) break;
    x.chemin.push(id);
    x.ici = null;
  }
  x.prix = v.prix === true && x.ici !== null;
  if (arrivee(x) || ((x.chemin.length > 0 || x.prix) && !bagage)) return null;
  return x;
}

/** Relit ce que la ville a gardé des expéditions passées. */
export function relireExpeditions(v: unknown): Expeditions {
  const E = aucuneExpedition();
  if (!estObjet(v)) return E;
  const compte = (n: unknown): number => (estRang(n) ? n : 0);
  E.parties = compte(v.parties);
  E.reussies = compte(v.reussies);
  if (estObjet(v.medailles)) for (const id of IDS_PERSOS) E.medailles[id] = compte(v.medailles[id]);
  E.exploits = IDS_EXPLOITS.filter((id) => Array.isArray(v.exploits) && v.exploits.includes(id));
  E.butin = (lirePieces(v.butin) ?? []).slice(0, EXPEDITION.butin);
  return E;
}
