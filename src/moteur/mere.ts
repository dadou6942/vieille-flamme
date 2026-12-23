import { MERE } from '../donnees/ennemis';
import type { Partie } from './partie';
import type { Ennemi, Grand } from './types';

type Geste = 'entree' | 'marche' | 'larmes' | 'voile' | 'filles';

/** La Mère des Veuves : elle avance sans hâte. Elle pleure en éventail, abat son voile, appelle ses filles. */
export class Mere implements Grand {
  geste: Geste = 'entree';
  t = 0;
  duree: number = MERE.entree;
  private repos = 1;
  private dernier: Geste = 'entree';
  private salves = 0;
  private prochaine = 0;
  private phaseVue = 1;

  constructor(readonly e: Ennemi, private readonly p: Partie) {}

  get phase(): number {
    return this.e.vie / this.e.vieMax > MERE.colere ? 1 : 2;
  }

  get intouchable(): boolean {
    return this.geste === 'entree';
  }

  avancer(dt: number, dx: number, dy: number, d: number): boolean {
    this.t += dt;
    if (this.phase > this.phaseVue && !this.intouchable) {
      this.phaseVue = this.phase;
      this.p.evenements.push({ type: 'phase', phase: this.phase, x: this.e.x, y: this.e.y });
    }
    if (this.geste === 'marche') {
      this.repos -= dt;
      if (this.repos <= 0 && d < 480) this.choisir(d);
      return this.geste !== 'marche';
    }
    if (this.geste === 'larmes' && this.salves > 0) {
      this.prochaine -= dt;
      if (this.prochaine <= 0) this.pleurer(dx, dy);
    }
    if (this.t < this.duree) return true;
    this.dernier = this.geste;
    this.geste = 'marche';
    this.repos = MERE.repos[this.phase - 1]!;
    return false;
  }

  private choisir(d: number): void {
    const M = MERE;
    const possibles: Geste[] = d < M.voile.rayon * 1.05 ? ['voile', 'larmes'] : ['larmes', 'larmes'];
    if (this.p.ennemis.filter((e) => e.type === 'veuve' && !e.mort).length < M.filles.maximum) possibles.push('filles');
    const neufs = possibles.filter((g) => g !== this.dernier);
    this.geste = this.p.alea.tirer(neufs.length ? neufs : possibles, 1)[0]!;
    this.t = 0;
    const { x, y } = this.e;
    if (this.geste === 'larmes') {
      this.salves = M.larmes.salves[this.phase - 1]!;
      this.prochaine = M.larmes.preavis;
      this.duree = M.larmes.preavis + (this.salves - 1) * M.larmes.intervalle + 0.3;
    } else if (this.geste === 'voile') {
      this.duree = M.voile.preavis + 0.4;
      this.p.annoncer({ forme: 'rond', x, y, r: M.voile.rayon, angle: 0, demi: 0, delai: M.voile.preavis, degats: M.voile.degats });
    } else {
      this.duree = M.filles.duree;
      for (let i = 0; i < M.filles.nombre; i++) {
        const a = Math.PI * i + this.p.alea.entre(-0.5, 0.5);
        this.p.faireNaitre('veuve', x + Math.cos(a) * 80, y + Math.sin(a) * 80);
      }
    }
    this.p.evenements.push({ type: 'geste', geste: this.geste, x, y });
  }

  /** Un éventail de larmes : on passe entre deux. */
  private pleurer(dx: number, dy: number): void {
    const L = MERE.larmes;
    const n = L.nombre[this.phase - 1]!;
    const base = Math.atan2(dy, dx);
    this.salves--;
    this.prochaine = L.intervalle;
    // la seconde salve comble les vides de la première
    const decalage = this.salves % 2 ? 0.5 : 0;
    for (let i = 0; i < n; i++) this.p.lancerLarme(this.e.x, this.e.y - 20, base + ((i + decalage) / (n - 1) - 0.5) * L.ouverture);
    this.p.evenements.push({ type: 'larme', x: this.e.x, y: this.e.y });
  }
}
