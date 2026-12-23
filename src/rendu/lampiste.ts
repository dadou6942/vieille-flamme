import { melanger } from '../moteur/geometrie';
import { ENCRE, type Pinceau } from './outils';
import { FEUILLE, poserMorceau, type Morceau } from './planche';

export interface Pose {
  /** -1 = gauche, 1 = droite. */
  sens: number;
  /** De -1 à 1 : où il en est de son demi-tour. */
  volte?: number;
  marche: number;
  allure: number;
  concentration: number;
  balancier: number;
  repit: number;
  /** Le temps qui passe : il respire. */
  souffle?: number;
  /** Le bout de l'écharpe, point par point, depuis ses pieds. */
  echarpe?: readonly { x: number; y: number }[];
}

/** Unités du monde par unité de la feuille où il est peint. */
const K = 0.93;
/** Ses pieds, sur la feuille. */
const PIED = { x: 27, y: 61 };
/** La canne est peinte au large : on la ramène contre lui. */
const CANNE = { x: -4.5, y: 1 };
/** Où pend la lanterne, au bout de la crosse, tourné vers la droite. */
const CROSSE = { x: (56 - PIED.x) * K + CANNE.x, y: (13.5 - PIED.y) * K + CANNE.y };
const LAMPE = 17;

const saut = (p: Pose): number => Math.abs(Math.cos(p.marche)) * 2.1 * p.allure;
/** Arrêté, il ramène la canne vers lui et la baisse un peu. */
const repli = (p: Pose): { x: number; y: number } => ({ x: -3.5 * p.concentration, y: 2 * p.concentration });

/** Position de la lanterne par rapport aux pieds du Lampiste. */
export function lanterne(p: Pose): { x: number; y: number } {
  const r = repli(p);
  return { x: (CROSSE.x + r.x) * (p.volte ?? p.sens) + Math.sin(p.balancier) * 3.4 * p.sens, y: CROSSE.y + r.y - saut(p) * 0.6 + LAMPE * 0.55 };
}

/** Où l'écharpe se noue, par rapport à ses pieds. */
export const noeud = (p: Pose): { x: number; y: number } => ({ x: -5 * (p.volte ?? p.sens), y: (28.5 - PIED.y) * K - saut(p) });

/** Le bout de l'écharpe, qui file derrière lui. */
function dessinerEcharpe(c: Pinceau, pts: readonly { x: number; y: number }[]): void {
  const tracer = (): void => {
    c.beginPath();
    c.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      c.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
    const z = pts[pts.length - 1]!;
    c.lineTo(z.x, z.y);
    c.stroke();
  };
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  for (const [couleur, large] of [[ENCRE, 7.4], ['#e6dfd2', 5]] as const) {
    c.strokeStyle = couleur;
    c.lineWidth = large;
    tracer();
  }
  // un pli, et des franges
  c.strokeStyle = 'rgba(96,86,110,0.7)';
  c.lineWidth = 0.8;
  tracer();
  const z = pts[pts.length - 1]!;
  const y = pts[pts.length - 2]!;
  const d = Math.hypot(z.x - y.x, z.y - y.y) || 1;
  const ux = (z.x - y.x) / d;
  const uy = (z.y - y.y) / d;
  c.strokeStyle = ENCRE;
  c.lineWidth = 1;
  c.beginPath();
  for (const k of [-1.7, 0, 1.7]) {
    c.moveTo(z.x - uy * k - ux * 1.6, z.y + ux * k - uy * 1.6);
    c.lineTo(z.x - uy * k + ux * 1.4, z.y + ux * k + uy * 1.4);
  }
  c.stroke();
}

/**
 * Le Noctambre, pièce par pièce : les mêmes que dans l'armoire, articulées.
 * `libre` : il a posé sa lampe.
 */
export function dessinerLampiste(c: Pinceau, p: Pose, libre = false): void {
  const pas = Math.sin(p.marche) * p.allure;
  const haut = saut(p);
  const respire = p.souffle === undefined ? 0 : Math.sin(p.souffle * 2.1) * (1 - p.allure);
  const penche = 0.075 * p.allure;

  /** Pose un morceau par son pivot (px, py) sur la feuille ; `dx`, `dy` le déplacent. */
  const poser = (nom: Morceau, px: number, py: number, dx: number, dy: number, tour = 0, ex = 1, ey = 1, k = K): void => {
    c.save();
    c.translate((px - PIED.x) * K + dx, (py - PIED.y) * K + dy);
    if (tour) c.rotate(tour);
    if (ex !== 1 || ey !== 1) c.scale(ex, ey);
    poserMorceau(c, nom, -px * k, -py * k, FEUILLE * k);
    c.restore();
  };

  const v = p.volte ?? p.sens;
  // l'écharpe vit dans la rue : elle ne se retourne pas avec lui
  if (p.echarpe) dessinerEcharpe(c, p.echarpe);
  c.save();
  c.scale(Math.abs(v) < 0.25 ? 0.25 * p.sens : v, 1);
  if (!p.echarpe) dessinerEcharpe(c, [[-5, -30], [-11, -30], [-17, -27 + p.balancier], [-22, -23 + p.balancier * 2]].map(([x, y]) => ({ x: x!, y: y! })));

  // les bottes : l'une se pose quand l'autre se lève
  const leve = Math.cos(p.marche) * p.allure;
  poser('botte', 20, 46, 9.5 + pas * -6.2, 0.6 - Math.max(0, -leve) * 4.2, -leve * -0.34);
  poser('botte', 20, 46, 1 + pas * 6.2, 0.6 - Math.max(0, leve) * 4.2, -leve * 0.34);

  c.save();
  c.rotate(penche);
  // le manteau traîne un peu, et s'ouvre au rythme du pas
  poser('manteau', 26.5, 27, 0, -haut, -0.05 * p.allure + pas * 0.035, 1 + Math.abs(pas) * 0.06 + respire * 0.012, 0.9 - Math.abs(pas) * 0.02);
  poser('tete', 26.5, 29, 0, -haut - 0.4 * respire, -0.03 * p.allure);
  // le chapeau retombe après la tête
  poser('chapeau', 26.5, 20, 0, -haut - 0.4 * respire - Math.abs(Math.cos(p.marche - 0.7)) * 1.3 * p.allure, -0.05 * p.allure + pas * 0.02);
  c.restore();

  const r = repli(p);
  const cy = CANNE.y + r.y - haut * 0.6;
  const tour = pas * 0.05;
  if (!libre) {
    // la lanterne pend à la crosse, toujours d'aplomb
    c.save();
    c.translate(CROSSE.x + r.x, CROSSE.y + r.y - haut * 0.6);
    c.rotate(-Math.sin(p.balancier) * 0.3 * Math.sign(v || 1) * Math.sign(p.sens));
    poserMorceau(c, 'lampe', -LAMPE / 2, -LAMPE * 0.07, LAMPE);
    c.restore();
  }
  poser('canne', 45, 40, CANNE.x + r.x, cy, tour * 0.4);
  poser('bras', 31, 30, melanger(0.4, -2.4, p.concentration) + penche * 26, cy * 0.7 - haut * 0.4, 0.06 + tour);
  c.restore();
}
