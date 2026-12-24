import { DERNIERE } from '../donnees/derniere';
import { Chasse } from '../moteur/chasse';
import { Escorte } from '../moteur/escorte';
import type { Partie } from '../moteur/partie';
import { Siege } from '../moteur/siege';
import type { But } from './guides';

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

/** Un lieu où la nuit nous attend. `vers` : par où passer pour y aller. `part` : ce qui reste d'une flamme qu'on garde. */
export interface Attente { but: But; x: number; y: number; force: number; grand: boolean; vers: { x: number; y: number }; part?: number }

/**
 * Ce que la nuit attend de nous en ce moment, et où : les médaillons ne montrent rien d'autre.
 * Tant qu'il reste quelque chose à faire, il y en a toujours au moins un : c'est ce qui empêche d'être perdu.
 * `alarme` : de 0 à 1, on vient de toucher à la flamme qu'on garde.
 */
export function attentes(p: Partie, jx: number, jy: number, alarme = 0): Attente[] {
  const l: Attente[] = [];
  const dire = (but: But, x: number, y: number, force = 1, grand = true, part?: number, vers = p.versLeBut(x, y)): void => void l.push({ but, x, y, force, grand, vers, part });
  const b = p.but;
  if (b instanceof Escorte) {
    const g = b.garde;
    if (b.etape !== 'rentree') dire('lou', g.x, g.y, 1, true, g.flamme);
    if (b.etape === 'porte') dire('maison', b.maison.x, b.maison.y);
    const r = p.reverberes[p.nbAllumes];
    if (r) dire(p.nbAllumes === p.reverberes.length - 1 ? 'maison' : 'lampe', r.x, r.y, 0.62, false);
  } else if (b instanceof Siege) {
    const g = b.garde;
    if (b.jarre) dire('jarre', b.jarre.x, b.jarre.y);
    dire('candelabre', g.x, g.y - 60, b.jarre && alarme < 0.05 ? 0.75 : 1, !b.jarre, p.nbAllumes ? g.flamme : undefined, p.versLeBut(g.x, g.y));
  } else {
    // la plus proche se voit d'abord ; les deux suivantes restent en retrait. Une pie prise passe avant toutes : sa lampe attend sa flamme
    const pies = b instanceof Chasse ? b.pies : null;
    const reste = p.reverberes.map((r, i) => ({ r, pie: pies?.[i] })).filter(({ r }) => !r.allume)
      .map((q) => ({ ...q, d: Math.hypot((q.pie ?? q.r).x - jx, (q.pie ?? q.r).y - jy) - (q.pie?.etat === 'prise' ? 4000 : 0) })).sort((q, r) => q.d - r.d);
    reste.slice(0, 3).forEach(({ r, pie }, i) => {
      if (pie && pie.etat !== 'prise') dire('pie', pie.x, pie.y, i ? 0.62 : 1, !i);
      else dire('lampe', r.x, r.y, i ? 0.62 : 1, !i);
    });
  }
  if (p.apaisee) dire('lampe', DERNIERE.poteau.x, DERNIERE.poteau.y);
  const grand = p.gardien ?? p.mere;
  if (grand && !grand.e.mort) dire('grand', grand.e.x, grand.e.y, 1, true, undefined, { x: grand.e.x, y: grand.e.y });
  return l;
}
