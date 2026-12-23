import type { Quartier } from '../donnees/quartier';
import { Alea } from '../moteur/alea';
import { melanger } from '../moteur/geometrie';
import type { Regard } from './effets';
import { BUIS, MARBRE, PIERRE_CLAIRE, teindre } from './couleurs';
import type { Lieu } from './lieu';
import { calque, ENCRE, GLOIRE_NUIT, type Pinceau } from './outils';

const T = Math.PI * 2;
const L = 92;
const H = 128;

/** Trois figures de pierre. `leve` : 0 au repos, 1 le bras haut. */
function figure(modele: number, leve: number): HTMLCanvasElement {
  const k = calque(L, H, 2);
  const c = k.c;
  c.translate(L / 2, H - 12);
  const trace = (): void => {
    c.beginPath();
    if (modele === 0) {
      // la voilée
      c.moveTo(-5, -84);
      c.bezierCurveTo(-15, -80, -14, -62, -15, -50);
      c.bezierCurveTo(-16, -32, -19, -14, -21, 0);
      c.quadraticCurveTo(0, 7, 21, 0);
      c.bezierCurveTo(18, -16, 16, -34, 14, -50);
      c.bezierCurveTo(14, -62, 15, -80, 4, -84);
      c.closePath();
    } else if (modele === 1) {
      // l'ange, une aile en moins
      c.moveTo(-9, -66);
      c.bezierCurveTo(-13, -44, -16, -18, -18, 0);
      c.quadraticCurveTo(0, 6, 18, 0);
      c.bezierCurveTo(15, -20, 12, -44, 9, -66);
      c.closePath();
      c.moveTo(6, -64);
      c.bezierCurveTo(18, -86, 34, -88, 38, -98);
      c.bezierCurveTo(42, -72, 34, -44, 16, -24);
      c.closePath();
    } else {
      // le philosophe
      c.moveTo(-12, -68);
      c.bezierCurveTo(-18, -48, -14, -22, -17, 0);
      c.quadraticCurveTo(0, 6, 17, 0);
      c.bezierCurveTo(14, -26, 17, -50, 11, -68);
      c.closePath();
    }
  };
  const membres = (contour: boolean): void => {
    c.beginPath();
    c.ellipse(modele === 2 ? 1 : 0, -78, 8, 10, 0, 0, T);
    c.fill();
    if (contour) c.stroke();
    // le bras qui se lève
    const x1 = -20 - leve * 4;
    const y1 = -50 - leve * 26;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = c.fillStyle;
    c.lineWidth = contour ? 12.5 : 7.5;
    c.beginPath();
    c.moveTo(-9, -62);
    c.lineTo(x1, y1);
    c.lineTo(-12 - leve * 16, -40 - leve * 62);
    c.stroke();
    c.beginPath();
    c.moveTo(9, -62);
    c.lineTo(18, -46);
    c.lineTo(modele === 2 ? 6 : 12, -34);
    c.stroke();
    c.restore();
  };
  // contour d'encre, puis la pierre
  c.fillStyle = ENCRE;
  c.strokeStyle = ENCRE;
  c.lineWidth = 5;
  trace();
  c.stroke();
  membres(true);
  const g = c.createLinearGradient(-20, 0, 22, 0);
  g.addColorStop(0, '#c2cce4');
  g.addColorStop(0.45, '#8c97b4');
  g.addColorStop(1, '#4a546e');
  c.fillStyle = g;
  trace();
  c.fill();
  membres(false);
  // plis et fissures
  c.save();
  trace();
  c.clip();
  c.strokeStyle = 'rgba(10,14,28,0.7)';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = -4; i <= 5; i++) {
    c.moveTo(i * 2, -64);
    c.quadraticCurveTo(i * 2.4 + 2, -32, i * 4.4, 3);
  }
  for (let i = 0; i < 9; i++) {
    c.moveTo(8 + i * 1.6, -60 + i * 4);
    c.lineTo(20, -52 + i * 5);
  }
  c.stroke();
  c.restore();
  c.strokeStyle = 'rgba(10,14,28,0.75)';
  c.lineWidth = 1;
  c.beginPath();
  if (modele === 0) {
    // le voile, sans visage
    c.moveTo(-8, -82);
    c.quadraticCurveTo(0, -70, 8, -82);
    c.moveTo(-9, -72);
    c.quadraticCurveTo(0, -62, 9, -72);
  } else {
    c.moveTo(-3.4, -79);
    c.lineTo(-1.2, -79);
    c.moveTo(2, -79);
    c.lineTo(4.2, -79);
    c.moveTo(-1, -73);
    c.lineTo(2, -73);
  }
  c.moveTo(5, -70);
  c.lineTo(1, -58);
  c.lineTo(6, -48);
  c.stroke();
  return teindre(k.toile, MARBRE);
}

/** Le grand bassin : une vasque, et une nymphe qui n'a plus d'eau à verser. */
function fontaine(): HTMLCanvasElement {
  const k = calque(190, 190, 1.7);
  const c = k.c;
  c.translate(95, 118);
  c.fillStyle = ENCRE;
  c.beginPath();
  c.ellipse(0, 6, 72, 56, 0, 0, T);
  c.fill();
  c.fillStyle = '#6a7592';
  c.beginPath();
  c.ellipse(0, 0, 69, 52, 0, 0, T);
  c.fill();
  c.fillStyle = '#39425a';
  c.beginPath();
  c.ellipse(0, 0, 62, 46, 0, 0, T);
  c.fill();
  c.fillStyle = '#141b32';
  c.beginPath();
  c.ellipse(0, 3, 58, 42, 0, 0, T);
  c.fill();
  c.strokeStyle = ENCRE;
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = 0; i < 26; i++) {
    const t = (i / 26) * T;
    c.moveTo(Math.cos(t) * 62, Math.sin(t) * 46);
    c.lineTo(Math.cos(t) * 69, Math.sin(t) * 52);
  }
  c.stroke();
  c.strokeStyle = 'rgba(190,204,240,0.55)';
  c.lineWidth = 1;
  c.beginPath();
  for (const [x, y, w] of [[-40, 14, 22], [14, 26, 26], [22, -6, 18], [-30, 30, 16], [-46, -4, 12]] as const) {
    c.moveTo(x, y);
    c.quadraticCurveTo(x + w / 2, y - 3, x + w, y);
  }
  c.stroke();
  // la vasque haute
  c.fillStyle = ENCRE;
  c.fillRect(-9, -44, 18, 48);
  c.fillStyle = '#59637e';
  c.fillRect(-6, -42, 12, 44);
  c.fillStyle = ENCRE;
  c.beginPath();
  c.ellipse(0, -44, 34, 13, 0, 0, T);
  c.fill();
  c.fillStyle = '#7f8bab';
  c.beginPath();
  c.ellipse(0, -47, 31, 10.5, 0, 0, T);
  c.fill();
  c.fillStyle = '#1b2340';
  c.beginPath();
  c.ellipse(0, -47, 25, 7.5, 0, 0, T);
  c.fill();
  c.drawImage(figure(1, 0), -23, -112, 46, 64);
  return teindre(k.toile, PIERRE_CLAIRE);
}

/** Une pelouse : le pré, coupé ras, ses bandes de tonte et sa bordure de buis. */
function pelouse(l: number, h: number, graine: number): HTMLCanvasElement {
  const k = calque(l + 12, h + 12, 1.6);
  const c = k.c;
  const a = new Alea(graine);
  c.translate(6, 6);
  c.fillStyle = ENCRE;
  c.beginPath();
  c.roundRect(-4, -4, l + 8, h + 9, 16);
  c.fill();
  c.fillStyle = '#4a5770';
  c.beginPath();
  c.roundRect(0, 0, l, h, 13);
  c.fill();
  c.save();
  c.clip();
  for (let x = -h; x < l; x += 44) {
    c.fillStyle = 'rgba(140,160,190,0.14)';
    c.beginPath();
    c.moveTo(x, h);
    c.lineTo(x + h * 0.6, 0);
    c.lineTo(x + h * 0.6 + 22, 0);
    c.lineTo(x + 22, h);
    c.fill();
  }
  for (let i = 0; i < (l * h) / 90; i++) {
    const clair = a.suivant() < 0.4;
    c.strokeStyle = clair ? 'rgba(176,194,220,0.5)' : 'rgba(14,19,34,0.6)';
    c.lineWidth = 1;
    const x = a.entre(0, l);
    const y = a.entre(0, h);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + a.entre(-1.5, 1.5), y - a.entre(3, 6));
    c.stroke();
  }
  c.restore();
  // des petites boules de buis aux coins
  for (const [x, y] of [[8, 8], [l - 8, 8], [8, h - 8], [l - 8, h - 8]] as const) {
    c.fillStyle = ENCRE;
    c.beginPath();
    c.arc(x, y, 13, 0, T);
    c.fill();
    c.fillStyle = '#56657f';
    c.beginPath();
    c.arc(x - 1.5, y - 2.5, 9.5, 0, T);
    c.fill();
    c.fillStyle = 'rgba(12,16,30,0.55)';
    for (let i = 0; i < 12; i++) {
      c.beginPath();
      c.arc(x + a.entre(-8, 9), y + a.entre(-8, 8), 1.6, 0, T);
      c.fill();
    }
  }
  return teindre(k.toile, BUIS);
}

function socle(): HTMLCanvasElement {
  const k = calque(56, 44, 2);
  const c = k.c;
  c.translate(28, 24);
  c.fillStyle = ENCRE;
  c.fillRect(-23, -13, 46, 30);
  c.fillStyle = '#3d4660';
  c.fillRect(-20, 2, 40, 12);
  c.fillStyle = '#7f8bab';
  c.fillRect(-21, -11, 42, 15);
  c.fillStyle = 'rgba(12,16,30,0.35)';
  c.beginPath();
  c.ellipse(0, -3.5, 14, 4.6, 0, 0, T);
  c.fill();
  c.strokeStyle = ENCRE;
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(-14, 6);
  c.lineTo(14, 6);
  c.moveTo(-9, 10);
  c.lineTo(9, 10);
  c.stroke();
  return teindre(k.toile, PIERRE_CLAIRE);
}

/** Les Hauts Jardins : pelouses, bassin, socles, et celles qui en descendent. */
export class Jardins implements Lieu {
  private readonly pelouses: { toile: HTMLCanvasElement; x: number; y: number; l: number; h: number }[];
  private readonly figures = [0, 1, 2].map((m) => [0, 0.5, 1].map((l) => figure(m, l)));
  private readonly socle = socle();
  private readonly bassin = fontaine();

  constructor(private readonly q: Quartier) {
    this.pelouses = (q.pelouses ?? []).map((p, i) => ({ ...p, toile: pelouse(p.l, p.h, 60 + i) }));
  }

  sol({ c, p, visible }: Regard): void {
    for (const g of this.pelouses) if (visible(g.x + g.l / 2, g.y + g.h / 2, Math.max(g.l, g.h) / 2 + 8)) c.drawImage(g.toile, g.x - 6, g.y - 6, g.l + 12, g.h + 12);
    for (const s of p.statues?.statues ?? []) if (visible(s.x0, s.y0, 34)) c.drawImage(this.socle, s.x0 - 28, s.y0 - 14, 56, 44);
  }

  debout({ p, alpha, visible }: Regard, ajouter: (y: number, f: (c: Pinceau) => void) => void): void {
    for (const r of this.q.ronds) {
      if (r.type === 'fontaine' && visible(r.x, r.y - 20, 110)) ajouter(r.y + 20, (c) => c.drawImage(this.bassin, r.x - 95, r.y - 118, 190, 190));
    }
    (p.statues?.statues ?? []).forEach((s, i) => {
      const x = melanger(s.ox, s.x, alpha);
      const y = melanger(s.oy, s.y, alpha);
      if (!visible(x, y - 50, 80)) return;
      ajouter(y, (c) => {
        const poses = this.figures[i % 3]!;
        const leve = s.geste > 0.86 ? 1 : s.geste > 0 ? 2 : 0;
        c.fillStyle = 'rgba(4,5,12,0.6)';
        c.beginPath();
        c.ellipse(x, y + 1, 21, 8, 0, 0, T);
        c.fill();
        c.save();
        c.translate(x, y);
        c.scale(s.sens, 1);
        // elle ne marche pas : elle glisse, un peu penchée vers toi
        if (s.marche) c.rotate(0.05);
        c.drawImage(poses[leve]!, -L / 2, 12 - H, L, H);
        c.restore();
      });
    });
  }

  lueurs({ c, p, t, visible }: Regard): void {
    for (const s of p.statues?.statues ?? []) {
      if (s.geste <= 0 || !visible(s.x, s.y - 50, 60)) continue;
      c.globalAlpha = 0.5 + 0.3 * Math.sin(t * 20);
      c.drawImage(GLOIRE_NUIT, s.x - 24, s.y - 102, 48, 48);
    }
    c.globalAlpha = 1;
  }
}
