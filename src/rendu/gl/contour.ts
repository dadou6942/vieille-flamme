/**
 * Le contour d'un dessin, en tranches de haut en bas : pour chaque coupe, sa hauteur, son bord gauche et son bord droit, en parts de l'image.
 * Une silhouette n'occupe qu'un tiers de son rectangle : sans cela, la carte graphique peindrait surtout du vide.
 */
export type Contour = readonly number[];

/** Tout le rectangle. */
export const PLEIN: Contour = [0, 0, 1, 1, 0, 1];

const TRANCHES = 4;
/** En deçà, un pixel ne se voit pas (sur 255). */
const RIEN = 1;

/**
 * Cherche le contour d'une image de `l` sur `h` pixels, quatre octets chacun. Il contient tout ce qui se voit, et un pixel de plus autour,
 * que le filtrage mélange. `null` : l'image est vide, ou il n'y a rien à gagner.
 */
export function contourDe(d: Uint8ClampedArray, l: number, h: number): Contour | null {
  const plein = (x: number, y: number): boolean => d[(y * l + x) * 4 + 3]! > RIEN;
  const vide = (y: number): boolean => {
    for (let x = 0; x < l; x++) if (plein(x, y)) return false;
    return true;
  };
  let haut = 0;
  let bas = h - 1;
  while (haut < h && vide(haut)) haut++;
  if (haut === h) return null;
  while (vide(bas)) bas--;
  haut = Math.max(0, haut - 1);
  bas = Math.min(h, bas + 2);
  const coupes = Array.from({ length: TRANCHES + 1 }, (_, i) => haut + ((bas - haut) * i) / TRANCHES);
  const bords = coupes.slice(1).map((fin, i): [number, number] => {
    let g = l;
    let r = 0;
    // une ligne de plus de chaque côté : le filtrage regarde aussi la voisine
    for (let y = Math.max(0, Math.floor(coupes[i]!) - 1); y < Math.min(h, Math.ceil(fin) + 1); y++) {
      for (let x = 0; x < g; x++) if (plein(x, y)) g = x;
      for (let x = l - 1; x >= r; x--) if (plein(x, y)) r = x + 1;
    }
    return r > g ? [Math.max(0, g - 1), Math.min(l, r + 1)] : [l / 2, l / 2];
  });
  // à chaque coupe, le plus large des deux voisins : les tranches se touchent sans trou, et chacune contient sa part
  const forme: number[] = [];
  let surface = 0;
  coupes.forEach((y, i) => {
    const a = bords[Math.max(0, i - 1)]!;
    const b = bords[Math.min(TRANCHES - 1, i)]!;
    forme.push(y / h, Math.min(a[0], b[0]) / l, Math.max(a[1], b[1]) / l);
    if (i) surface += ((forme.at(-1)! - forme.at(-2)! + forme.at(-4)! - forme.at(-5)!) / 2) * (forme.at(-3)! - forme.at(-6)!);
  });
  return surface < 0.94 ? forme : null;
}
