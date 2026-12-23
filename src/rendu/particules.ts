import { lueur, type Pinceau } from './outils';

type Genre = 'braise' | 'encre' | 'froid' | 'poussiere';

interface Particule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vie: number;
  duree: number;
  taille: number;
  genre: Genre;
  /** Si défini, la particule est aspirée vers ce point mobile. */
  aspire: boolean;
}

const BRAISE = lueur(32, [[0, 'rgba(255,240,205,1)'], [0.25, 'rgba(255,178,80,0.9)'], [0.6, 'rgba(230,96,24,0.25)'], [1, 'rgba(200,60,10,0)']]);
const ENCRE = lueur(48, [[0, 'rgba(4,5,12,0.95)'], [0.5, 'rgba(6,8,18,0.6)'], [1, 'rgba(8,10,24,0)']]);
const FROID = lueur(32, [[0, 'rgba(226,236,255,0.95)'], [0.3, 'rgba(130,165,255,0.6)'], [1, 'rgba(60,90,220,0)']]);

const POUSSIERE = lueur(48, [[0, 'rgba(206,214,240,0.5)'], [0.5, 'rgba(196,206,238,0.24)'], [1, 'rgba(186,198,236,0)']]);

const MAX = 340;
const h = (a: number, b: number): number => a + Math.random() * (b - a);

/** Réservoir de particules purement décoratives : aucun effet sur la partie. */
export class Particules {
  private liste: Particule[] = [];
  /** 1 = tout, 0,4 = mouvements réduits. */
  densite = 1;

  naitre(genre: Genre, x: number, y: number, vx: number, vy: number, duree: number, taille: number, aspire = false): void {
    if (this.liste.length >= MAX) return;
    this.liste.push({ x, y, vx, vy, vie: duree, duree, taille, genre, aspire });
  }

  gerbe(genre: Genre, x: number, y: number, n: number, vitesse: number, duree: number, taille: number): void {
    const nb = Math.ceil(n * this.densite);
    for (let i = 0; i < nb; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = vitesse * h(0.25, 1);
      this.naitre(genre, x, y, Math.cos(a) * v, Math.sin(a) * v * 0.8, duree * h(0.5, 1), taille * h(0.5, 1.1));
    }
  }

  avancer(dt: number, cx: number, cy: number): void {
    let n = 0;
    for (const p of this.liste) {
      p.vie -= dt;
      if (p.vie <= 0) continue;
      if (p.aspire) {
        const dx = cx - p.x;
        const dy = cy - p.y;
        p.vx = dx * 3.4;
        p.vy = dy * 3.4;
      } else {
        const frein = Math.max(0, 1 - 2.2 * dt);
        p.vx *= frein;
        p.vy = p.vy * frein - (p.genre === 'encre' ? 22 : p.genre === 'braise' ? 34 : 0) * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      this.liste[n++] = p;
    }
    this.liste.length = n;
  }

  dessinerEncre(c: Pinceau): void {
    for (const p of this.liste) {
      if (p.genre !== 'encre' && p.genre !== 'poussiere') continue;
      const t = p.vie / p.duree;
      const r = p.taille * (1.7 - t * 0.7);
      c.globalAlpha = t * 0.9;
      c.drawImage(p.genre === 'encre' ? ENCRE : POUSSIERE, p.x - r, p.y - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
  }

  /** À dessiner en composition additive. */
  dessinerFeux(c: Pinceau): void {
    for (const p of this.liste) {
      if (p.genre === 'encre' || p.genre === 'poussiere') continue;
      const t = p.vie / p.duree;
      const r = p.taille * (0.4 + 0.6 * t);
      c.globalAlpha = Math.min(1, t * 1.6);
      c.drawImage(p.genre === 'braise' ? BRAISE : FROID, p.x - r, p.y - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
  }

  vider(): void {
    this.liste = [];
  }
}
