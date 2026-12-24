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

/** Distance d'un point à un segment. */
export function ecartSegment(x: number, y: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const t = borner(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(x - x0 - dx * t, y - y0 - dy * t);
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

/** Ce qui reste d'un rectangle une fois ôtés ces trous : des rectangles qui se touchent sans se recouvrir. */
export function creuser(tout: Rect, trous: readonly Rect[]): Rect[] {
  let reste: Rect[] = [tout];
  for (const t of trous) {
    reste = reste.flatMap((r) => {
      const x0 = Math.max(r.x, t.x);
      const y0 = Math.max(r.y, t.y);
      const x1 = Math.min(r.x + r.l, t.x + t.l);
      const y1 = Math.min(r.y + r.h, t.y + t.h);
      if (x1 <= x0 || y1 <= y0) return [r];
      return [
        { x: r.x, y: r.y, l: r.l, h: y0 - r.y }, { x: r.x, y: y1, l: r.l, h: r.y + r.h - y1 },
        { x: r.x, y: y0, l: x0 - r.x, h: y1 - y0 }, { x: x1, y: y0, l: r.x + r.l - x1, h: y1 - y0 },
      ].filter((q) => q.l > 0 && q.h > 0);
    });
  }
  return reste;
}
