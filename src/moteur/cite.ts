import { ARMES, IDS_ARMES, type IdArme } from '../donnees/armes';
import { BUTS, IDS_BUTS, type IdBut } from '../donnees/buts';
import { CARNET } from '../donnees/carnet';
import { HABITANTS, IDS_HABITANTS, IDS_MONUMENTS, MONUMENTS, type BilanNuit, type Don, type FicheDemande, type IdHabitant, type IdMonument } from '../donnees/cite';
import type { TypeEnnemi } from '../donnees/ennemis';
import { CONSTELLATIONS, NOMBRE_ETOILES, PRIX_ETOILE, etoile } from '../donnees/etoiles';
import { GAGES, GRADE_MAX, IDS_EMPLACEMENTS, IDS_OBJETS, OBJETS, OBJETS_CONFIES, PAR_FONTE, PRIX_COMPLEMENT, TROUVAILLES, type Grade, type IdObjet, type Piece } from '../donnees/objets';
import { IDS_PERSOS, type IdPerso } from '../donnees/personnages';
import { IDS_PRESAGES, PRESAGES, type IdPresage } from '../donnees/presages';
import { IDS_QUARTIERS, QUARTIERS, type IdLieu, type IdQuartier } from '../donnees/quartier';
import { IDS_TALENTS } from '../donnees/talents';
import { appuis, prixVerre, VERRES, VITRAIL_OUVERT } from '../donnees/vitrail';
import type { Sauvegarde } from '../sauvegarde';
import type { Alea } from './alea';

/* La cité, entre les nuits. Des règles qui lisent et modifient la sauvegarde, sans affichage. */

// ───────────────────────── habitants ─────────────────────────

export const estRevenu = (s: Sauvegarde, id: IdHabitant): boolean => s.lampes >= HABITANTS[id].retour;
export const demandeDe = (s: Sauvegarde, id: IdHabitant): FicheDemande | undefined => HABITANTS[id].demandes[s.habitants[id].etape];
/** Ce qui est déjà fait de sa demande. */
export const avanceeDe = (s: Sauvegarde, id: IdHabitant): number => {
  const d = demandeDe(s, id);
  return d?.etat ? Math.min(d.but, d.etat(s)) : s.habitants[id].progres;
};
export const demandePrete = (s: Sauvegarde, id: IdHabitant): boolean => {
  const d = demandeDe(s, id);
  return d !== undefined && estRevenu(s, id) && avanceeDe(s, id) >= d.but;
};

/** Les dons déjà reçus d'un habitant ou d'un monument. */
function donsRecus(s: Sauvegarde): Don[] {
  return [
    ...IDS_HABITANTS.flatMap((id) => HABITANTS[id].demandes.slice(0, s.habitants[id].etape).map((d) => d.don)),
    ...IDS_MONUMENTS.filter((id) => s.monuments.includes(id)).map((id) => MONUMENTS[id].don),
  ];
}

/** Cette arme peut-elle ouvrir la nuit ? Par les lampes rallumées, ou parce qu'on te l'a confiée. */
export function armeOuverte(id: IdArme, s: Sauvegarde): boolean {
  const seuil = ARMES[id].depart;
  return (seuil !== undefined && s.lampes >= seuil) || donsRecus(s).some((d) => d.type === 'arme' && d.arme === id);
}

/** Qui, dans la cité, peut confier cette arme. */
export const quiConfie = (arme: IdArme): IdHabitant | undefined =>
  IDS_HABITANTS.find((id) => HABITANTS[id].demandes.some((d) => d.don.type === 'arme' && d.don.arme === arme));

export const presageOuvert = (s: Sauvegarde, id: IdPresage): boolean => estRevenu(s, 'veuve') && s.habitants.veuve.etape >= PRESAGES[id].etape;

/** Compte une nuit dans la demande en cours de chaque habitant revenu. Renvoie ceux dont la demande a avancé. */
export function compterNuit(s: Sauvegarde, n: BilanNuit): IdHabitant[] {
  return IDS_HABITANTS.filter((id) => {
    const d = demandeDe(s, id);
    if (!d || !estRevenu(s, id)) return false;
    const h = s.habitants[id];
    const avant = h.progres;
    h.progres = Math.min(d.but, avant + d.compter(n));
    return h.progres > avant;
  });
}

export function recevoirDon(s: Sauvegarde, don: Don): void {
  if (don.type === 'etincelles') s.etincelles += don.nombre;
  if (don.type === 'objet') ajouter(s, { id: don.objet, grade: don.grade });
}

/** L'habitant remercie : son don, et sa demande suivante. */
export function remettre(s: Sauvegarde, id: IdHabitant): FicheDemande | null {
  if (!demandePrete(s, id)) return null;
  const d = demandeDe(s, id)!;
  s.habitants[id] = { ...s.habitants[id], etape: s.habitants[id].etape + 1, progres: 0 };
  recevoirDon(s, d.don);
  return d;
}

/** Une première demande satisfaite, et l'habitant accepte de porter la lampe à son tour. */
export const persoOuvert = (s: Pick<Sauvegarde, 'habitants'>, id: IdPerso): boolean => id === 'noctambre' || s.habitants[id].etape > 0;
export const persosOuverts = (s: Pick<Sauvegarde, 'habitants'>): IdPerso[] => IDS_PERSOS.filter((id) => persoOuvert(s, id));
/** Qui sortira vraiment : la première et la dernière nuit sont celles du Noctambre. */
export const porteurDe = (s: Pick<Sauvegarde, 'nuits' | 'quartier' | 'perso'>): IdPerso => (s.nuits === 0 || s.quartier === 'place' ? 'noctambre' : s.perso);

// ───────────────────────── monuments ─────────────────────────

export const monumentAllume = (s: Sauvegarde, id: IdMonument): boolean => s.lampes >= MONUMENTS[id].lampes;
export const monumentsPrets = (s: Sauvegarde): IdMonument[] => IDS_MONUMENTS.filter((id) => monumentAllume(s, id) && !s.monuments.includes(id));
export const prochainMonument = (s: Sauvegarde): IdMonument | undefined => IDS_MONUMENTS.find((id) => !monumentAllume(s, id));

export function saluer(s: Sauvegarde, id: IdMonument): boolean {
  if (!monumentsPrets(s).includes(id)) return false;
  s.monuments.push(id);
  recevoirDon(s, MONUMENTS[id].don);
  return true;
}

// ───────────────────────── les quartiers ─────────────────────────

type Rues = Pick<Sauvegarde, 'lampes' | 'rues' | 'acquis'>;
/** Le quartier d'où l'on vient quand on entre dans celui-ci. */
export const quartierAvant = (id: IdQuartier): IdQuartier | undefined => IDS_QUARTIERS[IDS_QUARTIERS.indexOf(id) - 1];
/** Ce qui est ouvert dans la ville, à cet instant. */
export const etatDesLieux = (s: Sauvegarde) => ({
  armes: IDS_ARMES.filter((id) => armeOuverte(id, s)),
  quartiers: quartiersOuverts(s),
  buts: butsOuverts(s),
  retours: IDS_HABITANTS.filter((id) => estRevenu(s, id)),
});
/** Ce qui s'est ouvert depuis. */
export function nouveautes(avant: ReturnType<typeof etatDesLieux>, s: Sauvegarde): ReturnType<typeof etatDesLieux> {
  const apres = etatDesLieux(s);
  const neufs = <T>(k: readonly T[], a: readonly T[]): T[] => a.filter((id) => !k.includes(id));
  return { armes: neufs(avant.armes, apres.armes), quartiers: neufs(avant.quartiers, apres.quartiers), buts: neufs(avant.buts, apres.buts), retours: neufs(avant.retours, apres.retours) };
}

/** Un quartier s'ouvre quand assez de lampes brillent. Il en faut moins quand une aube s'est levée sur le précédent. */
export function quartierOuvert(s: Rues, id: IdQuartier): boolean {
  const avant = quartierAvant(id);
  const { ouverture, apresAube } = QUARTIERS[id];
  return !avant || s.acquis.includes(id) || s.lampes >= (s.rues[avant].aubes > 0 ? apresAube : ouverture);
}
/** La dernière nuit : toute la cité est rallumée, et chaque quartier a vu l'aube. */
export const derniereOuverte = (s: Pick<Sauvegarde, 'lampes' | 'rues'>): boolean => lampesManquantes(s) === 0 && sansAube(s).length === 0;
/** Réverbères qui manquent encore pour que toute la cité soit rallumée. */
export const lampesManquantes = (s: Pick<Sauvegarde, 'lampes'>): number => Math.max(0, Math.max(...IDS_MONUMENTS.map((id) => MONUMENTS[id].lampes)) - s.lampes);
/** Les quartiers qui attendent encore leur première aube. */
export const sansAube = (s: Pick<Sauvegarde, 'rues'>): IdQuartier[] => IDS_QUARTIERS.filter((id) => s.rues[id].aubes === 0);
export const lieuOuvert = (s: Rues, id: IdLieu): boolean => (id === 'place' ? derniereOuverte(s) : quartierOuvert(s, id));
export const quartiersOuverts = (s: Rues): IdQuartier[] => IDS_QUARTIERS.filter((id) => quartierOuvert(s, id));
/** Ouvert, mais on n'y est jamais allé. */
export const quartierNeuf = (s: Sauvegarde, id: IdQuartier): boolean => id !== 'cendres' && quartierOuvert(s, id) && s.rues[id].nuits === 0;

// ───────────────────────── ce que la nuit demande ─────────────────────────

type Nuits = Pick<Sauvegarde, 'nuits' | 'avance'>;
/** Les nuits qui comptent pour les découvertes : celles qu'on a vécues, et l'avance de qui avait commencé avant qu'elles s'étalent. */
export const decouvertes = (s: Nuits): number => s.nuits + s.avance;
export const butOuvert = (s: Nuits, id: IdBut): boolean => decouvertes(s) >= BUTS[id].ouverture;
export const butsOuverts = (s: Nuits): IdBut[] => IDS_BUTS.filter((id) => butOuvert(s, id));
/** Ouvert, mais on n'en a jamais vécu. */
export const butNeuf = (s: Nuits & Pick<Sauvegarde, 'buts'>, id: IdBut): boolean => id !== 'ronde' && butOuvert(s, id) && s.buts[id].nuits === 0;
/** Ce que la prochaine nuit demandera vraiment : la première et la dernière n'ont que leur forme à elles. */
export const butDe = (s: Pick<Sauvegarde, 'nuits' | 'quartier' | 'but'>): IdBut => (s.nuits === 0 || s.quartier === 'place' ? 'ronde' : s.but);

/** Compte une nuit qui vient de finir, et choisit la suivante : une aube mène à un autre but, une nuit perdue se retente. */
export function tournerBut(s: Nuits & Pick<Sauvegarde, 'but' | 'buts'>, vecu: IdBut, aube: boolean): void {
  s.buts[vecu].nuits++;
  if (aube) s.buts[vecu].aubes++;
  const ouverts = butsOuverts(s);
  const neuf = ouverts.find((id) => BUTS[id].ouverture === decouvertes(s) && butNeuf(s, id));
  if (neuf) s.but = neuf; // il vient de s'ouvrir : on le propose tout de suite
  else if (aube) s.but = ouverts.find((id) => butNeuf(s, id)) ?? ouverts[(ouverts.indexOf(vecu) + 1) % ouverts.length]!;
}

// ───────────────────────── la malle ─────────────────────────

export const portes = (s: Sauvegarde): Piece[] => IDS_EMPLACEMENTS.flatMap((e) => (s.portes[e] ? [s.portes[e]] : []));
export const estPorte = (s: Sauvegarde, p: Piece): boolean => {
  const q = s.portes[OBJETS[p.id].emplacement];
  return q?.id === p.id && q.grade === p.grade;
};

/** Range un objet. Si la place est libre, le Lampiste l'enfile aussitôt. */
export function ajouter(s: Sauvegarde, p: Piece): void {
  s.malle[p.id][p.grade]++;
  s.portes[OBJETS[p.id].emplacement] ??= { ...p };
}

export function porter(s: Sauvegarde, p: Piece): boolean {
  if (s.malle[p.id][p.grade] <= 0) return false;
  s.portes[OBJETS[p.id].emplacement] = { ...p };
  return true;
}

export const peutFondre = (s: Sauvegarde, { id, grade }: Piece): boolean =>
  estRevenu(s, 'fondeur') && grade < GRADE_MAX && s.malle[id][grade] >= PAR_FONTE;

/** Il n'en manque qu'un : contre des étincelles, le fondeur le remplace. Renvoie son prix, ou null. */
export const prixComplement = (s: Sauvegarde, { id, grade }: Piece): number | null =>
  estRevenu(s, 'fondeur') && s.malle[id][grade] === PAR_FONTE - 1 ? (PRIX_COMPLEMENT[grade] ?? null) : null;

/** Trois pareils en font un du grade suivant. Si l'on portait l'un des trois et qu'il n'en reste pas, on porte le nouveau. */
export function fondre(s: Sauvegarde, p: Piece): Piece | null {
  const prix = prixComplement(s, p);
  if (!peutFondre(s, p) && (prix === null || prix > s.etincelles)) return null;
  const neuf: Piece = { id: p.id, grade: (p.grade + 1) as Grade };
  s.etincelles -= prix ?? 0;
  s.malle[p.id][p.grade] -= Math.min(PAR_FONTE, s.malle[p.id][p.grade]);
  s.malle[neuf.id][neuf.grade]++;
  const porte = s.portes[OBJETS[p.id].emplacement];
  if (porte?.id === p.id && porte.grade <= p.grade) s.portes[OBJETS[p.id].emplacement] = { ...neuf };
  const d = demandeDe(s, 'fondeur');
  if (d?.fontes) s.habitants.fondeur.progres = Math.min(d.but, s.habitants.fondeur.progres + 1);
  return neuf;
}

export const fontesPossibles = (s: Sauvegarde): Piece[] =>
  IDS_OBJETS.flatMap((id) => ([0, 1, 2] as Grade[]).map((grade) => ({ id, grade })).filter((p) => peutFondre(s, p)));

/** Un objet rangé, d'un meilleur grade que celui qu'on porte au même endroit. */
export const mieuxRange = (s: Sauvegarde): boolean =>
  IDS_OBJETS.some((id) => {
    const porte = s.portes[OBJETS[id].emplacement];
    return s.malle[id].some((n, g) => n > 0 && (!porte || g > porte.grade));
  });

// ───────────────────────── trouvailles ─────────────────────────

const aDeja = (s: Sauvegarde, id: IdObjet): boolean => s.malle[id].some((n) => n > 0);

/** Les objets qu'on peut trouver : les huit du début, puis ceux qu'un habitant ou une aube a confiés. */
export function objetsTrouvables(s: Sauvegarde): IdObjet[] {
  const confies = donsRecus(s).flatMap((d) => (d.type === 'objet' ? [d.objet] : []));
  return IDS_OBJETS.filter((id) => !OBJETS_CONFIES.includes(id) || confies.includes(id) || aDeja(s, id));
}

/** Ce qu'une aube donne pour la première fois. Assez beau pour montrer aussitôt ce qu'il sait faire. */
export const gagesDe = (n: BilanNuit, s: Sauvegarde): Piece[] =>
  n.aube ? IDS_OBJETS.filter((id) => GAGES[id]?.merite(n) && !aDeja(s, id)).map((id) => ({ id, grade: 1 })) : [];

/** Ce que la nuit laisse sur le seuil : ce que cette aube donne pour la première fois, puis ce qu'on ramasse. */
export const trouvailles = (alea: Alea, n: BilanNuit, s: Sauvegarde, enPlus = 0): Piece[] => [...gagesDe(n, s), ...ramassees(alea, n, s, enPlus)];

function ramassees(alea: Alea, n: BilanNuit, s: Sauvegarde, enPlus: number): Piece[] {
  const T = TROUVAILLES;
  const nombre = T.lampes.filter((l) => n.lampes >= l).length + n.coffrets + (n.aube ? T.aube : 0) + enPlus;
  const possibles = objetsTrouvables(s);
  const vus = Object.fromEntries(possibles.map((id) => [id, s.malle[id][0]])) as Record<IdObjet, number>;
  return Array.from({ length: nombre }, (_, i) => {
    const poids = possibles.map((id) => 1 + (s.portes[OBJETS[id].emplacement]?.id === id ? T.poids.porte : 0) + (vus[id] % PAR_FONTE) * T.poids.double);
    let t = alea.suivant() * poids.reduce((a, b) => a + b, 0);
    let k = 0;
    while (k < possibles.length - 1 && (t -= poids[k]!) > 0) k++;
    const id = possibles[k]!;
    const d = alea.suivant();
    const flamme = T.flamme + T.flammeParProfondeur * (n.profondeur - 1);
    const braise = flamme + T.braise + T.braiseParProfondeur * (n.profondeur - 1);
    const hasard: Grade = d < flamme ? 2 : d < braise ? 1 : 0;
    const grade = n.aube && i === 0 ? (Math.max(hasard, T.gradeAube) as Grade) : hasard;
    if (grade === 0) vus[id]++;
    return { id, grade };
  });
}

// ───────────────────────── le vitrail ─────────────────────────

export const rangsAppris = (s: Sauvegarde): number => IDS_TALENTS.reduce((n, id) => n + s.talents[id], 0);
/** Le verrier attend que l'atelier n'ait plus grand-chose à apprendre. */
export const vitrailOuvert = (s: Sauvegarde): boolean => s.vitrail.length > 0 || rangsAppris(s) >= VITRAIL_OUVERT;
/** Sa place est-elle prête, ceux du bord étant posés ? */
export const verrePosable = (s: Sauvegarde, i: number): boolean => vitrailOuvert(s) && i in VERRES && !s.vitrail.includes(i) && appuis(i).every((k) => s.vitrail.includes(k));
export const peutPoser = (s: Sauvegarde): boolean => vitrailOuvert(s) && s.vitrail.length < VERRES.length && s.etincelles >= prixVerre(s.vitrail.length);

export function poserVerre(s: Sauvegarde, i: number): boolean {
  const prix = prixVerre(s.vitrail.length);
  if (!verrePosable(s, i) || prix > s.etincelles) return false;
  s.etincelles -= prix;
  s.vitrail.push(i);
  return true;
}

// ───────────────────────── le ciel et le carnet ─────────────────────────

/** Remet dans le ciel les étoiles gagnées, et paie. `n` : la nuit qui vient de finir, s'il y en a une. */
export function releverEtoiles(s: Sauvegarde, n: BilanNuit | null): number[] {
  const neuves: number[] = [];
  for (let i = 0; i < NOMBRE_ETOILES; i++) {
    if (s.etoiles.includes(i) || !etoile(i).faite(s, n)) continue;
    s.etoiles.push(i);
    neuves.push(i);
    s.etincelles += PRIX_ETOILE.une + (constellationPleine(s, Math.floor(i / 6)) ? PRIX_ETOILE.constellation : 0);
  }
  return neuves;
}
export const constellationPleine = (s: Sauvegarde, c: number): boolean => CONSTELLATIONS[c]!.etoiles.every((_, k) => s.etoiles.includes(c * 6 + k));

/** Compte les ombres dissipées. Renvoie celles qu'on n'avait jamais notées. */
export function remplirCarnet(s: Sauvegarde, tues: Partial<Record<TypeEnnemi, number>>): TypeEnnemi[] {
  return CARNET.map((p) => p.type).filter((type) => {
    const n = tues[type] ?? 0;
    if (!n) return false;
    const neuve = !s.carnet[type];
    s.carnet[type] = (s.carnet[type] ?? 0) + n;
    return neuve;
  });
}

// ───────────────────────── ce qui appelle ─────────────────────────

/** Y a-t-il quelqu'un à voir dans la cité ? */
export const citeAppelle = (s: Sauvegarde): boolean =>
  IDS_HABITANTS.some((id) => estRevenu(s, id) && (!s.habitants[id].vu || demandePrete(s, id))) || monumentsPrets(s).length > 0;
/** Une étoile qu'on n'a pas encore regardée, ou de quoi poser un verre. */
export const recueilAppelle = (s: Sauvegarde): boolean => s.etoiles.length > s.etoilesVues || peutPoser(s);
export const malleAppelle = (s: Sauvegarde): boolean => fontesPossibles(s).length > 0 || mieuxRange(s);

export const presagesOuverts = (s: Sauvegarde): IdPresage[] => IDS_PRESAGES.filter((id) => presageOuvert(s, id));
export const armesOuvertes = (s: Sauvegarde): IdArme[] => IDS_ARMES.filter((id) => armeOuverte(id, s));
