/** Ce que montre l'écran, en pas : son coin, sa taille, et la ligne sous les jauges. */
export interface Vue { gx: number; gy: number; l: number; h: number; haut: number }
/** Le bord où s'appuie un médaillon. */
export interface Appui { x: number; y: number; angle: number; mur: 'cote' | 'bout' }

const MARGE = 27;
const ECART = 28;
/** Une lampe se reconnaît à sa tête, pas à son pied ni à sa pointe. */
const TETE = 62;

/** La tête de ce qu'on cherche est-elle vraiment sous les yeux, ni coupée par un bord, ni sous les jauges ? */
export function seVoit(v: Vue, x: number, y: number): boolean {
  return x > v.gx + 10 && x < v.gx + v.l - 10 && y - TETE > v.haut - 6 && y - TETE < v.gy + v.h - 26;
}

/** Où la direction `vers`, prise depuis le joueur, coupe le bord de l'écran. */
export function appuyer(v: Vue, jx: number, jy: number, vers: { x: number; y: number }): Appui {
  const d = Math.hypot(vers.x - jx, vers.y - jy) || 1;
  const ux = (vers.x - jx) / d;
  const uy = (vers.y - jy) / d;
  const kx = ux > 0 ? (v.gx + v.l - MARGE - jx) / ux : ux < 0 ? (v.gx + MARGE - jx) / ux : Infinity;
  const ky = uy > 0 ? (v.gy + v.h - MARGE - 14 - jy) / uy : uy < 0 ? (v.haut + MARGE - jy) / uy : Infinity;
  const portee = Math.max(0, Math.min(kx, ky));
  return { x: jx + ux * portee, y: jy + uy * portee, angle: Math.atan2(uy, ux), mur: kx < ky ? 'cote' : 'bout' };
}

/** La place libre la plus proche le long du même bord, sans jamais sortir de l'écran. */
export function ecarter(v: Vue, a: Appui, prises: readonly { x: number; y: number }[]): { x: number; y: number } {
  const cote = a.mur === 'cote';
  const [min, max] = cote ? [v.haut + MARGE, v.gy + v.h - MARGE - 14] : [v.gx + MARGE, v.gx + v.l - MARGE];
  const poser = (k: number): { x: number; y: number } => (cote ? { x: a.x, y: k } : { x: k, y: a.y });
  const depart = Math.max(min, Math.min(max, cote ? a.y : a.x));
  const libre = (k: number): boolean => k >= min && k <= max && !prises.some((q) => Math.hypot(q.x - poser(k).x, q.y - poser(k).y) < ECART - 1);
  const gene = prises.find((q) => Math.hypot(q.x - poser(depart).x, q.y - poser(depart).y) < ECART - 1);
  if (!gene) return poser(depart);
  const centre = cote ? gene.y : gene.x;
  const s = depart >= centre ? 1 : -1;
  for (let i = 1; i < 12; i++) for (const k of [centre + s * i * ECART, centre - s * i * ECART]) if (libre(k)) return poser(k);
  return poser(depart);
}
