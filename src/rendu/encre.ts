import { CARTE, declarer } from './gl/matiere';
import { AMBRE, calque, ENCRE, lueur, NUIT, teinter, type Pinceau } from './outils';

/** Pixels par unité des silhouettes cuites d'avance. */
export const RES = 2.2;
const T = Math.PI * 2;

/** Une image d'animation : silhouette d'encre + ses liserés, ambre dans le halo, lune au-dehors. */
export interface Image {
  encre: HTMLCanvasElement;
  lisere: HTMLCanvasElement;
  /** Tout en un : ombre au sol, liseré de lune, encre. Un seul dessin par ombre hors du halo. */
  lune: HTMLCanvasElement;
  /** Point d'ancrage (pieds) et taille, en unités. */
  ax: number;
  ay: number;
  l: number;
  h: number;
}

/** L'ombre à ses pieds, derrière ce qui est déjà dessiné. */
function poserAuSol(c: Pinceau, sol: number): void {
  c.save();
  c.globalCompositeOperation = 'destination-over';
  c.fillStyle = 'rgba(20,6,40,0.55)';
  c.beginPath();
  c.ellipse(0, 0, sol, sol * 0.38, 0, 0, T);
  c.fill();
  c.restore();
}

/** `sol` : rayon de l'ombre posée au sol. */
export function cuire(l: number, h: number, ax: number, ay: number, dessin: (c: Pinceau) => void, sol = 13): Image {
  const k = calque(l, h, RES);
  k.c.translate(ax, ay);
  k.c.fillStyle = ENCRE;
  k.c.strokeStyle = ENCRE;
  dessin(k.c);
  const lisere = teinter(k.toile, '#ffc67a');
  if (CARTE.active) {
    // la carte graphique allume elle-même le bord des silhouettes, du côté de chaque lampe
    if (sol > 0) poserAuSol(k.c, sol);
    declarer(k.toile, { genre: 'corps', echelle: RES });
    return { encre: k.toile, lisere, lune: k.toile, ax, ay, l, h };
  }
  const nue = document.createElement('canvas');
  nue.width = k.toile.width;
  nue.height = k.toile.height;
  nue.getContext('2d')!.drawImage(k.toile, 0, 0);
  const lune = calque(l, h, RES);
  if (sol > 0) for (const c of [lune.c, k.c]) {
    if (c === lune.c) c.translate(ax, ay);
    poserAuSol(c, sol);
    if (c === lune.c) c.translate(-ax, -ay);
  }
  lune.c.drawImage(teinter(nue, '#e6eeff'), -0.7, -1.1, l, h);
  lune.c.drawImage(nue, 0, 0, l, h);
  return { encre: k.toile, lisere, lune: lune.toile, ax, ay, l, h };
}

export function trait(c: Pinceau, largeur: number, ...pts: number[]): void {
  c.lineWidth = largeur;
  c.beginPath();
  c.moveTo(pts[0]!, pts[1]!);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i]!, pts[i + 1]!);
  c.stroke();
}

/** Remplit un tracé écrit comme dans un SVG. */
export const forme = (c: Pinceau, d: string): void => c.fill(new Path2D(d));

export const serie = <I>(n: number, f: (p: number) => I): I[] => Array.from({ length: n }, (_, i) => f(i / n));

/** Des yeux froids, cuits une fois pour toutes. `braise` : une flamme s'y reflète. */
export function yeux(dessin: (c: Pinceau) => void, braise = false): HTMLCanvasElement {
  const k = calque(26, 16, 3);
  k.c.translate(13, 8);
  k.c.globalAlpha = 0.5;
  const halo = braise ? ['rgba(255,150,60,0.9)', 'rgba(240,96,20,0.34)', 'rgba(200,60,0,0)'] : ['rgba(172,110,255,0.85)', 'rgba(140,70,240,0.28)', 'rgba(90,40,200,0)'];
  k.c.drawImage(lueur(64, [[0, halo[0]!], [0.4, halo[1]!], [1, halo[2]!]]), -12, -8, 24, 16);
  k.c.globalAlpha = 1;
  k.c.fillStyle = braise ? '#fff0d0' : '#f3eaff';
  k.c.shadowColor = braise ? AMBRE : NUIT;
  k.c.shadowBlur = 6;
  dessin(k.c);
  return k.toile;
}
