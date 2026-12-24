import { CHASSE } from '../donnees/buts';
import { REVERBERE, type FicheReverbere } from '../donnees/quartier';
import type { But } from './but';
import { melanger } from './geometrie';
import type { Partie } from './partie';

/** Une pie, et la flamme qu'elle tient au bec. */
export interface Pie {
  x: number;
  y: number;
  /** Position au pas précédent, pour lisser l'affichage. */
  ox: number;
  oy: number;
  /**
   * posee : elle reprend son souffle, puis guette · surprise : elle t'a vu · vol : elle change de lampe
   * lasse : elle ne s'envolera plus · prise : sa flamme est tombée dans la lampe
   */
  etat: 'posee' | 'surprise' | 'vol' | 'lasse' | 'prise';
  /** Temps passé dans cet état (s). */
  t: number;
  /** Son souffle, de 0 à 1 : à 1, elle repart dès qu'on approche. */
  souffle: number;
  /** Envols déjà faits. */
  envols: number;
  /** D'où elle s'est envolée, et le temps que ce vol prend (s). */
  dx: number;
  dy: number;
  duree: number;
  /** -1 ou 1 : de quel côté elle regarde. */
  sens: number;
}

/**
 * Rattraper les pies qui ont pris les flammes. Chacune est posée sur une lampe éteinte : la lampe `i` de la nuit est toujours celle de la pie `i`,
 * et la suit quand elle change de perchoir.
 */
export class Chasse implements But {
  readonly id = 'chasse' as const;
  readonly garde = null;
  readonly debit = CHASSE.debit;
  readonly vieGardien = CHASSE.vieGardien;
  readonly intacte = true;
  readonly pies: Pie[];
  /** Les autres lampes éteintes du quartier : là où elles peuvent se poser. */
  readonly perchoirs: FicheReverbere[];

  constructor(private readonly p: Partie, perchoirs: readonly FicheReverbere[]) {
    this.perchoirs = [...perchoirs];
    this.pies = p.reverberes.map(({ x, y }, i) => ({ x, y, ox: x, oy: y, etat: 'posee', t: 0, souffle: 1, envols: 0, dx: x, dy: y, duree: 0, sens: i % 2 ? 1 : -1 }));
  }

  /** Ce qu'il lui reste d'envols : la première se fatigue vite, les suivantes moins. */
  restants(pie: Pie): number {
    return Math.max(0, CHASSE.envols[Math.min(this.p.nbAllumes, CHASSE.envols.length - 1)]! - pie.envols);
  }

  tient(i: number): boolean {
    const { joueur: j, reverberes } = this.p;
    const r = reverberes[i]!;
    return this.pies[i]!.etat === 'prise' && Math.hypot(r.x - j.x, r.y - j.y) < REVERBERE.rayonTenue;
  }

  duree(): number {
    return CHASSE.lampes[Math.min(this.p.nbAllumes, CHASSE.lampes.length - 1)]!;
  }

  allumee(): void {
    this.p.enchainer();
  }

  gardienTombe(): boolean {
    return true;
  }

  avancer(dt: number): void {
    const { joueur: j, reverberes } = this.p;
    const C = CHASSE;
    this.pies.forEach((pie, i) => {
      pie.ox = pie.x;
      pie.oy = pie.y;
      if (pie.etat === 'prise') return;
      pie.t += dt;
      const r = reverberes[i]!;
      if (pie.etat === 'vol') {
        const f = Math.min(1, pie.t / pie.duree);
        pie.x = melanger(pie.dx, r.x, f);
        pie.y = melanger(pie.dy, r.y, f);
        if (f === 1) {
          this.passer(pie, this.restants(pie) ? 'posee' : 'lasse');
          pie.souffle = 0;
        }
        return;
      }
      const d = Math.hypot(r.x - j.x, r.y - j.y);
      if (d < C.prise) {
        this.passer(pie, 'prise');
        this.p.evenements.push({ type: 'piePrise', x: r.x, y: r.y });
        // elle lâche aussi tout ce qui brillait
        this.p.semer(r.x, r.y + 6, C.butin[Math.min(this.p.nbAllumes, C.butin.length - 1)]!, 46, 4);
        return;
      }
      if (pie.etat === 'posee') {
        pie.souffle = Math.min(1, pie.souffle + dt / C.repos[Math.min(Math.max(1, pie.envols), C.repos.length) - 1]!);
        if (pie.souffle === 1 && d < C.guet) this.passer(pie, 'surprise');
      } else if (pie.etat === 'surprise' && pie.t > C.hesite) this.envoler(i);
    });
  }

  private passer(pie: Pie, etat: Pie['etat']): void {
    pie.etat = etat;
    pie.t = 0;
  }

  /** Elle change de lampe : assez loin pour qu'il faille courir, assez près pour qu'on ait une chance. */
  private envoler(i: number): void {
    const { p } = this;
    const r = p.reverberes[i]!;
    const pie = this.pies[i]!;
    const [min, max] = CHASSE.vol;
    const hors = (q: FicheReverbere): number => {
      const d = p.marche(q.x, q.y);
      return Math.max(0, min - d, d - max);
    };
    const suite = p.alea.tirer(this.perchoirs, this.perchoirs.length).filter((q) => Math.hypot(q.x - pie.dx, q.y - pie.dy) > 40);
    const vers = suite.find((q) => !hors(q)) ?? suite.sort((a, b) => hors(a) - hors(b))[0]!;
    this.perchoirs[this.perchoirs.indexOf(vers)] = { nom: r.nom, murmure: r.murmure, x: r.x, y: r.y, fiole: r.fiole };
    p.evenements.push({ type: 'envol', x: r.x, y: r.y, vx: vers.x, vy: vers.y });
    p.crier(r.x, r.y, CHASSE.cri.portee, CHASSE.cri.hate);
    Object.assign(pie, { dx: r.x, dy: r.y, duree: Math.hypot(vers.x - r.x, vers.y - r.y) / CHASSE.vitesse, sens: Math.sign(vers.x - r.x) || 1 });
    pie.envols++;
    Object.assign(r, vers);
    this.passer(pie, 'vol');
  }
}
