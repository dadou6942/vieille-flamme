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

export const peutEvoluer = (id: IdCarte, n: Niveaux): boolean =>
  estArme(id) && n[id] === NIVEAU_MAX_ARME && n[ARMES[id].evolution.avec] > 0;

/** Cette carte peut-elle être proposée ? */
export function estProposable(id: IdAmelioration, n: Niveaux): boolean {
  if (estArme(id)) {
    if (n[id] === 0) return portes(IDS_ARMES, n) < EMPLACEMENTS.armes;
    return n[id] < NIVEAU_MAX_ARME || peutEvoluer(id, n);
  }
  if (n[id] === 0) return portes(IDS_PASSIFS, n) < EMPLACEMENTS.passifs;
  return n[id] < PASSIFS[id].niveauMax;
}

export interface TexteCarte {
  nom: string;
  effet: string;
  genre: 'arme' | 'puissance' | 'lumiere' | 'vie' | 'evolution' | 'felee' | 'savoir' | 'offre';
  /** Niveau atteint si on la prend. */
  niveau: number;
  nouvelle: boolean;
  /** Si elle prépare une évolution avec ce qu'on porte déjà. */
  promesse?: string;
  murmure?: string;
  /** Ce qu'elle coûte : cartes fêlées et marchand. */
  prix?: string;
}

/** Ce que la carte dit, selon ce qu'on porte. */
export function lireCarte(id: IdCarte, n: Niveaux): TexteCarte {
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
    return { nom: o.nom, effet: o.effet, prix: `${o.prix} de vie${o.toujours ? ', jusqu’à l’aube' : ''}`, genre: 'offre', niveau: 1, nouvelle: false };
  }
  const niveau = n[id] + 1;
  const nouvelle = n[id] === 0;
  if (estArme(id)) {
    const a = ARMES[id];
    if (niveau === NIVEAU_EVOLUE) return { nom: a.evolution.nom, effet: a.evolution.effet, genre: 'evolution', niveau, nouvelle, murmure: a.evolution.texte };
    const complice = PASSIFS[a.evolution.avec];
    return {
      nom: a.nom, effet: nouvelle ? a.effet : a.progres[niveau - 2]!, genre: 'arme', niveau, nouvelle,
      murmure: nouvelle ? a.texte : undefined,
      promesse: niveau === NIVEAU_MAX_ARME ? (n[a.evolution.avec] > 0 ? 'Prête à évoluer' : `Évoluera avec : ${complice.nom}`) : undefined,
    };
  }
  const p = PASSIFS[id];
  const armes = IDS_ARMES.filter((k) => ARMES[k].evolution.avec === id && n[k] > 0 && n[k] < NIVEAU_EVOLUE);
  return {
    nom: p.nom, effet: p.effet, genre: p.famille, niveau, nouvelle,
    murmure: nouvelle ? p.texte : undefined,
    promesse: nouvelle && armes.length ? `Permet d’évoluer : ${armes.map((k) => ARMES[k].nom).join(', ')}` : undefined,
  };
}

/** Le nom de ce qu'on porte, évolué ou non. */
export const nomPorte = (id: IdAmelioration, niveau: number): string =>
  estArme(id) ? (niveau >= NIVEAU_EVOLUE ? ARMES[id].evolution.nom : ARMES[id].nom) : PASSIFS[id].nom;
