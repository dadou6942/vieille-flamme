import type { Rect } from '../moteur/geometrie';
import { calque, lueur, type Pinceau } from './outils';

/** Pixels de carte de lumière par unité du monde. Basse définition : l'agrandissement fait la pénombre. */
const K = 0.5;
const RAYON_MAX = 340;

const HALO = lueur(256, [
  [0, 'rgb(255,206,138)'], [0.18, 'rgb(255,184,106)'], [0.42, 'rgb(232,142,70)'], [0.66, 'rgb(178,97,46)'],
  [0.84, 'rgb(116,60,33)'], [0.94, 'rgb(56,30,24)'], [1, 'rgb(0,0,0)'],
]);
const COEUR = lueur(128, [[0, 'rgb(255,226,168)'], [0.55, 'rgb(255,190,108)'], [0.8, 'rgb(214,124,56)'], [1, 'rgb(0,0,0)']]);
const POINT = lueur(64, [[0, 'rgb(255,176,92)'], [0.4, 'rgb(120,64,26)'], [1, 'rgb(0,0,0)']]);
const POINT_FROID = lueur(64, [[0, 'rgb(120,152,226)'], [0.4, 'rgb(44,60,112)'], [1, 'rgb(0,0,0)']]);

/** Trace l'ombre portée d'un rectangle, vue depuis (lx, ly). */
function ombre(c: Pinceau, r: Rect, lx: number, ly: number): void {
  const x1 = r.x + r.l;
  const y1 = r.y + r.h;
  const loin = 6;
  const pan = (ax: number, ay: number, bx: number, by: number): void => {
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.lineTo(bx + (bx - lx) * loin, by + (by - ly) * loin);
    c.lineTo(ax + (ax - lx) * loin, ay + (ay - ly) * loin);
    c.closePath();
    c.fill();
  };
  // seules les faces tournées à l'opposé de la lumière projettent
  if (ly > r.y) pan(r.x, r.y, x1, r.y);
  if (ly < y1) pan(r.x, y1, x1, y1);
  if (lx > r.x) pan(r.x, r.y, r.x, y1);
  if (lx < x1) pan(x1, r.y, x1, y1);
}

const touche = (r: Rect, x: number, y: number, rayon: number): boolean =>
  r.x < x + rayon && r.x + r.l > x - rayon && r.y < y + rayon && r.y + r.h > y - rayon;

/** Peint un halo occulté par les murs dans un calque dont le centre est la source. */
function peindreHalo(c: Pinceau, taille: number, x: number, y: number, r: number, murs: readonly Rect[], coeur: number): void {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#000';
  c.fillRect(0, 0, taille, taille);
  c.setTransform(K, 0, 0, K, taille / 2 - x * K, taille / 2 - y * K);
  c.drawImage(HALO, x - r, y - r, r * 2, r * 2);
  if (coeur > 0) {
    c.globalCompositeOperation = 'lighten';
    c.drawImage(COEUR, x - coeur, y - coeur, coeur * 2, coeur * 2);
    c.globalCompositeOperation = 'source-over';
  }
  for (const m of murs) if (touche(m, x, y, r)) ombre(c, m, x, y);
}

export interface Fanal {
  toile: HTMLCanvasElement;
  taille: number;
  x: number;
  y: number;
}

/** Carte de lumière : la scène est multipliée par elle. Sans flamme, il ne reste que la Nuit. */
export class Lumiere {
  readonly toile = document.createElement('canvas');
  private readonly c = this.toile.getContext('2d')!;
  private readonly tampon = calque(RAYON_MAX * 2 * K, RAYON_MAX * 2 * K, 1);
  private gx = 0;
  private gy = 0;

  /** gx, gy, l, h : la fenêtre visible, en unités du monde. */
  ouvrir(gx: number, gy: number, l: number, h: number, ambiance: string): void {
    const w = Math.ceil(l * K) + 2;
    const hh = Math.ceil(h * K) + 2;
    if (this.toile.width !== w || this.toile.height !== hh) {
      this.toile.width = w;
      this.toile.height = hh;
    }
    // calé sur la grille de pixels pour éviter tout scintillement
    this.gx = Math.floor(gx * K) / K;
    this.gy = Math.floor(gy * K) / K;
    this.c.globalCompositeOperation = 'source-over';
    this.c.globalAlpha = 1;
    this.c.fillStyle = ambiance;
    this.c.fillRect(0, 0, w, hh);
    // le maximum plutôt que la somme : deux feux voisins restent ambre au lieu de blanchir
    this.c.globalCompositeOperation = 'lighten';
  }

  halo(x: number, y: number, r: number, coeur: number, murs: readonly Rect[], force = 1): void {
    const t = this.tampon.toile.width;
    peindreHalo(this.tampon.c, t, x, y, Math.min(r, RAYON_MAX), murs, coeur);
    this.c.globalAlpha = force;
    this.c.drawImage(this.tampon.toile, (x - this.gx) * K - t / 2, (y - this.gy) * K - t / 2);
    this.c.globalAlpha = 1;
  }

  /** Halo immobile, cuit une fois (réverbères allumés). */
  static fanal(x: number, y: number, r: number, murs: readonly Rect[]): Fanal {
    const taille = Math.ceil(r * 2 * K);
    const k = calque(taille, taille, 1);
    peindreHalo(k.c, taille, x, y, r, murs, r * 0.4);
    return { toile: k.toile, taille, x, y };
  }

  fanal(f: Fanal, force: number, echelle = 1): void {
    const t = f.taille * echelle;
    this.c.globalAlpha = Math.min(1, force);
    this.c.drawImage(f.toile, (f.x - this.gx) * K - t / 2, (f.y - this.gy) * K - t / 2, t, t);
    this.c.globalAlpha = 1;
  }

  point(x: number, y: number, r: number, force: number, froid = false): void {
    if (force <= 0.01) return;
    this.c.globalAlpha = Math.min(1, force);
    this.c.drawImage(froid ? POINT_FROID : POINT, (x - r - this.gx) * K, (y - r - this.gy) * K, r * 2 * K, r * 2 * K);
    this.c.globalAlpha = 1;
  }

  /** Multiplie la scène par la lumière. ctx est en unités du monde. */
  appliquer(ctx: Pinceau): void {
    ctx.globalCompositeOperation = 'multiply';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.toile, this.gx, this.gy, this.toile.width / K, this.toile.height / K);
    ctx.globalCompositeOperation = 'source-over';
  }
}
