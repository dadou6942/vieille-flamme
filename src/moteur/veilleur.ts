import { ENNEMIS, GARDIEN, VEILLEUR } from '../donnees/ennemis';
import { ecartAngle } from './arsenal';
import { seRefermer } from './meneurs';
import type { Partie } from './partie';
import type { Danger, Ennemi, Grand } from './types';

export type Geste = 'entree' | 'marche' | 'releve' | 'fauche' | 'suie' | 'creux' | 'appel';

/** Le Veilleur Creux : une ronde lente, et quatre gestes qui s'annoncent tous au sol. */
export class Veilleur implements Grand {
  geste: Geste = 'entree';
  /** Temps écoulé dans le geste, et durée du geste. */
  t = 0;
  duree: number = VEILLEUR.entree;
  angle = 0;
  private repos = 0.6;
  private dernier: Geste = 'entree';
  private suies = 0;
  private prochaineSuie = 0;
  private phaseVue = 1;
  private seconde = false;

  constructor(readonly e: Ennemi, private readonly p: Partie) {}

  /** 1, 2 puis 3 : il se vide et s'agite. */
  get phase(): number {
    const part = this.e.vie / this.e.vieMax;
    return part > VEILLEUR.phases[0] ? 1 : part > VEILLEUR.phases[1] ? 2 : 3;
  }

  get intouchable(): boolean {
    return this.geste === 'entree' || this.geste === 'releve' || this.phase > this.phaseVue;
  }

  get plancher(): number {
    return (VEILLEUR.phases[this.phaseVue - 1] ?? 0) * this.e.vieMax;
  }

  /** Renvoie vrai s'il reste planté pendant ce pas. */
  avancer(dt: number, dx: number, dy: number, d: number): boolean {
    this.t += dt;
    this.pleuvoir(dt);
    if (this.geste === 'marche' && this.phase > this.phaseVue) {
      // il finit son geste, puis se referme
      this.phaseVue = this.phase;
      this.geste = 'releve';
      this.t = 0;
      this.duree = GARDIEN.releve.duree;
      seRefermer(this.p, this.e, this.phase);
      return true;
    }
    if (this.geste === 'marche') {
      this.repos -= dt;
      if (this.repos <= 0) this.choisir(dx, dy, d);
      return this.geste !== 'marche';
    }
    if (this.geste === 'creux' && this.t < VEILLEUR.creux.preavis && d < 460) {
      // il aspire : on marche contre le vent
      this.p.attraction.x = (-dx / d) * VEILLEUR.creux.attraction;
      this.p.attraction.y = (-dy / d) * VEILLEUR.creux.attraction;
    }
    if (this.t < this.duree) return true;
    if (this.geste === 'fauche' && this.phase === 3 && !this.seconde) {
      this.seconde = true;
      this.faucher(dx, dy);
      return true;
    }
    this.seconde = false;
    this.dernier = this.geste;
    this.geste = 'marche';
    this.repos = VEILLEUR.repos[this.phase - 1]!;
    return false;
  }

  private choisir(dx: number, dy: number, d: number): void {
    const V = VEILLEUR;
    const possibles: Geste[] = d < V.fauche.proche ? ['fauche', 'fauche', 'suie'] : ['suie', 'suie'];
    if (this.phase >= 2) possibles.push(d < V.creux.rayon * 1.3 ? 'creux' : 'suie', 'appel');
    const neufs = possibles.filter((g) => g !== this.dernier);
    const [g] = this.p.alea.tirer(neufs.length ? neufs : possibles, 1);
    this.geste = g!;
    this.t = 0;
    const { x, y } = this.e;
    switch (g) {
      case 'fauche':
        this.faucher(dx, dy);
        break;
      case 'suie':
        this.suies = V.suie.nombre[this.phase - 1]!;
        this.prochaineSuie = 0;
        this.duree = 0.9;
        break;
      case 'creux':
        this.duree = V.creux.preavis + 0.5;
        this.p.annoncer({ forme: 'rond', x, y, r: V.creux.rayon, angle: 0, demi: 0, delai: V.creux.preavis, degats: V.creux.degats });
        break;
      case 'appel':
        this.duree = V.appel.duree;
        for (let i = 0; i < V.appel.nombre[this.phase - 1]!; i++) {
          const a = (i / V.appel.nombre[this.phase - 1]!) * Math.PI * 2;
          this.p.faireNaitre(i === 0 && this.phase === 3 ? 'veuve' : 'rampant', x + Math.cos(a) * 85, y + Math.sin(a) * 85);
        }
        break;
      default:
    }
    this.p.evenements.push({ type: 'geste', geste: g as Exclude<Geste, 'entree' | 'marche'>, x, y });
  }

  private faucher(dx: number, dy: number): void {
    const F = VEILLEUR.fauche;
    this.t = 0;
    const preavis = this.seconde ? F.preavis * 0.8 : F.preavis;
    this.duree = preavis + 0.45;
    this.angle = Math.atan2(dy, dx);
    this.e.dirX = dx;
    this.p.annoncer({ forme: 'cone', x: this.e.x, y: this.e.y, r: F.portee, angle: this.angle, demi: F.demi, delai: preavis, degats: F.degats });
  }

  /** Des nappes de suie, une à une, là où va le Lampiste. */
  private pleuvoir(dt: number): void {
    if (this.suies <= 0) return;
    this.prochaineSuie -= dt;
    if (this.prochaineSuie > 0) return;
    const S = VEILLEUR.suie;
    const { joueur: j, alea } = this.p;
    this.suies--;
    this.prochaineSuie = S.intervalle;
    const ecart = this.suies % 2 ? 55 : 14;
    this.p.annoncer({
      forme: 'rond',
      x: j.x + j.vx * 0.45 + alea.entre(-ecart, ecart),
      y: j.y + j.vy * 0.45 + alea.entre(-ecart, ecart),
      r: S.rayon, angle: 0, demi: 0, delai: S.preavis, degats: S.degats,
    });
  }
}

/** Le point (x, y) est-il pris dans ce coup ? */
export function dansDanger(d: Danger, x: number, y: number, marge = 0): boolean {
  const dx = x - d.x;
  const dy = y - d.y;
  const dist = Math.hypot(dx, dy);
  if (d.forme === 'couloir') {
    const long = dx * Math.cos(d.angle) + dy * Math.sin(d.angle);
    const cote = Math.abs(dy * Math.cos(d.angle) - dx * Math.sin(d.angle));
    return long > -marge && long < d.r + marge && cote < d.demi + marge;
  }
  if (dist > d.r + marge) return false;
  if (d.forme === 'anneau') return dist > d.demi - marge;
  if (d.forme === 'rond') return true;
  return dist < ENNEMIS.veilleur.rayon + 4 || ecartAngle(Math.atan2(dy, dx), d.angle) < d.demi + marge / Math.max(40, dist);
}
