import { AMBRE, AMBRE_CLAIR, ENCRE, FROID, NUIT, NUIT_CLAIRE, type Pinceau } from './outils';
import { ecarter, type Appui, type Vue } from './reperes';

const T = Math.PI * 2;
/** Ce qu'un médaillon annonce, hors de l'écran. */
export type But = 'lampe' | 'coffre' | 'ami' | 'cloche' | 'grand' | 'foule';

const TONS: Record<But, readonly [bord: string, dessin: string]> = {
  lampe: [FROID, '#e6eeff'], coffre: [AMBRE, AMBRE_CLAIR], ami: [AMBRE, AMBRE_CLAIR], cloche: [NUIT, NUIT_CLAIRE], grand: [NUIT, NUIT_CLAIRE],
  foule: [NUIT, NUIT_CLAIRE],
};

const DESSINS: Record<But, (c: Pinceau, t: number) => void> = {
  lampe(c) {
    c.beginPath();
    c.moveTo(-5.6, -3.4);
    c.lineTo(0, -8);
    c.lineTo(5.6, -3.4);
    c.closePath();
    c.moveTo(-4, 4.4);
    c.lineTo(4, 4.4);
    c.lineTo(5, 7);
    c.lineTo(-5, 7);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-4.2, -2.4);
    c.lineTo(-3.2, 4);
    c.moveTo(4.2, -2.4);
    c.lineTo(3.2, 4);
    c.moveTo(0, -2.4);
    c.lineTo(0, 4);
    c.stroke();
  },
  coffre(c) {
    c.beginPath();
    c.moveTo(-6.6, -1);
    c.quadraticCurveTo(-6.6, -6.4, 0, -6.4);
    c.quadraticCurveTo(6.6, -6.4, 6.6, -1);
    c.closePath();
    c.fill();
    c.fillRect(-6.6, 0.6, 5, 5.6);
    c.fillRect(1.6, 0.6, 5, 5.6);
    c.fillRect(-6.6, 3.8, 13, 2.4);
  },
  ami(c) {
    c.beginPath();
    c.moveTo(0.6, -8);
    c.quadraticCurveTo(6.6, -1.4, 4.6, 3);
    c.quadraticCurveTo(2.6, 6.6, 0, 6.6);
    c.quadraticCurveTo(-5.4, 6.4, -5, 1.4);
    c.quadraticCurveTo(-4.4, -1.8, -1.6, -3.4);
    c.quadraticCurveTo(0.4, -5, 0.6, -8);
    c.fill();
  },
  cloche(c, t) {
    c.rotate(Math.sin(t * 7) * 0.35);
    c.scale(0.86, 0.86);
    c.beginPath();
    c.moveTo(0, -8);
    c.bezierCurveTo(-5, -7, -4.6, -1, -6, 3);
    c.lineTo(-8, 5.4);
    c.lineTo(8, 5.4);
    c.lineTo(6, 3);
    c.bezierCurveTo(4.6, -1, 5, -7, 0, -8);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(0, 8.4, 2, 0, T);
    c.fill();
  },
  grand(c) {
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(s * 1.4, 1.6);
      c.quadraticCurveTo(s * 4, -4.4, s * 7.6, -4.6);
      c.quadraticCurveTo(s * 7, 2.4, s * 1.4, 1.6);
    }
    c.fill();
  },
  // des yeux, beaucoup d'yeux
  foule(c) {
    c.beginPath();
    for (const [x, y, r] of [[-5.4, -4.6, 1.5], [-1.8, -4.6, 1.5], [3, -5.6, 1.2], [6, -5.6, 1.2], [-8, 1.2, 1.2], [-5.2, 1.2, 1.2], [0, 1, 1.7], [4, 1, 1.7], [-3.6, 6.6, 1.3], [-0.6, 6.6, 1.3], [4.6, 6, 1.1], [7, 6, 1.1]] as const) {
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, T);
    }
    c.fill();
  },
};

/** Les médaillons au bord de l'écran : ce qui attend plus loin, et de quel côté. */
export class Guides {
  private poses: { x: number; y: number }[] = [];

  /** Au début de chaque image. */
  ouvrir(): void {
    this.poses = [];
  }

  poser(c: Pinceau, but: But, v: Vue, appui: Appui, force: number, grand: boolean, t: number): void {
    const r = grand ? 15 : 11.5;
    const { angle } = appui;
    const { x, y } = ecarter(v, appui, this.poses);
    this.poses.push({ x, y });
    const [bord, dessin] = TONS[but];
    c.save();
    c.translate(x, y);
    c.globalAlpha = force;
    // la pointe, puis le disque qui la porte
    c.save();
    c.rotate(angle);
    const k = 1 + (grand ? Math.max(0, Math.sin(t * 4)) * 1.6 : 0);
    c.fillStyle = ENCRE;
    c.beginPath();
    c.moveTo(r - 1 + k, -7.4);
    c.lineTo(r + 9.4 + k, 0);
    c.lineTo(r - 1 + k, 7.4);
    c.closePath();
    c.fill();
    c.fillStyle = bord;
    c.beginPath();
    c.moveTo(r + 1 + k, -4.8);
    c.lineTo(r + 6.8 + k, 0);
    c.lineTo(r + 1 + k, 4.8);
    c.closePath();
    c.fill();
    c.restore();
    c.fillStyle = ENCRE;
    c.beginPath();
    c.arc(0, 0, r + 2, 0, T);
    c.fill();
    const g = c.createRadialGradient(0, -r * 0.5, 0, 0, -r * 0.5, r * 1.6);
    g.addColorStop(0, but === 'coffre' || but === 'ami' ? '#7a4d2c' : but === 'lampe' ? '#4a62b8' : '#5b3c9c');
    g.addColorStop(1, but === 'coffre' || but === 'ami' ? '#2a1812' : but === 'lampe' ? '#16204a' : '#1d1240');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, T);
    c.fill();
    c.strokeStyle = bord;
    c.lineWidth = 1.7;
    c.beginPath();
    c.arc(0, 0, r - 0.6, 0, T);
    c.stroke();
    c.fillStyle = c.strokeStyle = dessin;
    c.lineWidth = 1.5;
    c.scale(r / 14.5, r / 14.5);
    DESSINS[but](c, t);
    c.restore();
  }
}
