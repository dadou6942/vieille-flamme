import type { Pinceau } from './outils';
import { poserMorceau } from './planche';

const T = Math.PI * 2;
const NOIR = '#0a0d18';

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
  if (pleine) poserMorceau(c, 'lampe', -10.5, -80.5, 21);
}
