import { melanger } from '../moteur/geometrie';
import { type Pinceau } from './outils';

const T = Math.PI * 2;

export interface Pose {
  /** -1 = gauche, 1 = droite. */
  sens: number;
  marche: number;
  allure: number;
  concentration: number;
  balancier: number;
  repit: number;
}

/** Position de la lanterne par rapport aux pieds du Lampiste. */
export function lanterne(p: Pose): { x: number; y: number } {
  const x = melanger(15 + Math.sin(p.balancier) * 3.4, 7.5, p.concentration) * p.sens;
  const y = melanger(-27 + Math.abs(Math.sin(p.marche)) * 1.2 * p.allure, -17, p.concentration);
  return { x, y };
}

/** Le Lampiste, dessiné à chaque image : manteau, chapeau, perche et lanterne. `libre` : il a posé sa lampe. */
export function dessinerLampiste(c: Pinceau, p: Pose, lueurFlamme: string, libre = false): void {
  const m = Math.sin(p.marche) * p.allure;
  const saut = Math.abs(Math.cos(p.marche)) * 1.6 * p.allure;
  const penche = 0.07 * p.allure - 0.04 * p.concentration;
  const traine = 3.2 * p.allure;

  c.save();
  c.scale(p.sens, 1);

  // jambes
  c.strokeStyle = '#080a14';
  c.lineCap = 'round';
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(-2.5, -9);
  c.lineTo(-2.5 + m * 5, -Math.max(0, -m) * 2.4);
  c.moveTo(2.5, -9);
  c.lineTo(2.5 - m * 5, -Math.max(0, m) * 2.4);
  c.stroke();

  c.translate(0, -saut);
  c.rotate(penche);

  // écharpe : seul bleu clair de la silhouette
  c.strokeStyle = '#e9efff';
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-1, -29);
  c.quadraticCurveTo(-9 - traine, -29 + m, -13 - traine * 2.4, -23 + Math.sin(p.marche * 0.5) * 2.4);
  c.stroke();

  // manteau
  // un bleu de drap, pas de l'encre : on ne le confond jamais avec une ombre
  c.fillStyle = '#4a64d2';
  c.beginPath();
  c.moveTo(-5, -30);
  c.quadraticCurveTo(-10, -18, -11.5 - traine, -4 + m);
  c.lineTo(-7 - traine * 0.6, -5.6);
  c.lineTo(-3 - traine * 0.3, -3 - m * 0.6);
  c.lineTo(1.5, -5.4);
  c.lineTo(5.5, -3.2 + m * 0.6);
  c.lineTo(9.5 - traine * 0.3, -4.6);
  c.quadraticCurveTo(8.5, -18, 5, -30);
  c.closePath();
  c.fill();
  // lumière sur le bord du manteau et plis gravés
  c.strokeStyle = lueurFlamme;
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(5.2, -29.4);
  c.quadraticCurveTo(8.6, -18, 9.5 - traine * 0.3, -5);
  c.stroke();
  c.strokeStyle = 'rgba(190,208,250,0.6)';
  c.lineWidth = 0.8;
  c.beginPath();
  for (const [x0, x1] of [[-2.4, -6.5], [0.2, -1.4], [2.6, 3.8]] as const) {
    c.moveTo(x0, -25);
    c.quadraticCurveTo((x0 + x1) / 2 - 0.6, -15, x1 - traine * 0.4, -7);
  }
  c.stroke();

  // bras et perche
  const l = lanterne({ ...p, sens: 1 });
  const py = -l.y > 22 ? -43 : l.y - 9;
  c.strokeStyle = '#33479b';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(3, -25);
  c.lineTo(9 - p.concentration * 3, -20 + p.concentration * 2);
  c.stroke();
  c.strokeStyle = '#8a6a52';
  c.lineWidth = 1.7;
  c.beginPath();
  c.moveTo(6, -8);
  c.lineTo(melanger(11, 6, p.concentration), melanger(-44, -46, p.concentration));
  c.stroke();
  if (p.concentration < 0.6 && !libre) {
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(11, -43);
    c.quadraticCurveTo(15, -46, l.x, py + 6);
    c.stroke();
  }

  // tête et chapeau
  c.fillStyle = '#0a0d18';
  c.beginPath();
  c.arc(0.6, -32.5, 4.3, 0, T);
  c.fill();
  // le col remonté : on ne voit jamais son visage
  c.fillStyle = '#e9efff';
  c.beginPath();
  c.moveTo(-4, -30.6);
  c.quadraticCurveTo(1, -26.6, 5, -30.4);
  c.quadraticCurveTo(4.6, -27, 1, -26.4);
  c.quadraticCurveTo(-3, -26.8, -4, -30.6);
  c.fill();
  c.fillStyle = '#2f43a0';
  c.beginPath();
  c.ellipse(0.4, -35.4, 9.4, 2.3, 0.06, 0, T);
  c.fill();
  c.beginPath();
  c.moveTo(-5, -35.5);
  c.quadraticCurveTo(-4, -42, -5.4, -47.5);
  c.quadraticCurveTo(0, -49.4, 5.2, -46.6);
  c.quadraticCurveTo(4, -41, 5.6, -35.5);
  c.closePath();
  c.fill();
  c.strokeStyle = lueurFlamme;
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(4.6, -31.4);
  c.quadraticCurveTo(5.2, -33, 4.4, -34);
  c.moveTo(5.4, -45.8);
  c.quadraticCurveTo(4.3, -41, 5.7, -36.6);
  c.stroke();
  c.strokeStyle = '#e9efff';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(-4.6, -37.6);
  c.lineTo(5, -37.8);
  c.stroke();
  c.restore();

  if (libre) return;
  // lanterne (hors rotation, elle pend toujours d'aplomb)
  const lp = lanterne(p);
  c.save();
  c.translate(lp.x, lp.y - saut);
  c.fillStyle = '#0a0d18';
  c.beginPath();
  c.moveTo(-4.4, -5);
  c.lineTo(0, -8.6);
  c.lineTo(4.4, -5);
  c.closePath();
  c.fill();
  c.fillRect(-3.9, 4.4, 7.8, 2);
  c.fillStyle = '#ffdca0';
  c.fillRect(-3, -5, 6, 9.6);
  c.strokeStyle = '#0a0d18';
  c.lineWidth = 0.9;
  c.strokeRect(-3.2, -5, 6.4, 9.6);
  c.beginPath();
  c.moveTo(0, -5);
  c.lineTo(0, 4.6);
  c.stroke();
  c.restore();
}
