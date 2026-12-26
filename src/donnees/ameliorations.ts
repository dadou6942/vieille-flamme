import { ARMES, EMPLACEMENTS, IDS_ARMES, NIVEAU_EVOLUE, NIVEAU_MAX_ARME, type IdArme } from './armes';
import { FELEES, type IdFelee } from './felees';
import { IDS_PASSIFS, PASSIFS, type IdPassif } from './passifs';
import { SAVOIRS, type IdSavoir } from './personnages';
import { OFFRES, type IdOffre } from './rencontres';

/** Tout ce qu'une carte peut proposer quand on monte de niveau. */
export type IdAmelioration = IdArme | IdPassif;
/** Tout ce qui peut s'afficher en carte : améliorations, cartes fêlées, savoir-faire, et ce que vend le marchand. */
export type IdCarte = IdAmelioration | IdFelee | IdSavoir | IdOffre;
export type Niveaux = Record<IdAmelioration, number>;

export const IDS_AMELIORATIONS: IdAmelioration[] = [...IDS_ARMES, ...IDS_PASSIFS];
export const estArme = (id: IdCarte): id is IdArme => id in ARMES;
export const estFelee = (id: IdCarte): id is IdFelee => id in FELEES;
export const estSavoir = (id: IdCarte): id is IdSavoir => id in SAVOIRS;
export const estOffre = (id: IdCarte): id is IdOffre => id in OFFRES;
export const estAmelioration = (id: IdCarte): id is IdAmelioration => id in ARMES || id in PASSIFS;

export const niveauxVides = (): Niveaux => Object.fromEntries(IDS_AMELIORATIONS.map((id) => [id, 0])) as Niveaux;

const portes = (ids: readonly IdAmelioration[], n: Niveaux): number => ids.reduce((s, id) => s + (n[id] > 0 ? 1 : 0), 0);
/** Armes qu'on peut porter : trois, quatre avec la Bandoulière. */
export const placesDArmes = (n: Niveaux): number => EMPLACEMENTS.armes + (n.bandouliere > 0 ? 1 : 0);
/** Places d'arme encore vides. */
export const armesVides = (n: Niveaux): number => Math.max(0, placesDArmes(n) - portes(IDS_ARMES, n));

export const peutEvoluer = (id: IdCarte, n: Niveaux): boolean =>
  estArme(id) && n[id] === NIVEAU_MAX_ARME && n[ARMES[id].evolution.avec] > 0;

/** Cette carte peut-elle être proposée ? */
export function estProposable(id: IdAmelioration, n: Niveaux): boolean {
  if (estArme(id)) {
    if (n[id] === 0) return armesVides(n) > 0 && n.poches === 0;
    return n[id] < NIVEAU_MAX_ARME || peutEvoluer(id, n);
  }
  // l'une ajoute une place, l'autre vit des places vides : jamais les deux
  if (n[id] === 0 && ((id === 'poches' && (n.bandouliere > 0 || armesVides(n) === 0)) || (id === 'bandouliere' && n.poches > 0))) return false;
  if (n[id] === 0) return portes(IDS_PASSIFS, n) < EMPLACEMENTS.passifs;
  return n[id] < PASSIFS[id].niveauMax;
}

const des = (id: IdAmelioration): number => (estArme(id) ? ARMES[id].des : PASSIFS[id].des) ?? 0;
/** Ce qu'on trouve en chemin après tant de nuits. La Nuit n'ouvre pas tous ses tiroirs le premier soir. */
export const connues = (nuits: number): IdAmelioration[] => IDS_AMELIORATIONS.filter((id) => des(id) <= nuits);
/** Après tant de nuits, tout peut se trouver. */
export const DERNIERE_DECOUVERTE = Math.max(...IDS_AMELIORATIONS.map(des));
/** Ce qui vient de s'ouvrir, juste après tant de nuits. */
export const nouvelles = (nuits: number): IdAmelioration[] => IDS_AMELIORATIONS.filter((id) => des(id) === nuits && nuits > 0);
/** La prochaine découverte après tant de nuits, et combien il en reste à vivre avant elle. */
export function aVenir(nuits: number): { id: IdAmelioration; dans: number } | null {
  const [id] = IDS_AMELIORATIONS.filter((k) => des(k) > nuits).sort((a, b) => des(a) - des(b));
  return id ? { id, dans: des(id) - nuits } : null;
}

/** Une nuit ne laisse pas tout trouver, pour que deux nuits ne se ressemblent pas : tant d'armes, et tant d'objets. */
export const ETALAGE = { armes: 8, objets: 9 } as const;

/**
 * Ce que cette nuit laissera trouver : l'arme de départ, ce qui vient de s'ouvrir, puis au hasard.
 * Chaque arme y a l'objet qui la fait évoluer : rien n'est proposé qui ne puisse aller au bout.
 */
export function etaler(depart: IdArme, nuits: number, tirer: <T>(source: readonly T[], n: number) => T[]): IdAmelioration[] {
  const dehors = connues(nuits);
  const neuves = nouvelles(nuits);
  const completer = <T extends IdAmelioration>(surs: readonly T[], tout: readonly T[], n: number): T[] => {
    const pris = [...new Set(surs)];
    return [...pris, ...tirer(tout.filter((id) => !pris.includes(id)), Math.max(0, n - pris.length))];
  };
  const armes = completer([depart, ...neuves.filter(estArme)], dehors.filter(estArme), ETALAGE.armes);
  const complices = armes.map((id) => ARMES[id].evolution.avec);
  const objets = completer([...complices, ...neuves.filter((id): id is IdPassif => !estArme(id))], dehors.filter((id): id is IdPassif => !estArme(id)), ETALAGE.objets);
  return [...armes, ...objets];
}

/** Ce qui sort plus souvent : ce qu'on porte, et l'objet qui fera évoluer une arme qu'on porte. */
export const PENCHANT = { premiere: 1.7, porte: 2.2, complice: 3 } as const;
export function penchant(id: IdAmelioration, n: Niveaux, nuits: number): number {
  if (n[id] > 0) return nuits > 0 ? PENCHANT.porte : PENCHANT.premiere;
  return nuits > 0 && IDS_ARMES.some((k) => n[k] > 0 && n[k] < NIVEAU_EVOLUE && ARMES[k].evolution.avec === id) ? PENCHANT.complice : 1;
}

export interface TexteCarte {
  nom: string;
  effet: string;
  genre: 'arme' | 'puissance' | 'lumiere' | 'vie' | 'evolution' | 'felee' | 'savoir' | 'offre';
  /** Niveau atteint si on la prend. */
  niveau: number;
  nouvelle: boolean;
  /** Ce qui la fera évoluer, ou ce qu'elle fera évoluer. */
  promesse?: string;
  /** Pour une arme : l'objet qui la fait évoluer, et si on l'a déjà. */
  complice?: { id: IdPassif; porte: boolean };
  murmure?: string;
  /** Ce qu'elle coûte : cartes fêlées et marchand. */
  prix?: string;
}

/** Ce que la carte dit, selon ce qu'on porte. `route` : en expédition, dans une nuit ou devant la carte. */
export function lireCarte(id: IdCarte, n: Niveaux, route: { escale?: true } | null = null): TexteCarte {
  if (estFelee(id)) {
    const f = FELEES[id];
    return { nom: f.nom, effet: f.gain, prix: f.prix, genre: 'felee', niveau: 1, nouvelle: false, murmure: f.texte };
  }
  if (estSavoir(id)) {
    const s = SAVOIRS[id];
    return { nom: s.nom, effet: s.effet, genre: 'savoir', niveau: 1, nouvelle: false, murmure: s.texte };
  }
  if (estOffre(id)) {
    const o = OFFRES[id];
    return { nom: o.nom, effet: (route?.escale && o.halte) || o.effet, prix: `${o.prix} de vie${o.toujours ? (route ? ', jusqu’au bout' : ', jusqu’à l’aube') : ''}`, genre: 'offre', niveau: 1, nouvelle: false };
  }
  const niveau = n[id] + 1;
  const nouvelle = n[id] === 0;
  if (estArme(id)) {
    const a = ARMES[id];
    if (niveau === NIVEAU_EVOLUE) return { nom: a.evolution.nom, effet: a.evolution.effet, genre: 'evolution', niveau, nouvelle, murmure: a.evolution.texte };
    const { avec } = a.evolution;
    const porte = n[avec] > 0;
    return {
      nom: a.nom, effet: nouvelle ? a.effet : a.progres[niveau - 2]!, genre: 'arme', niveau, nouvelle,
      murmure: nouvelle ? a.texte : undefined,
      promesse: porte && niveau === NIVEAU_MAX_ARME ? 'Prête à évoluer' : `Évolue avec : ${PASSIFS[avec].nom}`,
      complice: { id: avec, porte },
    };
  }
  const p = PASSIFS[id];
  const armes = IDS_ARMES.filter((k) => ARMES[k].evolution.avec === id && n[k] > 0 && n[k] < NIVEAU_EVOLUE);
  return {
    nom: p.nom, effet: nouvelle ? p.effet : (p.suite ?? p.effet), genre: p.famille, niveau, nouvelle,
    murmure: nouvelle ? p.texte : undefined,
    promesse: nouvelle && armes.length ? `Permet d’évoluer : ${armes.map((k) => ARMES[k].nom).join(', ')}` : undefined,
  };
}

/** Le nom de ce qu'on porte, évolué ou non. */
export const nomPorte = (id: IdAmelioration, niveau: number): string =>
  estArme(id) ? (niveau >= NIVEAU_EVOLUE ? ARMES[id].evolution.nom : ARMES[id].nom) : PASSIFS[id].nom;
