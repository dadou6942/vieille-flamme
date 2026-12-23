/** Lit une couleur CSS (#rgb, #rrggbb, #rrggbbaa, rgb(), rgba()) : rouge, vert, bleu de 0 à 255, puis l'alpha de 0 à 1. */
export type Quatre = readonly [number, number, number, number];

const LUES = new Map<string, Quatre>();

function lire(s: string): Quatre {
  if (s[0] === '#') {
    const court = s.length <= 5;
    const n = (i: number): number => (court ? parseInt(s[i + 1]!, 16) * 17 : parseInt(s.slice(1 + i * 2, 3 + i * 2), 16));
    const alpha = s.length === 5 || s.length === 9;
    return [n(0), n(1), n(2), alpha ? n(3) / 255 : 1];
  }
  const v = /^rgba?\(([^)]+)\)$/.exec(s)?.[1]?.split(/[\s,/]+/).filter(Boolean).map(Number);
  if (!v || v.length < 3 || v.some(Number.isNaN)) throw new Error(`Couleur illisible : ${s}`);
  return [v[0]!, v[1]!, v[2]!, v[3] ?? 1];
}

export function couleur(s: string): Quatre {
  let v = LUES.get(s);
  if (!v) {
    if (LUES.size > 3000) LUES.clear(); // les teintes calculées à chaque image
    v = lire(s);
    LUES.set(s, v);
  }
  return v;
}

const octet = (v: number): number => (v <= 0 ? 0 : v >= 255 ? 255 : (v + 0.5) | 0);

/** Couleur prémultipliée, rangée dans un entier (petit-boutiste, comme la lit la carte). */
export function ranger([r, v, b, a]: Quatre, force: number): number {
  const k = a * force;
  return (octet(r * k) | (octet(v * k) << 8) | (octet(b * k) << 16) | (octet(255 * k) << 24)) >>> 0;
}
