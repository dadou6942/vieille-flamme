import { DERNIERE, PORTEURS } from '../donnees/derniere';
import type { IdHabitant } from '../donnees/cite';
import { sortirDuRect, vueLibre } from './geometrie';
import type { Partie } from './partie';
import { ENNEMIS, type TypeEnnemi } from '../donnees/ennemis';
import { durete, PROFONDEUR } from '../donnees/talents';

/** Quelqu'un qui porte sa propre lampe. */
export interface Compagnon {
  id: IdHabitant;
  x: number;
  y: number;
  ox: number;
  oy: number;
  /** Depuis quand il est sorti (s). */
  t: number;
  /** -1 ou 1 : de quel côté il regarde. */
  sens: number;
  /** De 0, arrêté, à 1, en marche. */
  allure: number;
}

const T = Math.PI * 2;
const tmp = { x: 0, y: 0 };

/** Ce que la dernière nuit a de propre : ceux qui sortent, les échos des gardiens, et le poteau vide. */
export class Derniere {
  readonly compagnons: Compagnon[] = [];
  /** Les Mimes qu'on a enfin allumés. */
  readonly lueurs: { x: number; y: number; t: number; phase: number }[] = [];
  /** `nuit`, puis `adieu` quand le Veilleur est rentré chez lui. */
  etape: 'nuit' | 'adieu' = 'nuit';
  /** Depuis quand on y est (s). */
  t = 0;
  /** Ce qu'il a tenu près du poteau, de 0 à 1. */
  pose = 0;
  posee = false;
  private readonly file: TypeEnnemi[] = [];
  private readonly aide: number;
  private attente = 0;
  private defaite = 0;

  /** `veilles` : nuits déjà passées ici sans voir le jour. */
  constructor(private readonly p: Partie, veilles: number) {
    this.aide = Math.min(DERNIERE.aide.essais, veilles);
  }

  /** Jusqu'où porte la lampe de chacun. */
  get lumiere(): number {
    return DERNIERE.compagnon.lumiere + DERNIERE.aide.lumiere * this.aide;
  }

  /** Ce que la nuit envoie, comparé à une autre. */
  get debit(): number {
    return 1 + DERNIERE.debit * this.compagnons.length;
  }

  /** Ce que valent les coups reçus. On ne retire pas d'ombres : ce serait retirer de la cire, donc des forces. */
  get coups(): number {
    return 1 - DERNIERE.aide.coups * this.aide;
  }

  /** Clarté du ciel, de 0 à 1. */
  get jour(): number {
    return this.posee ? 1 : this.etape === 'adieu' ? DERNIERE.paleur * Math.min(1, this.t / DERNIERE.dureePaleur) : 0;
  }

  /** Une lampe vient de prendre : quelqu'un sort, et un gardien lui répond. */
  allumee(i: number): void {
    const r = this.p.reverberes[i]!;
    this.compagnons.push({ id: PORTEURS[i]!, x: r.x, y: r.y + 6, ox: r.x, oy: r.y + 6, t: 0, sens: 1, allure: 0 });
    this.file.push(DERNIERE.echos[this.p.nbAllumes - 1] ?? 'veilleur');
    if (this.file.length === 1 && !this.p.gardien) this.attente = DERNIERE.attente;
  }

  /** Le gardien vient de tomber. */
  gardienTombe(type: TypeEnnemi): void {
    if (type === 'veilleur') {
      this.etape = 'adieu';
      this.t = 0;
      this.p.evenements.push({ type: 'adieu' });
    } else this.attente = DERNIERE.attente;
  }

  avancer(dt: number): void {
    const { p } = this;
    this.t += dt;
    for (const l of this.lueurs) l.t += dt;
    this.allumerMimes();
    this.marcher(dt);
    if (this.etape === 'adieu') return this.finir(dt);
    if (this.file.length && !p.gardien && (this.attente -= dt) <= 0) {
      const type = this.file.shift()!;
      const g = p.appelerGardien(type);
      if (type !== 'veilleur') {
        g.echo = true;
        g.e.vie = g.e.vieMax = ENNEMIS[type].vie * (1 + PROFONDEUR.vie * durete(DERNIERE.profondeur)) * DERNIERE.vieEcho[DERNIERE.echos.indexOf(type)]!;
      }
    }
  }

  /** Il attendait seulement qu'on l'allume. */
  private allumerMimes(): void {
    const { p } = this;
    for (const e of p.ennemis) {
      if (e.mort || e.etat !== 'feinte' || Math.hypot(e.x - p.joueur.x, e.y - p.joueur.y) > DERNIERE.mime.portee) continue;
      e.mort = true;
      this.lueurs.push({ x: e.x, y: e.y, t: 0, phase: e.phase });
      p.evenements.push({ type: 'mimeAllume', x: e.x, y: e.y });
    }
  }

  /** Où se tient le k-ième : en couronne autour du Lampiste, puis autour du poteau. */
  private place(k: number): { x: number; y: number } {
    const { joueur: j } = this.p;
    const n = this.compagnons.length;
    if (this.etape === 'adieu') {
      // en demi-cercle, et l'on garde le passage libre au sud
      const a = Math.PI + 0.32 + ((k + 0.5) / n) * (Math.PI - 0.64);
      return { x: DERNIERE.poteau.x + Math.cos(a) * 150, y: DERNIERE.poteau.y + Math.sin(a) * 118 };
    }
    const a = -Math.PI / 2 + ((k + 0.5) / n) * T;
    return { x: j.x + Math.cos(a) * DERNIERE.compagnon.ecart, y: j.y + Math.sin(a) * DERNIERE.compagnon.ecart };
  }

  private marcher(dt: number): void {
    const C = DERNIERE.compagnon;
    const { p } = this;
    const j = p.joueur;
    this.compagnons.forEach((c, k) => {
      c.ox = c.x;
      c.oy = c.y;
      c.t += dt;
      if (c.t < 1.2) return; // le temps de fermer sa porte
      const but = this.place(k);
      let dx = but.x - c.x;
      let dy = but.y - c.y;
      const d = Math.hypot(dx, dy);
      const vers = Math.hypot(j.x - c.x, j.y - c.y);
      // un mur entre nous : il prend la rue
      if (vers > 60 && !vueLibre(c.x, c.y, but.x, but.y, p.obstacles) && p.voieDepuis(c.x, c.y, tmp)) {
        dx = tmp.x * d;
        dy = tmp.y * d;
      }
      const v = d < 6 ? 0 : Math.min(p.stats.vitesse * C.allure * (vers > 420 ? 1.7 : 1), d * 3.4);
      const n = Math.hypot(dx, dy) || 1;
      const q = { x: c.x + (dx / n) * v * dt, y: c.y + (dy / n) * v * dt };
      for (const m of p.obstacles) sortirDuRect(q, 9, m);
      c.x = q.x;
      c.y = q.y;
      c.allure += ((v > 14 ? 1 : 0) - c.allure) * Math.min(1, dt * 8);
      if (Math.abs(dx) > 5 && v > 14) c.sens = Math.sign(dx);
      else if (this.etape === 'adieu') c.sens = c.x > DERNIERE.poteau.x ? -1 : 1;
      this.eclairer(c.x, c.y, this.lumiere, dt);
    });
    for (const l of this.lueurs) this.eclairer(l.x, l.y, DERNIERE.mime.lumiere, dt);
  }

  /** Sa lumière dissipe ce qui s'approche, petit à petit. */
  private eclairer(x: number, y: number, r: number, dt: number): void {
    const { p } = this;
    const C = DERNIERE.compagnon;
    p.grille.autour(x, y, r, (i) => {
      const e = p.ennemis[i]!;
      const d = Math.hypot(e.x - x, e.y - y);
      if (e.mort || e.maitre || e.etat === 'feinte' || d > r) return;
      p.pousser(e, e.x - x, e.y - y, C.poussee * dt);
      p.blesser(e, e.vieMax * (e.type === 'ancien' || e.type === 'porteur' ? C.brulureAncien : C.brulure + DERNIERE.aide.brulure * this.aide) * dt, false);
    });
  }

  /** Plus rien n'attaque. Les ombres se défont, et il reste un poteau vide. */
  private finir(dt: number): void {
    const { p } = this;
    const j = p.joueur;
    for (const e of p.ennemis) {
      e.fige = 1;
      e.delaiMorsure = 1;
    }
    this.defaite -= dt;
    if (this.defaite <= 0) {
      this.defaite = DERNIERE.defaite;
      const e = p.ennemis.find((o) => !o.mort && o.etat !== 'feinte');
      if (e) p.dissiper(e);
    }
    const P = DERNIERE.poteau;
    if (Math.hypot(j.x - P.x, j.y - P.y) < P.rayon) this.pose = Math.min(1, this.pose + dt / P.duree);
    if (this.pose < 1 || this.posee) return;
    this.posee = true;
    p.poserLaLampe();
  }
}
