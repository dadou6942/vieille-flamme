import type { TypeEnnemi } from '../donnees/ennemis';
import { bourdon, chef, passeur, tailleuse } from './grands';
import { toilesDe } from './atelier';
import { cuire, RES, serie, trait, yeux, type Image } from './encre';
import { cristaux, flammeches } from './jouets';
import { calque, ENCRE, teinter, type Pinceau } from './outils';
import { chien, civiere, jumelle, marchand, mere, pleureuse, porteur, sonneur } from './visiteurs';

export type { Image } from './encre';

const T = Math.PI * 2;

/** Rampant : une échine, deux bras trop longs, rien qui ressemble à un visage. */
function rampant(c: Pinceau, p: number): void {
  const o = Math.sin(p * T);
  const q = Math.cos(p * T);
  // bras du fond
  trait(c, 2.2, 6, -9, 12 - o * 3, -13, 15 - o * 5, -1);
  trait(c, 2, -8, -6, -12 + o * 2, -9, -14 + o * 3, 0);
  // échine
  c.beginPath();
  c.moveTo(-17, -1);
  c.quadraticCurveTo(-15, -9, -8, -12 - q);
  c.quadraticCurveTo(-1, -18 - q * 1.4, 7, -13 - q * 0.6);
  c.quadraticCurveTo(14, -14, 17, -8.5);
  c.quadraticCurveTo(17, -4.5, 12, -4.8);
  c.quadraticCurveTo(4, -2, -5, -3);
  c.quadraticCurveTo(-11, 0, -17, -1);
  c.fill();
  // vertèbres
  for (let i = 0; i < 4; i++) {
    const x = -9 + i * 4.6;
    const y = -12.2 - Math.sin((i / 3) * Math.PI) * 3 - q;
    c.beginPath();
    c.moveTo(x - 1.8, y + 1.5);
    c.lineTo(x - 1.2, y - 3.2);
    c.lineTo(x + 1.6, y + 1);
    c.fill();
  }
  // bras de devant, griffes
  const mx = 17 + o * 5;
  trait(c, 2.8, 7, -9, 14 + o * 3, -15, mx, -1.5);
  for (const g of [-2.5, 0, 2.5]) trait(c, 1, mx, -1.5, mx + 3, g * 0.6);
  trait(c, 2.4, -7, -5, -10 - o * 3, -8, -12 - o * 4, 0);
}

/** Une petite : une tête trop grosse, deux oreilles de tissu, et une traîne qui n'a pas fini de sortir des pavés. Elle va par bonds. */
function petite(c: Pinceau, p: number): void {
  const o = Math.sin(p * T);
  const saut = Math.max(0, o) * 5;
  const y = -saut;
  const tasse = 1 - 0.12 * Math.max(0, -o);
  // pattes
  trait(c, 3, -3, -7 + y, -6 - o * 3, -3 + y * 0.6, -5 - o * 5, 0);
  trait(c, 3, 5, -7 + y, 7 + o * 3, -3 + y * 0.6, 9 + o * 4, 0);
  c.save();
  c.translate(0, y);
  c.scale(1 + (1 - tasse) * 0.7, tasse);
  // corps et traîne
  c.beginPath();
  c.moveTo(9, -9);
  c.quadraticCurveTo(6, -3, -2, -4);
  c.quadraticCurveTo(-9, -3, -15 - o * 2, -5 + o * 2.4);
  c.quadraticCurveTo(-13, -9, -18 - o * 1.5, -12 + o * 2);
  c.quadraticCurveTo(-9, -13, -5, -19);
  c.fill();
  // tête
  c.beginPath();
  c.ellipse(4, -19, 11.5, 10, 0.12, 0, T);
  c.fill();
  // oreilles
  for (const [x, l, t] of [[-3, 11, -0.55], [8, 9, 0.3]] as const) {
    c.beginPath();
    c.moveTo(x - 4, -24);
    c.quadraticCurveTo(x + t * 6 - 2, -30 - l * 0.4, x + t * l - o * 1.6, -26 - l - o);
    c.quadraticCurveTo(x + 4, -30, x + 4, -25);
    c.fill();
  }
  // bras tendus
  trait(c, 2.2, 6, -11, 14, -13 - o * 2, 19 + o * 1.5, -10 - o * 3);
  c.restore();
}

/** Moucheur : un éteignoir pour tête, une robe de fumée. */
function moucheur(c: Pinceau, p: number, inspire: boolean): void {
  const o = Math.sin(p * T);
  const g = inspire ? 1.22 : 1;
  // robe
  c.beginPath();
  c.moveTo(-5 * g, -29);
  c.quadraticCurveTo(-10 * g, -17, -10 - o * 1.5, -3);
  for (let i = 0; i < 5; i++) {
    const x0 = -10 + i * 4;
    c.quadraticCurveTo(x0 + 1, 3 + Math.sin(p * T + i * 1.6) * 2.4, x0 + 4, -4 + Math.sin(p * T + i) * 1.5);
  }
  c.quadraticCurveTo(10 * g, -17, 5 * g, -29);
  c.fill();
  // bras fins
  if (inspire) {
    trait(c, 1.7, -5, -25, -14, -31, -17, -40);
    trait(c, 1.7, 5, -25, 14, -31, 17, -40);
  } else {
    trait(c, 1.6, -4, -24, -11, -17, -8 - o * 2, -9);
    trait(c, 1.6, 4, -24, 11, -18, 12 + o * 2, -11);
  }
  // éteignoir
  c.beginPath();
  c.moveTo(-10.5 * g, -27);
  c.quadraticCurveTo(-3.5, -34, -1.4, -49);
  c.lineTo(1.4, -49);
  c.quadraticCurveTo(3.5, -34, 10.5 * g, -27);
  c.quadraticCurveTo(0, -23.5, -10.5 * g, -27);
  c.fill();
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(0, -51.5, 2.6, 0, T);
  c.stroke();
  // l'anse
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-3, -40);
  c.quadraticCurveTo(-13, -43, -12, -34);
  c.stroke();
}

/** Le réverbère, éteint. Le Mime copie exactement ce dessin. */
export function reverbere(c: Pinceau): void {
  // socle
  c.beginPath();
  c.moveTo(-8, 1);
  c.lineTo(-7, -4);
  c.lineTo(-4.5, -6);
  c.lineTo(-3, -13);
  c.lineTo(3, -13);
  c.lineTo(4.5, -6);
  c.lineTo(7, -4);
  c.lineTo(8, 1);
  c.fill();
  // fût et bagues
  c.fillRect(-1.6, -62, 3.2, 50);
  for (const y of [-15, -34, -52]) c.fillRect(-3, y, 6, 1.8);
  // barre d'échelle et volutes
  trait(c, 1.5, -9, -55, 9, -55);
  c.lineWidth = 1.2;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(s * 5.5, -58.5, 3.2, 0, T);
    c.stroke();
    c.beginPath();
    c.arc(s * 9, -55, 1.4, 0, T);
    c.fill();
  }
  // lanterne : montants, sans vitres
  c.beginPath();
  c.moveTo(-4.5, -62);
  c.lineTo(4.5, -62);
  c.lineTo(5.5, -64);
  c.lineTo(-5.5, -64);
  c.fill();
  trait(c, 1.2, -4.8, -64, -7.5, -78);
  trait(c, 1.2, 4.8, -64, 7.5, -78);
  trait(c, 0.9, 0, -64, 0, -78);
  c.beginPath();
  c.moveTo(-9.5, -78);
  c.lineTo(9.5, -78);
  c.quadraticCurveTo(4, -82, 2.5, -87);
  c.lineTo(-2.5, -87);
  c.quadraticCurveTo(-4, -82, -9.5, -78);
  c.fill();
  trait(c, 1.3, 0, -87, 0, -93);
  c.beginPath();
  c.arc(0, -90, 1.5, 0, T);
  c.fill();
}

/** Où brûlent les cinq branches de la Grande Lampe, depuis son pied : le milieu d'abord, puis de proche en proche. */
export const BRANCHES_FEUX = [[0, -138], [-28, -110], [28, -110], [-54, -90], [54, -90]] as const;

/** La Grande Lampe : trois degrés, un fût bagué, et cinq lanternes au bout de ses branches. */
function grandeLampe(c: Pinceau): void {
  c.beginPath();
  c.moveTo(-26, 3);
  for (const [x, y] of [[-24, -5], [-18, -6], [-16, -13], [-11, -15], [-8, -28], [8, -28], [11, -15], [16, -13], [18, -6], [24, -5], [26, 3]] as const) c.lineTo(x, y);
  c.fill();
  c.fillRect(-3, -124, 6, 100);
  for (const y of [-34, -56, -80, -120]) c.fillRect(-5.5, y, 11, 2.8);
  c.beginPath();
  c.ellipse(0, -68, 6.6, 9, 0, 0, T);
  c.fill();
  for (const s of [-1, 1]) {
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(0, -78);
    c.bezierCurveTo(s * 18, -58, s * 54, -56, s * 54, -80);
    c.moveTo(0, -100);
    c.bezierCurveTo(s * 8, -82, s * 28, -80, s * 28, -100);
    c.stroke();
    // volutes
    c.lineWidth = 1.8;
    for (const [x, y, r] of [[20, -58, 6], [38, -72, 5], [13, -80, 4]] as const) {
      c.beginPath();
      c.arc(s * x, y, r, 0, T);
      c.stroke();
    }
  }
  BRANCHES_FEUX.forEach(([x, y], i) => {
    const k = i ? 1 : 1.4;
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.beginPath();
    c.moveTo(-4, 11);
    c.lineTo(4, 11);
    c.lineTo(6, 7);
    c.lineTo(-6, 7);
    c.fill();
    trait(c, 1.3, -5, 7, -7.5, -7);
    trait(c, 1.3, 5, 7, 7.5, -7);
    c.beginPath();
    c.moveTo(-9.5, -7);
    c.lineTo(9.5, -7);
    c.quadraticCurveTo(4, -11, 2.5, -16);
    c.lineTo(-2.5, -16);
    c.quadraticCurveTo(-4, -11, -9.5, -7);
    c.fill();
    trait(c, 1.4, 0, -16, 0, -21);
    c.beginPath();
    c.arc(0, -19, 1.7, 0, T);
    c.fill();
    c.restore();
  });
}

/** Mime éveillé : le fût s'est fendu en pattes, la lanterne en mâchoire. */
function mime(c: Pinceau, p: number, ouverture: number): void {
  const o = Math.sin(p * T);
  const e = ouverture;
  for (let i = 0; i < 5; i++) {
    const s = i / 4 - 0.5;
    const lever = Math.sin(p * T + i * 2.1) * 4 * e;
    c.lineWidth = 2.6 - Math.abs(s);
    c.beginPath();
    c.moveTo(s * 5, -40);
    c.quadraticCurveTo(s * 62 * e, -46 - lever * 1.5, s * 52 * e + o * 1.5, Math.min(0, -lever));
    c.stroke();
  }
  c.save();
  c.translate(0, -38);
  c.rotate(o * 0.1 * e);
  c.beginPath();
  c.moveTo(-4, 4);
  c.quadraticCurveTo(-8, -8, -3, -18);
  c.lineTo(3, -18);
  c.quadraticCurveTo(8, -8, 4, 4);
  c.fill();
  // mâchoire basse
  c.beginPath();
  c.moveTo(-8 - 3 * e, -20);
  c.lineTo(8 + 3 * e, -20);
  c.lineTo(4, -15);
  c.lineTo(-4, -15);
  c.fill();
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(i * 2.9 - 1.1, -20);
    c.lineTo(i * 2.9, -20 - 5 * e);
    c.lineTo(i * 2.9 + 1.1, -20);
    c.fill();
  }
  // toit relevé
  c.translate(0, -24 - 11 * e);
  c.rotate(-0.2 * e + o * 0.05);
  c.beginPath();
  c.moveTo(-12, 0);
  c.lineTo(12, 0);
  c.quadraticCurveTo(5, -5, 2.5, -11);
  c.lineTo(-2.5, -11);
  c.quadraticCurveTo(-5, -5, -12, 0);
  c.fill();
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(i * 3.2 - 1.2, 0);
    c.lineTo(i * 3.2, 5.5 * e);
    c.lineTo(i * 3.2 + 1.2, 0);
    c.fill();
  }
  trait(c, 1.3, 0, -11, 1, -17);
  c.restore();
  trait(c, 1.6, -7, -60, -7 - 4 * e, -70);
  trait(c, 1.6, 7, -60, 7 + 3 * e, -70);
}

/** Veuve de suie : une cloche de voiles, une tête penchée. `leve` : le voile se soulève avant la larme. */
function veuve(c: Pinceau, p: number, leve: boolean): void {
  const o = Math.sin(p * T);
  const g = leve ? 1.25 : 1;
  c.beginPath();
  c.moveTo(-4, -44);
  c.bezierCurveTo(-12 * g, -36, -10 * g, -16, -15 * g - o, -1);
  for (let i = 0; i < 6; i++) {
    const x0 = -15 * g + i * 5 * g;
    c.quadraticCurveTo(x0 + 2, 4 + Math.sin(p * T + i * 1.3) * 1.8, x0 + 5 * g, -2 + Math.sin(p * T + i) * 1.2);
  }
  c.bezierCurveTo(10 * g, -16, 12 * g, -36, 4, -44);
  c.fill();
  // la tête, penchée, sous un peigne
  c.beginPath();
  c.ellipse(1.5, -45, 5.6, 6.6, 0.25, 0, T);
  c.fill();
  for (let i = -2; i <= 2; i++) trait(c, 1, 1 + i * 2, -50, 1 + i * 3.2, -57 + Math.abs(i));
  // voiles qui traînent
  c.lineWidth = 1.2;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * 5, -46);
    c.bezierCurveTo(s * 15 * g, -40, s * 13 * g, -26 + o * 2, s * 19 * g, -16 + o * 3);
    c.stroke();
  }
  // mains jointes, ou levées
  if (leve) {
    trait(c, 1.8, -5, -32, -13, -40, -10, -52);
    trait(c, 1.8, 5, -32, 13, -40, 11, -52);
  }
}

/** Ancien : un Rampant qui n'a pas cessé de grossir. Des échines sur l'échine. */
function ancien(c: Pinceau, p: number): void {
  const o = Math.sin(p * T);
  const q = Math.cos(p * T);
  trait(c, 5, 14, -20, 26 - o * 5, -30, 32 - o * 7, -2);
  trait(c, 4.4, -18, -14, -28 + o * 4, -20, -32 + o * 5, 0);
  c.beginPath();
  c.moveTo(-39, -2);
  c.bezierCurveTo(-36, -20, -22, -30 - q * 2, -8, -38 - q * 2);
  c.bezierCurveTo(8, -46 - q * 2, 22, -36, 32, -28);
  c.bezierCurveTo(41, -22, 40, -11, 28, -10);
  c.bezierCurveTo(12, -4, -8, -5, -20, -6);
  c.quadraticCurveTo(-30, 0, -39, -2);
  c.fill();
  for (let i = 0; i < 8; i++) {
    const x = -28 + i * 7;
    const y = -20 - Math.sin(((i + 1) / 9) * Math.PI) * 20 - q * 1.6;
    const l = 7 + (i % 3) * 5;
    c.beginPath();
    c.moveTo(x - 3.4, y + 4);
    c.lineTo(x - 3 - l * 0.35, y - l);
    c.lineTo(x + 3, y + 3);
    c.fill();
  }
  const mx = 38 + o * 7;
  trait(c, 6, 15, -20, 30 + o * 5, -33, mx, -2);
  for (const g of [-4, 0, 4]) trait(c, 1.8, mx, -2, mx + 7, g * 0.6);
  trait(c, 5, -15, -12, -23 - o * 5, -18, -28 - o * 7, 0);
}

/** Le Veilleur Creux : un manteau de ronde sans personne dedans, une lanterne vide, une hallebarde. `bras` : 0 baissés, 1 levés. */
function veilleur(c: Pinceau, p: number, bras: number, ouvert: number): void {
  const o = Math.sin(p * T);
  // cape du dos, en lambeaux
  c.beginPath();
  c.moveTo(-15, -118);
  c.bezierCurveTo(-34, -88, -34, -40, -40 - o * 2, -4);
  for (let i = 0; i < 9; i++) {
    const x0 = -40 + i * 9;
    c.lineTo(x0 + 3, -14 - (i % 2) * 8 + Math.sin(p * T + i) * 2);
    c.lineTo(x0 + 9, 1 + Math.sin(p * T + i * 1.7) * 3);
  }
  c.bezierCurveTo(36, -40, 34, -88, 15, -118);
  c.fill();
  // col relevé, et rien au-dessus : le chapeau flotte
  c.beginPath();
  c.moveTo(-17, -112);
  c.lineTo(-13, -134);
  c.quadraticCurveTo(0, -124, 13, -134);
  c.lineTo(17, -112);
  c.fill();
  c.save();
  c.translate(0, -146 - o * 1.6);
  c.rotate(-0.06 + o * 0.03);
  c.beginPath();
  c.ellipse(0, 0, 25, 5, 0, 0, T);
  c.fill();
  c.beginPath();
  c.moveTo(-13, 0);
  c.bezierCurveTo(-13, -16, -9, -24, -10, -30);
  c.lineTo(10, -31);
  c.bezierCurveTo(9, -22, 13, -16, 13, 0);
  c.fill();
  c.restore();
  // bras gauche : la hallebarde
  const hx = -36 - bras * 6;
  const hy = -74 - bras * 34;
  trait(c, 8, -15, -106, -31, -92 - bras * 14, hx, hy);
  c.save();
  c.translate(hx, hy);
  c.rotate(-0.08 - bras * 0.55);
  c.fillRect(-1.8, -92, 3.6, 166);
  c.beginPath();
  c.moveTo(0, -118);
  c.lineTo(4, -92);
  c.lineTo(-4, -92);
  c.fill();
  c.beginPath();
  c.moveTo(-2, -92);
  c.bezierCurveTo(-20, -98, -24, -78, -17, -66);
  c.bezierCurveTo(-13, -74, -8, -76, -2, -74);
  c.fill();
  c.beginPath();
  c.moveTo(2, -88);
  c.lineTo(13, -83);
  c.lineTo(2, -78);
  c.fill();
  c.restore();
  // bras droit : la lanterne vide
  const lx = 35 + bras * 4;
  const ly = -78 - bras * 42;
  trait(c, 8, 15, -106, 30, -94 - bras * 16, lx, ly);
  c.save();
  c.translate(lx, ly);
  c.rotate(o * 0.12);
  trait(c, 1.6, 0, 0, 0, 8);
  c.lineWidth = 2;
  c.strokeRect(-9, 12, 18, 22);
  trait(c, 1.4, -3, 12, -3, 34);
  trait(c, 1.4, 3, 12, 3, 34);
  c.beginPath();
  c.moveTo(-12, 12);
  c.lineTo(0, 3);
  c.lineTo(12, 12);
  c.fill();
  c.fillRect(-11, 33, 22, 4);
  c.restore();
  // le manteau s'ouvre sur le vide
  c.globalCompositeOperation = 'destination-out';
  c.beginPath();
  c.moveTo(0, -112);
  c.bezierCurveTo(-7 * ouvert, -84, -11 * ouvert, -48, -5 * ouvert, -16);
  c.lineTo(5 * ouvert, -16);
  c.bezierCurveTo(11 * ouvert, -48, 7 * ouvert, -84, 0, -112);
  c.fill();
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 5; i++) trait(c, 1.6, -7 * ouvert, -92 + i * 15, 0, -88 + i * 15, 7 * ouvert, -92 + i * 15);
}

/** Cierge planté entre deux pavés. */
function cierge(): HTMLCanvasElement {
  const { toile, c } = calque(20, 26, 3);
  c.translate(10, 24);
  c.fillStyle = '#f2e6cc';
  c.strokeStyle = ENCRE;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-3.4, 0);
  c.lineTo(-3, -13);
  c.quadraticCurveTo(0, -15, 3, -13);
  c.lineTo(3.4, 0);
  c.quadraticCurveTo(0, 2, -3.4, 0);
  c.fill();
  c.stroke();
  c.fillStyle = '#d9c9a6';
  c.beginPath();
  c.ellipse(0, 0.5, 6.5, 1.9, 0, 0, T);
  c.fill();
  return toile;
}

/** Encensoir : une boule de cuivre ajourée. */
function encensoir(): HTMLCanvasElement {
  const { toile, c } = calque(36, 36, 3);
  c.translate(18, 18);
  c.fillStyle = '#ffb554';
  c.beginPath();
  c.arc(0, 0, 11, 0, T);
  c.fill();
  c.strokeStyle = ENCRE;
  c.lineWidth = 2.6;
  c.stroke();
  c.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * T;
    c.beginPath();
    c.moveTo(Math.cos(a) * 3.5, Math.sin(a) * 3.5);
    c.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
    c.stroke();
  }
  c.beginPath();
  c.arc(0, 0, 6.5, 0, T);
  c.stroke();
  c.fillStyle = '#fff1cf';
  c.beginPath();
  c.arc(0, 0, 3, 0, T);
  c.fill();
  return toile;
}

/** Les gardiens : leur dessin, sa place, et l'ombre à leurs pieds. */
const CADRES: Partial<Record<TypeEnnemi, { dessin: (c: Pinceau, p: number, leve: number) => void; l: number; h: number; sol: number }>> = {
  passeur: { dessin: passeur, l: 250, h: 236, sol: 0 },
  chef: { dessin: chef, l: 130, h: 220, sol: 34 },
  bourdon: { dessin: bourdon, l: 170, h: 200, sol: 48 },
  tailleuse: { dessin: tailleuse, l: 160, h: 220, sol: 46 },
};

/** Images de sa marche, et de son geste. */
const POSES = [6, 4] as const;

/** Le regard de chacune, autour d'un point. */
const REGARDS: Record<TypeEnnemi, (c: Pinceau) => void> = {
  rampant: (c) => {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 2.7, 0, 1.35, 1.6, 0, 0, T);
      c.fill();
    }
  },
  moucheur: (c) => {
    c.beginPath();
    c.ellipse(0, 0, 5.4, 0.95, 0, 0, T);
    c.fill();
  },
  mime: (c) => {
    c.beginPath();
    c.ellipse(0, 0, 2.6, 3.4, 0, 0, T);
    c.fill();
  },
  // elle pleure : deux traits qui coulent
  veuve: (c) => {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 2, 0.6, 0.8, 2.3, 0, 0, T);
      c.fill();
    }
  },
  // un seul œil, sous la cloche
  sonneur: (c) => {
    c.beginPath();
    c.ellipse(0, 0, 2.2, 2.2, 0, 0, T);
    c.fill();
  },
  // les Jumelles se partagent leurs yeux : un chacune
  jumelle: (c) => {
    c.beginPath();
    c.ellipse(0, 0, 3, 1.5, 0, 0, T);
    c.fill();
  },
  // cinq fentes, dans l'entrebâillement du couvercle
  porteur: (c) => {
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.ellipse(i * 4.4, -i * 0.9, 1.3, 0.8, 0, 0, T);
      c.fill();
    }
  },
  mere: (c) => {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 2.6, 0.4, 1, 2.7, 0, 0, T);
      c.fill();
    }
  },
  ancien: (c) => {
    for (const [x, y] of [[-4, 0.6], [-1.2, -1.6], [1.8, -0.4], [4.6, 1]] as const) {
      c.beginPath();
      c.arc(x, y, 1.1, 0, T);
      c.fill();
    }
  },
  // deux fentes au fond du capuchon
  passeur: (c) => {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 2.5, 0, 1.7, 0.8, s * -0.3, 0, T);
      c.fill();
    }
  },
  // un rond, un trait : il a gardé son monocle
  chef: (c) => {
    c.beginPath();
    c.ellipse(-2.8, 0, 1.2, 1.5, 0, 0, T);
    c.ellipse(3, 0, 2.5, 2.5, 0, 0, T);
    c.fill();
  },
  // ils sont dans la fêlure
  bourdon: (c) => {
    for (const [x, y] of [[-3.6, 1], [0.4, -1.6], [4, 1.6]] as const) {
      c.beginPath();
      c.ellipse(x, y, 1.5, 1.9, 0, 0, T);
      c.fill();
    }
  },
  tailleuse: (c) => {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 2.5, 0, 1.5, 0.6, 0, 0, T);
      c.fill();
    }
  },
  veilleur: (c) => {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 2.4, 0, 1.5, 0.9, s * 0.3, 0, T);
      c.fill();
    }
  },
};

export class Silhouettes {
  private readonly contours = new WeakMap<Image, HTMLCanvasElement>();

  /** Un trait clair tout autour, pour qui préfère des formes nettes. Cuit à la première demande. */
  contour(im: Image): HTMLCanvasElement {
    let t = this.contours.get(im);
    if (t) return t;
    const plein = teinter(im.lisere, '#dfe9ff');
    const k = calque(im.l, im.h, RES);
    for (let i = 0; i < 12; i++) k.c.drawImage(plein, Math.cos((i / 12) * T) * 1.7, Math.sin((i / 12) * T) * 1.7, im.l, im.h);
    t = k.toile;
    this.contours.set(im, t);
    return t;
  }

  readonly rampant = serie(8, (p) => cuire(48, 30, 23, 26, (c) => rampant(c, p)));
  readonly petite = serie(6, (p) => cuire(48, 52, 22, 46, (c) => petite(c, p), 11));
  readonly moucheur = serie(6, (p) => cuire(44, 62, 22, 57, (c) => moucheur(c, p, false)));
  readonly moucheurInspire = serie(4, (p) => cuire(44, 62, 22, 57, (c) => moucheur(c, p, true)));
  readonly mime = serie(8, (p) => cuire(76, 92, 38, 88, (c) => mime(c, p, 1)));
  readonly mimeEveil = [0.25, 0.55, 0.85].map((e) => cuire(76, 92, 38, 88, (c) => mime(c, 0.1, e)));
  readonly reverbere = cuire(30, 100, 15, 97, reverbere);
  readonly grandeLampe = cuire(136, 184, 68, 174, grandeLampe, 30);
  readonly cierge = cierge();
  readonly encensoir = encensoir();
  readonly flammeches = flammeches();
  readonly cristaux = cristaux();
  readonly veuve = serie(6, (p) => cuire(48, 66, 24, 61, (c) => veuve(c, p, false)));
  readonly veuveLevee = serie(4, (p) => cuire(56, 66, 28, 61, (c) => veuve(c, p, true)));
  readonly ancien = serie(8, (p) => cuire(100, 72, 48, 64, (c) => ancien(c, p), 28));
  readonly sonneur = serie(6, (p) => cuire(64, 112, 32, 107, (c) => sonneur(c, p, false)));
  readonly sonneurLeve = serie(4, (p) => cuire(76, 128, 38, 122, (c) => sonneur(c, p, true)));
  readonly jumelle = serie(6, (p) => cuire(56, 60, 28, 55, (c) => jumelle(c, p, false)));
  readonly jumelleTendue = serie(4, (p) => cuire(56, 60, 28, 55, (c) => jumelle(c, p, true)));
  readonly porteur = serie(8, (p) => cuire(104, 74, 52, 68, (c) => porteur(c, p), 32));
  readonly mere = serie(6, (p) => cuire(140, 166, 70, 158, (c) => mere(c, p, 0), 44));
  readonly mereLevee = serie(4, (p) => cuire(156, 176, 78, 168, (c) => mere(c, p, 1), 44));
  readonly pleureuse = serie(6, (p) => cuire(44, 64, 22, 59, (c) => pleureuse(c, p)));
  readonly civiere = serie(4, (p) => cuire(56, 52, 28, 46, (c) => civiere(c, p), 16));
  readonly marchand = serie(4, (p) => cuire(70, 82, 35, 76, (c) => marchand(c, p), 18));
  readonly chien = serie(6, chien);
  readonly veilleur = serie(6, (p) => cuire(150, 214, 76, 206, (c) => veilleur(c, p, 0, 1), 34));
  readonly veilleurArme = serie(4, (p) => cuire(150, 214, 76, 206, (c) => veilleur(c, p, 1, 1.5), 34));

  /** Les gardiens des quartiers, dessinés le jour où on les rencontre. */
  private readonly gardiens: Partial<Record<TypeEnnemi, [Image[], Image[]]>> = {};

  /** Les grands ont deux poses : la marche, et le geste. */
  grand(type: TypeEnnemi, geste: boolean): Image[] {
    if (type === 'mere') return geste ? this.mereLevee : this.mere;
    if (type === 'veilleur') return geste ? this.veilleurArme : this.veilleur;
    const k = geste ? 1 : 0;
    for (let i = 0; i < POSES[k]; i++) this.pose(type, k, i);
    return this.gardiens[type]![k];
  }

  private pose(type: TypeEnnemi, k: 0 | 1, i: number): Image {
    const G = CADRES[type]!;
    const toutes = (this.gardiens[type] ??= [[], []])[k];
    return (toutes[i] ??= cuire(G.l, G.h, G.l / 2, G.h - 12, (c) => G.dessin(c, i / POSES[k], k), G.sol));
  }

  /** De quoi dessiner un gardien d'avance, une pose par tâche : d'un coup, à son entrée, il figeait la rue. */
  preparer(type: TypeEnnemi): (() => Image)[] {
    if (!CADRES[type]) return (type === 'veilleur' ? [...this.veilleur, ...this.veilleurArme] : []).map((im) => () => im);
    return ([0, 1] as const).flatMap((k) => Array.from({ length: POSES[k] }, (_, i) => () => this.pose(type, k, i)));
  }

  /** Ce qui peut se montrer n'importe quelle nuit : tout, sauf les gardiens. */
  toiles(): Set<HTMLCanvasElement> {
    return toilesDe({ ...this, veilleur: null, veilleurArme: null, gardiens: null, pages: null });
  }

  /** Les images des gardiens déjà dessinés, sauf celui-ci. */
  autresGardiens(type: TypeEnnemi): Set<HTMLCanvasElement> {
    return toilesDe({ ...this.gardiens, [type]: null, veilleur: type === 'veilleur' ? null : [...this.veilleur, ...this.veilleurArme] });
  }

  private readonly pages: Partial<Record<TypeEnnemi, Image>> = {};

  /** Une seule image, pour le carnet : pas la peine de cuire toute la marche d'un gardien. */
  portrait(type: TypeEnnemi): Image {
    const G = CADRES[type];
    if (G) return (this.pages[type] ??= cuire(G.l, G.h, G.l / 2, G.h - 12, (c) => G.dessin(c, 0, 0), G.sol));
    return this[type as Exclude<TypeEnnemi, 'passeur' | 'chef' | 'bourdon' | 'tailleuse'>][0]!;
  }

  readonly yeux = Object.fromEntries(Object.entries(REGARDS).map(([type, f]) => [type, yeux(f)])) as Record<TypeEnnemi, HTMLCanvasElement>;
  /** Les yeux de celles qui en veulent à la flamme qu'on garde : elle s'y reflète déjà. */
  readonly yeuxDeBraise = Object.fromEntries((['rampant', 'moucheur', 'mime', 'ancien', 'porteur'] as const).map((type) => [type, yeux(REGARDS[type], true)])) as Partial<Record<TypeEnnemi, HTMLCanvasElement>>;

  /** Hauteur des yeux au-dessus du sol, et décalage vers l'avant. */
  readonly regardPetite = { x: 7.5, y: -20 };
  readonly regard: Record<TypeEnnemi, { x: number; y: number }> = {
    rampant: { x: 12.5, y: -9 },
    moucheur: { x: 1.5, y: -25.5 },
    mime: { x: 0, y: -63 },
    veuve: { x: 2.5, y: -45 },
    ancien: { x: 30, y: -22 },
    sonneur: { x: 3.5, y: -47 },
    jumelle: { x: 1, y: -36 },
    porteur: { x: 2, y: -34 },
    mere: { x: 1, y: -116 },
    veilleur: { x: 0, y: -137 },
    passeur: { x: 12, y: -128 },
    chef: { x: 3, y: -136 },
    bourdon: { x: 11, y: -72 },
    tailleuse: { x: 3, y: -131 },
  };
}
