import { IDS_OFFRES, MARCHAND, PROCESSION, type IdOffre } from '../donnees/rencontres';
import { Champ } from './champ';
import type { Partie } from './partie';

interface Point { x: number; y: number }

export interface Marcheuse extends Point {
  ox: number;
  oy: number;
  /** Elle est sortie de la Nuit. */
  la: boolean;
}

export interface Procession {
  /** Les pleureuses et, à son rang, le coffret qu'elles portent. */
  file: Marcheuse[];
  /** Coffret encore porté. */
  coffret: boolean;
  /** Cierges rallumés en l'accompagnant, de 0 à 1. */
  cierges: number;
  /** Elle s'efface (0 → 1). */
  efface: number;
  sensX: number;
}

export interface Marchand extends Point {
  offres: IdOffre[];
  /** Il a déjà parlé : il faut s'éloigner pour qu'il recommence. */
  vu: boolean;
}

const PAS_TRACE = 4;
const tmp = { x: 0, y: 0 };

/** Ce qu'on croise dans une nuit : une procession, un marchand, ou les deux. */
export class Rencontres {
  procession: Procession | null = null;
  marchand: Marchand | null = null;
  private debutProcession: number | null = null;
  private debutMarchand: number | null = null;
  private trace: Point[] = [];
  private champ: Champ | null = null;
  private but: Point = { x: 0, y: 0 };
  private parcouru = 0;
  private bloquee = 0;

  constructor(private readonly p: Partie, laquelle: 'procession' | 'marchand' | 'deux' | null) {
    const { alea } = p;
    if (laquelle === 'procession' || laquelle === 'deux') this.debutProcession = alea.entre(PROCESSION.debut[0], PROCESSION.debut[1]);
    if (laquelle === 'marchand' || laquelle === 'deux') this.debutMarchand = alea.entre(MARCHAND.debut[0], MARCHAND.debut[1]);
  }

  avancer(dt: number): void {
    const { temps, gardien, mere } = this.p;
    const calme = !gardien && !mere;
    if (this.debutProcession !== null && temps >= this.debutProcession && calme && this.appeler()) this.debutProcession = null;
    if (this.debutMarchand !== null && temps >= this.debutMarchand && calme) this.installer();
    if (this.procession) this.marcher(this.procession, dt);
    if (this.marchand) this.attendre(this.marchand);
  }

  /** Quand le gardien vient, plus personne ne traîne dehors. */
  congedier(): void {
    this.debutProcession = this.debutMarchand = null;
    this.marchand = null;
    if (this.procession) this.procession.efface = Math.max(this.procession.efface, 0.01);
  }

  // ───────── la procession ─────────

  private appeler(): boolean {
    const { joueur: j, quartier: q, alea } = this.p;
    if (!this.p.trouverPlace(tmp, PROCESSION.distance, PROCESSION.distance + 90)) return false;
    const depart = { ...tmp };
    const ux = (j.x - depart.x) / Math.hypot(j.x - depart.x, j.y - depart.y);
    const uy = (j.y - depart.y) / Math.hypot(j.x - depart.x, j.y - depart.y);
    // elle traverse : son but est de l'autre côté du Lampiste
    const buts = [...q.reverberes, ...q.coffrets]
      .map((b) => ({ x: b.x, y: b.y, d: Math.hypot(b.x - j.x, b.y - j.y) }))
      .filter((b) => b.d > 500)
      .map((b) => ({ ...b, s: ((b.x - j.x) * ux + (b.y - j.y) * uy) / b.d + alea.entre(0, 0.3) }))
      .sort((a, b) => b.s - a.s);
    if (!buts[0]) return false;
    this.but = buts[0];
    if (!this.tracer().direction(depart.x, depart.y, tmp)) return false;
    this.trace = [depart];
    this.parcouru = 0;
    this.procession = {
      file: Array.from({ length: PROCESSION.pleureuses + 1 }, () => ({ ...depart, ox: depart.x, oy: depart.y, la: false })),
      coffret: true, cierges: 0, efface: 0, sensX: 1,
    };
    this.p.evenements.push({ type: 'procession', x: depart.x, y: depart.y });
    return true;
  }

  /** Le chemin vers le but de la procession, autour des murs et des canaux. */
  private tracer(): Champ {
    const { largeur, hauteur } = this.p.quartier;
    this.champ = new Champ(largeur, hauteur, this.p.obstacles, 40, 16);
    this.champ.viser(this.but.x, this.but.y);
    return this.champ;
  }

  /** Une nuit reprise a oublié ce chemin : on le refait. */
  retracer(): void {
    if (this.procession) this.tracer();
  }

  private marcher(k: Procession, dt: number): void {
    const P = PROCESSION;
    if (k.efface > 0) {
      k.efface += dt / 1.6;
      if (k.efface >= 1) this.procession = null;
    }
    const tete = this.trace[this.trace.length - 1]!;
    if (this.champ!.direction(tete.x, tete.y, tmp)) {
      const pas = P.vitesse * dt;
      this.parcouru += pas;
      this.bloquee += pas;
      while (this.bloquee >= PAS_TRACE) {
        this.bloquee -= PAS_TRACE;
        const t = this.trace[this.trace.length - 1]!;
        if (!this.champ!.direction(t.x, t.y, tmp)) break;
        // un virage doux : la file ne marche pas au cordeau
        const avant = this.trace[Math.max(0, this.trace.length - 7)]!;
        const n = Math.hypot(t.x - avant.x, t.y - avant.y) || 1;
        let x = tmp.x * 0.3 + (this.trace.length > 7 ? ((t.x - avant.x) / n) * 0.7 : tmp.x * 0.7);
        let y = tmp.y * 0.3 + (this.trace.length > 7 ? ((t.y - avant.y) / n) * 0.7 : tmp.y * 0.7);
        const m = Math.hypot(x, y) || 1;
        x /= m;
        y /= m;
        this.trace.push({ x: t.x + x * PAS_TRACE, y: t.y + y * PAS_TRACE });
      }
    } else if (!k.efface) k.efface = 0.01;
    if (this.parcouru > P.chemin && !k.efface) k.efface = 0.01;
    const fin = this.trace.length - 1 + this.bloquee / PAS_TRACE;
    k.file.forEach((m, i) => {
      const r = fin - (i * P.ecart) / PAS_TRACE;
      m.ox = m.x;
      m.oy = m.y;
      m.la = r > 0;
      if (!m.la) return;
      const a = this.trace[Math.floor(r)]!;
      const b = this.trace[Math.min(this.trace.length - 1, Math.floor(r) + 1)]!;
      const t = r - Math.floor(r);
      m.x = a.x + (b.x - a.x) * t;
      m.y = a.y + (b.y - a.y) * t;
    });
    const premier = k.file[0]!;
    if (Math.abs(premier.x - premier.ox) > 0.05) k.sensX = Math.sign(premier.x - premier.ox);
    const c = k.file[P.rang]!;
    if (!k.coffret || !c.la || k.efface) return;
    const { joueur: j } = this.p;
    const d = Math.hypot(c.x - j.x, c.y - j.y);
    if (d < P.ramassage) return this.profaner(k);
    if (d > P.escorte) return;
    const avant = Math.floor(k.cierges * P.pleureuses);
    k.cierges = Math.min(1, k.cierges + dt / P.dureeEscorte);
    const rang = Math.floor(k.cierges * P.pleureuses);
    if (rang > avant) this.p.evenements.push({ type: 'cierge', rang, x: c.x, y: c.y });
    if (k.cierges < 1) return;
    // elles l'ont vu les suivre : elles posent le coffret, et s'en vont
    k.coffret = false;
    k.efface = 0.01;
    this.p.coffrets.push({ x: c.x, y: c.y, pris: false });
    this.p.evenements.push({ type: 'offrande', x: c.x, y: c.y });
  }

  private profaner(k: Procession): void {
    const c = k.file[PROCESSION.rang]!;
    k.coffret = false;
    k.efface = 0.01;
    this.p.evenements.push({ type: 'profanation', x: c.x, y: c.y });
    k.file.filter((m, i) => i !== PROCESSION.rang && m.la).slice(0, PROCESSION.veuves).forEach((m) => this.p.faireNaitre('veuve', m.x, m.y));
    this.p.prendreCoffret(c.x, c.y);
  }

  // ───────── le marchand ─────────

  private installer(): void {
    const { joueur: j, quartier: q, alea, refugeDe } = this.p;
    const libres = q.porches.filter((o) => !refugeDe.call(this.p, o.x, o.y)).map((o) => ({ ...o, d: Math.hypot(o.x - j.x, o.y - j.y) })).filter((o) => o.d > 330);
    const proches = libres.filter((o) => o.d < 1000);
    const [porche] = alea.tirer(proches.length ? proches : libres, 1);
    this.debutMarchand = null;
    if (!porche) return;
    this.marchand = { x: porche.x, y: porche.y, offres: alea.tirer(IDS_OFFRES, MARCHAND.offres), vu: false };
    this.p.evenements.push({ type: 'marchand', x: porche.x, y: porche.y });
  }

  private attendre(m: Marchand): void {
    const { joueur: j } = this.p;
    const d = Math.hypot(m.x - j.x, m.y - j.y);
    if (m.vu) {
      if (d > MARCHAND.retour) m.vu = false;
      return;
    }
    if (d > MARCHAND.abord) return;
    m.vu = true;
    this.p.ouvrirEtal(m.offres);
  }
}
