import { describe, expect, it } from 'vitest';
import { Alea } from '../src/moteur/alea';
import { contourDe, type Contour } from '../src/rendu/gl/contour';

/** Une image transparente, où `plein` dit ce qui se voit. */
function image(l: number, h: number, plein: (x: number, y: number) => boolean): Uint8ClampedArray {
  const d = new Uint8ClampedArray(l * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) if (plein(x, y)) d[(y * l + x) * 4 + 3] = 200;
  return d;
}

/** Bords gauche et droit de la forme à cette hauteur, en pixels. */
function bords(forme: Contour, y: number, l: number, h: number): [number, number] | null {
  for (let i = 3; i < forme.length; i += 3) {
    const [y0, g0, d0, y1, g1, d1] = [forme[i - 3]! * h, forme[i - 2]! * l, forme[i - 1]! * l, forme[i]! * h, forme[i + 1]! * l, forme[i + 2]! * l];
    if (y < y0 || y > y1 || y1 <= y0) continue;
    const t = (y - y0) / (y1 - y0);
    return [g0 + (g1 - g0) * t, d0 + (d1 - d0) * t];
  }
  return null;
}

describe('le contour d’un dessin', () => {
  it('ne coupe jamais rien de ce qui se voit, ni le pixel d’à côté que le filtrage mélange', () => {
    const a = new Alea(12);
    for (let essai = 0; essai < 120; essai++) {
      const l = 8 + Math.floor(a.entre(0, 60));
      const h = 8 + Math.floor(a.entre(0, 60));
      const ronds = Array.from({ length: 1 + Math.floor(a.entre(0, 4)) }, () => ({ x: a.entre(0, l), y: a.entre(0, h), r: a.entre(0.6, 9) }));
      const plein = (x: number, y: number): boolean => ronds.some((o) => Math.hypot(x + 0.5 - o.x, y + 0.5 - o.y) < o.r);
      const forme = contourDe(image(l, h, plein), l, h);
      if (!forme) continue;
      for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
        if (!plein(x, y)) continue;
        // le pixel, et un demi-pixel tout autour
        for (const Y of [Math.max(0, y - 0.5), Math.min(h, y + 1.5)]) {
          const b = bords(forme, Y, l, h);
          expect(b).not.toBeNull();
          expect(b![0]).toBeLessThanOrEqual(Math.max(0, x - 0.5) + 1e-6);
          expect(b![1]).toBeGreaterThanOrEqual(Math.min(l, x + 1.5) - 1e-6);
        }
      }
    }
  });

  it('serre une silhouette, et laisse entière une image pleine ou vide', () => {
    const triangle = contourDe(image(64, 64, (x, y) => y > 10 && Math.abs(x - 32) < (y - 10) / 3), 64, 64)!;
    let aire = 0;
    for (let i = 3; i < triangle.length; i += 3) aire += ((triangle[i + 2]! - triangle[i + 1]! + triangle[i - 1]! - triangle[i - 2]!) / 2) * (triangle[i]! - triangle[i - 3]!);
    expect(aire).toBeLessThan(0.45);
    expect(contourDe(image(32, 32, () => true), 32, 32)).toBeNull();
    expect(contourDe(image(32, 32, () => false), 32, 32)).toBeNull();
  });
});
