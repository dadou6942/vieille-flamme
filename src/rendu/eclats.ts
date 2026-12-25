import { AMBRE, AMBRE_CLAIR, calque, ENCRE, FROID, GLOIRE, lueur, type Pinceau } from './outils';

type Genre = 'anneau' | 'etoile' | 'colonne' | 'rayons' | 'gerbe' | 'trait';
type Ton = 'ambre' | 'clair' | 'froid';

interface Eclat {
  genre: Genre;
  ton: Ton;
  x: number;
  y: number;
  r: number;
  t: number;
  duree: number;
  angle: number;
  /** Où va un trait. */
  x2: number;
  y2: number;
}

interface Tache {
  x: number;
  y: number;
  r: number;
  t: number;
  sorte: number;
}

const T = Math.PI * 2;
const TONS: Record<Ton, string> = { ambre: AMBRE, clair: AMBRE_CLAIR, froid: FROID };
const SUIE = lueur(64, [[0, 'rgba(4,5,12,0.85)'], [0.45, 'rgba(5,6,14,0.6)'], [0.8, 'rgba(6,8,18,0.18)'], [1, 'rgba(8,10,24,0)']]);
/** La suie et ses éclaboussures, cuites une fois : redessinées à chaque image, soixante traces coûtaient plus que toute la rue. */
const TRACES = Array.from({ length: 7 }, (_, k) => {
  const { toile, c } = calque(56, 32, 2);
  c.translate(28, 16);
  c.drawImage(SUIE, -24, -12, 48, 24);
  c.fillStyle = ENCRE;
  for (let i = 0; i < 5; i++) {
    const a = k * 0.9 + i * 1.26;
    const d = 24 * (0.55 + 0.35 * ((i * 7) % 5) / 4);
    c.beginPath();
    c.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.5, 2.2 - i * 0.25, 1.2 - i * 0.12, 0, 0, T);
    c.fill();
  }
  return toile;
});
const MAX_ECLATS = 70;
const MAX_TACHES = 60;
/** Une ombre dissipée laisse une tache sur les pavés, le temps de quelques pas (s). */
const DUREE_TACHE = 7;

/** Ce qui rend un coup franc : un éclat là où il porte, une onde s'il est grand, une tache là où l'ombre est tombée. */
export class Eclats {
  private liste: Eclat[] = [];
  private taches: Tache[] = [];
  /** Effets calmes : ni éclair ni colonne, seulement les ondes, en plus pâle. */
  calme = false;

  naitre(genre: Genre, x: number, y: number, r: number, duree: number, ton: Ton = 'clair'): void {
    if (this.liste.length >= MAX_ECLATS || (this.calme && genre !== 'anneau' && genre !== 'gerbe')) return;
    this.liste.push({ genre, ton, x, y, r, t: 0, duree, angle: Math.random() * T, x2: x, y2: y });
  }

  /** Une étincelle qui saute de l'un à l'autre. Elle dit qui a été touché : les effets calmes la gardent. */
  relier(x: number, y: number, x2: number, y2: number, duree: number): void {
    if (this.liste.length < MAX_ECLATS) this.liste.push({ genre: 'trait', ton: 'clair', x, y, r: 0, t: 0, duree, angle: Math.random() * T, x2, y2 });
  }

  tacher(x: number, y: number, r: number): void {
    if (this.taches.length >= MAX_TACHES) this.taches.shift();
    this.taches.push({ x, y, r, t: 0, sorte: Math.floor(Math.random() * TRACES.length) });
  }

  avancer(dt: number): void {
    for (const e of this.liste) e.t += dt;
    for (const e of this.taches) e.t += dt;
    this.liste = this.liste.filter((e) => e.t < e.duree);
    this.taches = this.taches.filter((e) => e.t < DUREE_TACHE);
  }

  /** Au sol, avant tout ce qui se tient debout. `voit` : ce cercle touche-t-il l'écran ? */
  dessinerTaches(c: Pinceau, voit: (x: number, y: number, r: number) => boolean): void {
    for (const q of this.taches) {
      if (!voit(q.x, q.y, q.r * 1.3)) continue;
      const nait = Math.min(1, q.t / 0.12);
      const k = (q.r * (0.5 + 0.5 * nait)) / 24;
      c.globalAlpha = 0.6 * Math.min(1, (DUREE_TACHE - q.t) / 2.5);
      c.drawImage(TRACES[q.sorte]!, q.x - 28 * k, q.y - 16 * k, 56 * k, 32 * k);
    }
    c.globalAlpha = 1;
  }

  /** À dessiner en composition additive. */
  dessiner(c: Pinceau): void {
    for (const e of this.liste) {
      const t = e.t / e.duree;
      const reste = 1 - t;
      const ouvert = 1 - (1 - t) ** 3; // part vite, finit doucement
      c.fillStyle = c.strokeStyle = TONS[e.ton];
      if (e.genre === 'anneau') {
        c.globalAlpha = reste * (this.calme ? 0.35 : 0.8);
        c.lineWidth = 1 + 5 * reste * Math.min(1, e.r / 90);
        c.beginPath();
        c.arc(e.x, e.y, e.r * ouvert, 0, T);
        c.stroke();
      } else if (e.genre === 'etoile') {
        // quatre branches effilées
        const r = e.r * (0.6 + 0.4 * ouvert);
        c.globalAlpha = reste;
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = e.angle + (i / 8) * T;
          const d = i % 2 ? r * 0.16 * reste : r * (i % 4 ? 0.7 : 1);
          if (i) c.lineTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d);
          else c.moveTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d);
        }
        c.closePath();
        c.fill();
      } else if (e.genre === 'rayons') {
        c.globalAlpha = reste * 0.8;
        c.lineWidth = 2.4 * reste;
        c.beginPath();
        for (let i = 0; i < 14; i++) {
          const a = e.angle + (i / 14) * T;
          const r0 = e.r * ouvert * 0.55;
          const r1 = e.r * ouvert * (0.8 + 0.2 * ((i * 5) % 3) / 2);
          c.moveTo(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0);
          c.lineTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1);
        }
        c.stroke();
      } else if (e.genre === 'gerbe') {
        // un feu d'artifice : des traits qui s'ouvrent, retombent un peu, et finissent en perles
        const chute = e.r * 0.26 * t * t;
        const bout = (i: number, k: number): [number, number] => {
          const a = e.angle + (i / 16) * T;
          const d = e.r * ouvert * k * (0.8 + 0.2 * ((i * 5) % 3) / 2);
          return [e.x + Math.cos(a) * d, e.y + Math.sin(a) * d + chute * k * k];
        };
        c.globalAlpha = Math.min(1, reste * 1.5);
        c.lineCap = 'round';
        c.lineWidth = 0.8 + 2.6 * reste * Math.min(1, e.r / 70);
        c.beginPath();
        for (let i = 0; i < 16; i++) {
          c.moveTo(...bout(i, 0.24 + 0.4 * t));
          c.quadraticCurveTo(...bout(i, 0.72), ...bout(i, 1));
        }
        c.stroke();
        for (let i = 0; i < 16; i++) {
          const [x, y] = bout(i, 1);
          const r = 2.5 + (2 + e.r * 0.07) * reste;
          c.drawImage(GLOIRE, x - r, y - r, r * 2, r * 2);
        }
      } else if (e.genre === 'trait') {
        const dx = e.x2 - e.x;
        const dy = e.y2 - e.y;
        const d = Math.hypot(dx, dy) || 1;
        for (const [l, f] of [[7, 0.28], [2.2, 1]] as const) {
          c.globalAlpha = f * reste;
          c.lineWidth = l * (0.4 + 0.6 * reste);
          c.beginPath();
          c.moveTo(e.x, e.y);
          for (let i = 1; i < 5; i++) {
            const ecart = Math.sin(e.angle * 7 + i * 2.6) * Math.min(13, d * 0.12);
            c.lineTo(e.x + (dx * i) / 5 - (dy / d) * ecart, e.y + (dy * i) / 5 + (dx / d) * ecart);
          }
          c.lineTo(e.x2, e.y2);
          c.stroke();
        }
      } else {
        // une colonne de lumière, qui s'amincit
        const l = e.r * (0.3 + 0.7 * reste);
        const h = e.r * 9;
        const g = c.createLinearGradient(0, e.y - h, 0, e.y);
        g.addColorStop(0, 'rgba(255,200,120,0)');
        g.addColorStop(1, 'rgba(255,214,150,0.75)');
        c.globalAlpha = Math.min(1, t * 8) * reste;
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(e.x - l * 0.55, e.y - h);
        c.lineTo(e.x + l * 0.55, e.y - h);
        c.lineTo(e.x + l, e.y);
        c.quadraticCurveTo(e.x, e.y + l * 0.7, e.x - l, e.y);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  vider(): void {
    this.liste = [];
    this.taches = [];
  }
}
