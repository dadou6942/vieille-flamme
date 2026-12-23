import type { Batiment, Quartier } from '../donnees/quartier';
import { Alea } from '../moteur/alea';
import { beffroi, gare, haie, muret, serre, wagon } from './batisses';
import { BUIS, GRAVIER, HERBE, lavis, PALETTES, PIERRE_CLAIRE, teindre, type Palette } from './couleurs';
import { CARTE, declarer, type Pan } from './gl/matiere';
import { calque, ENCRE, type Pinceau } from './outils';

/** Pixels par unité. La carte graphique porte plus fin sans peiner. */
let RES = 1.6;
const T = Math.PI * 2;

export interface Fenetre {
  x: number;
  y: number;
  l: number;
  h: number;
  /** Ordre d'allumage, 0 → 1. */
  rang: number;
  /** Rosace. */
  ronde?: boolean;
}

export interface BatimentDessine {
  b: Batiment;
  toile: HTMLCanvasElement;
  marge: number;
  fenetres: Fenetre[];
}

/** Trait de graveur : une ligne qui tremble à peine. */
function gravure(c: Pinceau, a: Alea, x0: number, y0: number, x1: number, y1: number, tremble = 0.5): void {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14));
  c.beginPath();
  c.moveTo(x0, y0);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    c.lineTo(x0 + (x1 - x0) * t + a.entre(-tremble, tremble), y0 + (y1 - y0) * t + a.entre(-tremble, tremble));
  }
  c.stroke();
}

export const DALLE = 480;

/** Pavés gravés en queue de paon, raccordés sur les quatre bords. */
export function dalleDePaves({ pierres, joint }: Palette): HTMLCanvasElement {
  const k = calque(DALLE, DALLE, RES);
  const c = k.c;
  c.fillStyle = joint;
  c.fillRect(0, 0, DALLE, DALLE);
  const L = 96;
  const H = 40;
  const R = 58;
  const colonnes = DALLE / L;
  const rangs = DALLE / H;
  for (let r = -1; r <= rangs + 2; r++) {
    for (let i = -1; i <= colonnes; i++) {
      const cx = (i + (((r % 2) + 2) % 2) / 2) * L;
      const cy = r * H;
      // même éventail de part et d'autre du raccord
      const a = new Alea(7000 + ((r + rangs) % rangs) * 97 + ((i + colonnes) % colonnes) * 13);
      c.fillStyle = joint;
      c.beginPath();
      c.arc(cx, cy, R, 0, T);
      c.fill();
      for (let q = 0; q < 5; q++) {
        const r1 = R - 1.4 - q * 11.6;
        const r0 = Math.max(1.5, r1 - 10);
        const n = Math.max(3, Math.round((Math.PI * (r1 + r0)) / 2 / 13));
        for (let m = 0; m < n; m++) {
          const jeu = 0.9 / r1;
          const a0 = Math.PI + (m / n) * Math.PI + jeu + a.entre(0, 0.5) / r1;
          const a1 = Math.PI + ((m + 1) / n) * Math.PI - jeu - a.entre(0, 0.5) / r1;
          const [vr, vv, vb] = pierres[a.entier(pierres.length)]!;
          const v = 0.9 + a.suivant() * 0.16 - q * 0.012;
          const e0 = r0 + a.entre(0, 1.2);
          const e1 = r1 - a.entre(0, 1.4);
          c.fillStyle = `rgb(${vr * v},${vv * v},${vb * v})`;
          c.beginPath();
          c.arc(cx, cy, e1, a0 + 0.8 / e1, a1 - 0.8 / e1);
          c.lineTo(cx + Math.cos(a1) * (e1 - 1.6), cy + Math.sin(a1) * (e1 - 1.6));
          c.lineTo(cx + Math.cos(a1) * (e0 + 1), cy + Math.sin(a1) * (e0 + 1));
          c.arc(cx, cy, e0, a1 - 0.6 / e0, a0 + 0.6 / e0, true);
          c.lineTo(cx + Math.cos(a0) * (e0 + 1), cy + Math.sin(a0) * (e0 + 1));
          c.lineTo(cx + Math.cos(a0) * (e1 - 1.6), cy + Math.sin(a0) * (e1 - 1.6));
          c.fill();
          // hachures du côté de l'ombre
          c.strokeStyle = 'rgba(52,38,70,0.34)';
          c.lineWidth = 0.65;
          const tailles = 2 + a.entier(3);
          c.beginPath();
          for (let h = 0; h < tailles; h++) {
            const rr = e0 + 1.4 + h * 1.8;
            c.moveTo(cx + Math.cos(a1 - 0.5 / rr) * rr, cy + Math.sin(a1 - 0.5 / rr) * rr);
            c.arc(cx, cy, rr, a1 - 0.5 / rr, a1 - (a1 - a0) * a.entre(0.35, 0.8), true);
          }
          c.stroke();
        }
      }
    }
  }
  return k.toile;
}

/** Un pré gravé : des touffes d'herbe rase, quelques fleurs pâles, raccordées sur les quatre bords. */
export function dalleDePre(): HTMLCanvasElement {
  const k = calque(DALLE, DALLE, RES);
  const c = k.c;
  const a = new Alea(811);
  c.fillStyle = '#5a6578';
  c.fillRect(0, 0, DALLE, DALLE);
  // tout motif qui déborde revient de l'autre côté
  const partout = (x: number, y: number, r: number, f: () => void): void => {
    for (const dx of [-DALLE, 0, DALLE]) for (const dy of [-DALLE, 0, DALLE]) {
      if (x + dx < -r || x + dx > DALLE + r || y + dy < -r || y + dy > DALLE + r) continue;
      c.save();
      c.translate(x + dx, y + dy);
      f();
      c.restore();
    }
  };
  for (let i = 0; i < 90; i++) {
    const r = a.entre(16, 52);
    const f = a.suivant() < 0.5;
    const etire = a.entre(0.4, 0.7);
    partout(a.entre(0, DALLE), a.entre(0, DALLE), r, () => {
      c.fillStyle = f ? 'rgba(30,38,56,0.2)' : 'rgba(150,166,190,0.13)';
      c.beginPath();
      c.ellipse(0, 0, r, r * etire, 0, 0, T);
      c.fill();
    });
  }
  for (let i = 0; i < 1500; i++) {
    const h = a.entre(5, 12);
    const n = 3 + a.entier(3);
    const brins = Array.from({ length: n }, (_, j) => (j - (n - 1) / 2) * a.entre(1.8, 3));
    const v = a.suivant();
    partout(a.entre(0, DALLE), a.entre(0, DALLE), 14, () => {
      c.strokeStyle = v < 0.62 ? 'rgba(16,21,36,0.7)' : 'rgba(176,192,214,0.6)';
      c.lineWidth = v < 0.62 ? 1.3 : 1;
      c.beginPath();
      for (const b of brins) {
        c.moveTo(b * 0.3, 0);
        c.quadraticCurveTo(b * 0.5, -h * 0.5, b, -h * (1 - Math.abs(b) * 0.05));
      }
      c.stroke();
    });
  }
  for (let i = 0; i < 46; i++) {
    const r = a.entre(1, 1.9);
    partout(a.entre(0, DALLE), a.entre(0, DALLE), 4, () => {
      c.fillStyle = '#dfe7fa';
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        c.arc(Math.cos(j * 1.57) * r, Math.sin(j * 1.57) * r, r * 0.8, 0, T);
        c.fill();
      }
    });
  }
  return k.toile;
}

/** Une allée de gravier ratissé, quelques feuilles mortes, raccordée sur les quatre bords. */
export function dalleDeGravier(): HTMLCanvasElement {
  const k = calque(DALLE, DALLE, RES);
  const c = k.c;
  const a = new Alea(512);
  c.fillStyle = '#7d879d';
  c.fillRect(0, 0, DALLE, DALLE);
  for (let i = 0; i < 5200; i++) {
    const v = 92 + a.entier(92);
    c.fillStyle = `rgba(${v},${v + 4},${v + 16},0.8)`;
    c.beginPath();
    c.ellipse(a.entre(2, DALLE - 2), a.entre(2, DALLE - 2), a.entre(0.8, 2.3), a.entre(0.6, 1.6), a.entre(0, 3), 0, T);
    c.fill();
  }
  // les traces du râteau : des ondes, dont la période tombe juste
  c.strokeStyle = 'rgba(18,23,40,0.34)';
  c.lineWidth = 1.5;
  for (let y = 6; y < DALLE; y += 12) {
    c.beginPath();
    for (let x = 0; x <= DALLE; x += 12) c.lineTo(x, y + Math.sin((x / DALLE) * T * 2) * 9);
    c.stroke();
  }
  for (let i = 0; i < 34; i++) {
    c.save();
    c.translate(a.entre(14, DALLE - 14), a.entre(14, DALLE - 14));
    c.rotate(a.entre(0, T));
    c.fillStyle = a.suivant() < 0.5 ? 'rgba(12,16,30,0.8)' : 'rgba(52,62,88,0.9)';
    c.beginPath();
    c.moveTo(-6, 0);
    c.quadraticCurveTo(0, -5, 7, 0);
    c.quadraticCurveTo(0, 5, -6, 0);
    c.fill();
    c.restore();
  }
  return k.toile;
}

function fenetreGothique(c: Pinceau, x: number, y: number, l: number, h: number): void {
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + h * 0.42);
  c.quadraticCurveTo(x, y + h * 0.12, x + l / 2, y);
  c.quadraticCurveTo(x + l, y + h * 0.12, x + l, y + h * 0.42);
  c.lineTo(x + l, y + h);
  c.closePath();
}

function dessinerFenetre(c: Pinceau, f: Fenetre): void {
  c.fillStyle = '#b3a4a2';
  fenetreGothique(c, f.x - 1.8, f.y - 2.4, f.l + 3.6, f.h + 3.6);
  c.fill();
  c.fillStyle = ENCRE;
  fenetreGothique(c, f.x, f.y, f.l, f.h);
  c.fill();
  c.strokeStyle = '#6d6278';
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(f.x + f.l / 2, f.y + 1);
  c.lineTo(f.x + f.l / 2, f.y + f.h);
  c.moveTo(f.x, f.y + f.h * 0.52);
  c.lineTo(f.x + f.l, f.y + f.h * 0.52);
  c.stroke();
}

function tuiles(c: Pinceau, a: Alea, x: number, y: number, l: number, h: number, fond: string, trait: string): void {
  c.save();
  c.beginPath();
  c.rect(x, y, l, h);
  c.clip();
  c.fillStyle = fond;
  c.fillRect(x, y, l, h);
  c.strokeStyle = trait;
  const pas = 8.5;
  let rang = 0;
  for (let yy = y + pas; yy < y + h + pas; yy += pas, rang++) {
    c.lineWidth = 0.9;
    c.beginPath();
    for (let xx = x - 10 + (rang % 2) * 5; xx < x + l + 10; xx += 10) {
      if (a.suivant() < 0.07) continue; // tuile tombée
      c.moveTo(xx, yy - pas);
      c.lineTo(xx, yy - 2.4);
      c.quadraticCurveTo(xx + 5, yy + 1.6, xx + 10, yy - 2.4);
    }
    c.stroke();
  }
  // hachures profondes vers les bords
  c.strokeStyle = 'rgba(5,7,15,0.42)';
  c.lineWidth = 0.9;
  for (let i = 0; i < 16; i++) {
    const e = i * 2.6;
    gravure(c, a, x + e * 0.55, y, x + e * 0.55, y + h, 0.4);
    gravure(c, a, x + l - e * 0.8, y, x + l - e * 0.8, y + h, 0.4);
  }
  c.restore();
}

function cheminee(c: Pinceau, a: Alea, x: number, y: number): void {
  c.fillStyle = 'rgba(5,7,15,0.55)';
  c.beginPath();
  c.moveTo(x + 13, y + 2);
  c.lineTo(x + 25, y + 13);
  c.lineTo(x + 25, y + 24);
  c.lineTo(x, y + 18);
  c.fill();
  c.fillStyle = '#6f6472';
  c.fillRect(x, y + 5, 14, 13);
  c.fillStyle = '#b0a09e';
  c.fillRect(x - 1.5, y, 17, 6);
  c.fillStyle = ENCRE;
  c.fillRect(x + 2, y + 1.6, 4, 2.6);
  c.fillRect(x + 8.5, y + 1.6, 4, 2.6);
  c.strokeStyle = ENCRE;
  c.lineWidth = 0.8;
  for (let i = 0; i < 4; i++) gravure(c, a, x + 8 + i * 1.6, y + 6, x + 8 + i * 1.6, y + 18, 0.2);
  c.strokeRect(x, y + 5, 14, 13);
}

function batir(b: Batiment, graine: number, palette: Palette): BatimentDessine {
  const marge = 6;
  const k = calque(b.l + marge * 2, b.h + marge * 2, RES);
  const c = k.c;
  const a = new Alea(graine);
  c.translate(marge, marge);
  const eglise = b.type === 'eglise';
  const facade = eglise ? 84 : b.type === 'halle' ? 58 : 50;
  const toit = b.h - facade;
  const fenetres: Fenetre[] = [];
  const propre = { gare, wagon, beffroi, muret, serre, haie, maison: null, halle: null, eglise: null }[b.type];
  if (propre) {
    propre(c, a, b, fenetres);
    teindre(k.toile, b.type === 'haie' ? BUIS : PIERRE_CLAIRE);
    declarer(k.toile, { genre: 'pierre', echelle: RES, lustre: b.type === 'serre' || b.type === 'wagon' ? 1 : b.type === 'haie' ? 0.2 : 0.45, force: 4 });
    return { b, toile: k.toile, marge, fenetres };
  }

  c.fillStyle = ENCRE;
  c.fillRect(-3, -3, b.l + 6, b.h + 5);

  // toit : versant nord, versant sud
  const faite = toit * 0.4;
  const [ombre, soleil] = palette.toits[graine % palette.toits.length]!;
  const mur = palette.murs[graine % palette.murs.length]!;
  tuiles(c, a, 0, 0, b.l, faite, ombre, 'rgba(16,8,34,0.6)');
  tuiles(c, a, 0, faite, b.l, toit - faite, soleil, 'rgba(24,12,44,0.55)');
  c.fillStyle = ENCRE;
  c.fillRect(0, faite - 1.6, b.l, 3.4);
  c.strokeStyle = ENCRE;
  c.lineWidth = 1.4;
  for (let x = 6; x < b.l; x += 14) {
    c.beginPath();
    c.moveTo(x - 3, faite);
    c.lineTo(x, faite - 7);
    c.lineTo(x + 3, faite);
    c.fill();
  }
  c.strokeStyle = 'rgba(255,244,230,0.5)';
  c.lineWidth = 0.8;
  gravure(c, a, 2, faite + 3, b.l - 2, faite + 3, 0.3);

  if (!eglise) {
    const n = 1 + a.entier(2);
    for (let i = 0; i < n; i++) cheminee(c, a, 18 + ((b.l - 60) / Math.max(1, n)) * (i + a.entre(0.1, 0.7)), a.entre(4, Math.max(6, faite - 14)));
    // lucarnes
    const nl = Math.floor(b.l / 110);
    for (let i = 0; i < nl; i++) {
      const x = ((i + 0.5) * b.l) / nl - 11;
      const y = faite + (toit - faite) * 0.42;
      c.fillStyle = ENCRE;
      c.beginPath();
      c.moveTo(x - 5, y + 9);
      c.lineTo(x + 11, y - 9);
      c.lineTo(x + 27, y + 9);
      c.fill();
      c.fillStyle = mur;
      c.fillRect(x, y + 6, 22, 20);
      const f = { x: x + 7, y: y + 8, l: 8, h: 14, rang: a.suivant() };
      dessinerFenetre(c, f);
      fenetres.push(f);
    }
  }

  // façade
  c.fillStyle = mur;
  c.fillRect(0, toit, b.l, facade);
  c.strokeStyle = 'rgba(5,7,15,0.55)';
  c.lineWidth = 0.8;
  for (let y = toit + 9; y < b.h; y += 8) gravure(c, a, 0, y, b.l, y, 0.4);
  for (let i = 0; i < b.l / 6; i++) {
    const x = a.entre(0, b.l);
    const y = toit + 1 + Math.floor(a.entre(0, facade / 8)) * 8;
    c.beginPath();
    c.moveTo(x, y + 1);
    c.lineTo(x, y + 8);
    c.stroke();
  }
  // corniche et son ombre
  c.fillStyle = 'rgba(5,7,15,0.6)';
  c.fillRect(0, toit, b.l, 7);
  c.fillStyle = '#cbbcb4';
  c.fillRect(-2, toit - 2.5, b.l + 4, 3.4);
  c.fillStyle = ENCRE;
  c.fillRect(-2, toit + 0.9, b.l + 4, 1.4);

  if (eglise) {
    const m = b.l / 2;
    // clocher en saillie
    c.fillStyle = ENCRE;
    c.fillRect(m - 50, 8, 100, b.h - 8);
    tuiles(c, a, m - 47, 10, 94, toit - 26, ombre, 'rgba(16,8,34,0.7)');
    c.strokeStyle = ENCRE;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(m - 47, 10);
    c.lineTo(m, toit * 0.42);
    c.lineTo(m + 47, 10);
    c.moveTo(m - 47, toit - 16);
    c.lineTo(m, toit * 0.42);
    c.lineTo(m + 47, toit - 16);
    c.stroke();
    c.fillStyle = mur;
    c.fillRect(m - 47, toit - 16, 94, facade + 16);
    c.strokeStyle = 'rgba(5,7,15,0.55)';
    c.lineWidth = 0.8;
    for (let y = toit - 8; y < b.h; y += 8) gravure(c, a, m - 47, y, m + 47, y, 0.4);
    // rosace
    c.fillStyle = '#cbbcb4';
    c.beginPath();
    c.arc(m, toit + 14, 21, 0, T);
    c.fill();
    c.fillStyle = ENCRE;
    c.beginPath();
    c.arc(m, toit + 14, 18.5, 0, T);
    c.fill();
    c.strokeStyle = '#b3a4a2';
    c.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      c.beginPath();
      c.moveTo(m + Math.cos((i / 12) * T) * 5, toit + 14 + Math.sin((i / 12) * T) * 5);
      c.lineTo(m + Math.cos((i / 12) * T) * 18, toit + 14 + Math.sin((i / 12) * T) * 18);
      c.stroke();
    }
    c.beginPath();
    c.arc(m, toit + 14, 5, 0, T);
    c.stroke();
    fenetres.push({ x: m - 15, y: toit - 1, l: 30, h: 30, rang: 0.9, ronde: true });
    // portail
    for (let i = 3; i >= 0; i--) {
      c.fillStyle = i % 2 ? '#b3a4a2' : ENCRE;
      fenetreGothique(c, m - 13 - i * 2.4, b.h - 42 - i * 2.6, 26 + i * 4.8, 42 + i * 2.6);
      c.fill();
    }
    // vitraux et contreforts
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = m + s * (76 + i * 48);
        const f = { x: x - 7, y: toit + 16, l: 14, h: 48, rang: a.entre(0.2, 1) };
        dessinerFenetre(c, f);
        fenetres.push(f);
        c.fillStyle = '#8f7f86';
        c.fillRect(x + s * 22 - 4, toit + 4, 8, facade - 4);
        c.fillStyle = ENCRE;
        c.fillRect(x + s * 22 + 2.4, toit + 4, 1.8, facade - 4);
      }
    }
  } else if (b.type === 'halle') {
    const n = Math.floor(b.l / 46);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * b.l) / n - 14;
      const f = { x, y: toit + 14, l: 28, h: facade - 14, rang: a.suivant() };
      dessinerFenetre(c, f);
      fenetres.push(f);
    }
  } else {
    const n = Math.max(3, Math.floor(b.l / 42));
    const porte = a.entier(n);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * b.l) / n;
      if (i === porte) {
        c.fillStyle = '#b3a4a2';
        fenetreGothique(c, x - 11, b.h - 36, 22, 36);
        c.fill();
        c.fillStyle = '#0d111e';
        fenetreGothique(c, x - 9, b.h - 33.5, 18, 33.5);
        c.fill();
        c.strokeStyle = '#54495e';
        c.lineWidth = 0.8;
        for (const d of [-4, 0, 4]) gravure(c, a, x + d, b.h - 26, x + d, b.h, 0.2);
        continue;
      }
      if (a.suivant() < 0.16) {
        // fenêtre condamnée
        c.fillStyle = '#8f7f86';
        c.fillRect(x - 7, toit + 15, 14, 23);
        c.strokeStyle = ENCRE;
        c.lineWidth = 1.2;
        for (let j = 0; j < 4; j++) gravure(c, a, x - 9, toit + 18 + j * 5.6, x + 9, toit + 16.5 + j * 5.6, 0.4);
        continue;
      }
      const f = { x: x - 6, y: toit + 13, l: 12, h: 25, rang: a.suivant() };
      dessinerFenetre(c, f);
      fenetres.push(f);
    }
  }

  // contour d'encre
  c.strokeStyle = ENCRE;
  c.lineWidth = 2.6;
  c.strokeRect(-1, -1, b.l + 2, b.h + 2);
  // deux versants et une façade : chacun regarde ailleurs, et la lumière le sait
  const pan = (x0: number, y0: number, x1: number, y1: number, px: number, py: number, lustre: number): Pan =>
    ({ x0: (x0 + marge) / k.l, y0: (y0 + marge) / k.h, x1: (x1 + marge) / k.l, y1: (y1 + marge) / k.h, px, py, lustre });
  declarer(k.toile, {
    genre: 'pierre', echelle: RES, force: 3.6, lustre: 0.4,
    pans: [pan(0, 0, b.l, faite, 0, -0.42, 1), pan(0, faite, b.l, toit, 0, 0.3, 1), pan(0, toit, b.l, b.h, 0, 0.5, 0.35)],
  });
  return { b, toile: k.toile, marge, fenetres };
}

export interface Tache {
  toile: HTMLCanvasElement;
  x: number;
  y: number;
  l: number;
  h: number;
}

/** Flaques, fissures, feuilles : ce qui empêche le pavé de se répéter. */
function taches(q: Quartier): Tache[] {
  const a = new Alea(4242);
  const modeles = {
    flaque: Array.from({ length: 4 }, () => {
      const k = calque(110, 56, RES);
      const c = k.c;
      const n = 11;
      const bord = Array.from({ length: n }, (_, i) => {
        const t = (i / n) * T;
        const r = 0.74 + 0.22 * Math.sin(i * 2.3 + a.entre(0, 1));
        return [55 + Math.cos(t) * 50 * r, 28 + Math.sin(t) * 23 * r] as const;
      });
      const milieu = (i: number): [number, number] => {
        const [p, q] = [bord[i % n]!, bord[(i + 1) % n]!];
        return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      };
      // l'eau n'a pas d'angles
      c.beginPath();
      c.moveTo(...milieu(n - 1));
      for (let i = 0; i < n; i++) c.quadraticCurveTo(...bord[i]!, ...milieu(i));
      c.closePath();
      c.fillStyle = 'rgba(58,54,104,0.86)';
      c.fill();
      c.save();
      c.clip();
      c.strokeStyle = 'rgba(190,204,240,0.5)';
      c.lineWidth = 0.9;
      for (let i = 0; i < 9; i++) {
        const y = 8 + i * 5 + a.entre(-1, 1);
        const x = a.entre(12, 60);
        gravure(c, a, x, y, x + a.entre(14, 44), y, 0.3);
      }
      c.restore();
      return k;
    }),
    fissure: Array.from({ length: 4 }, () => {
      const k = calque(90, 60, RES);
      const c = k.c;
      c.strokeStyle = 'rgba(7,9,20,0.85)';
      let x = 6;
      let y = a.entre(20, 40);
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(x, y);
      while (x < 82) {
        x += a.entre(5, 13);
        y += a.entre(-9, 9);
        c.lineTo(x, y);
        if (a.suivant() < 0.4) {
          c.lineTo(x + a.entre(-6, 8), y + a.entre(-13, 13));
          c.moveTo(x, y);
        }
      }
      c.stroke();
      return k;
    }),
    grille: [(() => {
      const k = calque(30, 22, RES);
      const c = k.c;
      c.fillStyle = '#0c1020';
      c.fillRect(1, 1, 28, 20);
      c.fillStyle = '#b0a4a6';
      for (let i = 0; i < 6; i++) c.fillRect(3 + i * 4.4, 3, 2, 16);
      return k;
    })()],
    papiers: Array.from({ length: 3 }, () => {
      const k = calque(70, 50, RES);
      const c = k.c;
      for (let i = 0; i < 5; i++) {
        c.save();
        c.translate(a.entre(10, 60), a.entre(10, 40));
        c.rotate(a.entre(0, T));
        c.fillStyle = `rgba(176,186,212,${a.entre(0.45, 0.8)})`;
        c.fillRect(-4, -5.5, 8, 11);
        c.strokeStyle = 'rgba(20,24,40,0.7)';
        c.lineWidth = 0.6;
        for (let j = 0; j < 4; j++) {
          c.beginPath();
          c.moveTo(-2.6, -3.4 + j * 2.1);
          c.lineTo(2.6, -3.4 + j * 2.1);
          c.stroke();
        }
        c.restore();
      }
      return k;
    }),
  };
  const res: Tache[] = [];
  const genres = q.sol ? (['flaque', 'papiers'] as const) : (['flaque', 'fissure', 'fissure', 'grille', 'papiers', 'flaque'] as const);
  for (let i = 0; i < (q.sol ? 60 : 150); i++) {
    const serie = modeles[genres[i % genres.length]!];
    const k = serie[a.entier(serie.length)]!;
    const x = a.entre(20, q.largeur - 130);
    const y = a.entre(20, q.hauteur - 80);
    if (q.batiments.some((b) => x < b.x + b.l + 4 && x + k.l > b.x - 4 && y < b.y + b.h + 4 && y + k.h > b.y - 4)) continue;
    if (modeles.flaque.includes(k)) declarer(k.toile, { genre: 'flaque', echelle: RES });
    res.push({ toile: k.toile, x, y, l: k.l, h: k.h });
  }
  return res;
}

/** Arbre mort, vu de trois quarts. */
export function arbreMort(graine: number): HTMLCanvasElement {
  const k = calque(120, 130, RES);
  const c = k.c;
  const a = new Alea(graine);
  c.strokeStyle = ENCRE;
  const branche = (x: number, y: number, angle: number, longueur: number, epaisseur: number): void => {
    if (epaisseur < 0.5 || longueur < 4) return;
    const x1 = x + Math.cos(angle) * longueur;
    const y1 = y + Math.sin(angle) * longueur;
    c.lineWidth = epaisseur;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo((x + x1) / 2 + a.entre(-3, 3), (y + y1) / 2 + a.entre(-3, 3), x1, y1);
    c.stroke();
    const n = 2 + (a.suivant() < 0.35 ? 1 : 0);
    for (let i = 0; i < n; i++) branche(x1, y1, angle + a.entre(-0.75, 0.75), longueur * a.entre(0.58, 0.82), epaisseur * 0.62);
  };
  branche(60, 122, -Math.PI / 2 + a.entre(-0.12, 0.12), 32, 7.5);
  c.fillStyle = ENCRE;
  c.beginPath();
  c.moveTo(50, 125);
  c.quadraticCurveTo(58, 116, 57, 104);
  c.lineTo(63, 104);
  c.quadraticCurveTo(63, 116, 71, 125);
  c.fill();
  return k.toile;
}

export function puits(): HTMLCanvasElement {
  const k = calque(76, 90, RES);
  const c = k.c;
  c.translate(38, 58);
  c.fillStyle = ENCRE;
  c.beginPath();
  c.ellipse(0, 2, 31, 25, 0, 0, T);
  c.fill();
  c.fillStyle = '#b0a09e';
  c.beginPath();
  c.ellipse(0, -4, 28, 21, 0, 0, T);
  c.fill();
  c.strokeStyle = ENCRE;
  c.lineWidth = 1.1;
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * T;
    c.beginPath();
    c.moveTo(Math.cos(t) * 18, -4 + Math.sin(t) * 13);
    c.lineTo(Math.cos(t) * 28, -4 + Math.sin(t) * 21);
    c.stroke();
  }
  c.fillStyle = ENCRE;
  c.beginPath();
  c.ellipse(0, -4, 18, 13, 0, 0, T);
  c.fill();
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-26, -2);
  c.lineTo(-20, -46);
  c.moveTo(26, -2);
  c.lineTo(20, -46);
  c.moveTo(-24, -45);
  c.lineTo(24, -45);
  c.stroke();
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(3, -45);
  c.lineTo(3, -14);
  c.stroke();
  c.fillRect(-1, -16, 8, 8);
  return k.toile;
}

/** Longueur du motif du quai, et hauteur du mur qui plonge dans l'eau. */
export const QUAI = { long: 360, haut: 46, large: 14 };

/** Le bord de la ville, vu d'en haut : une margelle de grosses pierres, puis le mur qui descend dans l'eau noire. */
function murDuQuai(): HTMLCanvasElement {
  const { long, haut, large } = QUAI;
  const k = calque(long, haut + large, RES);
  const { c } = k;
  const a = new Alea(515);
  c.fillStyle = ENCRE;
  c.fillRect(0, 0, long, haut + large);
  for (let x = 0; x < long; x += 40) {
    const t = 176 + a.entier(26);
    c.fillStyle = `rgb(${t},${t - 10},${t - 14})`;
    c.fillRect(x + 1, 1.4, 38, large - 2.6);
    c.strokeStyle = 'rgba(14,12,32,0.4)';
    c.lineWidth = 0.7;
    for (let i = 0; i < 3; i++) gravure(c, a, x + 24 + i * 3, 3, x + 21 + i * 3, large - 3, 0.3);
  }
  for (let r = 0; r < 4; r++) {
    const y = large + r * 9;
    const sombre = 1 - r * 0.21;
    for (let x = -18 * (r % 2); x < long; x += 36) {
      const t = (118 + a.entier(24)) * sombre;
      c.fillStyle = `rgb(${t | 0},${(t * 0.93) | 0},${(t * 1.02) | 0})`;
      c.fillRect(x + 0.9, y + 0.9, 34.2, 7.4);
    }
  }
  // l'algue et l'ombre, au ras de l'eau
  const g = c.createLinearGradient(0, large + 14, 0, haut + large);
  g.addColorStop(0, 'rgba(8,16,30,0)');
  g.addColorStop(0.7, 'rgba(8,18,30,0.82)');
  g.addColorStop(1, 'rgba(8,18,30,0)');
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = g;
  c.fillRect(0, large, long, haut);
  c.globalCompositeOperation = 'destination-out';
  const f = c.createLinearGradient(0, large + 30, 0, haut + large);
  f.addColorStop(0, 'rgba(0,0,0,0)');
  f.addColorStop(1, 'rgba(0,0,0,1)');
  c.fillStyle = f;
  c.fillRect(0, large + 30, long, haut);
  return k.toile;
}

export class Decor {
  readonly quai: HTMLCanvasElement;
  readonly paves: HTMLCanvasElement;
  readonly batiments: ReturnType<typeof batir>[];
  readonly taches: Tache[];
  readonly arbres: HTMLCanvasElement[];
  readonly puits: HTMLCanvasElement;
  readonly eau: HTMLCanvasElement;
  /** Les grandes nuances du sol, d'un bout à l'autre du quartier. */
  readonly lavis: HTMLCanvasElement;

  /** Toutes ses images, pour les oublier quand on change de quartier. */
  toiles(): HTMLCanvasElement[] {
    return [this.paves, this.quai, this.lavis, this.puits, this.eau, ...this.arbres, ...this.batiments.map((d) => d.toile), ...this.taches.map((t) => t.toile)];
  }

  constructor(readonly quartier: Quartier) {
    RES = CARTE.active ? 2 : 1.6;
    this.arbres = [1, 2, 3, 4].map((g) => declarer(arbreMort(g * 31), { genre: 'corps', echelle: RES }));
    this.puits = declarer(teindre(puits(), PIERRE_CLAIRE), { genre: 'pierre', echelle: RES, force: 4 });
    this.eau = eauNoire();
    this.quai = declarer(murDuQuai(), { genre: 'pierre', echelle: RES, lustre: 0.7, force: 3.6 });
    const palette = PALETTES[quartier.id];
    this.paves = quartier.sol === 'pre' ? teindre(dalleDePre(), HERBE) : quartier.sol === 'gravier' ? teindre(dalleDeGravier(), GRAVIER) : dalleDePaves(palette);
    declarer(this.paves, { genre: 'pierre', echelle: RES, raccord: true, force: quartier.sol === 'pre' ? 2 : 3, lustre: quartier.sol === 'pre' ? 0.15 : quartier.sol === 'gravier' ? 0.3 : 0.85 });
    this.batiments = quartier.batiments.map((b, i) => batir(b, 900 + i * 17, palette));
    this.lavis = lavis(quartier, new Alea(77));
    this.taches = taches(quartier);
  }
}

/** L'eau noire au-delà du quai. */
function eauNoire(): HTMLCanvasElement {
  const k = calque(240, 240, RES);
  const a = new Alea(12);
  k.c.fillStyle = '#4f8296';
  k.c.fillRect(0, 0, 240, 240);
  k.c.lineWidth = 1.2;
  for (let i = 0; i < 34; i++) {
    const x = a.entre(6, 180);
    const y = a.entre(6, 234);
    const l = a.entre(14, 52);
    k.c.strokeStyle = `rgba(206,244,248,${a.entre(0.3, 0.75)})`;
    k.c.beginPath();
    k.c.moveTo(x, y);
    k.c.quadraticCurveTo(x + l / 2, y - 3, x + l, y);
    k.c.stroke();
  }
  return k.toile;
}
