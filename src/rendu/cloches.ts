import { BOURDONS } from '../donnees/fleaux';
import type { Regard } from './effets';
import { BRONZE, teindre } from './couleurs';
import type { Lieu } from './lieu';
import { calque, ENCRE, GLOIRE_NUIT, type Pinceau } from './outils';

const T = Math.PI * 2;
const PIERRE = '#6a7592';

/** Une cloche plus haute qu'un homme, tombée de travers, à demi prise dans la terre. */
function clocheTombee(penche: number, modele: number): HTMLCanvasElement {
  const k = calque(150, 140, 1.8);
  const c = k.c;
  c.translate(75, 108);
  // la terre soulevée
  c.fillStyle = 'rgba(5,7,15,0.75)';
  c.beginPath();
  c.ellipse(4, 6, 62, 25, 0, 0, T);
  c.fill();
  c.save();
  c.beginPath();
  c.rect(-80, -120, 160, 131);
  c.clip();
  c.rotate(penche);
  const corps = (): void => {
    c.beginPath();
    c.moveTo(0, -92);
    c.bezierCurveTo(-24, -91, -31, -72, -34, -46);
    c.bezierCurveTo(-37, -20, -44, -4, -55, 14);
    c.quadraticCurveTo(0, 34, 55, 14);
    c.bezierCurveTo(44, -4, 37, -20, 34, -46);
    c.bezierCurveTo(31, -72, 24, -91, 0, -92);
    c.closePath();
  };
  c.strokeStyle = ENCRE;
  c.lineWidth = 7;
  corps();
  c.stroke();
  c.lineWidth = 6;
  for (const x of [-9, 9]) {
    c.beginPath();
    c.ellipse(x, -97, 7, 9, 0, 0, T);
    c.stroke();
  }
  const g = c.createLinearGradient(-50, 0, 50, 0);
  g.addColorStop(0, '#2b3350');
  g.addColorStop(0.32, '#8794b6');
  g.addColorStop(0.55, '#56617f');
  g.addColorStop(1, '#20273c');
  c.fillStyle = g;
  corps();
  c.fill();
  c.save();
  corps();
  c.clip();
  // filets, frise et hachures
  c.strokeStyle = 'rgba(5,7,15,0.85)';
  for (const [y, w] of [[-74, 1.6], [-68, 1], [-24, 1], [-18, 2], [2, 2.6]] as const) {
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(-60, y);
    c.quadraticCurveTo(0, y + 15, 60, y);
    c.stroke();
  }
  c.lineWidth = 0.9;
  c.beginPath();
  for (let i = 0; i < 20; i++) {
    c.moveTo(16 + i * 2.2, -90);
    c.quadraticCurveTo(22 + i * 2, -30, 34 + i * 2.6, 24);
  }
  c.stroke();
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = -5; i <= 5; i++) {
    const x = i * 6.6;
    const y = -60 + (1 - (i / 6) ** 2) * 6;
    if (modele === 0) {
      c.moveTo(x - 2.4, y + 4);
      c.lineTo(x, y - 3);
      c.lineTo(x + 2.4, y + 4);
    } else if (modele === 1) {
      c.moveTo(x + 2.6, y);
      c.arc(x, y, 2.6, 0, T);
    } else {
      c.moveTo(x, y - 4);
      c.lineTo(x, y + 4);
      c.moveTo(x - 2.4, y - 1);
      c.lineTo(x + 2.4, y - 1);
    }
  }
  c.stroke();
  // la fêlure de sa chute
  c.lineWidth = 3;
  c.beginPath();
  const s = modele % 2 ? -1 : 1;
  c.moveTo(s * 18, 26);
  c.lineTo(s * 12, 6);
  c.lineTo(s * 19, -6);
  c.lineTo(s * 11, -20);
  c.stroke();
  c.restore();
  c.strokeStyle = 'rgba(214,226,252,0.55)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-26, -70);
  c.bezierCurveTo(-31, -48, -32, -30, -43, -4);
  c.stroke();
  c.restore();
  // l'herbe a repoussé contre elle
  c.strokeStyle = ENCRE;
  c.lineWidth = 1.8;
  c.beginPath();
  for (let i = 0; i < 26; i++) {
    const x = -58 + i * 4.8;
    const h = 7 + ((i * 7) % 9);
    c.moveTo(x, 14);
    c.quadraticCurveTo(x + 1, 10 - h * 0.4, x + ((i * 5) % 7) - 3, 12 - h);
  }
  c.stroke();
  c.strokeStyle = PIERRE;
  c.lineWidth = 0.8;
  c.beginPath();
  for (let i = 0; i < 13; i++) {
    const x = -54 + i * 9;
    c.moveTo(x, 13);
    c.lineTo(x + ((i * 5) % 5) - 2, 4 - ((i * 3) % 4));
  }
  c.stroke();
  return teindre(k.toile, BRONZE);
}

/** Le Champ des cloches : elles frémissent, puis elles répondent. */
export class Champs implements Lieu {
  private readonly modeles = [clocheTombee(-0.17, 0), clocheTombee(0.14, 1), clocheTombee(0.05, 2), clocheTombee(-0.08, 1), clocheTombee(0.2, 0)];

  sol({ c, p, t, visible }: Regard): void {
    // autour de chacune, un anneau d'herbe couchée, qui se remplit de ce qu'elle a entendu
    for (const k of p.bourdons?.cloches ?? []) {
      if (!visible(k.x, k.y, 80)) continue;
      const f = k.entendu / BOURDONS.seuil;
      c.globalAlpha = 0.5;
      c.strokeStyle = ENCRE;
      c.lineWidth = 9;
      c.beginPath();
      c.ellipse(k.x, k.y + 6, 68, 34, 0, 0, T);
      c.stroke();
      if (f <= 0) continue;
      c.globalAlpha = 0.55 + 0.4 * k.vibre;
      c.strokeStyle = '#dfe9ff';
      c.lineWidth = 3.4;
      c.beginPath();
      c.ellipse(k.x, k.y + 6, 68, 34, 0, -Math.PI / 2, -Math.PI / 2 + T * f + Math.sin(t * 30) * 0.01);
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  debout({ p, t, visible }: Regard, ajouter: (y: number, f: (c: Pinceau) => void) => void): void {
    (p.bourdons?.cloches ?? []).forEach((k, i) => {
      if (!visible(k.x, k.y - 40, 90)) return;
      ajouter(k.y + 16, (c) => {
        c.save();
        c.translate(k.x, k.y + 12);
        if (k.vibre > 0) c.rotate(Math.sin(t * 46) * 0.035 * k.vibre);
        c.drawImage(this.modeles[i % this.modeles.length]!, -75, -108, 150, 140);
        c.restore();
      });
    });
  }

  lueurs({ c, p, visible }: Regard): void {
    for (const k of p.bourdons?.cloches ?? []) {
      if (k.vibre <= 0.02 || !visible(k.x, k.y, 110)) continue;
      c.globalAlpha = 0.5 * k.vibre;
      c.drawImage(GLOIRE_NUIT, k.x - 80, k.y - 110, 160, 160);
    }
    c.globalAlpha = 1;
  }
}
