import { JUMELLES } from '../donnees/ennemis';
import { PROCESSION } from '../donnees/rencontres';
import { CHUTE } from '../moteur/arsenal';
import { borner, melanger, vueLibre } from '../moteur/geometrie';
import type { Partie } from '../moteur/partie';
import { AMBRE, AMBRE_CLAIR, GLOIRE, GLOIRE_FROIDE, NUIT, NUIT_CLAIRE, type Pinceau } from './outils';

const T = Math.PI * 2;

/** Tout ce qu'il faut pour peindre une image : la partie, l'instant, et où l'on regarde. */
export interface Regard {
  c: Pinceau;
  p: Partie;
  alpha: number;
  /** Horloge d'affichage (s). */
  t: number;
  jx: number;
  jy: number;
  visible(x: number, y: number, r: number): boolean;
}

/** Une langue de feu, posée au sol. */
function langue(c: Pinceau, x: number, y: number, h: number, penche: number): void {
  c.beginPath();
  c.moveTo(x - h * 0.3, y);
  c.quadraticCurveTo(x - h * 0.34 + penche * 0.4, y - h * 0.5, x + penche, y - h);
  c.quadraticCurveTo(x + h * 0.4 + penche * 0.3, y - h * 0.4, x + h * 0.3, y);
  c.quadraticCurveTo(x, y + h * 0.16, x - h * 0.3, y);
  c.fill();
}

/** Ce que le Soufflet laisse brûler. */
export function dessinerBrasiers({ c, p, t, visible }: Regard): void {
  for (const b of p.arsenal.brasiers) {
    if (!visible(b.x, b.y, b.rayon * 1.6)) continue;
    const f = Math.min(borner(b.t * 7, 0, 1), borner((b.duree - b.t) * 2.2, 0, 1));
    c.globalAlpha = 0.5 * f;
    c.drawImage(GLOIRE, b.x - b.rayon * 1.3, b.y - b.rayon, b.rayon * 2.6, b.rayon * 2);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + b.x;
      const d = b.rayon * (0.15 + 0.62 * ((i * 0.37) % 1));
      const h = (9 + 7 * Math.abs(Math.sin(t * (7 + i) + a))) * (0.4 + 0.6 * f);
      c.globalAlpha = 0.85 * f;
      c.fillStyle = i % 2 ? AMBRE : AMBRE_CLAIR;
      langue(c, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d * 0.75, h, Math.sin(t * 9 + i) * 3);
    }
  }
  c.globalAlpha = 1;
}

/** La bouffée : des boules de feu qui filent en éventail, plus larges en s'éloignant. */
export function dessinerSouffle({ c, p, t, jx, jy }: Regard): void {
  const o = p.arsenal.souffle;
  if (!o) return;
  const f = Math.min(borner(o.t * 9, 0, 1), borner((o.duree - o.t) * 7, 0, 1));
  const y0 = jy - 12;
  c.fillStyle = '#ff9a3a';
  for (const [k, force] of [[1, 0.1], [0.72, 0.12], [0.42, 0.16]] as const) {
    c.globalAlpha = force * f;
    c.beginPath();
    c.moveTo(jx, y0);
    c.arc(jx, y0, o.portee * k, o.angle - o.demi * (0.75 + 0.25 * k), o.angle + o.demi * (0.75 + 0.25 * k));
    c.fill();
  }
  const n = 10 + Math.round(o.demi * 9);
  for (let i = 0; i < n; i++) {
    const u = (t * 2.3 + i * 0.618) % 1;
    const a = o.angle + Math.sin(i * 2.399) * o.demi * (0.5 + 0.45 * u);
    const d = 14 + u * o.portee * 0.92;
    const r = 12 + u * 30;
    c.globalAlpha = f * Math.min(1, (1 - u) * 1.7) * 0.8;
    c.drawImage(GLOIRE, jx + Math.cos(a) * d - r, y0 + Math.sin(a) * d - r, r * 2, r * 2);
  }
  c.strokeStyle = AMBRE_CLAIR;
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const u = (t * 2.8 + i / 7) % 1;
    const a = o.angle + Math.sin(i * 4.1) * o.demi * 0.8;
    const d = 20 + u * o.portee * 0.8;
    c.globalAlpha = f * (1 - u) * 0.9;
    c.lineWidth = 2.4 * (1 - u) + 0.6;
    c.beginPath();
    c.moveTo(jx + Math.cos(a) * d, y0 + Math.sin(a) * d);
    c.lineTo(jx + Math.cos(a) * (d + 16), y0 + Math.sin(a) * (d + 16));
    c.stroke();
  }
  c.globalAlpha = 1;
}

/** La mèche que le Chien de cire porte au bout de la queue. */
export function dessinerFlammesDeQueue({ c, p, alpha, t }: Regard): void {
  for (const k of p.arsenal.chiens) {
    if (k.fondu) continue;
    const s = k.vx < -5 ? -1 : 1;
    const x = melanger(k.ox, k.x, alpha) - s * 19;
    const y = melanger(k.oy, k.y, alpha) - 23 * (0.35 + 0.65 * k.cire);
    const r = 13 + Math.sin(t * 17 + k.phase) * 1.4;
    c.globalAlpha = 0.95;
    c.drawImage(GLOIRE, x - r, y - r, r * 2, r * 2);
    c.fillStyle = AMBRE_CLAIR;
    langue(c, x, y + 3, 9 + Math.sin(t * 13 + k.phase) * 1.5, -s * Math.min(5, Math.abs(k.vx) * 0.02));
  }
  c.globalAlpha = 1;
}

/** La Voie lactée : une étoile, sa traîne, et la marque où elle tombe. */
export function dessinerEtoiles({ c, p, visible }: Regard): void {
  for (const o of p.arsenal.etoiles) {
    if (o.t > CHUTE || !visible(o.x, o.y, 200)) continue;
    const u = o.t / CHUTE;
    const x = o.x + 70 * (1 - u);
    const y = o.y - 230 * (1 - u);
    c.strokeStyle = AMBRE_CLAIR;
    c.lineWidth = 2.4;
    c.globalAlpha = 0.8;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 20, y - 66);
    c.stroke();
    c.drawImage(GLOIRE, x - 15, y - 15, 30, 30);
    c.globalAlpha = 0.5 * u;
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(o.x, o.y, 40 * u, 0, T);
    c.stroke();
  }
  c.globalAlpha = 1;
}

/** Le fil des Jumelles : mou quand elles marchent, blanc et droit quand il blesse. */
export function dessinerFils({ c, p, t, visible }: Regard): void {
  for (const a of p.ennemis) {
    const b = a.lien;
    if (!b || a.id > b.id || a.etat === 'emerge' || b.etat === 'emerge') continue;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    if (!visible(mx, my, L / 2 + 40) || !vueLibre(a.x, a.y, b.x, b.y, p.murs)) continue;
    const tension = a.etat === 'balaie' ? 1 : a.etat === 'tend' ? borner(a.t / JUMELLES.preavis, 0, 1) : 0;
    c.lineCap = 'round';
    if (tension > 0) {
      // la bande qu'il va balayer, comme pour le souffle d'un Moucheur
      const reste = a.etat === 'balaie' ? 1 - a.t / JUMELLES.balayage : 1;
      const long = JUMELLES.vitesse * JUMELLES.balayage * reste;
      const px = (b.x - a.x) / (L || 1);
      const py = (b.y - a.y) / (L || 1);
      c.fillStyle = NUIT;
      c.globalAlpha = 0.09 * tension;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.lineTo(b.x + a.viseX * long, b.y + a.viseY * long);
      c.lineTo(a.x + a.viseX * long, a.y + a.viseY * long);
      c.fill();
      c.strokeStyle = NUIT;
      c.lineWidth = 1.6;
      c.globalAlpha = 0.5 * tension;
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const d = ((i / 4 + t * 0.7) % 1) * long;
        for (const k of [-0.3, 0, 0.3]) {
          const x = mx + px * k * L + a.viseX * d;
          const y = my + py * k * L + a.viseY * d;
          c.moveTo(x - a.viseX * 6 - px * 6, y - a.viseY * 6 - py * 6);
          c.lineTo(x, y);
          c.lineTo(x - a.viseX * 6 + px * 6, y - a.viseY * 6 + py * 6);
        }
      }
      c.stroke();
      // au sol, l'endroit exact où il coupe
      c.globalAlpha = 0.35 * tension;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    }
    const creux = (1 - tension) * Math.min(26, L * 0.16) + (tension > 0 && tension < 1 ? Math.sin(t * 60) * 1.6 : 0);
    const trace = (): void => {
      c.beginPath();
      c.moveTo(a.x, a.y - 22);
      c.quadraticCurveTo(mx, my - 22 + creux * 2, b.x, b.y - 22);
      c.stroke();
    };
    if (tension > 0) {
      c.strokeStyle = NUIT;
      c.globalAlpha = 0.4 * tension;
      c.lineWidth = 8;
      trace();
    }
    c.strokeStyle = tension > 0 ? NUIT_CLAIRE : NUIT;
    c.globalAlpha = 0.5 + 0.5 * tension;
    c.lineWidth = 1.1 + 1.5 * tension;
    trace();
  }
  c.globalAlpha = 1;
}

/** Les cierges de la procession, le cercle où l'accompagner, et la petite lumière du marchand. */
export function dessinerCortege({ c, p, t, jx, jy, visible }: Regard): void {
  const { procession: k, marchand: m } = p.rencontres;
  if (k) {
    const f = 1 - k.efface;
    const rallumes = Math.floor(k.cierges * PROCESSION.pleureuses);
    let rang = 0;
    k.file.forEach((q, i) => {
      if (i === PROCESSION.rang) return;
      const chaud = rang++ < rallumes;
      if (!q.la || !visible(q.x, q.y - 30, 40)) return;
      const x = q.x + 14 * k.sensX;
      const y = q.y - 40;
      const r = 17 + Math.sin(t * 11 + i) * 1.5;
      c.globalAlpha = 0.95 * f;
      c.drawImage(chaud ? GLOIRE : GLOIRE_FROIDE, x - r, y - r, r * 2, r * 2);
      c.fillStyle = chaud ? AMBRE_CLAIR : '#eef3ff';
      langue(c, x, y + 3, 8, Math.sin(t * 8 + i) * 1.6);
    });
    const q = k.file[PROCESSION.rang]!;
    if (k.coffret && q.la && !k.efface) {
      const r = 34 + 4 * Math.sin(t * 2.6);
      c.globalAlpha = 0.6;
      c.drawImage(GLOIRE, q.x - r, q.y - 34 - r, r * 2, r * 2);
      const presence = borner((300 - Math.hypot(q.x - jx, q.y - jy)) / 140, 0, 1);
      if (presence > 0) {
        const R = PROCESSION.escorte;
        c.strokeStyle = AMBRE_CLAIR;
        c.globalAlpha = 0.5 * presence;
        c.lineWidth = 1.3;
        c.setLineDash([5, 7]);
        c.lineDashOffset = -t * 9;
        c.beginPath();
        c.arc(q.x, q.y, R, 0, T);
        c.stroke();
        c.setLineDash([]);
        if (k.cierges > 0) {
          c.strokeStyle = AMBRE;
          c.globalAlpha = 0.95 * presence;
          c.lineWidth = 4;
          c.beginPath();
          c.arc(q.x, q.y, R, -T / 4, -T / 4 + k.cierges * T);
          c.stroke();
        }
      }
    }
  }
  if (m && visible(m.x, m.y, 90)) {
    const pouls = 0.5 + 0.5 * Math.sin(t * 3);
    c.globalAlpha = 0.7;
    c.drawImage(GLOIRE, m.x - 36, m.y - 62, 72, 72);
    if (!m.vu) {
      c.strokeStyle = AMBRE;
      c.globalAlpha = 0.65 + 0.25 * pouls;
      c.lineWidth = 2;
      c.setLineDash([7, 6]);
      c.lineDashOffset = -t * 14;
      c.beginPath();
      c.ellipse(m.x, m.y + 2, 32 + pouls * 2, 14 + pouls, 0, 0, T);
      c.stroke();
      c.setLineDash([]);
    }
  }
  c.globalAlpha = 1;
}
