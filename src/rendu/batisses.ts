import type { Batiment } from '../donnees/quartier';
import type { Alea } from '../moteur/alea';
import type { Fenetre } from './decor';
import { ENCRE, type Pinceau } from './outils';

/* Les bâtisses qu'on ne trouve que dans un quartier. Le repère est posé sur leur coin nord-ouest. */

const T = Math.PI * 2;
const PIERRE = '#6a7592';

function arc(c: Pinceau, x: number, y: number, l: number, h: number): void {
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + l / 2);
  c.arc(x + l / 2, y + l / 2, l / 2, Math.PI, T);
  c.lineTo(x + l, y + h);
  c.closePath();
}

/** Une voiture de train, vue de trois quarts : le toit bombé, puis le flanc et ses vitres. */
export function wagon(c: Pinceau, a: Alea, b: Batiment, fenetres: Fenetre[]): void {
  const { l, h } = b;
  const toit = h * 0.44;
  c.fillStyle = ENCRE;
  c.beginPath();
  c.roundRect(-3, -3, l + 6, h, 9);
  c.fill();
  // le toit et son lanterneau
  const g = c.createLinearGradient(0, 0, 0, toit);
  g.addColorStop(0, '#2b3247');
  g.addColorStop(0.45, '#59637e');
  g.addColorStop(1, '#39425a');
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(0, 0, l, toit, [8, 8, 2, 2]);
  c.fill();
  c.strokeStyle = 'rgba(5,7,15,0.7)';
  c.lineWidth = 0.9;
  c.beginPath();
  for (let x = 14; x < l; x += 18) {
    c.moveTo(x, 1);
    c.lineTo(x + a.entre(-0.6, 0.6), toit);
  }
  c.stroke();
  c.fillStyle = ENCRE;
  c.fillRect(22, toit * 0.28, l - 44, 9);
  c.fillStyle = PIERRE;
  c.fillRect(23, toit * 0.28 + 1, l - 46, 3);
  // le flanc
  c.fillStyle = '#2a3147';
  c.fillRect(0, toit, l, h - toit - 9);
  c.fillStyle = '#4a546e';
  c.fillRect(0, toit, l, 2.4);
  c.fillRect(0, h - 14, l, 1.6);
  c.strokeStyle = 'rgba(5,7,15,0.6)';
  c.lineWidth = 0.8;
  c.beginPath();
  for (let x = 6; x < l; x += 7) {
    c.moveTo(x, h - 24);
    c.lineTo(x, h - 10);
  }
  c.stroke();
  const n = 8;
  for (let i = 0; i < n; i++) {
    const x = 15 + (i * (l - 30)) / n;
    const f = { x: x + 3, y: toit + 5, l: 16, h: 15, rang: a.suivant() };
    c.fillStyle = PIERRE;
    c.fillRect(f.x - 1.4, f.y - 1.4, f.l + 2.8, f.h + 2.8);
    c.fillStyle = ENCRE;
    c.fillRect(f.x, f.y, f.l, f.h);
    if (a.suivant() < 0.3) {
      // vitre étoilée
      c.strokeStyle = '#59637e';
      c.lineWidth = 0.7;
      c.beginPath();
      for (let k = 0; k < 5; k++) {
        c.moveTo(f.x + 8, f.y + 8);
        c.lineTo(f.x + 8 + Math.cos(k * 1.3) * 8, f.y + 8 + Math.sin(k * 1.3) * 7);
      }
      c.stroke();
    } else fenetres.push(f);
  }
  // le châssis et les roues
  c.fillStyle = ENCRE;
  c.fillRect(-2, h - 10, l + 4, 5);
  for (const x of [22, 46, l - 46, l - 22]) {
    c.fillStyle = ENCRE;
    c.beginPath();
    c.arc(x, h - 6, 8, 0, T);
    c.fill();
    c.fillStyle = '#4a546e';
    c.beginPath();
    c.arc(x, h - 6, 5, 0, T);
    c.fill();
    c.fillStyle = ENCRE;
    c.beginPath();
    c.arc(x, h - 6, 2, 0, T);
    c.fill();
  }
}

/** La gare : une verrière de fer, une façade d'arches, et l'horloge arrêtée. */
export function gare(c: Pinceau, a: Alea, b: Batiment, fenetres: Fenetre[]): void {
  const { l, h } = b;
  const facade = 104;
  const toit = h - facade;
  const m = l / 2;
  c.fillStyle = ENCRE;
  c.fillRect(-3, -3, l + 6, h + 5);
  // la verrière : trois nefs, leurs nervures, quelques vitres tombées
  const nefs = 3;
  for (let i = 0; i < nefs; i++) {
    const x = (i * l) / nefs;
    const w = l / nefs;
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#1f263a');
    g.addColorStop(0.5, '#5d6b8d');
    g.addColorStop(1, '#262e45');
    c.fillStyle = g;
    c.fillRect(x + 1, 2, w - 2, toit - 2);
    c.fillStyle = 'rgba(5,7,15,0.85)';
    for (let k = 0; k < 16; k++) {
      const cx = Math.floor(a.entre(0, 9)) * (w / 9);
      const cy = Math.floor(a.entre(0, toit / 17)) * 17;
      c.fillRect(x + cx + 1.4, cy + 3, w / 9 - 2.6, 14.4);
    }
    c.strokeStyle = ENCRE;
    c.lineWidth = 1.3;
    c.beginPath();
    for (let k = 1; k < 9; k++) {
      c.moveTo(x + (k * w) / 9, 0);
      c.lineTo(x + (k * w) / 9, toit);
    }
    for (let y = 2; y < toit; y += 17) {
      c.moveTo(x, y);
      c.quadraticCurveTo(x + w / 2, y + 5, x + w, y);
    }
    c.stroke();
    c.fillStyle = ENCRE;
    c.fillRect(x - 3, 0, 6, toit);
    c.strokeStyle = 'rgba(190,204,240,0.5)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + w / 2, 0);
    c.lineTo(x + w / 2, toit);
    c.stroke();
  }
  // la façade
  c.fillStyle = '#2f3750';
  c.fillRect(0, toit, l, facade);
  c.strokeStyle = 'rgba(5,7,15,0.5)';
  c.lineWidth = 0.8;
  c.beginPath();
  for (let y = toit + 10; y < h; y += 9) {
    c.moveTo(0, y);
    c.lineTo(l, y + a.entre(-0.5, 0.5));
  }
  c.stroke();
  c.fillStyle = PIERRE;
  c.fillRect(-2, toit - 2, l + 4, 4.4);
  c.fillStyle = ENCRE;
  c.fillRect(-2, toit + 2.4, l + 4, 2);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * l) / n;
    if (Math.abs(x - m) < 44) continue;
    c.fillStyle = PIERRE;
    arc(c, x - 19, toit + 24, 38, facade - 24);
    c.fill();
    c.fillStyle = ENCRE;
    arc(c, x - 16, toit + 27, 32, facade - 27);
    c.fill();
    c.strokeStyle = '#39415a';
    c.lineWidth = 1;
    c.beginPath();
    for (const d of [-8, 0, 8]) {
      c.moveTo(x + d, toit + 28);
      c.lineTo(x + d, h);
    }
    c.moveTo(x - 16, toit + 46);
    c.lineTo(x + 16, toit + 46);
    c.stroke();
    fenetres.push({ x: x - 15, y: toit + 30, l: 30, h: facade - 32, rang: a.suivant() });
  }
  // le corps central, son fronton et l'horloge
  c.fillStyle = ENCRE;
  c.fillRect(m - 62, toit - 44, 124, facade + 44);
  c.beginPath();
  c.moveTo(m - 70, toit - 42);
  c.quadraticCurveTo(m, toit - 96, m + 70, toit - 42);
  c.fill();
  c.fillStyle = '#3a435d';
  c.fillRect(m - 58, toit - 41, 116, facade + 41);
  c.beginPath();
  c.moveTo(m - 60, toit - 45);
  c.quadraticCurveTo(m, toit - 89, m + 60, toit - 45);
  c.fill();
  c.fillStyle = PIERRE;
  c.fillRect(m - 64, toit - 45, 128, 3.4);
  c.beginPath();
  c.arc(m, toit - 10, 31, 0, T);
  c.fill();
  c.fillStyle = ENCRE;
  c.beginPath();
  c.arc(m, toit - 10, 28, 0, T);
  c.fill();
  c.fillStyle = '#aebbdc';
  c.beginPath();
  c.arc(m, toit - 10, 24.5, 0, T);
  c.fill();
  c.strokeStyle = ENCRE;
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * T;
    c.lineWidth = i % 3 ? 1.3 : 2.8;
    c.beginPath();
    c.moveTo(m + Math.cos(t) * 18, toit - 10 + Math.sin(t) * 18);
    c.lineTo(m + Math.cos(t) * 23, toit - 10 + Math.sin(t) * 23);
    c.stroke();
  }
  for (const [t, r, w] of [[-1.9, 11, 3.2], [2.5, 18, 2]] as const) {
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(m - Math.cos(t) * 4, toit - 10 - Math.sin(t) * 4);
    c.lineTo(m + Math.cos(t) * r, toit - 10 + Math.sin(t) * r);
    c.stroke();
  }
  // le portail
  for (let i = 2; i >= 0; i--) {
    c.fillStyle = i % 2 ? PIERRE : ENCRE;
    arc(c, m - 24 - i * 3, toit + 38 - i * 3, 48 + i * 6, facade - 38 + i * 3);
    c.fill();
  }
  c.strokeStyle = '#39415a';
  c.lineWidth = 1.2;
  c.beginPath();
  for (const d of [-12, 0, 12]) {
    c.moveTo(m + d, toit + 42);
    c.lineTo(m + d, h);
  }
  c.stroke();
  c.strokeStyle = ENCRE;
  c.lineWidth = 2.6;
  c.strokeRect(-1, -1, l + 2, h + 2);
}

/** Une tour sans cloche : le toit crevé, les abat-son ouverts, une corde qui pend. */
export function beffroi(c: Pinceau, a: Alea, b: Batiment, fenetres: Fenetre[]): void {
  const { l, h } = b;
  const facade = 122;
  const toit = h - facade;
  const m = l / 2;
  c.fillStyle = ENCRE;
  c.fillRect(-3, -3, l + 6, h + 5);
  // quatre versants d'ardoise
  for (const [pts, fond] of [
    [[0, 0, l, 0, m, toit * 0.46], '#262d42'], [[0, 0, m, toit * 0.46, 0, toit], '#39425a'],
    [[l, 0, m, toit * 0.46, l, toit], '#2e364c'], [[0, toit, m, toit * 0.46, l, toit], '#4a546e'],
  ] as const) {
    c.save();
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    c.lineTo(pts[2], pts[3]);
    c.lineTo(pts[4], pts[5]);
    c.closePath();
    c.clip();
    c.fillStyle = fond;
    c.fillRect(0, 0, l, toit);
    c.strokeStyle = 'rgba(5,7,15,0.7)';
    c.lineWidth = 0.8;
    c.beginPath();
    for (let y = 7; y < toit; y += 7) for (let x = ((y / 7) % 2) * 5; x < l; x += 10) {
      if (a.suivant() < 0.08) continue;
      c.moveTo(x, y - 5);
      c.quadraticCurveTo(x + 5, y + 2, x + 10, y - 5);
    }
    c.stroke();
    c.restore();
  }
  c.strokeStyle = ENCRE;
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(l, toit);
  c.moveTo(l, 0);
  c.lineTo(0, toit);
  c.stroke();
  // le trou par où elle est tombée
  c.fillStyle = ENCRE;
  c.beginPath();
  const n = 13;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * T;
    const r = (i % 2 ? 30 : 20) + a.entre(-3, 5);
    c.lineTo(m + 12 + Math.cos(t) * r, toit * 0.6 + Math.sin(t) * r * 0.72);
  }
  c.fill();
  c.strokeStyle = PIERRE;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(m - 12, toit * 0.44);
  c.lineTo(m + 28, toit * 0.7);
  c.moveTo(m + 30, toit * 0.42);
  c.lineTo(m + 4, toit * 0.76);
  c.stroke();
  // la façade
  c.fillStyle = '#2f3750';
  c.fillRect(0, toit, l, facade);
  c.strokeStyle = 'rgba(5,7,15,0.55)';
  c.lineWidth = 0.8;
  c.beginPath();
  for (let y = toit + 9, r = 0; y < h; y += 9, r++) {
    c.moveTo(0, y);
    c.lineTo(l, y + a.entre(-0.6, 0.6));
    for (let x = (r % 2) * 11 + 11; x < l; x += 22) {
      c.moveTo(x, y);
      c.lineTo(x, y + 9);
    }
  }
  c.stroke();
  for (const x of [0, l - 15]) {
    c.fillStyle = '#4a546e';
    c.fillRect(x, toit, 15, facade);
    c.fillStyle = ENCRE;
    c.fillRect(x + (x ? 0 : 13), toit, 2, facade);
  }
  c.fillStyle = PIERRE;
  c.fillRect(-3, toit - 3, l + 6, 5);
  c.fillStyle = ENCRE;
  c.fillRect(-3, toit + 2, l + 6, 2);
  // les baies : on voit la Nuit au travers
  for (const x of [m - 34, m + 34]) {
    c.fillStyle = PIERRE;
    arc(c, x - 20, toit + 11, 40, 62);
    c.fill();
    c.fillStyle = '#0a0f20';
    arc(c, x - 16, toit + 15, 32, 58);
    c.fill();
    c.strokeStyle = '#4a546e';
    c.lineWidth = 2.6;
    c.beginPath();
    for (let y = toit + 34; y < toit + 72; y += 8) {
      if (a.suivant() < 0.35) continue;
      c.moveTo(x - 15, y);
      c.lineTo(x + 15, y + 3);
    }
    c.stroke();
  }
  c.strokeStyle = '#8a96b4';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(m + 34, toit + 16);
  c.quadraticCurveTo(m + 31, toit + 54, m + 36, toit + 88);
  c.stroke();
  // la porte
  c.fillStyle = PIERRE;
  arc(c, m - 15, h - 40, 30, 40);
  c.fill();
  c.fillStyle = ENCRE;
  arc(c, m - 12, h - 37, 24, 37);
  c.fill();
  fenetres.push({ x: m - 50, y: toit + 17, l: 32, h: 54, rang: 0.4 + a.suivant() * 0.5 });
  c.strokeStyle = ENCRE;
  c.lineWidth = 2.6;
  c.strokeRect(-1, -1, l + 2, h + 2);
}

/** Une murette de pierres sèches : trois assises, et les pierres de tête. */
export function muret(c: Pinceau, a: Alea, b: Batiment): void {
  const { l, h } = b;
  const debout = h > l;
  c.fillStyle = ENCRE;
  c.beginPath();
  c.roundRect(-2.5, -2.5, l + 5, h + 6, 5);
  c.fill();
  const pierre = (x: number, y: number, pl: number, ph: number, v: number): void => {
    c.fillStyle = `rgb(${v},${v + 6},${v + 24})`;
    c.beginPath();
    c.roundRect(x + 0.7, y + 0.7, Math.max(1, pl - 1.4), Math.max(1, ph - 1.4), 2.6);
    c.fill();
  };
  if (debout) {
    for (let y = 0; y < h - 12;) {
      const d = Math.min(h - 12 - y, a.entre(8, 14));
      const c0 = a.entre(9, 17);
      pierre(0, y, c0, d, 74 + a.entier(34));
      pierre(c0, y, l - c0, d, 66 + a.entier(34));
      y += d;
    }
    for (let x = 0; x < l;) {
      const d = Math.min(l - x, a.entre(8, 13));
      pierre(x, h - 12, d, 12, 42 + a.entier(16));
      x += d;
    }
    return;
  }
  for (const [y, ph, v] of [[0, 11, 84], [11, 8.5, 52], [19.5, 8.5, 42]] as const) {
    for (let x = 0; x < l;) {
      const d = Math.min(l - x, a.entre(9, 21));
      pierre(x, y, d, ph, v + a.entier(26));
      x += d;
    }
  }
}

/** Une serre : du fer, du verre, et des plantes noires qui ont continué sans personne. */
export function serre(c: Pinceau, a: Alea, b: Batiment, fenetres: Fenetre[]): void {
  const { l, h } = b;
  const facade = 74;
  const toit = h - facade;
  c.fillStyle = ENCRE;
  c.fillRect(-3, -3, l + 6, h + 5);
  const g = c.createLinearGradient(0, 0, 0, toit);
  g.addColorStop(0, '#2c3854');
  g.addColorStop(0.42, '#5f7196');
  g.addColorStop(0.5, '#8296bd');
  g.addColorStop(1, '#465575');
  c.fillStyle = g;
  c.fillRect(0, 0, l, toit);
  c.fillStyle = '#33405f';
  c.fillRect(0, toit, l, facade);
  // ce qui pousse derrière
  const plante = (x: number, y: number, taille: number): void => {
    c.strokeStyle = 'rgba(8,12,26,0.72)';
    c.fillStyle = 'rgba(8,12,26,0.72)';
    const n = 5 + a.entier(4);
    for (let i = 0; i < n; i++) {
      const t = -Math.PI / 2 + ((i - (n - 1) / 2) / n) * 2.5 + a.entre(-0.12, 0.12);
      const q = taille * a.entre(0.7, 1.1);
      const ex = x + Math.cos(t) * q;
      const ey = y + Math.sin(t) * q;
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + Math.cos(t) * q * 0.4, y - q * 0.7, ex, ey);
      c.stroke();
      c.beginPath();
      c.ellipse(ex, ey, taille * 0.24, taille * 0.09, t + 0.5, 0, T);
      c.fill();
    }
  };
  c.save();
  c.beginPath();
  c.rect(0, 0, l, h);
  c.clip();
  for (let x = 20; x < l; x += 38) {
    plante(x + a.entre(-6, 6), toit * a.entre(0.66, 0.95), a.entre(26, 46));
    plante(x + a.entre(-6, 6), h - 6, a.entre(34, 58));
  }
  // vitres tombées
  c.fillStyle = 'rgba(5,7,15,0.8)';
  for (let i = 0; i < 14; i++) c.fillRect(Math.floor(a.entre(0, l / 23)) * 23 + 1.5, Math.floor(a.entre(0, toit / 21)) * 21 + 1.5, 20, 18);
  c.restore();
  // la charpente de fer
  c.strokeStyle = '#a4b2d2';
  c.lineWidth = 1.1;
  c.beginPath();
  for (let x = 23; x < l; x += 23) {
    c.moveTo(x, 0);
    c.lineTo(x, h);
  }
  for (let y = 21; y < toit; y += 21) {
    c.moveTo(0, y);
    c.lineTo(l, y);
  }
  c.moveTo(0, toit + 26);
  c.lineTo(l, toit + 26);
  c.stroke();
  c.strokeStyle = 'rgba(5,7,15,0.8)';
  c.lineWidth = 0.9;
  c.beginPath();
  for (let x = 24.3; x < l; x += 23) {
    c.moveTo(x, 0);
    c.lineTo(x, h);
  }
  c.stroke();
  // faîtage, sablière, pignon de la porte
  c.fillStyle = ENCRE;
  c.fillRect(-2, toit * 0.46 - 2, l + 4, 5);
  c.fillStyle = '#c0cbe6';
  c.fillRect(-2, toit * 0.46 - 2, l + 4, 1.6);
  for (let x = 6; x < l; x += 12) {
    c.fillStyle = ENCRE;
    c.beginPath();
    c.moveTo(x - 3, toit * 0.46 - 1);
    c.lineTo(x, toit * 0.46 - 8);
    c.lineTo(x + 3, toit * 0.46 - 1);
    c.fill();
  }
  c.fillStyle = PIERRE;
  c.fillRect(-2, toit - 2, l + 4, 3.6);
  c.fillStyle = ENCRE;
  c.fillRect(-2, toit + 1.6, l + 4, 2);
  c.fillStyle = PIERRE;
  c.fillRect(0, h - 11, l, 11);
  c.fillStyle = 'rgba(5,7,15,0.5)';
  for (let x = 0; x < l; x += 15) c.fillRect(x, h - 11, 1, 11);
  const m = l / 2;
  c.fillStyle = ENCRE;
  arc(c, m - 21, toit + 8, 42, facade - 8);
  c.fill();
  c.fillStyle = '#4d5f86';
  arc(c, m - 17, toit + 12, 34, facade - 12);
  c.fill();
  c.strokeStyle = '#a4b2d2';
  c.lineWidth = 1.4;
  arc(c, m - 17, toit + 12, 34, facade - 12);
  c.moveTo(m, toit + 12);
  c.lineTo(m, h);
  c.moveTo(m - 17, toit + 40);
  c.lineTo(m + 17, toit + 40);
  c.stroke();
  for (const x of [m - 80, m + 50]) if (x > 6 && x < l - 34) fenetres.push({ x, y: toit + 12, l: 30, h: facade - 26, rang: a.suivant() });
  c.strokeStyle = ENCRE;
  c.lineWidth = 2.6;
  c.strokeRect(-1, -1, l + 2, h + 2);
}

/** Une haie au cordeau : le dessus clair, la face à l'ombre, une boule à chaque bout. */
export function haie(c: Pinceau, a: Alea, b: Batiment): void {
  const { l, h } = b;
  const face = 14;
  c.fillStyle = ENCRE;
  c.beginPath();
  c.roundRect(-3, -4, l + 6, h + 8, 8);
  c.fill();
  c.fillStyle = '#4d5b76';
  c.beginPath();
  c.roundRect(0, -1, l, h - face + 1, 6);
  c.fill();
  c.fillStyle = '#28314a';
  c.beginPath();
  c.roundRect(0, h - face, l, face, [0, 0, 6, 6]);
  c.fill();
  const feuilles = (x0: number, y0: number, w: number, hh: number, n: number, clair: string): void => {
    for (let i = 0; i < n; i++) {
      const x = x0 + a.entre(2, w - 2);
      const y = y0 + a.entre(1, hh - 1);
      c.fillStyle = a.suivant() < 0.5 ? 'rgba(9,13,26,0.62)' : clair;
      c.beginPath();
      c.ellipse(x, y, 2.9, 1.4, a.entre(0, 3.1), 0, T);
      c.fill();
    }
  };
  feuilles(0, 0, l, h - face, ((h - face) * l) / 24, 'rgba(158,176,206,0.6)');
  feuilles(0, h - face, l, face, (face * l) / 26, 'rgba(96,112,146,0.6)');
  const bouts = l > h ? [[13, h / 2 - 7], [l - 13, h / 2 - 7]] : [[l / 2, 10], [l / 2, h - 20]];
  for (const [x, y] of bouts as [number, number][]) {
    c.fillStyle = ENCRE;
    c.beginPath();
    c.arc(x, y - 4, 16, 0, T);
    c.fill();
    c.fillStyle = '#5b6a88';
    c.beginPath();
    c.arc(x - 1, y - 6, 12.6, 0, T);
    c.fill();
    feuilles(x - 11, y - 17, 22, 22, 26, 'rgba(176,192,220,0.7)');
  }
}
