import { AMBRE, AMBRE_CLAIR, ENCRE, FROID, NUIT, NUIT_CLAIRE, type Pinceau } from './outils';
import { ecarter, type Appui, type Vue } from './reperes';

const T = Math.PI * 2;
/** Ce qu'un médaillon annonce, hors de l'écran. */
export type But = 'lampe' | 'coffre' | 'ami' | 'cloche' | 'grand' | 'foule' | 'lou' | 'maison' | 'candelabre' | 'jarre' | 'pie';

const TONS: Record<But, readonly [bord: string, dessin: string]> = {
  lampe: [FROID, '#e6eeff'], coffre: [AMBRE, AMBRE_CLAIR], ami: [AMBRE, AMBRE_CLAIR], cloche: [NUIT, NUIT_CLAIRE], grand: [NUIT, NUIT_CLAIRE],
  foule: [NUIT, NUIT_CLAIRE],
  lou: [AMBRE, AMBRE_CLAIR], maison: [AMBRE, AMBRE_CLAIR], candelabre: [AMBRE, AMBRE_CLAIR], jarre: [AMBRE, AMBRE_CLAIR], pie: [AMBRE, AMBRE_CLAIR],
};
/** Le fond du médaillon, du haut vers le bas : bleu pour une lampe qui attend, violet pour la Nuit, brun pour ce qui est à nous. */
const FONDS = { bleu: ['#4a62b8', '#16204a'], violet: ['#5b3c9c', '#1d1240'], brun: ['#7a4d2c', '#2a1812'] } as const;
const FOND: Record<But, keyof typeof FONDS> = {
  lampe: 'bleu', cloche: 'violet', grand: 'violet', foule: 'violet',
  coffre: 'brun', ami: 'brun', lou: 'brun', maison: 'brun', candelabre: 'brun', jarre: 'brun', pie: 'brun',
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
  // une couverture sur la tête, et deux paupières closes tout au fond
  lou(c) {
    c.beginPath();
    c.moveTo(0, -9);
    c.bezierCurveTo(-5.4, -9, -8.4, -5.2, -8.2, 0);
    c.bezierCurveTo(-8.1, 3, -7.6, 5.4, -8.6, 8.4);
    c.lineTo(8.6, 8.4);
    c.bezierCurveTo(7.6, 5.4, 8.1, 3, 8.2, 0);
    c.bezierCurveTo(8.4, -5.2, 5.4, -9, 0, -9);
    c.closePath();
    c.moveTo(0, -5.6);
    c.bezierCurveTo(3.8, -5.6, 5.7, -2.8, 5.4, 0.4);
    c.bezierCurveTo(5.1, 3.2, 2.8, 5.2, 0, 7);
    c.bezierCurveTo(-2.8, 5.2, -5.1, 3.2, -5.4, 0.4);
    c.bezierCurveTo(-5.7, -2.8, -3.8, -5.6, 0, -5.6);
    c.closePath();
    c.fill('evenodd');
    c.lineWidth = 1;
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(s * 2.5 - 1.8, -0.8);
      c.quadraticCurveTo(s * 2.5, 2.8, s * 2.5 + 1.8, -0.8);
    }
    c.stroke();
  },
  maison(c) {
    c.beginPath();
    c.moveTo(-8, 0);
    c.lineTo(0, -8);
    c.lineTo(8, 0);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-5.6, 1);
    c.lineTo(-5.6, 7);
    c.lineTo(-1.9, 7);
    c.lineTo(-1.9, 3);
    c.lineTo(1.9, 3);
    c.lineTo(1.9, 7);
    c.lineTo(5.6, 7);
    c.lineTo(5.6, 1);
    c.closePath();
    c.fill();
  },
  // trois flammes sur un seul pied
  candelabre(c) {
    c.beginPath();
    c.moveTo(0, 8);
    c.lineTo(0, -2);
    c.moveTo(-6.4, -1.4);
    c.quadraticCurveTo(-6.4, 3.6, 0, 3.6);
    c.quadraticCurveTo(6.4, 3.6, 6.4, -1.4);
    c.moveTo(-4, 8);
    c.lineTo(4, 8);
    c.stroke();
    c.beginPath();
    for (const [x, y] of [[-6.4, -2.6], [0, -3.4], [6.4, -2.6]] as const) {
      c.moveTo(x, y - 6);
      c.quadraticCurveTo(x + 3.4, y - 1.6, x, y);
      c.quadraticCurveTo(x - 3.4, y - 1.6, x, y - 6);
    }
    c.fill();
  },
  jarre(c) {
    c.beginPath();
    c.moveTo(-3.4, -7.4);
    c.lineTo(3.4, -7.4);
    c.lineTo(2.6, -4.6);
    c.bezierCurveTo(8.4, -2, 7.4, 4, 3.4, 8);
    c.lineTo(-3.4, 8);
    c.bezierCurveTo(-7.4, 4, -8.4, -2, -2.6, -4.6);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-3, -5.6);
    c.quadraticCurveTo(-8.4, -6, -6.4, -1);
    c.moveTo(3, -5.6);
    c.quadraticCurveTo(8.4, -6, 6.4, -1);
    c.stroke();
  },
  // sa longue queue, son bec, et ce qu'elle a pris
  pie(c) {
    c.beginPath();
    c.moveTo(-9, 6.6);
    c.quadraticCurveTo(-4, 1, -2.4, -2);
    c.quadraticCurveTo(0, -6.6, 4, -5.6);
    c.quadraticCurveTo(6, -5.2, 6.2, -3.2);
    c.lineTo(9, -2);
    c.lineTo(6, -1.4);
    c.quadraticCurveTo(5.4, 4, -0.6, 4.4);
    c.quadraticCurveTo(-5, 4.6, -9, 6.6);
    c.fill();
    c.beginPath();
    c.moveTo(0, 4);
    c.lineTo(-0.4, 8);
    c.moveTo(2.6, 3.4);
    c.lineTo(2.8, 8);
    c.stroke();
  },
};

/** Les médaillons au bord de l'écran : ce qui attend plus loin, et de quel côté. */
export class Guides {
  private poses: { x: number; y: number }[] = [];

  /** Au début de chaque image. */
  ouvrir(): void {
    this.poses = [];
  }

  /** `part` : ce qui reste d'une flamme qu'on garde, tout autour. `alarme` : on vient d'y toucher. */
  poser(c: Pinceau, but: But, v: Vue, appui: Appui, force: number, grand: boolean, t: number, part?: number, alarme = 0): void {
    const r = grand ? 15 : 11.5;
    const { angle } = appui;
    const { x, y } = ecarter(v, appui, this.poses);
    this.poses.push({ x, y });
    const [bord, dessin] = TONS[but];
    c.save();
    c.translate(x + Math.sin(t * 50) * 2.4 * alarme, y);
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
    const [clair, sombre] = FONDS[FOND[but]];
    g.addColorStop(0, clair);
    g.addColorStop(1, sombre);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, T);
    c.fill();
    c.strokeStyle = bord;
    c.lineWidth = part === undefined ? 1.7 : 3;
    if (part !== undefined) {
      c.globalAlpha = force * 0.28;
      c.beginPath();
      c.arc(0, 0, r - 1, 0, T);
      c.stroke();
      c.globalAlpha = force;
      if (alarme > 0.05) c.strokeStyle = '#fff6e0';
    }
    c.beginPath();
    if (part === undefined) c.arc(0, 0, r - 0.6, 0, T);
    else c.arc(0, 0, r - 1, -Math.PI / 2, -Math.PI / 2 + part * T);
    c.stroke();
    c.fillStyle = c.strokeStyle = dessin;
    c.lineWidth = 1.5;
    c.scale(r / 14.5, r / 14.5);
    DESSINS[but](c, t);
    c.restore();
  }
}
