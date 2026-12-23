import type { Rect } from '../moteur/geometrie';
import type { Surface } from './gl/pinceau';
import { calque, lueur, type Pinceau } from './outils';

/** Pixels de carte de lumière par unité du monde. Basse définition : l'agrandissement fait la pénombre. */
export const K = 0.5;
export const RAYON_MAX = 340;

const HALO = lueur(256, [
  // au pied de la flamme, presque blanc : c'est là que les choses ont leur vraie couleur
  [0, 'rgba(255,248,226,1)'], [0.13, 'rgba(255,232,186,1)'], [0.34, 'rgba(255,202,118,0.98)'], [0.62, 'rgba(255,166,78,0.92)'],
  [0.83, 'rgba(238,122,74,0.7)'], [0.95, 'rgba(176,86,116,0.34)'], [1, 'rgba(120,80,160,0)'],
]);
export const POINT = lueur(64, [[0, 'rgba(255,204,120,1)'], [0.45, 'rgba(255,156,70,0.55)'], [1, 'rgba(226,104,80,0)']]);
export const POINT_FROID = lueur(64, [[0, 'rgba(214,240,255,1)'], [0.45, 'rgba(140,204,255,0.5)'], [1, 'rgba(90,150,250,0)']]);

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

/** Peint un halo occulté par les murs dans un calque transparent, déjà vide, dont le centre est la source. */
export function peindreHalo(c: Pinceau, taille: number, x: number, y: number, r: number, murs: readonly Rect[]): void {
  c.setTransform(K, 0, 0, K, taille / 2 - x * K, taille / 2 - y * K);
  c.drawImage(HALO, x - r, y - r, r * 2, r * 2);
  // derrière un mur, l'ambre s'efface : il reste le bleu de la nuit
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  for (const m of murs) if (touche(m, x, y, r)) ombre(c, m, x, y);
}

function vider(c: CanvasRenderingContext2D): void {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
}

export interface Fanal {
  toile: HTMLCanvasElement | Surface;
  taille: number;
  x: number;
  y: number;
}

/** Ce que la scène demande à sa lumière, qu'elle vive sur le canevas ou dans la carte graphique. */
export interface CarteLumiere {
  ouvrir(gx: number, gy: number, l: number, h: number, ambiance: readonly [number, number, number]): void;
  halo(x: number, y: number, r: number, murs: readonly Rect[], force?: number): void;
  /** Halo immobile, cuit une fois (réverbères allumés). */
  cuire(x: number, y: number, r: number, murs: readonly Rect[]): Fanal;
  fanal(f: Fanal, force: number, echelle?: number): void;
  point(x: number, y: number, r: number, force: number, froid?: boolean): void;
  oublier(f: Fanal): void;
}

/** Carte de lumière : la scène est multipliée par elle. Partout une nuit bleue lisible, et de l'ambre posé dessus. */
export class Lumiere implements CarteLumiere {
  readonly toile = document.createElement('canvas');
  private readonly c = this.toile.getContext('2d')!;
  private readonly tampon = calque(RAYON_MAX * 2 * K, RAYON_MAX * 2 * K, 1);
  private gx = 0;
  private gy = 0;

  /** gx, gy, l, h : la fenêtre visible, en unités du monde. */
  ouvrir(gx: number, gy: number, l: number, h: number, [r, v, b]: readonly [number, number, number]): void {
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
    this.c.fillStyle = `rgb(${r},${v},${b})`;
    this.c.fillRect(0, 0, w, hh);
  }

  halo(x: number, y: number, r: number, murs: readonly Rect[], force = 1): void {
    const t = this.tampon.toile.width;
    vider(this.tampon.c);
    peindreHalo(this.tampon.c, t, x, y, Math.min(r, RAYON_MAX), murs);
    this.c.globalAlpha = force;
    this.c.drawImage(this.tampon.toile, (x - this.gx) * K - t / 2, (y - this.gy) * K - t / 2);
    this.c.globalAlpha = 1;
  }

  cuire(x: number, y: number, r: number, murs: readonly Rect[]): Fanal {
    const taille = Math.ceil(r * 2 * K);
    const k = calque(taille, taille, 1);
    peindreHalo(k.c, taille, x, y, r, murs);
    return { toile: k.toile, taille, x, y };
  }

  fanal(f: Fanal, force: number, echelle = 1): void {
    const t = f.taille * echelle;
    this.c.globalAlpha = Math.min(1, force);
    this.c.drawImage(f.toile as HTMLCanvasElement, (f.x - this.gx) * K - t / 2, (f.y - this.gy) * K - t / 2, t, t);
    this.c.globalAlpha = 1;
  }

  point(x: number, y: number, r: number, force: number, froid = false): void {
    if (force <= 0.01) return;
    this.c.globalAlpha = Math.min(1, force);
    this.c.drawImage(froid ? POINT_FROID : POINT, (x - r - this.gx) * K, (y - r - this.gy) * K, r * 2 * K, r * 2 * K);
    this.c.globalAlpha = 1;
  }

  oublier(): void {}

  /** Multiplie la scène par la lumière. ctx est en unités du monde. */
  appliquer(ctx: Pinceau): void {
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(this.toile, this.gx, this.gy, this.toile.width / K, this.toile.height / K);
    ctx.globalCompositeOperation = 'source-over';
  }
}
