import type { TypeEnnemi } from '../donnees/ennemis';
import type { Silhouettes } from './silhouettes';

/** Taille des yeux, quand ils ne vont pas avec le reste. */
const GROS: Partial<Record<TypeEnnemi, number>> = { rampant: 1.2, jumelle: 1.1, veuve: 1.4, moucheur: 1.3 };
const L = 92;
const H = 108;

/** Une ombre pour le carnet : sous la lune si on la connaît, sinon à peine un creux dans la page. */
export function portraitOmbre(toile: HTMLCanvasElement, sil: Silhouettes, type: TypeEnnemi, connue: boolean): void {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  toile.width = L * dpr;
  toile.height = H * dpr;
  const c = toile.getContext('2d')!;
  c.scale(dpr, dpr);
  const g = c.createRadialGradient(L / 2, H * 0.52, 4, L / 2, H * 0.52, H * 0.62);
  g.addColorStop(0, connue ? '#6f88d6' : '#26346c');
  g.addColorStop(1, connue ? '#26356f' : '#1a2453');
  c.fillStyle = g;
  c.fillRect(0, 0, L, H);
  const im = sil.portrait(type);
  const k = Math.min((L - 10) / im.l, (H - 12) / im.h, 1.7);
  c.translate(L / 2 - (im.l / 2 - im.ax) * k, H - 8 - (im.h - im.ay) * k);
  c.scale(k, k);
  if (!connue) {
    c.globalAlpha = 0.5;
    c.drawImage(im.encre, -im.ax, -im.ay, im.l, im.h);
    return;
  }
  c.drawImage(im.lune, -im.ax, -im.ay, im.l, im.h);
  if (type === 'jumelle') {
    // jamais l'une sans l'autre
    c.save();
    c.translate(-im.l * 0.3, 0);
    c.scale(-1, 1);
    c.drawImage(im.lune, -im.ax, -im.ay, im.l, im.h);
    c.restore();
  }
  const r = sil.regard[type];
  const taille = (type === 'veilleur' ? 2.6 : GROS[type] ?? 1.7) / Math.max(1, k * 0.9);
  c.drawImage(sil.yeux[type], r.x - 13 * taille, r.y - 8 * taille, 26 * taille, 16 * taille);
  if (type === 'jumelle') c.drawImage(sil.yeux[type], -im.l * 0.3 - r.x - 13 * taille, r.y - 8 * taille, 26 * taille, 16 * taille);
}
