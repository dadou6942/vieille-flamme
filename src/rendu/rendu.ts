import { MIME, MOUCHEUR } from '../donnees/ennemis';
import { QUARTIER, REVERBERE } from '../donnees/quartier';
import { borner, melanger } from '../moteur/geometrie';
import type { Partie } from '../moteur/partie';
import type { Ennemi, Evenement } from '../moteur/types';
import { DALLE, Decor } from './decor';
import { dessinerLampiste, lanterne, type Pose } from './lampiste';
import { Lumiere, type Fanal } from './lumiere';
import { AMBRE, AMBRE_CLAIR, FROID, lueur, type Pinceau } from './outils';
import { Particules } from './particules';
import { Silhouettes, type Image } from './silhouettes';

const T = Math.PI * 2;
const MURS = QUARTIER.batiments;

const GLOIRE = lueur(128, [[0, 'rgba(255,236,196,0.95)'], [0.14, 'rgba(255,190,100,0.6)'], [0.45, 'rgba(240,120,40,0.16)'], [1, 'rgba(220,90,20,0)']]);
const GLOIRE_FROIDE = lueur(128, [[0, 'rgba(226,236,255,0.95)'], [0.12, 'rgba(150,182,255,0.55)'], [0.5, 'rgba(80,110,220,0.12)'], [1, 'rgba(60,90,220,0)']]);

/** Clignement du Mime : deux battements rapprochés. Les vraies lueurs, elles, ne cillent pas. */
export function paupiereMime(temps: number, phase: number): number {
  const t = (temps + phase) % MIME.periodeClignement;
  for (const debut of [0, 0.34]) {
    const u = t - debut;
    if (u > 0 && u < 0.24) return Math.abs(u / 0.12 - 1);
  }
  return 1;
}

export interface Pouce {
  actif: boolean;
  x0: number;
  y0: number;
  x: number;
  y: number;
}

export class Rendu {
  private readonly ctx: Pinceau;
  private readonly decor = new Decor();
  private readonly sil = new Silhouettes();
  private readonly lumiere = new Lumiere();
  readonly particules = new Particules();
  private fanaux = new Map<number, Fanal>();
  private cendres = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: 0.4 + Math.random(), p: Math.random() * T }));

  private largeur = 0;
  private hauteur = 0;
  private dpr = 1;
  echelle = 1;
  vl = 400;
  vh = 800;
  private cx = QUARTIER.depart.x;
  private cy = QUARTIER.depart.y;
  private gx = 0;
  private gy = 0;
  private secousse = 0;
  private horloge = 0;
  private pose: Pose = { sens: 1, marche: 0, allure: 0, concentration: 0, balancier: 0, repit: 0 };
  private balancierV = 0;
  /** Assombrissement froid après un coup. */
  private coup = 0;
  /** 0 → 1 : le quartier se rallume après la victoire. */
  private aube = 0;
  private extinction = 0;
  mouvementReduit = false;
  /** Hauteur occupée par les jauges, en pixels : les présages restent dessous. */
  hautLibre = 84;
  /** Montrer les lueurs au bord de l'écran. */
  presages = true;
  /** Décalage vertical du cadre, en part de la hauteur (écran de seuil). */
  cadrage = 0.045;
  /** 2 = tout ; 1 = sans liserés ni ombres longues ; 0 = définition réduite. */
  qualite = 2;

  constructor(private readonly toile: HTMLCanvasElement) {
    this.ctx = toile.getContext('2d', { alpha: false })!;
    this.redimensionner();
  }

  redimensionner(): void {
    this.largeur = this.toile.clientWidth || window.innerWidth;
    this.hauteur = this.toile.clientHeight || window.innerHeight;
    const plafond = this.qualite === 2 ? 2 : this.qualite === 1 ? 1.6 : 1.2;
    this.dpr = Math.min(window.devicePixelRatio || 1, plafond);
    this.toile.width = Math.round(this.largeur * this.dpr);
    this.toile.height = Math.round(this.hauteur * this.dpr);
    this.echelle = Math.min(this.largeur / 400, this.hauteur / 640);
    this.vl = this.largeur / this.echelle;
    this.vh = this.hauteur / this.echelle;
  }

  /** Nouvelle nuit. */
  recommencer(p: Partie): void {
    this.fanaux.clear();
    this.particules.vider();
    this.cx = p.joueur.x;
    this.cy = p.joueur.y + this.vh * this.cadrage;
    this.aube = 0;
    this.extinction = 0;
    this.coup = 0;
    this.secousse = 0;
  }

  recevoir(e: Evenement, p: Partie): void {
    const P = this.particules;
    switch (e.type) {
      case 'mort': {
        const gros = e.ennemi === 'rampant' ? 1 : e.ennemi === 'moucheur' ? 1.6 : 2.6;
        P.gerbe('encre', e.x, e.y - 8 * gros, 5 * gros, 60 * gros, 0.65, 11 * gros * e.taille);
        P.gerbe('braise', e.x, e.y - 8, 3 * gros, 80, 0.5, 3.4);
        break;
      }
      case 'impact':
        P.gerbe('braise', e.x, e.y, 3, 70, 0.32, 3.2);
        break;
      case 'touche': {
        P.gerbe('braise', p.joueur.x, p.joueur.y - 20, e.souffle ? 26 : 12, e.souffle ? 230 : 150, 0.7, 4.6);
        P.gerbe('froid', p.joueur.x, p.joueur.y - 14, e.souffle ? 12 : 5, 130, 0.45, 5);
        this.coup = 1;
        if (!this.mouvementReduit) this.secousse = Math.max(this.secousse, e.souffle ? 9 : 5);
        this.balancierV += (Math.random() - 0.5) * 18;
        break;
      }
      case 'cire':
        P.naitre('braise', e.x, e.y - 10, 0, -40, 0.3, 5);
        break;
      case 'flambee':
        P.gerbe('braise', e.x, e.y - 8, 34, e.r * 2.3, 0.75, 5.5);
        if (!this.mouvementReduit) this.secousse = Math.max(this.secousse, 4);
        break;
      case 'reveilMime':
        P.gerbe('froid', e.x, e.y - 68, 16, 120, 0.6, 5);
        break;
      case 'allume': {
        const r = p.reverberes[e.indice]!;
        P.gerbe('braise', r.x, r.y - 70, 60, 330, 1.4, 6);
        if (!this.mouvementReduit) this.secousse = Math.max(this.secousse, 6);
        break;
      }
      default:
    }
  }

  /** Convertit une position du monde en pixels CSS (utile aux tests). */
  versEcran(x: number, y: number): { x: number; y: number } {
    return { x: (x - this.gx) * this.echelle, y: (y - this.gy) * this.echelle };
  }

  dessiner(p: Partie, alpha: number, dt: number, pouce: Pouce | null): void {
    this.horloge += dt;
    const c = this.ctx;
    const j = p.joueur;
    const jx = melanger(j.ox, j.x, alpha);
    const jy = melanger(j.oy, j.y, alpha);
    this.animer(p, dt, jx, jy);

    // ── cadre
    const s = this.echelle * this.dpr;
    const sx = this.secousse ? (Math.random() - 0.5) * this.secousse : 0;
    const sy = this.secousse ? (Math.random() - 0.5) * this.secousse : 0;
    this.gx = Math.round((this.cx - this.vl / 2 + sx) * s) / s;
    this.gy = Math.round((this.cy - this.vh / 2 + sy) * s) / s;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#0a0d1a';
    c.fillRect(0, 0, this.toile.width, this.toile.height);
    c.setTransform(s, 0, 0, s, -this.gx * s, -this.gy * s);

    // ── scène, en encre et en pierre
    this.dessinerSol(c);
    this.dessinerOmbresPortees(c, p, alpha, jx, jy);
    this.dessinerBatiments(c);
    this.dessinerDebout(c, p, alpha, jx, jy);
    this.particules.dessinerEncre(c);
    this.dessinerCendres(c);

    // ── lumière
    this.eclairer(p, alpha, jx, jy);
    this.lumiere.appliquer(c);

    // ── ce qui brille par soi-même
    c.globalCompositeOperation = 'lighter';
    this.dessinerFenetres(c, p);
    this.dessinerLueurs(c, p);
    this.dessinerYeux(c, p, alpha);
    this.dessinerFeux(c, p, alpha, jx, jy);
    this.particules.dessinerFeux(c);
    c.globalCompositeOperation = 'source-over';
    this.dessinerTenue(c, p);
    c.globalCompositeOperation = 'lighter';
    this.dessinerPresages(c, p, jx, jy);
    c.globalCompositeOperation = 'source-over';

    // ── écran
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.coup > 0.01) {
      const g = c.createRadialGradient(this.largeur / 2, this.hauteur / 2, this.largeur * 0.25, this.largeur / 2, this.hauteur / 2, this.hauteur * 0.62);
      g.addColorStop(0, 'rgba(20,34,90,0)');
      g.addColorStop(1, `rgba(20,34,90,${0.6 * this.coup})`);
      c.fillStyle = g;
      c.fillRect(0, 0, this.largeur, this.hauteur);
    }
    if (pouce?.actif) this.dessinerPouce(c, pouce);
  }

  // ───────────────────────── animation ─────────────────────────

  private animer(p: Partie, dt: number, jx: number, jy: number): void {
    const j = p.joueur;
    const allure = Math.min(1, Math.hypot(j.vx, j.vy) / 90);
    this.pose.allure += (allure - this.pose.allure) * Math.min(1, dt * 12);
    this.pose.marche += dt * 11 * this.pose.allure;
    if (Math.abs(j.vx) > 14) this.pose.sens = Math.sign(j.vx);
    this.pose.concentration = j.concentration;
    this.pose.repit = j.repit;
    this.balancierV += (-this.pose.balancier * 46 - this.balancierV * 3 + Math.sin(this.pose.marche) * 16 * this.pose.allure) * dt;
    this.pose.balancier += this.balancierV * dt;

    this.secousse = Math.max(0, this.secousse - dt * 26);
    this.coup = Math.max(0, this.coup - dt * 2.6);
    if (p.phase === 'victoire') this.aube = Math.min(1, this.aube + dt / 3.2);
    if (p.phase === 'defaite') this.extinction = Math.min(1, this.extinction + dt / 1.3);

    const suivi = Math.min(1, dt * 5);
    this.cx += (jx + j.vx * 0.22 - this.cx) * suivi;
    this.cy += (jy + this.vh * this.cadrage + j.vy * 0.22 - this.cy) * suivi;

    const P = this.particules;
    P.avancer(dt, jx + lanterne(this.pose).x, jy + lanterne(this.pose).y);
    if (p.phase !== 'jeu') return;
    if (Math.random() < dt * 7) {
      const l = lanterne(this.pose);
      P.naitre('braise', jx + l.x, jy + l.y - 4, (Math.random() - 0.5) * 26, -26, 0.9, 2.4);
    }
    // concentrer la lumière : tout revient vers la lanterne
    if (j.concentration > 0.5 && Math.random() < dt * 24 * P.densite) {
      const a = Math.random() * T;
      const r = p.rayonBrulure * (0.8 + Math.random() * 0.3);
      P.naitre('braise', jx + Math.cos(a) * r, jy + Math.sin(a) * r, 0, 0, 0.75, 3.2, true);
    }
    for (const r of p.reverberes) {
      if (r.enCours && Math.random() < dt * 34 * P.densite) {
        const t = Math.random();
        const l = lanterne(this.pose);
        P.naitre('braise', melanger(jx + l.x, r.x, t), melanger(jy + l.y, r.y - 70, t) - Math.sin(t * Math.PI) * 14, (Math.random() - 0.5) * 20, -12, 0.45, 3.4);
      }
      if (r.allume && Math.random() < dt * 3) P.naitre('braise', r.x + (Math.random() - 0.5) * 8, r.y - 76, (Math.random() - 0.5) * 14, -20, 1.3, 2.6);
    }
  }

  // ───────────────────────── scène ─────────────────────────

  private visible(x: number, y: number, l: number, h: number): boolean {
    return x < this.gx + this.vl && x + l > this.gx && y < this.gy + this.vh && y + h > this.gy;
  }

  private dessinerSol(c: Pinceau): void {
    if (this.gx < 0 || this.gy < 0 || this.gx + this.vl > QUARTIER.largeur || this.gy + this.vh > QUARTIER.hauteur) {
      const derive = (this.horloge * 5) % 240;
      for (let y = Math.floor(this.gy / 240) * 240; y < this.gy + this.vh; y += 240) {
        for (let x = Math.floor((this.gx - derive) / 240) * 240 + derive; x < this.gx + this.vl; x += 240) c.drawImage(this.decor.eau, x, y, 240.6, 240.6);
      }
    }
    const x0 = Math.max(0, Math.floor(this.gx / DALLE)) * DALLE;
    const y0 = Math.max(0, Math.floor(this.gy / DALLE)) * DALLE;
    c.save();
    c.beginPath();
    c.rect(0, 0, QUARTIER.largeur, QUARTIER.hauteur);
    c.clip();
    for (let y = y0; y < Math.min(this.gy + this.vh, QUARTIER.hauteur); y += DALLE) {
      for (let x = x0; x < Math.min(this.gx + this.vl, QUARTIER.largeur); x += DALLE) c.drawImage(this.decor.paves, x, y, DALLE + 0.6, DALLE + 0.6);
    }
    c.restore();
    for (const t of this.decor.taches) if (this.visible(t.x, t.y, t.l, t.h)) c.drawImage(t.toile, t.x, t.y, t.l, t.h);
    // le quai : au-delà, l'eau noire
    c.strokeStyle = '#05070f';
    c.lineWidth = 22;
    c.strokeRect(-2, -2, QUARTIER.largeur + 4, QUARTIER.hauteur + 4);
    c.strokeStyle = '#6a7592';
    c.lineWidth = 2;
    c.strokeRect(10, 10, QUARTIER.largeur - 20, QUARTIER.hauteur - 20);
  }

  private dessinerBatiments(c: Pinceau): void {
    for (const d of this.decor.batiments) {
      const { b, marge, toile } = d;
      if (this.visible(b.x - marge, b.y - marge, b.l + marge * 2, b.h + marge * 2)) {
        c.drawImage(toile, b.x - marge, b.y - marge, b.l + marge * 2, b.h + marge * 2);
      }
    }
  }

  /** Les ombres longues qui s'ouvrent en éventail autour de la lanterne. */
  private dessinerOmbresPortees(c: Pinceau, p: Partie, alpha: number, jx: number, jy: number): void {
    c.fillStyle = 'rgba(4,5,12,0.62)';
    const eventail = (x: number, y: number, demi: number, longueur: number, force: number): void => {
      const dx = x - jx;
      const dy = y - jy;
      const d = Math.hypot(dx, dy) || 1;
      if (d > p.halo + 20 || d < 6) return;
      const ux = dx / d;
      const uy = dy / d;
      const L = Math.min(longueur * (0.35 + d / 90), 120);
      c.globalAlpha = force;
      c.beginPath();
      c.moveTo(x - uy * demi, y + ux * demi);
      c.lineTo(x + uy * demi, y - ux * demi);
      c.lineTo(x + ux * L + uy * demi * 1.9, y + uy * L - ux * demi * 1.9);
      c.lineTo(x + ux * L - uy * demi * 1.9, y + uy * L + ux * demi * 1.9);
      c.fill();
    };
    if (this.qualite > 0) {
      for (const e of p.ennemis) {
        if (e.lum < 0.1) continue;
        eventail(melanger(e.ox, e.x, alpha), melanger(e.oy, e.y, alpha), e.type === 'rampant' ? 8 * e.taille : 6, e.type === 'rampant' ? 26 : 60, e.lum);
      }
    }
    for (const r of p.reverberes) eventail(r.x, r.y, 3.4, 90, 1);
    for (const r of QUARTIER.ronds) eventail(r.x, r.y, r.type === 'puits' ? 22 : 5, 90, 1);
    c.globalAlpha = 1;
    // l'ombre du Lampiste, à ses pieds
    c.beginPath();
    c.ellipse(jx, jy + 1, 11, 4.4, 0, 0, T);
    c.fill();
  }

  private dessinerDebout(c: Pinceau, p: Partie, alpha: number, jx: number, jy: number): void {
    type Piece = { y: number; f: () => void };
    const pieces: Piece[] = [];
    for (let i = 0; i < QUARTIER.ronds.length; i++) {
      const r = QUARTIER.ronds[i]!;
      if (!this.visible(r.x - 60, r.y - 122, 120, 140)) continue;
      pieces.push({
        y: r.y + (r.type === 'puits' ? 10 : 0),
        f: () => {
          if (r.type === 'puits') c.drawImage(this.decor.puits, r.x - 38, r.y - 54, 76, 90);
          else c.drawImage(this.decor.arbres[i % this.decor.arbres.length]!, r.x - 60, r.y - 122, 120, 130);
        },
      });
    }
    for (const r of p.reverberes) {
      if (this.visible(r.x - 20, r.y - 100, 40, 110)) pieces.push({ y: r.y, f: () => this.poser(c, this.sil.reverbere, r.x, r.y, 1, 1, r.allume ? 1 : 0.4, 0, 0) });
    }
    for (const e of p.ennemis) {
      const x = melanger(e.ox, e.x, alpha);
      const y = melanger(e.oy, e.y, alpha);
      if (!this.visible(x - 45, y - 95, 90, 105)) continue;
      if (e.lum < 0.03 && e.etat !== 'feinte') continue;
      pieces.push({ y, f: () => this.dessinerOmbre(c, e, x, y, jx, jy) });
    }
    pieces.push({
      y: jy,
      f: () => {
        c.save();
        c.translate(jx, jy);
        if (p.joueur.repit > 0 && p.phase === 'jeu') c.globalAlpha = 0.55 + 0.45 * Math.sin(this.horloge * 40);
        dessinerLampiste(c, this.pose, '#ffb964');
        c.restore();
      },
    });
    pieces.sort((a, b) => a.y - b.y);
    for (const q of pieces) q.f();
    c.globalAlpha = 1;
  }

  private imageDe(e: Ennemi): Image {
    const t = this.horloge;
    if (e.type === 'rampant') {
      const s = this.sil.rampant;
      return s[Math.floor(((t * 1.5 + e.phase) % 1) * s.length)]!;
    }
    if (e.type === 'moucheur') {
      const s = e.etat === 'inspire' || e.etat === 'fonce' ? this.sil.moucheurInspire : this.sil.moucheur;
      return s[Math.floor(((t * 0.9 + e.phase) % 1) * s.length)]!;
    }
    if (e.etat === 'feinte') return this.sil.reverbere;
    if (e.etat === 'reveil') return this.sil.mimeEveil[Math.min(2, Math.floor((e.t / MIME.dureeReveil) * 3))]!;
    return this.sil.mime[Math.floor(((t * 1.4 + e.phase) % 1) * this.sil.mime.length)]!;
  }

  private dessinerOmbre(c: Pinceau, e: Ennemi, x: number, y: number, jx: number, jy: number): void {
    const sens = e.etat === 'feinte' ? 1 : e.dirX < -0.05 ? -1 : 1;
    let dy = 0;
    let penche = 0;
    if (e.type === 'moucheur') {
      dy = Math.sin(this.horloge * 2.6 + e.phase) * 2.5 - 2;
      if (e.etat === 'fonce') penche = 0.5;
      if (e.etat === 'inspire') penche = -0.18 * Math.min(1, e.t / MOUCHEUR.inspiration);
      if (e.etat === 'essouffle') penche = 0.24;
    }
    const d = Math.hypot(jx - x, jy - y) || 1;
    c.globalAlpha = e.etat === 'feinte' ? 1 : e.lum;
    this.poser(c, this.imageDe(e), x, y + dy, sens, e.taille, 1 + e.choc * 1.6, (jx - x) / d, (jy - y) / d, penche);
  }

  /** Pose une silhouette avec un liseré d'ambre du côté de la flamme. */
  private poser(c: Pinceau, im: Image, x: number, y: number, sens: number, taille: number, lisere: number, lx: number, ly: number, penche = 0): void {
    c.save();
    c.translate(x, y);
    if (penche) c.rotate(penche * sens);
    c.scale(sens * taille, taille);
    if (this.qualite > 1 && (lx || ly)) c.drawImage(im.lisere, -im.ax + lx * sens * lisere, -im.ay + ly * lisere, im.l, im.h);
    c.drawImage(im.encre, -im.ax, -im.ay, im.l, im.h);
    c.restore();
  }

  /** Cendres en suspens : invisibles dans le noir, vivantes dans le halo. */
  private dessinerCendres(c: Pinceau): void {
    c.fillStyle = 'rgba(214,222,244,0.75)';
    const l = this.vl + 40;
    const h = this.vh + 40;
    for (const q of this.cendres) {
      const x = (((q.x * l + Math.sin(this.horloge * 0.5 * q.v + q.p) * 22 - this.gx * 1.12) % l) + l) % l;
      const y = (((q.y * h + this.horloge * 13 * q.v - this.gy * 1.12) % h) + h) % h;
      const t = 0.7 + q.v * 0.7;
      c.fillRect(this.gx - 20 + x, this.gy - 20 + y, t, t);
    }
  }

  // ───────────────────────── lumière ─────────────────────────

  private eclairer(p: Partie, alpha: number, jx: number, jy: number): void {
    const L = this.lumiere;
    const part = borner(p.flamme / 100, 0, 1);
    const a = this.aube;
    const mort = 1 - this.extinction;
    const base = (this.presages ? 1 : 1.5) * (0.55 + 0.45 * part) * (0.35 + 0.65 * mort);
    const r = Math.round(melanger(10 * base, 150, a));
    const v = Math.round(melanger(15 * base, 104, a));
    const b = Math.round(melanger(37 * base, 74, a));
    L.ouvrir(this.gx, this.gy, this.vl, this.vh, `rgb(${r},${v},${b})`);

    const vacille = 1 + (Math.sin(this.horloge * 9.1) * 0.5 + Math.sin(this.horloge * 23.7) * 0.3 + Math.sin(this.horloge * 4.3) * 0.4) * (part < 0.3 ? 0.035 : 0.014);
    const l = lanterne(this.pose);
    const conc = p.joueur.concentration;
    if (mort > 0.01) {
      // la source reste au sol, sous la lanterne : le halo dessiné est celui des règles
      L.halo(jx + l.x * 0.4, jy, p.halo * vacille * mort * 1.06, conc > 0.02 ? p.rayonBrulure * 1.25 * conc : 0, MURS, 0.72 + 0.28 * mort);
    }

    // la lueur froide se noie dans l'ambre : la règle est la même pour un réverbère et pour un Mime
    const horsHalo = (x: number, y: number): number => borner((Math.hypot(x - jx, y - jy) - p.halo * 0.75) / 70, 0, 1);
    for (let i = 0; i < p.reverberes.length; i++) {
      const q = p.reverberes[i]!;
      if (q.allume) {
        let f = this.fanaux.get(i);
        if (!f) {
          f = Lumiere.fanal(q.x, q.y, REVERBERE.refuge.rayon * 1.45, MURS);
          this.fanaux.set(i, f);
        }
        const naissance = Math.min(1, q.allumeDepuis * 2.5 + a);
        const reserve = 0.62 + 0.38 * (q.reserve / REVERBERE.refuge.reserve);
        L.fanal(f, naissance * reserve * (1 + Math.sin(this.horloge * 5 + i) * 0.03), 0.6 + 0.4 * naissance);
      } else {
        L.point(q.x, q.y - 30, 62, 0.75 * horsHalo(q.x, q.y), true);
        if (q.progres > 0) L.point(q.x, q.y - 20, 50 + REVERBERE.naissance.rayon * q.progres, 0.25 + q.progres * 0.75);
      }
    }
    for (const e of p.ennemis) {
      if (e.etat === 'feinte') L.point(e.x, e.y - 30, 62, 0.75 * horsHalo(e.x, e.y) * paupiereMime(p.temps, e.phase), true);
    }
    for (const t of p.projectiles) L.point(melanger(t.ox, t.x, alpha), melanger(t.oy, t.y, alpha), 34, 0.8);
    for (const o of p.ondes) L.point(o.x, o.y, o.r * 1.5, 1 - (o.r / o.rMax) * 0.6);
  }

  private dessinerFenetres(c: Pinceau, p: Partie): void {
    const allumes = p.reverberes.filter((r) => r.allume);
    if (allumes.length === 0) return;
    for (const d of this.decor.batiments) {
      if (!this.visible(d.b.x, d.b.y, d.b.l, d.b.h)) continue;
      for (const f of d.fenetres) {
        const x = d.b.x + f.x;
        const y = d.b.y + f.y;
        let force = 0;
        for (const r of allumes) {
          const dist = Math.hypot(r.x - x, r.y - y);
          const portee = 480 + this.aube * 900;
          if (dist > portee) continue;
          // les fenêtres se rallument une à une, en s'éloignant du réverbère
          const retard = 0.5 + (dist / portee) * 3 + f.rang * 2.5;
          const t = p.phase === 'victoire' ? this.aube * 6 : r.allumeDepuis;
          if (f.rang < 0.8 || this.aube > 0) force = Math.max(force, borner((t - retard) * 0.8, 0, 1));
        }
        if (force <= 0) continue;
        c.globalAlpha = force * (0.8 + 0.08 * Math.sin(this.horloge * 3 + f.rang * 40));
        c.fillStyle = '#d98232';
        if (f.ronde) {
          c.beginPath();
          c.arc(x + f.l / 2, y + f.h / 2, f.l / 2, 0, T);
          c.fill();
          c.globalAlpha = force * 0.5;
          c.drawImage(GLOIRE, x + f.l / 2 - 44, y + f.h / 2 - 44, 88, 88);
          continue;
        }
        c.fillRect(x + 0.8, y + f.h * 0.3, f.l / 2 - 1.2, f.h * 0.2);
        c.fillRect(x + f.l / 2 + 0.6, y + f.h * 0.3, f.l / 2 - 1.2, f.h * 0.2);
        c.fillRect(x + 0.8, y + f.h * 0.55, f.l / 2 - 1.2, f.h * 0.42);
        c.fillRect(x + f.l / 2 + 0.6, y + f.h * 0.55, f.l / 2 - 1.2, f.h * 0.42);
        c.globalAlpha = force * 0.4;
        c.drawImage(GLOIRE, x + f.l / 2 - 26, y + f.h / 2 - 26, 52, 52);
      }
    }
    c.globalAlpha = 1;
  }

  /** Lueurs des réverbères : ambre s'ils vivent, froide s'ils attendent. Et celles qui mentent. */
  private dessinerLueurs(c: Pinceau, p: Partie): void {
    const poser = (x: number, y: number, r: number, force: number, froid: boolean): void => {
      if (force <= 0.01 || !this.visible(x - r, y - r, r * 2, r * 2)) return;
      c.globalAlpha = force;
      c.drawImage(froid ? GLOIRE_FROIDE : GLOIRE, x - r, y - r, r * 2, r * 2);
    };
    for (const r of p.reverberes) {
      if (r.allume) {
        const n = 0.92 + Math.sin(this.horloge * 11 + r.x) * 0.05;
        poser(r.x, r.y - 71, 58, n, false);
        poser(r.x, r.y - 71, 15, 1, false);
      } else {
        poser(r.x, r.y - 71, 24, 0.75 * (1 - r.progres), true);
        if (r.progres > 0) poser(r.x, r.y - 71, 14 + 36 * r.progres, Math.min(1, r.progres * 1.3), false);
      }
    }
    for (const e of p.ennemis) {
      if (e.etat === 'feinte') poser(e.x, e.y - 71, 24, 0.75 * paupiereMime(p.temps, e.phase), true);
      else if (e.etat === 'reveil') poser(e.x, e.y - 71, 30, 0.75 * (1 - e.t / MIME.dureeReveil), true);
    }
    c.globalAlpha = 1;
  }

  private dessinerYeux(c: Pinceau, p: Partie, alpha: number): void {
    for (const e of p.ennemis) {
      const cible = e.eclaire && p.phase === 'jeu' ? 1 : 0;
      e.lum += (cible - e.lum) * (cible > e.lum ? 0.2 : 0.14);
      if (e.etat === 'feinte') continue;
      const x = melanger(e.ox, e.x, alpha);
      const y = melanger(e.oy, e.y, alpha);
      if (!this.visible(x - 24, y - 80, 48, 90)) continue;
      const g = this.sil.regard[e.type];
      const sens = e.dirX < -0.05 ? -1 : 1;
      const bat = (this.horloge * 0.35 + e.phase * 3) % 1;
      const paupiere = bat < 0.035 ? 0.1 : 1;
      const ouverture = Math.min(1, e.t * 1.6 + (e.type === 'rampant' ? 0 : 0.4)) * paupiere;
      let taille = e.taille;
      if (e.type === 'moucheur' && e.etat === 'inspire') taille *= 1 + 0.7 * (e.t / MOUCHEUR.inspiration);
      if (e.type === 'mime') taille *= 1.5;
      c.globalAlpha = 1 - e.lum * 0.45;
      const l = 26 * taille;
      const h = 16 * taille * ouverture;
      const penche = e.type === 'moucheur' && e.etat === 'fonce' ? 12 * sens : 0;
      c.drawImage(this.sil.yeux[e.type], x + g.x * sens * e.taille + penche - l / 2, y + g.y * e.taille - h / 2, l, h);
    }
    c.globalAlpha = 1;
  }

  // ───────────────────────── feu ─────────────────────────

  private dessinerFeux(c: Pinceau, p: Partie, alpha: number, jx: number, jy: number): void {
    const j = p.joueur;
    // cire
    for (const q of p.cires) {
      const x = melanger(q.ox, q.x, alpha);
      const y = melanger(q.oy, q.y, alpha);
      if (!this.visible(x - 8, y - 8, 16, 16)) continue;
      const proche = Math.hypot(x - j.x, y - j.y) < p.halo;
      const r = q.valeur > 1 ? 8.5 : 6.5;
      c.globalAlpha = (proche ? 0.95 : 0.4) * Math.min(1, (45 - q.age) / 4);
      c.drawImage(GLOIRE, x - r, y - r, r * 2, r * 2);
      c.fillStyle = AMBRE_CLAIR;
      c.beginPath();
      c.moveTo(x, y - 4);
      c.quadraticCurveTo(x + 3, y, x, y + 2.4);
      c.quadraticCurveTo(x - 3, y, x, y - 4);
      c.fill();
    }
    // braises lancées
    for (const t of p.projectiles) {
      const x = melanger(t.ox, t.x, alpha);
      const y = melanger(t.oy, t.y, alpha) - 12;
      c.globalAlpha = 0.9;
      c.strokeStyle = AMBRE;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - t.vx * 0.05, y - t.vy * 0.05);
      c.stroke();
      c.drawImage(GLOIRE, x - 13, y - 13, 26, 26);
    }
    // ondes de feu
    for (const o of p.ondes) {
      const t = o.r / o.rMax;
      c.globalAlpha = (1 - t) * 0.95;
      c.strokeStyle = AMBRE;
      c.lineWidth = 2 + 8 * (1 - t);
      c.beginPath();
      c.arc(o.x, o.y, o.r, 0, T);
      c.stroke();
      c.lineWidth = 1.4;
      c.beginPath();
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * T + (i % 2) * 0.05;
        const r0 = o.r * (0.72 + (i % 3) * 0.06);
        c.moveTo(o.x + Math.cos(a) * r0, o.y + Math.sin(a) * r0);
        c.lineTo(o.x + Math.cos(a) * o.r * 1.06, o.y + Math.sin(a) * o.r * 1.06);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
    if (this.extinction >= 1) return;

    // cercle qui brûle, quand la lumière se concentre
    if (j.concentration > 0.05 && p.phase !== 'defaite') {
      const r = p.rayonBrulure * (0.7 + 0.3 * j.concentration);
      c.globalAlpha = 0.5 * j.concentration * (j.interrompu > 0 ? 0.4 : 1);
      c.strokeStyle = AMBRE;
      c.lineWidth = 1.2;
      c.beginPath();
      const n = 36;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * T + this.horloge * 0.25;
        const long = 5 + 4 * Math.sin(this.horloge * 7 + i * 2.4);
        c.moveTo(jx + Math.cos(a) * r, jy + Math.sin(a) * r);
        c.lineTo(jx + Math.cos(a) * (r - long), jy + Math.sin(a) * (r - long));
      }
      c.stroke();
    }
    // la flamme elle-même
    const l = lanterne(this.pose);
    const part = borner(p.flamme / 100, 0, 1.4) * (1 - this.extinction);
    const r = (15 + 21 * part) * (1 + 0.05 * Math.sin(this.horloge * 17)) * (1 + 0.25 * j.concentration);
    c.globalAlpha = 0.5 + 0.4 * Math.min(1, part * 1.4);
    c.drawImage(GLOIRE, jx + l.x - r, jy + l.y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  }

  /** Cercle à tenir autour d'un réverbère, gradué comme un cadran. */
  private dessinerTenue(c: Pinceau, p: Partie): void {
    if (!this.presages) return;
    for (const r of p.reverberes) {
      if (r.allume) continue;
      const d = Math.hypot(r.x - p.joueur.x, r.y - p.joueur.y);
      if (d > 260) continue;
      const R = REVERBERE.rayonTenue;
      const presence = borner((260 - d) / 120, 0, 1);
      c.save();
      c.translate(r.x, r.y);
      c.globalAlpha = presence * (r.bloque ? 0.35 + 0.25 * Math.sin(this.horloge * 9) : 0.55);
      c.strokeStyle = FROID;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(0, 0, R, 0, T);
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * T;
        const k = i % 4 === 0 ? 7 : 3.5;
        c.moveTo(Math.cos(a) * R, Math.sin(a) * R);
        c.lineTo(Math.cos(a) * (R + k), Math.sin(a) * (R + k));
      }
      c.stroke();
      if (r.progres > 0) {
        c.globalAlpha = 1;
        c.strokeStyle = AMBRE;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, R + 1, -Math.PI / 2, -Math.PI / 2 + r.progres * T);
        c.stroke();
      }
      c.restore();
    }
  }

  // ───────────────────────── présages ─────────────────────────

  private dessinerPresages(c: Pinceau, p: Partie, jx: number, jy: number): void {
    if (!this.presages || (p.phase !== 'jeu' && p.phase !== 'choix')) return;
    // Moucheur qui inspire : l'air file vers lui, puis la ligne du souffle se dessine.
    for (const e of p.ennemis) {
      if (e.etat !== 'inspire') continue;
      const t = e.t / MOUCHEUR.inspiration;
      const verrou = e.t > MOUCHEUR.inspiration - MOUCHEUR.verrou;
      const y0 = e.y - 24;
      c.strokeStyle = FROID;
      c.lineWidth = 1.1;
      c.globalAlpha = 0.6 * t;
      c.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * T + e.phase;
        const r1 = 46 * (1 - ((t * 2.2 + i * 0.19) % 1)) + 9;
        c.moveTo(e.x + Math.cos(a) * r1, y0 + Math.sin(a) * r1);
        c.lineTo(e.x + Math.cos(a) * (r1 + 9), y0 + Math.sin(a) * (r1 + 9));
      }
      c.stroke();
      const L = MOUCHEUR.vitesseCharge * MOUCHEUR.dureeCharge;
      // le couloir du souffle, gravé en traits qui filent
      c.globalAlpha = verrou ? 0.85 : 0.3 * t;
      c.lineWidth = verrou ? 1.8 : 1.1;
      c.setLineDash([26, 15]);
      c.lineDashOffset = -this.horloge * 260;
      c.beginPath();
      for (let i = -2; i <= 2; i++) {
        c.moveTo(e.x - e.viseY * i * 2.4, e.y - 8 + e.viseX * i * 2.4);
        c.lineTo(e.x + e.viseX * L - e.viseY * i * 8, e.y - 8 + e.viseY * L + e.viseX * i * 8);
      }
      c.stroke();
      c.setLineDash([]);
    }
    // Lueurs au bord de l'écran : réverbères éteints… et Mimes.
    const marge = 26;
    const guide = (x: number, y: number, force: number): void => {
      const haut = this.gy + this.hautLibre / this.echelle;
      if (x > this.gx + 8 && x < this.gx + this.vl - 8 && y - 60 > haut - 40 && y - 60 < this.gy + this.vh - 8) return;
      // point où la direction du réverbère coupe le bord de l'écran
      const d = Math.hypot(x - jx, y - jy) || 1;
      const ux = (x - jx) / d;
      const uy = (y - jy) / d;
      const kx = ux > 0 ? (this.gx + this.vl - marge - jx) / ux : ux < 0 ? (this.gx + marge - jx) / ux : Infinity;
      const ky = uy > 0 ? (this.gy + this.vh - marge - 14 - jy) / uy : uy < 0 ? (haut + marge - jy) / uy : Infinity;
      const portee = Math.max(0, Math.min(kx, ky));
      const ex = jx + ux * portee;
      const ey = jy + uy * portee;
      const f = force * borner(1.25 - d / 2600, 0.45, 1);
      const r = melanger(30, 17, borner(d / 1800, 0, 1));
      c.globalAlpha = f;
      c.drawImage(GLOIRE_FROIDE, ex - r, ey - r, r * 2, r * 2);
      // une aiguille gravée donne la direction exacte
      const a = Math.atan2(y - jy, x - jx);
      c.strokeStyle = FROID;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(ex + Math.cos(a) * 9, ey + Math.sin(a) * 9);
      c.lineTo(ex + Math.cos(a) * 17, ey + Math.sin(a) * 17);
      c.stroke();
    };
    for (const r of p.reverberes) if (!r.allume) guide(r.x, r.y, 0.9);
    for (const e of p.ennemis) {
      if (e.etat === 'feinte' && Math.hypot(e.x - jx, e.y - jy) < MIME.distanceLeurre) guide(e.x, e.y, 0.9 * paupiereMime(p.temps, e.phase));
    }
    c.globalAlpha = 1;
  }

  private dessinerPouce(c: Pinceau, q: Pouce): void {
    c.strokeStyle = 'rgba(169,196,255,0.32)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(q.x0, q.y0, 46, 0, T);
    c.stroke();
    c.fillStyle = 'rgba(255,196,120,0.28)';
    c.beginPath();
    c.arc(q.x, q.y, 17, 0, T);
    c.fill();
  }
}
