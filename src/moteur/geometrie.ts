export interface Rect {
  x: number;
  y: number;
  l: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export const borner = (v: number, min: number, max: number): number => (v < min ? min : v > max ? max : v);
export const melanger = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Le segment traverse-t-il le rectangle ? (méthode des dalles) */
export function segmentCoupeRect(x0: number, y0: number, x1: number, y1: number, r: Rect): boolean {
  let tMin = 0;
  let tMax = 1;
  const dx = x1 - x0;
  const dy = y1 - y0;
  if (Math.abs(dx) < 1e-9) {
    if (x0 < r.x || x0 > r.x + r.l) return false;
  } else {
    let a = (r.x - x0) / dx;
    let b = (r.x + r.l - x0) / dx;
    if (a > b) [a, b] = [b, a];
    if (a > tMin) tMin = a;
    if (b < tMax) tMax = b;
    if (tMin > tMax) return false;
  }
  if (Math.abs(dy) < 1e-9) {
    if (y0 < r.y || y0 > r.y + r.h) return false;
  } else {
    let a = (r.y - y0) / dy;
    let b = (r.y + r.h - y0) / dy;
    if (a > b) [a, b] = [b, a];
    if (a > tMin) tMin = a;
    if (b < tMax) tMax = b;
    if (tMin > tMax) return false;
  }
  return true;
}

export function vueLibre(x0: number, y0: number, x1: number, y1: number, murs: readonly Rect[]): boolean {
  for (const m of murs) if (segmentCoupeRect(x0, y0, x1, y1, m)) return false;
  return true;
}

export function dansRect(x: number, y: number, r: Rect, marge = 0): boolean {
  return x > r.x - marge && x < r.x + r.l + marge && y > r.y - marge && y < r.y + r.h + marge;
}

/** Repousse un cercle hors d'un rectangle. Modifie p ; renvoie vrai s'il y a eu contact. */
export function sortirDuRect(p: Point, rayon: number, r: Rect): boolean {
  const cx = borner(p.x, r.x, r.x + r.l);
  const cy = borner(p.y, r.y, r.y + r.h);
  const dx = p.x - cx;
  const dy = p.y - cy;
  const d2 = dx * dx + dy * dy;
  if (d2 >= rayon * rayon) return false;
  if (d2 > 1e-9) {
    const d = Math.sqrt(d2);
    p.x = cx + (dx / d) * rayon;
    p.y = cy + (dy / d) * rayon;
    return true;
  }
  // centre à l'intérieur : sortir par le bord le plus proche
  const g = p.x - r.x;
  const dr = r.x + r.l - p.x;
  const ht = p.y - r.y;
  const b = r.y + r.h - p.y;
  const min = Math.min(g, dr, ht, b);
  if (min === g) p.x = r.x - rayon;
  else if (min === dr) p.x = r.x + r.l + rayon;
  else if (min === ht) p.y = r.y - rayon;
  else p.y = r.y + r.h + rayon;
  return true;
}

export function sortirDuRond(p: Point, rayon: number, x: number, y: number, r: number): boolean {
  const dx = p.x - x;
  const dy = p.y - y;
  const min = rayon + r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min) return false;
  const d = Math.sqrt(d2) || 1;
  p.x = x + (dx / d) * min;
  p.y = y + (dy / d) * min;
  return true;
}
