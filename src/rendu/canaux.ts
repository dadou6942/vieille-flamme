import { MAREE } from '../donnees/fleaux';
import type { Bande, Pont, Quartier } from '../donnees/quartier';
import { Alea } from '../moteur/alea';
import type { Danger } from '../moteur/types';
import { borner } from '../moteur/geometrie';
import { cuire, forme, serie, trait, type Image } from './encre';
import type { Regard } from './effets';
import type { Lieu } from './lieu';
import { declarer } from './gl/matiere';
import { PinceauGL } from './gl/pinceau';
import { calque, ENCRE, GLOIRE_FROIDE, type Pinceau } from './outils';

const T = Math.PI * 2;
const RES = 1.6;
const PIERRE = '#cbbcb4';

const agrandir = (b: Bande, m: number): Bande => ({ x: b.x - m, y: b.y - m, l: b.l + m * 2, h: b.h + m * 2 });

interface PontDessine {
  toile: HTMLCanvasElement;
  x: number;
  y: number;
  l: number;
  h: number;
  /** Le parapet du bas passe devant ceux qui traversent. */
  devant: HTMLCanvasElement | null;
  bas: number;
  lanternes: { x: number; y: number }[];
}

/** Un pont de pierre : un tablier bombé, deux parapets, quatre bornes à lanterne froide. */
function batirPont(p: Pont, graine: number): PontDessine {
  const marge = 16;
  const l = p.l + marge * 2;
  const h = p.h + marge * 2 + 12;
  const k = calque(l, h, RES);
  const c = k.c;
  const a = new Alea(graine);
  c.translate(marge, marge);
  const enX = p.sens === 'x';
  // l'arche et son ombre sur l'eau
  c.fillStyle = ENCRE;
  c.fillRect(-4, -4, p.l + 8, p.h + 8);
  if (enX) {
    c.fillStyle = '#6d6278';
    c.fillRect(0, p.h - 2, p.l, 13);
    c.fillStyle = '#0a0f1f';
    c.beginPath();
    c.ellipse(p.l / 2, p.h + 12, p.l * 0.36, 11, 0, Math.PI, T);
    c.fill();
  }
  // le tablier : des dalles en travers
  c.fillStyle = '#b0a09e';
  c.fillRect(0, 0, p.l, p.h);
  const long = enX ? p.l : p.h;
  const large = enX ? p.h : p.l;
  const pas = 13;
  for (let u = 0; u < long; u += pas) {
    let v = 5;
    while (v < large - 5) {
      const q = Math.min(large - 5 - v, a.entre(16, 30));
      const t = 178 + a.entier(34) + Math.sin((u / long) * Math.PI) * 16;
      c.fillStyle = `rgb(${t | 0},${(t - 9) | 0},${(t - 16) | 0})`;
      if (enX) c.fillRect(u + 0.8, v + 0.8, pas - 1.6, q - 1.6);
      else c.fillRect(v + 0.8, u + 0.8, q - 1.6, pas - 1.6);
      if (a.suivant() < 0.4) {
        c.strokeStyle = 'rgba(14,17,32,0.5)';
        c.lineWidth = 0.7;
        c.beginPath();
        for (let i = 0; i < 3; i++) {
          if (enX) c.moveTo(u + 2, v + q - 3 - i * 2.4), c.lineTo(u + pas - 3, v + q - 3 - i * 2.4);
          else c.moveTo(v + 3, u + pas - 3 - i * 2.2), c.lineTo(v + q * 0.6, u + pas - 3 - i * 2.2);
        }
        c.stroke();
      }
      v += q;
    }
  }
  const parapet = (q: Pinceau, x: number, y: number, pl: number, ph: number): void => {
    q.fillStyle = ENCRE;
    q.fillRect(x - 1.5, y - 1.5, pl + 3, ph + 4);
    q.fillStyle = '#7a6e7e';
    q.fillRect(x, y, pl, ph);
    q.fillStyle = PIERRE;
    q.fillRect(x, y, pl, enX ? 3 : ph);
    if (!enX) {
      q.fillStyle = '#7a6e7e';
      q.fillRect(x + 3, y, pl - 3, ph);
    }
  };
  const borne = (q: Pinceau, x: number, y: number): void => {
    q.fillStyle = ENCRE;
    q.fillRect(x - 6.5, y - 14, 13, 18);
    q.fillStyle = '#a3948f';
    q.fillRect(x - 5, y - 12, 10, 14);
    q.fillStyle = PIERRE;
    q.fillRect(x - 6, y - 14, 12, 3.4);
    q.fillStyle = ENCRE;
    q.beginPath();
    q.moveTo(x - 4, y - 14);
    q.lineTo(x, y - 24);
    q.lineTo(x + 4, y - 14);
    q.fill();
  };
  let devant: HTMLCanvasElement | null = null;
  if (enX) {
    parapet(c, -8, -5, p.l + 16, 8);
    borne(c, -8, 2);
    borne(c, p.l + 8, 2);
    const d = calque(l, 34, RES);
    d.c.translate(marge, 26);
    parapet(d.c, -8, -6, p.l + 16, 9);
    borne(d.c, -8, 3);
    borne(d.c, p.l + 8, 3);
    devant = declarer(d.toile, { genre: 'pierre', echelle: RES, lustre: 0.7 });
  } else {
    parapet(c, -4, -8, 7, p.h + 16);
    parapet(c, p.l - 3, -8, 7, p.h + 16);
    for (const x of [-1, p.l + 1]) for (const y of [-6, p.h + 10]) borne(c, x, y);
  }
  const lanternes = enX
    ? [{ x: p.x - 8, y: p.y - 18 }, { x: p.x + p.l + 8, y: p.y - 18 }, { x: p.x - 8, y: p.y + p.h - 20 }, { x: p.x + p.l + 8, y: p.y + p.h - 20 }]
    : [{ x: p.x - 1, y: p.y - 26 }, { x: p.x + p.l + 1, y: p.y - 26 }, { x: p.x - 1, y: p.y + p.h - 10 }, { x: p.x + p.l + 1, y: p.y + p.h - 10 }];
  declarer(k.toile, { genre: 'pierre', echelle: RES, lustre: 0.9 });
  return { toile: k.toile, x: p.x - marge, y: p.y - marge, l, h, devant, bas: p.y + p.h, lanternes };
}

/** Une barque amarrée, vue de haut et de biais. */
const barque = (graine: number): HTMLCanvasElement => {
  const k = calque(96, 40, 2);
  const c = k.c;
  c.translate(48, 20);
  c.fillStyle = ENCRE;
  forme(c, 'M-44 -3 C-30 -14 26 -15 42 -6 C46 -3 46 3 42 6 C26 15 -30 14 -44 3 Z');
  c.fillStyle = '#8a5f4c';
  forme(c, 'M-37 -2 C-26 -9 22 -10 36 -4 C39 -2 39 2 36 4 C22 10 -26 9 -37 2 Z');
  c.fillStyle = ENCRE;
  for (const x of graine % 2 ? [-18, 2, 20] : [-14, 14]) c.fillRect(x, -9, 5, 18);
  c.strokeStyle = PIERRE;
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(-41, -3);
  c.bezierCurveTo(-28, -12, 24, -13, 40, -5.6);
  c.stroke();
  c.strokeStyle = ENCRE;
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-22, 8);
  c.lineTo(24, -15);
  c.stroke();
  return declarer(k.toile, { genre: 'pierre', echelle: 2, lustre: 0.8, force: 4 });
};

/** Une main qui sort de l'eau. `f` : 0 elle affleure, 1 elle se referme. */
const main = (f: number): Image => cuire(44, 60, 22, 52, (c) => {
  const h = 10 + 32 * Math.min(1, f * 1.6);
  const serre = Math.max(0, f - 0.55) * 2;
  c.beginPath();
  c.moveTo(-5, 2);
  c.quadraticCurveTo(-3.6, -h * 0.5, -4.6, -h);
  c.lineTo(4.6, -h);
  c.quadraticCurveTo(4, -h * 0.5, 6, 2);
  c.fill();
  c.beginPath();
  c.ellipse(0, -h - 2, 6.4, 6, 0, 0, T);
  c.fill();
  [-1.7, -0.75, 0, 0.75, 1.7].forEach((a, i) => {
    const l = i === 0 || i === 4 ? 8 : 12;
    const x = Math.sin(a * 0.62) * 7;
    const bx = x + Math.sin(a * 0.5) * l * (1 - serre * 0.6);
    const by = -h - 5 - l * (1 - serre * 0.35);
    trait(c, 2.4, x, -h - 4, bx, by, bx - a * serre * 5, by + serre * 7);
  });
}, 12);

/** L'eau des Canaux, ses ponts, ses barques, et ce qui en sort. */
export class Canaux implements Lieu {
  private readonly ponts: PontDessine[];
  private readonly barques: { x: number; y: number; angle: number; toile: HTMLCanvasElement }[] = [];
  private readonly mains = serie(8, (p) => main(p));

  constructor(private readonly q: Quartier, private readonly eau: HTMLCanvasElement) {
    this.ponts = (q.ponts ?? []).map((p, i) => batirPont(p, 400 + i * 7));
    const a = new Alea(77);
    const modeles = [barque(1), barque(2)];
    for (const e of q.eaux ?? []) {
      const long = Math.max(e.l, e.h);
      for (let u = 90; u < long - 90; u += a.entre(170, 330)) {
        const bord = a.suivant() < 0.5 ? 22 : Math.min(e.l, e.h) - 22;
        const couche = e.l > e.h;
        this.barques.push({ x: e.x + (couche ? u : bord), y: e.y + (couche ? bord : u), angle: (couche ? 0 : Math.PI / 2) + a.entre(-0.1, 0.1), toile: modeles[a.entier(2)]! });
      }
    }
  }

  /** Remplit d'eau l'union de ces bandes. L'eau dérive. */
  private couler(R: Regard, marge: number, alpha: number): void {
    const { c, t, visible } = R;
    const vues = (this.q.eaux ?? []).map((e) => agrandir(e, marge)).filter((e) => visible(e.x + e.l / 2, e.y + e.h / 2, Math.max(e.l, e.h) / 2 + 10));
    if (!vues.length) return;
    c.save();
    c.beginPath();
    for (const e of vues) c.rect(e.x, e.y, e.l, e.h);
    c.clip();
    if (c instanceof PinceauGL) {
      c.eau(R.jx - 560, R.jy - 900, 1120, 1800, alpha);
      c.restore();
      return;
    }
    c.globalAlpha = alpha;
    const derive = (t * 9) % 240;
    const x0 = Math.floor((R.jx - 560) / 240) * 240;
    const y0 = Math.floor((R.jy - 900) / 240) * 240;
    for (let y = y0; y < R.jy + 900; y += 240) for (let x = x0 - 240 + derive; x < R.jx + 560; x += 240) {
      if (visible(x + 120, y + 120, 121)) c.drawImage(this.eau, x, y, 240.6, 240.6);
    }
    c.restore();
  }

  /** Le lit des canaux, et la crue par-dessus les quais. */
  sol(R: Regard): void {
    const { c, p, t, visible } = R;
    const eaux = (this.q.eaux ?? []).filter((e) => visible(e.x + e.l / 2, e.y + e.h / 2, Math.max(e.l, e.h) / 2 + 90));
    // le quai de pierre, puis son ombre
    for (const [m, couleur] of [[13, ENCRE], [11, PIERRE], [7, '#6f6472'], [2.4, ENCRE]] as const) {
      c.fillStyle = couleur;
      for (const e of eaux) {
        const b = agrandir(e, m);
        c.fillRect(b.x, b.y, b.l, b.h);
      }
    }
    this.couler(R, 0, 1);
    for (const b of this.barques) {
      if (!visible(b.x, b.y, 60)) continue;
      c.save();
      c.translate(b.x, b.y + Math.sin(t * 1.3 + b.x) * 1.4);
      c.rotate(b.angle + Math.sin(t * 0.8 + b.y) * 0.03);
      c.drawImage(b.toile, -48, -20, 96, 40);
      c.restore();
    }
    const M = p.maree;
    if (M && (M.niveau > 0.01 || M.annonce > 0)) {
      const large = MAREE.berge * M.niveau + 13;
      // l'écume, d'abord en pointillé : jusqu'ici elle viendra
      if (M.annonce > 0) {
        c.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 5)) * M.annonce;
        c.strokeStyle = '#dfe9ff';
        c.lineWidth = 2.4;
        c.setLineDash([12, 10]);
        this.contour(R, MAREE.berge);
        c.setLineDash([]);
      }
      if (M.niveau > 0.01) {
        c.globalAlpha = 0.9;
        c.strokeStyle = '#c4d6f4';
        c.lineWidth = 5;
        this.contour(R, large);
        this.couler(R, large, 0.62);
      }
      c.globalAlpha = 1;
    }
    for (const q of this.ponts) if (visible(q.x + q.l / 2, q.y + q.h / 2, Math.max(q.l, q.h) / 2)) c.drawImage(q.toile, q.x, q.y, q.l, q.h);
  }

  /** Le bord de l'union, sans les lignes intérieures : on ne garde que ce qui n'est dans aucune autre bande. */
  private contour(R: Regard, marge: number): void {
    const { c, visible } = R;
    const toutes = (this.q.eaux ?? []).map((e) => agrandir(e, marge));
    const dedans = (x: number, y: number, sauf: Bande): boolean => toutes.some((b) => b !== sauf && x > b.x && x < b.x + b.l && y > b.y && y < b.y + b.h);
    const pas = 24;
    c.beginPath();
    for (const b of toutes) {
      if (!visible(b.x + b.l / 2, b.y + b.h / 2, Math.max(b.l, b.h) / 2)) continue;
      const bords: [number, number, number, number][] = [[b.x, b.y, b.l, 0], [b.x, b.y + b.h, b.l, 0], [b.x, b.y, 0, b.h], [b.x + b.l, b.y, 0, b.h]];
      for (const [x, y, l, h] of bords) {
        const n = Math.ceil(Math.max(l, h) / pas);
        for (let i = 0; i < n; i++) {
          const x0 = x + (l * i) / n;
          const y0 = y + (h * i) / n;
          const mx = x0 + l / n / 2;
          const my = y0 + h / n / 2;
          if (!visible(mx, my, pas) || dedans(mx, my, b)) continue;
          c.moveTo(x0, y0);
          c.lineTo(x0 + l / n, y0 + h / n);
        }
      }
    }
    c.stroke();
  }

  /** Les parapets qui passent devant les passants, et les mains. */
  debout({ p, t, visible }: Regard, ajouter: (y: number, f: (c: Pinceau) => void) => void): void {
    for (const d of p.dangers) {
      if (d.genre === 'main' && d.t > 0 && visible(d.x, d.y, d.r + 50)) ajouter(d.y + 6, (c) => this.dessinerMain(c, d, t));
    }
    for (const q of this.ponts) {
      if (!q.devant || !visible(q.x + q.l / 2, q.bas, q.l / 2 + 20)) continue;
      const { devant, x, l, bas } = q;
      ajouter(bas, (c) => c.drawImage(devant, x, bas - 26, l, 34));
    }
  }

  /** Une main par marque : elle affleure, puis se referme. */
  private dessinerMain(c: Pinceau, d: Danger, t: number): void {
    const u = d.frappe ? 1 - borner((d.t - d.delai) / 0.35, 0, 1) * 0.6 : borner(d.t / d.delai, 0, 1) * 0.45;
    const im = this.mains[Math.min(this.mains.length - 1, Math.floor(u * this.mains.length))]!;
    const n = d.r > 60 ? 5 : 1;
    for (let i = 0; i < n; i++) {
      const a = i * 1.9 + d.x;
      const x = d.x + (n > 1 ? Math.cos(a) * d.r * 0.5 : 0);
      const y = d.y + (n > 1 ? Math.sin(a) * d.r * 0.42 : 6);
      c.save();
      c.translate(x + Math.sin(t * 22 + i) * (d.frappe ? 0 : 1.2), y);
      c.scale(i % 2 ? -1.15 : 1.15, 1.15);
      c.drawImage(im.lune, -im.ax, -im.ay, im.l, im.h);
      c.restore();
    }
  }

  lueurs({ c, t, visible }: Regard): void {
    for (const q of this.ponts) {
      if (!visible(q.x + q.l / 2, q.y + q.h / 2, Math.max(q.l, q.h))) continue;
      for (const f of q.lanternes) {
        c.globalAlpha = 0.5 + 0.08 * Math.sin(t * 2 + f.x);
        c.drawImage(GLOIRE_FROIDE, f.x - 13, f.y - 9, 26, 26);
      }
    }
    c.globalAlpha = 1;
  }
}
