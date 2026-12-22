import { AMELIORATIONS, IDS_AMELIORATIONS, type Effets, type IdAmelioration } from '../donnees/ameliorations';
import { LANTERNE } from '../donnees/armes';
import { FLAMME, JOUEUR } from '../donnees/flamme';
import { borner, melanger } from './geometrie';

export type Niveaux = Record<IdAmelioration, number>;

export interface Statistiques {
  braises: number;
  coutSalve: number;
  degats: number;
  facteurHalo: number;
  facteurAttrait: number;
  flammeMax: number;
  /** Multiplicateur de la consommation. */
  facteurConsommation: number;
  brulure: number;
  reprise: number;
  vitesse: number;
}

export const niveauxVides = (): Niveaux =>
  Object.fromEntries(IDS_AMELIORATIONS.map((id) => [id, 0])) as Niveaux;

export function calculerStatistiques(niveaux: Niveaux): Statistiques {
  const total = (cle: keyof Effets): number =>
    IDS_AMELIORATIONS.reduce((s, id) => s + (AMELIORATIONS[id].effets[cle] ?? 0) * niveaux[id], 0);
  return {
    braises: LANTERNE.braises + total('braises'),
    coutSalve: total('coutSalve'),
    degats: LANTERNE.degats * (1 + total('degats')),
    facteurHalo: 1 + total('halo'),
    facteurAttrait: 1 + total('attrait'),
    flammeMax: FLAMME.max + total('flammeMax'),
    facteurConsommation: 1 + total('consommation'),
    brulure: FLAMME.concentration.brulure.degats * (1 + total('brulure')),
    reprise: FLAMME.concentration.reprise * (1 + total('reprise')),
    vitesse: JOUEUR.vitesse * (1 + total('vitesse')),
  };
}

/** Rayon du halo : la flamme EST la vue. */
export function rayonHalo(flamme: number, facteur = 1, concentration = 0): number {
  const { base, amplitude, exposant } = FLAMME.halo;
  const brut = (base + amplitude * Math.pow(Math.max(0, flamme) / 100, exposant)) * facteur;
  return brut * melanger(1, FLAMME.concentration.facteurHalo, concentration);
}

/** Flamme mangée par seconde en marchant. */
export function consommation(flamme: number, facteur: number): number {
  return (FLAMME.consommation.base + FLAMME.consommation.parFlamme * flamme) * facteur;
}

export function rayonBrulure(halo: number): number {
  const { min, part } = FLAMME.concentration.brulure;
  return Math.max(min, halo * part);
}

/** La lumière attire : plus la flamme est haute, plus les ombres viennent. */
export function attrait(flamme: number, facteur: number): number {
  return melanger(FLAMME.attrait.basse, FLAMME.attrait.haute, borner(flamme / 100, 0, 1.4)) * facteur;
}
