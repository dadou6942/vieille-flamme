import { GARDE, type IdBut } from '../donnees/buts';
import { ENNEMIS } from '../donnees/ennemis';
import { Champ } from './champ';
import type { Partie } from './partie';
import type { Ennemi } from './types';

/** Une flamme qu'on garde, et que les ombres veulent souffler : la lanterne de Lou, ou la Grande Lampe. */
export interface Garde {
  x: number;
  y: number;
  /** Position au pas précédent, pour lisser l'affichage. */
  ox: number;
  oy: number;
  rayon: number;
  /** Ce qu'il en reste, de 0 à 1. */
  flamme: number;
  /** Depuis quand plus rien ne l'a touchée (s). */
  calme: number;
}

/** Ce qu'une nuit a de propre quand elle n'est pas une ronde. Le moteur lui demande ce qui change, et fait le reste. */
export interface But {
  readonly id: Exclude<IdBut, 'ronde'>;
  /** Ce qu'on garde, ou null. */
  readonly garde: Garde | null;
  avancer(dt: number): void;
  /** Cette lampe est-elle en train de prendre ? */
  tient(i: number): boolean;
  /** Le temps qu'il lui faut (s). */
  duree(i: number): number;
  /** Une lampe vient de prendre. */
  allumee(i: number): void;
  /** Le gardien vient de tomber. Vrai : c'est l'aube. */
  gardienTombe(x: number, y: number): boolean;
  /** Ce que la Nuit envoie, comparé à une ronde. */
  readonly debit: number;
  /** Part de sa vie qu'a le gardien. */
  readonly vieGardien: number;
  /** La flamme qu'on gardait ne s'est jamais éteinte. */
  readonly intacte: boolean;
}

/** Garder une flamme : qui la veut, par où l'on y va, et ce qu'il en reste. */
export abstract class Protection {
  readonly garde: Garde;
  /** Plus jamais vrai dès qu'elle s'est éteinte une fois. */
  intacte = true;
  private readonly champ: Champ;

  protected constructor(protected readonly p: Partie, x: number, y: number, rayon: number, flamme: number) {
    const { largeur, hauteur } = p.quartier;
    this.garde = { x, y, ox: x, oy: y, rayon, flamme, calme: 0 };
    this.champ = new Champ(largeur, hauteur, p.obstacles);
  }

  /** Est-elle à prendre en ce moment ? */
  protected abstract get exposee(): boolean;
  /** Part de chaque souffle qui l'atteint. */
  protected abstract get prise(): number;
  /** Cette ombre, à `dj` du Lampiste et `dg` d'elle, la préfère-t-elle ? */
  protected abstract preferee(e: Ennemi, dj: number, dg: number): boolean;
  /** Elle vient de s'éteindre. */
  protected abstract eteindre(): void;

  protected veillerSurElle(dt: number): void {
    const g = this.garde;
    g.calme += dt;
    this.champ.viser(g.x, g.y);
    if (g.flamme > 0 && g.calme > GARDE.calme) g.flamme = Math.min(1, g.flamme + GARDE.reprise * dt);
  }

  /** Cette ombre va-t-elle à la flamme, plutôt qu'au Lampiste ? Les Pleureuses, les visiteurs et les grands n'en ont qu'après lui. */
  veut(e: Ennemi, dj: number): boolean {
    if (!this.exposee || e.maitre || !(e.type === 'moucheur' || e.type === 'rampant' || e.type === 'ancien' || e.type === 'mime' || e.type === 'porteur')) return false;
    return this.preferee(e, dj, Math.hypot(e.x - this.garde.x, e.y - this.garde.y));
  }

  /** De quel côté marcher pour l'atteindre, en contournant murs et canaux. */
  voie(x: number, y: number, sortie: { x: number; y: number }): boolean {
    return this.champ.direction(x, y, sortie);
  }

  /** Une ombre touche la flamme. */
  mordre(e: Ennemi): void {
    const g = this.garde;
    const S = GARDE.souffle;
    if (!this.exposee || e.delaiMorsure > 0 || g.calme < GARDE.repit) return;
    const charge = e.etat === 'fonce';
    if (charge && e.aSouffle) return;
    const force = (charge ? S.charge : e.petite ? S.petite : S[e.type as keyof typeof S]) * this.prise;
    g.flamme = Math.max(0, g.flamme - force);
    g.calme = 0;
    this.p.evenements.push({ type: 'mord', x: g.x, y: g.y, force });
    if (charge) e.aSouffle = true;
    else if (e.type === 'rampant') this.p.consumer(e);
    else {
      const d = Math.hypot(e.x - g.x, e.y - g.y) || 1;
      e.delaiMorsure = ENNEMIS[e.type].delaiMorsure * 1.3;
      e.rx += ((e.x - g.x) / d) * 150 * ENNEMIS[e.type].recul;
      e.ry += ((e.y - g.y) / d) * 150 * ENNEMIS[e.type].recul;
    }
    if (g.flamme > 0) return;
    this.intacte = false;
    this.eteindre();
  }
}
