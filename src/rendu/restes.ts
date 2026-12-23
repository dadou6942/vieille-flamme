import { PinceauGL } from './gl/pinceau';
import type { Image } from './encre';
import type { Pinceau } from './outils';

interface Reste {
  im: Image;
  x: number;
  y: number;
  sens: number;
  taille: number;
  /** Vers où le coup l'emporte. */
  ux: number;
  uy: number;
  recul: number;
  t: number;
  duree: number;
  graine: number;
}

const MAX = 56;

/** Une ombre vaincue ne s'efface pas d'un coup : elle recule, et la flamme la consume comme du papier. */
export class Restes {
  liste: Reste[] = [];

  naitre(im: Image, x: number, y: number, sens: number, taille: number, dx: number, dy: number, recul: number, duree: number): void {
    if (this.liste.length >= MAX) this.liste.shift();
    const d = Math.hypot(dx, dy) || 1;
    this.liste.push({ im, x, y, sens, taille, ux: dx / d, uy: dy / d, recul, t: 0, duree, graine: Math.random() });
  }

  avancer(dt: number): void {
    for (const r of this.liste) r.t += dt;
    this.liste = this.liste.filter((r) => r.t < r.duree);
  }

  vider(): void {
    this.liste = [];
  }

  /** `braise` : seulement le bord qui rougeoie, en mélange additif. */
  dessiner(c: Pinceau, r: Reste, braise = false): void {
    const t = r.t / r.duree;
    const k = 1 - (1 - Math.min(1, t * 1.8)) ** 3;
    const { im } = r;
    c.save();
    c.translate(r.x + r.ux * r.recul * k, r.y + r.uy * r.recul * k * 0.7 - t * t * 9);
    c.rotate(r.ux * 0.16 * k);
    c.scale(r.sens * r.taille * (1 + 0.05 * k), r.taille * (1 - 0.06 * k));
    if (c instanceof PinceauGL) c.consumer(im.encre, -im.ax, -im.ay, im.l, im.h, t, r.graine);
    else if (!braise) {
      c.globalAlpha = 1 - t;
      c.drawImage(im.encre, -im.ax, -im.ay, im.l, im.h);
      c.globalAlpha = 1;
    }
    c.restore();
  }

  braises(c: Pinceau, voit: (x: number, y: number, r: number) => boolean): void {
    if (c instanceof PinceauGL) for (const r of this.liste) if (voit(r.x, r.y - r.im.h / 2, r.im.h * r.taille)) this.dessiner(c, r, true);
  }
}
