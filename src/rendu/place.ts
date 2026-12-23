import { DERNIERE } from '../donnees/derniere';
import type { Regard } from './effets';
import type { Lieu } from './lieu';
import { calque, type Calque } from './outils';

const T = Math.PI * 2;
/** Rayon de la rosace gravée dans les pavés. */
const R0 = 232;

/** La Grand-Place : au milieu des pavés, le cadran où toutes les rues de la ville se rejoignent. */
export class Place implements Lieu {
  private rosace: Calque | null = null;

  sol({ c, visible }: Regard): void {
    const { x, y } = DERNIERE.poteau;
    if (!visible(x, y, R0)) return;
    this.rosace ??= this.graver();
    c.drawImage(this.rosace.toile, x - R0, y - R0, R0 * 2, R0 * 2);
  }

  debout(): void {}
  lueurs(): void {}

  private graver(): Calque {
    const k = calque(R0 * 2, R0 * 2, 2);
    const { c } = k;
    c.translate(R0, R0);
    const anneau = (a: number, b: number, coul: string): void => {
      c.fillStyle = coul;
      c.beginPath();
      c.arc(0, 0, b, 0, T);
      c.arc(0, 0, a, 0, T, true);
      c.fill();
    };
    anneau(0, 230, 'rgba(120,134,184,0.2)');
    anneau(212, 230, 'rgba(176,190,226,0.5)');
    anneau(92, 100, 'rgba(176,190,226,0.42)');
    // douze branches, une par heure : la sixième pointe vers le sud
    for (let i = 0; i < 12; i++) {
      c.save();
      c.rotate((i / 12) * T);
      const long = i % 3 ? 176 : 206;
      const large = i % 3 ? 9 : 17;
      for (const s of [-1, 1]) {
        c.fillStyle = s < 0 ? 'rgba(198,210,240,0.62)' : 'rgba(92,106,152,0.72)';
        c.beginPath();
        c.moveTo(0, -long);
        c.lineTo(s * large, -100);
        c.lineTo(0, -100);
        c.fill();
      }
      c.restore();
    }
    c.strokeStyle = 'rgba(10,13,26,0.72)';
    c.lineWidth = 1.4;
    c.beginPath();
    for (const r of [92, 100, 212, 230]) {
      c.moveTo(r, 0);
      c.arc(0, 0, r, 0, T);
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * T;
      c.moveTo(Math.cos(a) * 212, Math.sin(a) * 212);
      c.lineTo(Math.cos(a) * 230, Math.sin(a) * 230);
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * T;
      c.moveTo(Math.cos(a) * 24, Math.sin(a) * 24);
      c.lineTo(Math.cos(a) * 92, Math.sin(a) * 92);
    }
    c.moveTo(56, 0);
    c.arc(0, 0, 56, 0, T);
    c.moveTo(24, 0);
    c.arc(0, 0, 24, 0, T);
    c.stroke();
    return k;
  }
}
