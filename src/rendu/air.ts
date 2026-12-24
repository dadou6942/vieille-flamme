import type { IdLieu } from '../donnees/quartier';
import type { Partie } from '../moteur/partie';
import { ENCRE, lueur, type Pinceau } from './outils';

const T = Math.PI * 2;
type Temps = 'cendre' | 'pluie' | 'suie' | 'aigrette' | 'feuille' | 'neige';

/** Ce qui tombe du ciel, ou monte de la terre, dans chaque quartier. */
const TEMPS: Record<IdLieu, Temps> = { cendres: 'cendre', canaux: 'pluie', gare: 'suie', cloches: 'aigrette', jardins: 'feuille', place: 'neige' };
/** Combien il en tombe. */
const NOMBRE: Record<Temps, number> = { cendre: 46, pluie: 120, suie: 40, aigrette: 20, feuille: 26, neige: 80 };
const FEUILLES = ['#8a5a86', '#c08a62', '#6f6aa6'] as const;
/** Tout près de l'œil : flou, pâle, et plus rapide que la rue. */
const PROCHE = lueur(48, [[0, 'rgba(214,222,250,0.5)'], [0.5, 'rgba(200,212,250,0.3)'], [1, 'rgba(190,204,250,0)']]);

export interface Fenetre { gx: number; gy: number; vl: number; vh: number }

interface Goutte { x: number; y: number; t: number }

interface Oiseau {
  x: number;
  y: number;
  sens: number;
  phase: number;
  /** Avant son prochain saut, ou avant de s'envoler. */
  attente: number;
  vol: number;
  vx: number;
  vy: number;
  haut: number;
}

const CHUTE = 0.26;
const RONDE = 0.5;
const h = (a: number, b: number): number => a + Math.random() * (b - a);

/** L'air d'un quartier : son temps, ses oiseaux, ses papillons de nuit. Rien de tout cela ne compte pour la partie. */
export class Air {
  private readonly temps: Temps;
  private readonly brins = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), v: 0.4 + Math.random(), p: Math.random() * T }));
  private gouttes: Goutte[] = [];
  private oiseaux: Oiseau[] = [];
  private prochain = 5;
  private horloge = 0;
  /** Mouvements réduits : moins de tout, et pas d'envol. */
  calme = false;

  constructor(id: IdLieu) {
    this.temps = TEMPS[id];
  }

  /** Une flaque ou la pluie : le pas laisse un rond dans l'eau. */
  get mouille(): boolean {
    return this.temps === 'pluie';
  }

  vider(): void {
    this.gouttes = [];
    this.oiseaux = [];
    this.prochain = 4;
  }

  /** Un rond dans l'eau, là où l'on pose le pied. */
  rond(x: number, y: number): void {
    this.gouttes.push({ x, y, t: CHUTE });
  }

  avancer(dt: number, v: Fenetre, p: Partie, jx: number, jy: number): void {
    this.horloge += dt;
    if (this.temps === 'pluie') {
      for (const g of this.gouttes) g.t += dt;
      this.gouttes = this.gouttes.filter((g) => g.t < CHUTE + RONDE);
      const voulu = this.calme ? 40 : NOMBRE.pluie;
      for (let i = this.gouttes.length; i < voulu && Math.random() < dt * 60; i++) this.gouttes.push({ x: v.gx + h(-20, v.vl + 20), y: v.gy + h(0, v.vh + 90), t: -Math.random() * 0.4 });
    }
    if (this.calme) return;
    this.poserOiseaux(dt, v, p, jx, jy);
    for (const o of this.oiseaux) this.faireVivre(o, dt, p, jx, jy);
    this.oiseaux = this.oiseaux.filter((o) => o.vol < 2.6 && Math.hypot(o.x - jx, o.y - jy) < 1100);
  }

  /** Une volée se pose hors de vue, plutôt devant lui. */
  private poserOiseaux(dt: number, v: Fenetre, p: Partie, jx: number, jy: number): void {
    // une nuit de chasse, les seuls oiseaux de la rue sont ceux qu'on poursuit
    if (this.oiseaux.length || this.mouille || p.phase !== 'jeu' || p.but?.id === 'chasse') return;
    this.prochain -= dt;
    if (this.prochain > 0) return;
    this.prochain = h(9, 18);
    const { vx, vy } = p.joueur;
    const a = Math.hypot(vx, vy) > 20 ? Math.atan2(vy, vx) + h(-0.6, 0.6) : h(0, T);
    const d = Math.hypot(v.vl * Math.cos(a), v.vh * Math.sin(a)) / 2 + 60;
    const Q = p.quartier;
    const cx = Math.min(Q.largeur - 60, Math.max(60, jx + Math.cos(a) * d));
    const cy = Math.min(Q.hauteur - 60, Math.max(60, jy + Math.sin(a) * d));
    if (Math.abs(cx - jx) < v.vl / 2 + 10 && Math.abs(cy - jy) < v.vh / 2 + 10) return; // contre le bord : on les verrait naître
    for (let i = 0, n = 3 + Math.floor(Math.random() * 4); i < n; i++) {
      const q = p.placeLibre(cx + h(-38, 38), cy + h(-26, 26), 12);
      this.oiseaux.push({ x: q.x, y: q.y, sens: Math.random() < 0.5 ? -1 : 1, phase: h(0, T), attente: h(0.3, 2), vol: 0, vx: 0, vy: 0, haut: 0 });
    }
  }

  private faireVivre(o: Oiseau, dt: number, p: Partie, jx: number, jy: number): void {
    if (o.vol > 0) {
      o.vol += dt;
      const k = Math.min(1, o.vol * 1.6);
      o.x += o.vx * k * dt;
      o.y += o.vy * k * dt;
      o.haut += (60 + 60 * k) * dt;
      return;
    }
    o.attente -= dt;
    let peur = Math.hypot(o.x - jx, o.y - jy) < 122 ? { x: jx, y: jy } : null;
    if (!peur) for (const e of p.ennemis) if (Math.abs(e.x - o.x) < 46 && Math.abs(e.y - o.y) < 46) peur = e;
    if (peur && o.attente < 5) {
      // l'un donne l'alerte, les autres suivent
      const a = Math.atan2(o.y - peur.y, o.x - peur.x) + h(-0.5, 0.5);
      const v = h(130, 190);
      o.vx = Math.cos(a) * v;
      o.vy = Math.sin(a) * v * 0.7;
      o.sens = o.vx < 0 ? -1 : 1;
      o.vol = 0.001;
      for (const q of this.oiseaux) if (!q.vol && Math.hypot(q.x - o.x, q.y - o.y) < 120) q.attente = Math.min(q.attente, h(0, 0.2));
    } else if (o.attente < 0) {
      o.attente = h(0.4, 2.2);
      if (Math.random() < 0.4) o.sens = -o.sens;
      o.x += o.sens * h(2, 7);
    }
  }

  /** Les ronds de la pluie, sur la pierre. */
  sol(c: Pinceau): void {
    if (this.temps !== 'pluie') return;
    c.strokeStyle = '#dff3ff';
    c.lineWidth = 0.9;
    for (const part of [0, 1, 2]) {
      c.globalAlpha = [0.6, 0.34, 0.14][part]!;
      c.beginPath();
      for (const g of this.gouttes) {
        const t = (g.t - CHUTE) / RONDE;
        if (t < part / 3 || t >= (part + 1) / 3) continue;
        const r = 1.5 + 8 * Math.sqrt(t);
        c.moveTo(g.x + r, g.y);
        c.ellipse(g.x, g.y, r, r * 0.42, 0, 0, T);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  /** Les oiseaux, à leur place parmi ce qui se tient debout. */
  debout(visible: (x: number, y: number, r: number) => boolean, ajouter: (y: number, f: (c: Pinceau) => void) => void): void {
    for (const o of this.oiseaux) if (visible(o.x, o.y - o.haut, 16)) ajouter(o.y + (o.vol ? 200 : 0), (c) => this.dessinerOiseau(c, o));
  }

  private dessinerOiseau(c: Pinceau, o: Oiseau): void {
    const part = o.vol ? Math.max(0, 1 - o.vol / 2.4) : 1;
    c.save();
    c.globalAlpha = 0.45 * part;
    c.fillStyle = ENCRE;
    c.beginPath();
    c.ellipse(o.x, o.y + 0.5, 5.2, 2, 0, 0, T);
    c.fill();
    c.globalAlpha = Math.min(1, part * 1.6);
    c.translate(o.x, o.y - o.haut);
    c.scale(o.sens * 1.15, 1.15);
    const bat = Math.sin(this.horloge * 27 + o.phase);
    const pique = !o.vol && Math.sin(this.horloge * 3 + o.phase * 5) > 0.45 ? 1 : 0;
    const plume = '#ffffff';
    const aile = '#b9c8f2';
    c.strokeStyle = ENCRE;
    c.lineWidth = 1.1;
    c.lineJoin = 'round';
    if (o.vol) {
      // les ailes battent, l'une devant, l'autre derrière
      for (const [couleur, k] of [[aile, 0.8], [plume, 1]] as const) {
        c.fillStyle = couleur;
        c.beginPath();
        c.moveTo(2.6, -4);
        c.quadraticCurveTo(1, -5 - bat * 9 * k, -5 * k, -4.5 - bat * 11 * k);
        c.quadraticCurveTo(-4, -4, -2.6, -3.4);
        c.closePath();
        c.stroke();
        c.fill();
      }
    }
    c.fillStyle = plume;
    c.beginPath();
    c.moveTo(-8.5, -3.4 - pique);
    c.quadraticCurveTo(-2, -7.2, 3, -5.4 + pique);
    c.quadraticCurveTo(4.6, -2.4 + pique, 1, -1);
    c.quadraticCurveTo(-3, -0.4, -8.5, -3.4 - pique);
    c.closePath();
    c.stroke();
    c.fill();
    const ty = -7 + pique * 5;
    c.beginPath();
    c.arc(4.6, ty, 1.9, 0, T);
    c.stroke();
    c.fill();
    c.fillStyle = '#e8b98a';
    c.fillRect(6.2, ty - 0.4, 1.8, 0.9);
    if (!o.vol) {
      c.fillStyle = aile;
      c.beginPath();
      c.moveTo(-6.5, -3.6 - pique);
      c.quadraticCurveTo(-1.5, -6, 1.4, -4.6);
      c.quadraticCurveTo(-1, -1.8, -6.5, -3.6 - pique);
      c.fill();
    }
    c.restore();
  }

  /** Ce qui passe devant tout le monde, et prend la lumière en passant. */
  devant(c: Pinceau, v: Fenetre): void {
    const L = v.vl + 60;
    const H = v.vh + 60;
    const place = (q: { x: number; y: number; v: number; p: number }, dx: number, dy: number, loin = 1.12): readonly [number, number] => [
      v.gx - 30 + ((((q.x * L + dx - v.gx * loin) % L) + L) % L), v.gy - 30 + ((((q.y * H + dy - v.gy * loin) % H) + H) % H),
    ];
    const t = this.horloge;
    const n = Math.round(NOMBRE[this.temps] * (this.calme ? 0.45 : 1));
    const brins = this.brins.slice(0, n);
    if (this.temps === 'pluie') {
      c.strokeStyle = '#e2f2ff';
      c.lineWidth = 1.1;
      c.globalAlpha = 0.6;
      c.beginPath();
      for (const g of this.gouttes) {
        if (g.t < 0 || g.t >= CHUTE) continue;
        const u = 1 - g.t / CHUTE;
        c.moveTo(g.x + 34 * u, g.y - 210 * u);
        c.lineTo(g.x + 34 * u + 4, g.y - 210 * u - 24);
      }
      c.stroke();
    } else if (this.temps === 'feuille') {
      brins.forEach((q, i) => {
        const [x, y] = place(q, Math.sin(t * 0.9 * q.v + q.p) * 30 - t * 14, t * 24 * q.v);
        const face = Math.cos(t * 2.4 * q.v + q.p);
        c.fillStyle = FEUILLES[i % 3]!;
        c.beginPath();
        c.ellipse(x, y, 4.4, 0.7 + 2 * Math.abs(face), q.p + Math.sin(t * q.v + q.p) * 1.2, 0, T);
        c.fill();
      });
    } else if (this.temps === 'aigrette') {
      c.strokeStyle = '#eef6ff';
      c.lineWidth = 0.8;
      c.globalAlpha = 0.85;
      c.beginPath();
      for (const q of brins) {
        const [x, y] = place(q, t * 16 * q.v + Math.sin(t * 0.8 + q.p) * 18, -t * 7 * q.v + Math.cos(t * 0.6 + q.p) * 14);
        const a = Math.sin(t * 0.9 + q.p) * 0.5;
        c.moveTo(x, y);
        c.lineTo(x - Math.sin(a) * 4.5, y + Math.cos(a) * 4.5);
        for (let i = -2; i <= 2; i++) {
          c.moveTo(x, y);
          c.lineTo(x + Math.sin(a + i * 0.55) * 3.6, y - Math.cos(a + i * 0.55) * 3.6);
        }
      }
      c.stroke();
    } else {
      const neige = this.temps === 'neige';
      c.fillStyle = neige ? '#f4f8ff' : this.temps === 'suie' ? '#b9b2d2' : '#d6def4';
      c.globalAlpha = neige ? 0.9 : 0.78;
      for (const q of brins) {
        const [x, y] = place(q, Math.sin(t * 0.5 * q.v + q.p) * 22 + (this.temps === 'suie' ? t * 30 * q.v : 0), t * (neige ? 24 : 13) * q.v);
        const r = (neige ? 0.8 : 0.7) + q.v * (neige ? 1.1 : 0.7);
        c.fillRect(x, y, r, r);
      }
    }
    // quelques flocons hors de portée du regard, contre l'œil
    if (this.temps !== 'pluie' && !this.calme) for (const q of this.brins.slice(0, 7)) {
      const [x, y] = place(q, Math.sin(t * 0.4 + q.p) * 40 + t * 9, t * 34 * q.v, 1.7);
      const r = 6 + q.v * 9;
      c.globalAlpha = 0.16;
      c.drawImage(PROCHE, x - r, y - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
  }

  /** Autour d'une lampe allumée, trois papillons de nuit qui n'y croyaient plus. À dessiner en mélange additif. */
  papillons(c: Pinceau, x: number, y: number, graine: number): void {
    if (this.mouille) return;
    c.fillStyle = '#ffd9a0';
    c.globalAlpha = 0.75;
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const t = this.horloge * (1.3 + i * 0.35) + graine * 2.1 + i * 2.4;
      const px = x + Math.sin(t) * (11 + i * 4) + Math.sin(t * 3.7) * 3;
      const py = y + Math.cos(t * 1.4) * (7 + i * 3) + Math.sin(t * 5.1) * 2;
      const a = 0.6 + 2.2 * Math.abs(Math.sin(this.horloge * 19 + i * 2));
      for (const s of [-1, 1]) {
        c.moveTo(px, py + 1);
        c.lineTo(px + s * a, py - 1.8);
        c.lineTo(px + s * a * 0.8, py + 1.6);
        c.closePath();
      }
    }
    c.fill();
    c.globalAlpha = 1;
  }
}
