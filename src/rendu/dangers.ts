import type { Danger } from '../moteur/types';
import { borner } from '../moteur/geometrie';
import { ENCRE, NUIT, NUIT_CLAIRE, type Pinceau } from './outils';

const T = Math.PI * 2;

/** Le contour d'un coup, au temps t de son remplissage (0 → 1). */
function contour(c: Pinceau, d: Danger, t: number): void {
  c.beginPath();
  if (d.forme === 'cone') {
    c.moveTo(d.x, d.y);
    c.arc(d.x, d.y, d.r * t, d.angle - d.demi, d.angle + d.demi);
    c.closePath();
  } else if (d.forme === 'couloir') {
    const cx = Math.cos(d.angle);
    const cy = Math.sin(d.angle);
    // un quai se remplit d'un bord à l'autre ; un rail, dans le sens de la marche
    const long = d.genre === 'quai' ? d.r : d.r * t;
    const demi = d.genre === 'quai' ? d.demi * t : d.demi;
    const px = -cy * demi;
    const py = cx * demi;
    c.moveTo(d.x + px, d.y + py);
    c.lineTo(d.x + cx * long + px, d.y + cy * long + py);
    c.lineTo(d.x + cx * long - px, d.y + cy * long - py);
    c.lineTo(d.x - px, d.y - py);
    c.closePath();
  } else if (d.forme === 'anneau') {
    c.arc(d.x, d.y, d.demi + (d.r - d.demi) * t, 0, T);
    c.moveTo(d.x + d.demi, d.y);
    c.arc(d.x, d.y, d.demi, 0, T, true);
  } else c.arc(d.x, d.y, d.r * t, 0, T);
}

/** Les coups annoncés : une marque sombre, violette comme leurs yeux, qui se remplit. Pleine, elle frappe. */
export function dessinerDangers(c: Pinceau, dangers: readonly Danger[], horloge: number, visible: (x: number, y: number, r: number) => boolean): void {
  for (const d of dangers) {
    if (d.t < 0) continue;
    const m = d.forme === 'couloir' ? d.r / 2 : 0;
    if (!visible(d.x + Math.cos(d.angle) * m, d.y + Math.sin(d.angle) * m, d.r)) continue;
    const t = borner(d.t / d.delai, 0, 1);
    if (d.frappe) {
      c.globalAlpha = 0.55 * (1 - borner((d.t - d.delai) / 0.35, 0, 1));
      c.fillStyle = NUIT_CLAIRE;
      contour(c, d, 1);
      c.fill('evenodd');
      if (d.genre === 'ronce') epines(c, d, 1);
      continue;
    }
    c.globalAlpha = 0.42;
    c.fillStyle = ENCRE;
    contour(c, d, 1);
    c.fill('evenodd');
    c.globalAlpha = 0.42 + 0.2 * t;
    c.fillStyle = NUIT;
    contour(c, d, t);
    c.fill('evenodd');
    if (d.genre === 'rail') rails(c, d);
    if (d.genre === 'ronce') epines(c, d, t * 0.6);
    c.globalAlpha = 0.95;
    c.strokeStyle = NUIT_CLAIRE;
    c.lineWidth = 2.2;
    if (d.genre === 'main') {
      // des ronds dans l'eau, plus serrés à mesure qu'elle approche
      c.setLineDash([9, 6]);
      c.lineDashOffset = -horloge * 24;
    }
    contour(c, d, 1);
    c.stroke();
    c.setLineDash([]);
  }
  c.globalAlpha = 1;
}

/** Deux rails et leurs traverses : c'est là qu'il passera. */
function rails(c: Pinceau, d: Danger): void {
  c.save();
  c.translate(d.x, d.y);
  c.rotate(d.angle);
  c.globalAlpha = 0.5;
  c.strokeStyle = NUIT_CLAIRE;
  c.lineWidth = 1.6;
  c.beginPath();
  for (const s of [-1, 1]) {
    c.moveTo(0, s * d.demi * 0.5);
    c.lineTo(d.r, s * d.demi * 0.5);
  }
  for (let x = 10; x < d.r; x += 26) {
    c.moveTo(x, -d.demi * 0.68);
    c.lineTo(x, d.demi * 0.68);
  }
  c.stroke();
  c.restore();
}

/** Des ronces qui percent le sol, plus hautes quand elles frappent. */
function epines(c: Pinceau, d: Danger, force: number): void {
  c.globalAlpha = Math.min(1, 0.35 + force * 0.65);
  c.strokeStyle = ENCRE;
  c.lineCap = 'round';
  const piquer = (x: number, y: number, i: number): void => {
    const h = (8 + (i * 7) % 9) * (0.3 + force * 0.9);
    const p = ((i * 13) % 7) - 3;
    c.moveTo(x, y);
    c.quadraticCurveTo(x + p * 0.4, y - h * 0.6, x + p, y - h);
    c.moveTo(x + p * 0.5, y - h * 0.55);
    c.lineTo(x + p * 0.5 + (i % 2 ? 4 : -4), y - h * 0.72);
  };
  c.lineWidth = 2.4;
  c.beginPath();
  if (d.forme === 'couloir') {
    for (let i = 0, u = 14; u < d.r; u += 15, i++) {
      const v = (((i * 37) % 100) / 100 - 0.5) * d.demi * 1.3;
      piquer(d.x + Math.cos(d.angle) * u - Math.sin(d.angle) * v, d.y + Math.sin(d.angle) * u + Math.cos(d.angle) * v, i);
    }
  } else if (d.forme === 'anneau') {
    for (let k = 0, r = d.demi + 10; r < d.r; r += 26, k++) {
      const n = Math.round((r * T) / 30);
      for (let i = 0; i < n; i++) piquer(d.x + Math.cos((i / n) * T + k) * r, d.y + Math.sin((i / n) * T + k) * r, i + k);
    }
  } else {
    for (let i = 0; i < 9; i++) piquer(d.x + Math.cos(i * 2.4) * d.r * (0.2 + 0.08 * i), d.y + Math.sin(i * 2.4) * d.r * (0.2 + 0.08 * i), i);
  }
  c.stroke();
}
