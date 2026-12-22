import type { TypeEnnemi } from '../donnees/ennemis';
import { calque, ENCRE, FROID, lueur, teinter, type Pinceau } from './outils';

const RES = 2.2;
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

/** `sol` : rayon de l'ombre posée au sol. */
function cuire(l: number, h: number, ax: number, ay: number, dessin: (c: Pinceau) => void, sol = 13): Image {
  const k = calque(l, h, RES);
  k.c.translate(ax, ay);
  k.c.fillStyle = ENCRE;
  k.c.strokeStyle = ENCRE;
  dessin(k.c);
  const lisere = teinter(k.toile, '#ffc67a');
  const nue = document.createElement('canvas');
  nue.width = k.toile.width;
  nue.height = k.toile.height;
  nue.getContext('2d')!.drawImage(k.toile, 0, 0);
  const lune = calque(l, h, RES);
  if (sol > 0) for (const c of [lune.c, k.c]) {
    c.save();
    if (c === lune.c) c.translate(ax, ay);
    else c.globalCompositeOperation = 'destination-over';
    c.fillStyle = 'rgba(4,5,12,0.62)';
    c.beginPath();
    c.ellipse(0, 0, sol, sol * 0.38, 0, 0, T);
    c.fill();
    c.restore();
  }
  lune.c.drawImage(teinter(nue, '#e6eeff'), -0.7, -1.1, l, h);
  lune.c.drawImage(nue, 0, 0, l, h);
  return { encre: k.toile, lisere, lune: lune.toile, ax, ay, l, h };
}

function trait(c: Pinceau, largeur: number, ...pts: number[]): void {
  c.lineWidth = largeur;
  c.beginPath();
  c.moveTo(pts[0]!, pts[1]!);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i]!, pts[i + 1]!);
  c.stroke();
}

/** Rampant : une échine, deux bras trop longs, rien qui ressemble à un visage. */
function rampant(c: Pinceau, p: number): void {
  const o = Math.sin(p * T);
  const q = Math.cos(p * T);
  // bras du fond
  trait(c, 2.2, 6, -9, 12 - o * 3, -13, 15 - o * 5, -1);
  trait(c, 2, -8, -6, -12 + o * 2, -9, -14 + o * 3, 0);
  // échine
  c.beginPath();
  c.moveTo(-17, -1);
  c.quadraticCurveTo(-15, -9, -8, -12 - q);
  c.quadraticCurveTo(-1, -18 - q * 1.4, 7, -13 - q * 0.6);
  c.quadraticCurveTo(14, -14, 17, -8.5);
  c.quadraticCurveTo(17, -4.5, 12, -4.8);
  c.quadraticCurveTo(4, -2, -5, -3);
  c.quadraticCurveTo(-11, 0, -17, -1);
  c.fill();
  // vertèbres
  for (let i = 0; i < 4; i++) {
    const x = -9 + i * 4.6;
    const y = -12.2 - Math.sin((i / 3) * Math.PI) * 3 - q;
    c.beginPath();
    c.moveTo(x - 1.8, y + 1.5);
    c.lineTo(x - 1.2, y - 3.2);
    c.lineTo(x + 1.6, y + 1);
    c.fill();
  }
  // bras de devant, griffes
  const mx = 17 + o * 5;
  trait(c, 2.8, 7, -9, 14 + o * 3, -15, mx, -1.5);
  for (const g of [-2.5, 0, 2.5]) trait(c, 1, mx, -1.5, mx + 3, g * 0.6);
  trait(c, 2.4, -7, -5, -10 - o * 3, -8, -12 - o * 4, 0);
}

/** Fiole d'huile : un flacon ventru, bouché de cire, où dort une petite flamme. */
function fiole(): HTMLCanvasElement {
  const { toile, c } = calque(28, 36, 3);
  c.translate(14, 32);
  c.beginPath();
  c.moveTo(-3.4, -22);
  c.lineTo(-3.4, -17);
  c.bezierCurveTo(-13, -13, -12, 0, -6, 0);
  c.lineTo(6, 0);
  c.bezierCurveTo(12, 0, 13, -13, 3.4, -17);
  c.lineTo(3.4, -22);
  c.closePath();
  c.fillStyle = '#5a2a10';
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = '#ff9d38';
  c.fillRect(-13, -11, 26, 12);
  c.fillStyle = '#ffd27e';
  c.beginPath();
  c.ellipse(0, -11, 11, 2.2, 0, 0, T);
  c.fill();
  c.fillStyle = '#fff3d2';
  c.beginPath();
  c.moveTo(0, -12);
  c.quadraticCurveTo(5, -5, 0, -2);
  c.quadraticCurveTo(-5, -5, 0, -12);
  c.fill();
  c.restore();
  c.strokeStyle = ENCRE;
  c.lineWidth = 2;
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-7.4, -11);
  c.quadraticCurveTo(-8.6, -6, -6.6, -3);
  c.stroke();
  c.fillStyle = '#e9d3a6';
  c.fillRect(-4.6, -26, 9.2, 5);
  c.strokeStyle = ENCRE;
  c.lineWidth = 1.4;
  c.strokeRect(-4.6, -26, 9.2, 5);
  return toile;
}

/** Moucheur : un éteignoir pour tête, une robe de fumée. */
function moucheur(c: Pinceau, p: number, inspire: boolean): void {
  const o = Math.sin(p * T);
  const g = inspire ? 1.22 : 1;
  // robe
  c.beginPath();
  c.moveTo(-5 * g, -29);
  c.quadraticCurveTo(-10 * g, -17, -10 - o * 1.5, -3);
  for (let i = 0; i < 5; i++) {
    const x0 = -10 + i * 4;
    c.quadraticCurveTo(x0 + 1, 3 + Math.sin(p * T + i * 1.6) * 2.4, x0 + 4, -4 + Math.sin(p * T + i) * 1.5);
  }
  c.quadraticCurveTo(10 * g, -17, 5 * g, -29);
  c.fill();
  // bras fins
  if (inspire) {
    trait(c, 1.7, -5, -25, -14, -31, -17, -40);
    trait(c, 1.7, 5, -25, 14, -31, 17, -40);
  } else {
    trait(c, 1.6, -4, -24, -11, -17, -8 - o * 2, -9);
    trait(c, 1.6, 4, -24, 11, -18, 12 + o * 2, -11);
  }
  // éteignoir
  c.beginPath();
  c.moveTo(-10.5 * g, -27);
  c.quadraticCurveTo(-3.5, -34, -1.4, -49);
  c.lineTo(1.4, -49);
  c.quadraticCurveTo(3.5, -34, 10.5 * g, -27);
  c.quadraticCurveTo(0, -23.5, -10.5 * g, -27);
  c.fill();
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(0, -51.5, 2.6, 0, T);
  c.stroke();
  // l'anse
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-3, -40);
  c.quadraticCurveTo(-13, -43, -12, -34);
  c.stroke();
}

/** Le réverbère, éteint. Le Mime copie exactement ce dessin. */
export function reverbere(c: Pinceau): void {
  // socle
  c.beginPath();
  c.moveTo(-8, 1);
  c.lineTo(-7, -4);
  c.lineTo(-4.5, -6);
  c.lineTo(-3, -13);
  c.lineTo(3, -13);
  c.lineTo(4.5, -6);
  c.lineTo(7, -4);
  c.lineTo(8, 1);
  c.fill();
  // fût et bagues
  c.fillRect(-1.6, -62, 3.2, 50);
  for (const y of [-15, -34, -52]) c.fillRect(-3, y, 6, 1.8);
  // barre d'échelle et volutes
  trait(c, 1.5, -9, -55, 9, -55);
  c.lineWidth = 1.2;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(s * 5.5, -58.5, 3.2, 0, T);
    c.stroke();
    c.beginPath();
    c.arc(s * 9, -55, 1.4, 0, T);
    c.fill();
  }
  // lanterne : montants, sans vitres
  c.beginPath();
  c.moveTo(-4.5, -62);
  c.lineTo(4.5, -62);
  c.lineTo(5.5, -64);
  c.lineTo(-5.5, -64);
  c.fill();
  trait(c, 1.2, -4.8, -64, -7.5, -78);
  trait(c, 1.2, 4.8, -64, 7.5, -78);
  trait(c, 0.9, 0, -64, 0, -78);
  c.beginPath();
  c.moveTo(-9.5, -78);
  c.lineTo(9.5, -78);
  c.quadraticCurveTo(4, -82, 2.5, -87);
  c.lineTo(-2.5, -87);
  c.quadraticCurveTo(-4, -82, -9.5, -78);
  c.fill();
  trait(c, 1.3, 0, -87, 0, -93);
  c.beginPath();
  c.arc(0, -90, 1.5, 0, T);
  c.fill();
}

/** Mime éveillé : le fût s'est fendu en pattes, la lanterne en mâchoire. */
function mime(c: Pinceau, p: number, ouverture: number): void {
  const o = Math.sin(p * T);
  const e = ouverture;
  for (let i = 0; i < 5; i++) {
    const s = i / 4 - 0.5;
    const lever = Math.sin(p * T + i * 2.1) * 4 * e;
    c.lineWidth = 2.6 - Math.abs(s);
    c.beginPath();
    c.moveTo(s * 5, -40);
    c.quadraticCurveTo(s * 62 * e, -46 - lever * 1.5, s * 52 * e + o * 1.5, Math.min(0, -lever));
    c.stroke();
  }
  c.save();
  c.translate(0, -38);
  c.rotate(o * 0.1 * e);
  c.beginPath();
  c.moveTo(-4, 4);
  c.quadraticCurveTo(-8, -8, -3, -18);
  c.lineTo(3, -18);
  c.quadraticCurveTo(8, -8, 4, 4);
  c.fill();
  // mâchoire basse
  c.beginPath();
  c.moveTo(-8 - 3 * e, -20);
  c.lineTo(8 + 3 * e, -20);
  c.lineTo(4, -15);
  c.lineTo(-4, -15);
  c.fill();
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(i * 2.9 - 1.1, -20);
    c.lineTo(i * 2.9, -20 - 5 * e);
    c.lineTo(i * 2.9 + 1.1, -20);
    c.fill();
  }
  // toit relevé
  c.translate(0, -24 - 11 * e);
  c.rotate(-0.2 * e + o * 0.05);
  c.beginPath();
  c.moveTo(-12, 0);
  c.lineTo(12, 0);
  c.quadraticCurveTo(5, -5, 2.5, -11);
  c.lineTo(-2.5, -11);
  c.quadraticCurveTo(-5, -5, -12, 0);
  c.fill();
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(i * 3.2 - 1.2, 0);
    c.lineTo(i * 3.2, 5.5 * e);
    c.lineTo(i * 3.2 + 1.2, 0);
    c.fill();
  }
  trait(c, 1.3, 0, -11, 1, -17);
  c.restore();
  trait(c, 1.6, -7, -60, -7 - 4 * e, -70);
  trait(c, 1.6, 7, -60, 7 + 3 * e, -70);
}

const serie = (n: number, f: (p: number) => Image): Image[] => Array.from({ length: n }, (_, i) => f(i / n));

/** Des yeux froids, cuits une fois pour toutes. */
function yeux(dessin: (c: Pinceau) => void): HTMLCanvasElement {
  const k = calque(26, 16, 3);
  k.c.translate(13, 8);
  k.c.globalAlpha = 0.5;
  k.c.drawImage(lueur(64, [[0, 'rgba(120,160,255,0.75)'], [0.4, 'rgba(90,130,240,0.22)'], [1, 'rgba(60,90,200,0)']]), -12, -8, 24, 16);
  k.c.globalAlpha = 1;
  k.c.fillStyle = '#e8f0ff';
  k.c.shadowColor = FROID;
  k.c.shadowBlur = 6;
  dessin(k.c);
  return k.toile;
}

export class Silhouettes {
  readonly rampant = serie(8, (p) => cuire(48, 30, 23, 26, (c) => rampant(c, p)));
  readonly moucheur = serie(6, (p) => cuire(44, 62, 22, 57, (c) => moucheur(c, p, false)));
  readonly moucheurInspire = serie(4, (p) => cuire(44, 62, 22, 57, (c) => moucheur(c, p, true)));
  readonly mime = serie(8, (p) => cuire(76, 92, 38, 88, (c) => mime(c, p, 1)));
  readonly mimeEveil = [0.25, 0.55, 0.85].map((e) => cuire(76, 92, 38, 88, (c) => mime(c, 0.1, e)));
  readonly reverbere = cuire(30, 100, 15, 97, reverbere);
  readonly fiole = fiole();

  readonly yeux: Record<TypeEnnemi, HTMLCanvasElement> = {
    rampant: yeux((c) => {
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse(s * 2.7, 0, 1.35, 1.6, 0, 0, T);
        c.fill();
      }
    }),
    moucheur: yeux((c) => {
      c.beginPath();
      c.ellipse(0, 0, 5.4, 0.95, 0, 0, T);
      c.fill();
    }),
    mime: yeux((c) => {
      c.beginPath();
      c.ellipse(0, 0, 2.6, 3.4, 0, 0, T);
      c.fill();
    }),
  };

  /** Hauteur des yeux au-dessus du sol, et décalage vers l'avant. */
  readonly regard: Record<TypeEnnemi, { x: number; y: number }> = {
    rampant: { x: 12.5, y: -9 },
    moucheur: { x: 1.5, y: -25.5 },
    mime: { x: 0, y: -63 },
  };
}
