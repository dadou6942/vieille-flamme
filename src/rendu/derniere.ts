import type { IdHabitant } from '../donnees/cite';
import { trait } from './encre';
import type { Pinceau } from './outils';

const T = Math.PI * 2;
/** Des draps, pas de l'encre : comme le Lampiste, on ne les confond jamais avec des ombres. */
const NOIR = '#0a0d18';
const CLAIR = '#e9efff';
const LUEUR = '#ffb964';
const VERRE = '#ffdca0';
const PEAU = '#8d6a58';

interface Fiche {
  drap: string;
  /** Où brûlent ses flammes, par rapport à ses pieds, tourné vers la droite. */
  feux: readonly (readonly [number, number])[];
  /** Taille du manteau : demi-largeur aux épaules et à l'ourlet, hauteur du col. */
  corps: readonly [number, number, number];
}

const FICHES: Record<IdHabitant, Fiche> = {
  ciriere: { drap: '#6e7ebb', feux: [[13, -29]], corps: [5, 11, -28] },
  fondeur: { drap: '#4d5b8e', feux: [[17, -14]], corps: [8.5, 11, -30] },
  veuve: { drap: '#585ca0', feux: [[14, -22]], corps: [5, 12, -30] },
  actrice: { drap: '#8275bd', feux: [[9.5, -41], [14, -45], [18.5, -41]], corps: [4.4, 11.5, -29] },
  astronome: { drap: '#4972a5', feux: [[14, -33]], corps: [5, 9, -31] },
};

export const feuxDe = (id: IdHabitant): Fiche['feux'] => FICHES[id].feux;

const flamme = (c: Pinceau, x: number, y: number, h: number): void => {
  c.fillStyle = '#fff2d2';
  c.beginPath();
  c.moveTo(x, y - h);
  c.quadraticCurveTo(x + h * 0.55, y - h * 0.2, x, y + h * 0.35);
  c.quadraticCurveTo(x - h * 0.55, y - h * 0.2, x, y - h);
  c.fill();
};

/** Une petite lanterne pendue en (x, y). */
function lampion(c: Pinceau, x: number, y: number, k: number): void {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.fillStyle = NOIR;
  c.beginPath();
  c.moveTo(-4.4, -5);
  c.lineTo(0, -8.6);
  c.lineTo(4.4, -5);
  c.fill();
  c.fillRect(-3.9, 4.4, 7.8, 2);
  c.fillStyle = VERRE;
  c.fillRect(-3, -5, 6, 9.6);
  c.strokeStyle = NOIR;
  c.lineWidth = 0.9;
  c.strokeRect(-3.2, -5, 6.4, 9.6);
  c.restore();
}

/** Un habitant et sa lampe. `m` : où en est son pas ; `allure` : de 0, arrêté, à 1. */
export function dessinerCompagnon(c: Pinceau, id: IdHabitant, m: number, allure: number, sens: number): void {
  const F = FICHES[id];
  const o = Math.sin(m) * allure;
  const [ep, our, col] = F.corps;
  const longue = id === 'ciriere' || id === 'veuve' || id === 'actrice';
  c.save();
  c.scale(sens, 1);
  c.lineCap = 'round';
  if (!longue) {
    c.strokeStyle = '#080a14';
    trait(c, 3.2, -2.6, -9, -2.6 + o * 5, -Math.max(0, -o) * 2.4);
    trait(c, 3.2, 2.6, -9, 2.6 - o * 5, -Math.max(0, o) * 2.4);
  }
  c.translate(0, -Math.abs(Math.cos(m)) * 1.5 * allure);
  c.rotate(0.05 * allure);

  // le manteau ou la robe
  const bas = longue ? -0.6 : -5;
  c.fillStyle = F.drap;
  c.beginPath();
  c.moveTo(-ep, col);
  c.quadraticCurveTo(-ep - (longue ? 1.5 : 4), col * 0.55, -our - allure * 2, bas + o);
  c.quadraticCurveTo(-our * 0.5, bas - 1.6, -our * 0.2, bas + 0.4 - o * 0.6);
  c.quadraticCurveTo(our * 0.4, bas - 2, our - allure, bas + o * 0.5);
  c.quadraticCurveTo(ep + (longue ? 1.5 : 3.5), col * 0.55, ep, col);
  c.closePath();
  c.fill();
  c.strokeStyle = LUEUR;
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(ep, col + 0.6);
  c.quadraticCurveTo(ep + (longue ? 1.5 : 3.5), col * 0.55, our - allure, bas + o * 0.5);
  c.stroke();
  c.strokeStyle = 'rgba(200,214,250,0.5)';
  c.lineWidth = 0.8;
  c.beginPath();
  for (const k of [-0.5, 0.05]) {
    c.moveTo(ep * k, col + 6);
    c.quadraticCurveTo(our * k * 0.7, col * 0.5, our * k * 1.2, bas - 3);
  }
  c.stroke();

  c.strokeStyle = F.drap;
  const y = col - 4.2;
  if (id === 'ciriere') {
    // un tablier, un chignon, un cierge dans une soucoupe
    c.fillStyle = CLAIR;
    c.beginPath();
    c.moveTo(-1.4, -20);
    c.lineTo(5.4, -20);
    c.quadraticCurveTo(7.6, -12, 8, -4.5);
    c.quadraticCurveTo(2, -6.5, -2.6, -4);
    c.fill();
    c.fillStyle = PEAU;
    c.beginPath();
    c.arc(1.4, y, 3.8, 0, T);
    c.fill();
    c.fillStyle = NOIR;
    c.beginPath();
    c.arc(-0.4, y - 1.4, 4.4, 1.9, 5.6);
    c.fill();
    c.beginPath();
    c.arc(-4.2, y - 3.4, 2.6, 0, T);
    c.fill();
    trait(c, 2.6, 3, -24, 8, -19.5, 12, -20);
    c.fillStyle = NOIR;
    c.fillRect(8.8, -20.2, 8.4, 1.5);
    c.fillStyle = '#f7e3bd';
    c.fillRect(11.6, -26.5, 2.8, 6.4);
    flamme(c, 13, -28.5, 4.2);
  } else if (id === 'fondeur') {
    // large, barbu, un tablier de cuir, et une lampe qui pèse
    c.fillStyle = '#5a4238';
    c.beginPath();
    c.moveTo(-3.4, -23);
    c.lineTo(5.2, -23);
    c.lineTo(6.8, -7);
    c.lineTo(-4.4, -7);
    c.fill();
    c.fillStyle = PEAU;
    c.beginPath();
    c.arc(1, y, 4.4, 0, T);
    c.fill();
    c.fillStyle = '#c9d3ee';
    c.beginPath();
    c.moveTo(-2.8, y + 0.8);
    c.quadraticCurveTo(1, y + 2.4, 5.4, y + 0.4);
    c.quadraticCurveTo(5.4, y + 8.6, 1.6, y + 9.4);
    c.quadraticCurveTo(-2.6, y + 7.4, -2.8, y + 0.8);
    c.fill();
    c.fillStyle = NOIR;
    c.beginPath();
    c.ellipse(0.6, y - 3, 5.8, 2.4, -0.05, Math.PI, T);
    c.fill();
    trait(c, 4, 6.5, -26, 12, -21, 16, -22);
    c.strokeStyle = NOIR;
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(17, -20.5, 2.6, Math.PI, T);
    c.stroke();
    lampion(c, 17, -13, 1.35);
  } else if (id === 'veuve') {
    // un voile rejeté en arrière, et la lanterne de rechange
    c.fillStyle = '#272a55';
    c.beginPath();
    c.moveTo(4.6, y - 1.5);
    c.quadraticCurveTo(3, y - 7.4, -2.4, y - 5.8);
    c.quadraticCurveTo(-8.6, y - 1, -9.6 - allure * 3, -11 + o);
    c.quadraticCurveTo(-4, -17, -2, -23);
    c.quadraticCurveTo(-1, y + 2, 4.6, y - 1.5);
    c.fill();
    c.fillStyle = PEAU;
    c.beginPath();
    c.ellipse(2, y + 0.4, 3, 3.6, 0, 0, T);
    c.fill();
    trait(c, 2.6, 3.4, -25, 9, -25.5, 14, -29.5);
    lampion(c, 14, -21.5, 1);
  } else if (id === 'actrice') {
    // une plume, une traîne, un chandelier de scène
    c.fillStyle = PEAU;
    c.beginPath();
    c.arc(1.2, y, 3.7, 0, T);
    c.fill();
    c.fillStyle = '#2d2756';
    c.beginPath();
    c.ellipse(0.4, y - 2.4, 8.4, 2, -0.16, 0, T);
    c.fill();
    c.beginPath();
    c.ellipse(0, y - 4.2, 4.4, 3, -0.16, 0, T);
    c.fill();
    c.strokeStyle = CLAIR;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-2, y - 4.6);
    c.quadraticCurveTo(-7, y - 12, -13, y - 6.5 + o);
    c.stroke();
    c.strokeStyle = F.drap;
    trait(c, 2.4, 3, -25, 9.5, -26, 14, -31);
    c.strokeStyle = '#d9b36c';
    trait(c, 1.3, 14, -30, 14, -39);
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(14, -38, 4.5, 0.05, Math.PI - 0.05);
    c.stroke();
    for (const [x, h] of F.feux) flamme(c, x, h, 3.6);
  } else {
    // un haut col, des lunettes rondes, une lampe levée vers le ciel
    c.fillStyle = PEAU;
    c.beginPath();
    c.arc(1.2, y, 3.8, 0, T);
    c.fill();
    c.fillStyle = '#c9d3ee';
    c.beginPath();
    c.moveTo(3.8, y - 3.2);
    c.quadraticCurveTo(-1, y - 8, -5, y - 3.4);
    c.quadraticCurveTo(-6.8, y + 1.6, -3.8, y + 4);
    c.quadraticCurveTo(-2.2, y - 1.6, 3.8, y - 3.2);
    c.fill();
    c.strokeStyle = VERRE;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(3.4, y - 0.2, 1.7, 0, T);
    c.stroke();
    c.fillStyle = CLAIR;
    c.beginPath();
    c.moveTo(-4.4, col + 1);
    c.lineTo(-3.4, col - 3);
    c.lineTo(1, col + 1.6);
    c.lineTo(5, col - 2.6);
    c.lineTo(4.8, col + 1.6);
    c.fill();
    trait(c, 2.6, 3.6, -26, 9, -29, 13.5, -38.5);
    lampion(c, 14, -31, 1);
  }
  c.restore();
}

/** Le poteau du milieu. `pleine` : sa lampe est posée. */
export function dessinerPoteau(c: Pinceau, pleine: boolean): void {
  c.fillStyle = 'rgba(4,5,12,0.5)';
  c.beginPath();
  c.ellipse(0, 1, 15, 5, 0, 0, T);
  c.fill();
  c.fillStyle = NOIR;
  c.beginPath();
  c.moveTo(-12, 1);
  c.lineTo(-10, -4);
  c.lineTo(-5.5, -6);
  c.lineTo(-3.4, -14);
  c.lineTo(3.4, -14);
  c.lineTo(5.5, -6);
  c.lineTo(10, -4);
  c.lineTo(12, 1);
  c.fill();
  c.fillRect(-1.9, -58, 3.8, 46);
  for (const y of [-17, -36, -54]) c.fillRect(-3.4, y, 6.8, 2);
  // un plateau, et rien dessus
  c.beginPath();
  c.moveTo(-8, -61);
  c.lineTo(8, -61);
  c.lineTo(4, -57);
  c.lineTo(-4, -57);
  c.fill();
  c.strokeStyle = 'rgba(200,216,255,0.75)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(-8, -61.5);
  c.lineTo(8, -61.5);
  c.moveTo(-1.9, -54);
  c.lineTo(-1.9, -14);
  c.stroke();
  if (pleine) lampion(c, 0, -67.5, 1.15);
}
