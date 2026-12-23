import { TRAIN } from '../donnees/fleaux';
import type { Quartier, Voie } from '../donnees/quartier';
import { Alea } from '../moteur/alea';
import type { Regard } from './effets';
import { forme, trait } from './encre';
import { PIERRE_CLAIRE, teindre } from './couleurs';
import type { Lieu } from './lieu';
import { calque, ENCRE, GLOIRE_FROIDE, type Pinceau } from './outils';

const T = Math.PI * 2;
const RES = 1.6;
/** Demi-largeur du ballast, et ce que la voie déborde au-delà du quartier. */
const BALLAST = TRAIN.demi + 10;
const AU_DELA = 520;
const LONG = TRAIN.longueur;
const HAUT = 128;
/** Longueur du motif de ballast. */
const MOTIF = 208;

/** Ballast, traverses et rails : un motif qui se répète. `morte` : une voie où plus rien ne passe. */
function voieDessinee(morte: boolean): HTMLCanvasElement {
  const h = BALLAST * 2;
  const k = calque(MOTIF, h, RES);
  const c = k.c;
  const a = new Alea(morte ? 61 : 60);
  c.fillStyle = '#20263a';
  c.fillRect(0, 0, MOTIF, h);
  for (let i = 0; i < 620; i++) {
    const v = 62 + a.entier(66);
    c.fillStyle = `rgb(${v},${v + 4},${v + 18})`;
    const x = a.entre(1, MOTIF - 3);
    const y = a.entre(2, h - 3);
    c.beginPath();
    c.ellipse(x, y, a.entre(0.9, 2.1), a.entre(0.7, 1.5), a.entre(0, 3), 0, T);
    c.fill();
  }
  for (let x = 6; x < MOTIF; x += 26) {
    if (morte && a.suivant() < 0.28) continue;
    c.save();
    c.translate(x + 6, h / 2);
    if (morte) c.rotate(a.entre(-0.07, 0.07));
    c.fillStyle = ENCRE;
    c.fillRect(-7, -BALLAST * 0.8, 14, BALLAST * 1.6 + 2);
    c.fillStyle = morte ? '#333b52' : '#454f69';
    c.fillRect(-5.5, -BALLAST * 0.8 + 1, 11, BALLAST * 1.6 - 1);
    c.strokeStyle = 'rgba(8,10,22,0.7)';
    c.lineWidth = 0.7;
    c.beginPath();
    for (const d of [-3, 0, 3]) {
      c.moveTo(d, -BALLAST * 0.76);
      c.lineTo(d + a.entre(-0.8, 0.8), BALLAST * 0.76);
    }
    c.stroke();
    c.restore();
  }
  for (const s of [-1, 1]) {
    const y = h / 2 + s * BALLAST * 0.46;
    c.fillStyle = ENCRE;
    c.fillRect(0, y - 3.4, MOTIF, 7.4);
    c.fillStyle = morte ? '#4a5268' : '#8e9ab8';
    c.fillRect(0, y - 2.2, MOTIF, 2.6);
    if (!morte) {
      c.fillStyle = '#dfe7fb';
      c.fillRect(0, y - 2.2, MOTIF, 0.9);
    }
  }
  if (morte) {
    c.strokeStyle = '#59637e';
    c.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      const x = a.entre(6, MOTIF - 6);
      const y = a.entre(12, h - 4);
      c.beginPath();
      for (const d of [-3, 0, 3]) {
        c.moveTo(x, y);
        c.quadraticCurveTo(x + d * 0.4, y - 5, x + d, y - 9);
      }
      c.stroke();
    }
  }
  // les bords
  c.fillStyle = ENCRE;
  c.fillRect(0, 0, MOTIF, 2);
  c.fillRect(0, h - 2, MOTIF, 2);
  return teindre(k.toile, PIERRE_CLAIRE);
}

/** Le train, de profil, l'avant à droite. Une locomotive, son tender, quatre voitures. */
function trainDessine(): { corps: HTMLCanvasElement; vitres: { x: number; y: number; l: number; h: number }[] } {
  const k = calque(LONG, HAUT, RES);
  const c = k.c;
  const vitres: { x: number; y: number; l: number; h: number }[] = [];
  const sol = HAUT - 6;
  const dessin = (): void => {
    c.fillStyle = ENCRE;
    c.strokeStyle = ENCRE;
    const roue = (x: number, r: number): void => {
      c.beginPath();
      c.arc(x, sol - r, r, 0, T);
      c.fill();
    };
    // quatre voitures à lanterneau
    for (let i = 0; i < 4; i++) {
      const x = 6 + i * 137;
      forme(c, `M${x} ${sol - 13} V${sol - 80} C${x + 4} ${sol - 92} ${x + 125} ${sol - 92} ${x + 129} ${sol - 80} V${sol - 13} Z`);
      c.fillRect(x + 22, sol - 97, 85, 10);
      c.fillRect(x + 128, sol - 26, 10, 6);
      for (const d of [18, 36, 94, 112]) roue(x + d, 9);
    }
    // tender
    const t = 556;
    forme(c, `M${t} ${sol - 14} V${sol - 62} L${t + 8} ${sol - 70} C${t + 24} ${sol - 82} ${t + 46} ${sol - 82} ${t + 58} ${sol - 68} V${sol - 14} Z`);
    for (const d of [12, 30, 48]) roue(t + d, 9);
    // cabine, chaudière, dômes, cheminée
    const l = 620;
    forme(c, `M${l} ${sol - 16} V${sol - 90} H${l - 6} V${sol - 98} H${l + 52} V${sol - 90} H${l + 46} V${sol - 74} H${l + 158} C${l + 170} ${sol - 74} ${l + 176} ${sol - 66} ${l + 176} ${sol - 52} C${l + 176} ${sol - 38} ${l + 170} ${sol - 30} ${l + 158} ${sol - 30} V${sol - 14} Z`);
    forme(c, `M${l + 66} ${sol - 72} C${l + 66} ${sol - 92} ${l + 92} ${sol - 92} ${l + 92} ${sol - 72} Z`);
    forme(c, `M${l + 104} ${sol - 72} C${l + 104} ${sol - 86} ${l + 124} ${sol - 86} ${l + 124} ${sol - 72} Z`);
    forme(c, `M${l + 138} ${sol - 72} L${l + 134} ${sol - 108} H${l + 129} V${sol - 115} H${l + 165} V${sol - 108} H${l + 160} L${l + 156} ${sol - 72} Z`);
    // chasse-pierres
    forme(c, `M${l + 158} ${sol - 22} L${l + 198} ${sol} H${l + 150} Z`);
    c.fillRect(l + 160, sol - 32, 16, 6);
    for (const d of [24, 62, 100]) roue(l + d, 17);
    roue(l + 136, 9);
    roue(l + 154, 9);
    trait(c, 4, l + 24, sol - 17, l + 100, sol - 17);
  };
  // un liseré de lune, puis l'encre
  dessin();
  const trace = document.createElement('canvas');
  trace.width = k.toile.width;
  trace.height = k.toile.height;
  const q = trace.getContext('2d')!;
  q.drawImage(k.toile, 0, 0);
  q.globalCompositeOperation = 'source-in';
  q.fillStyle = '#c9d6f5';
  q.fillRect(0, 0, trace.width, trace.height);
  c.save();
  c.globalCompositeOperation = 'destination-over';
  c.drawImage(trace, -1.1, -1.8, LONG, HAUT);
  c.restore();
  // les vitres : des creux où quelqu'un regarde
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
    const f = { x: 6 + i * 137 + 12 + j * 22.5, y: sol - 72, l: 15, h: 26 };
    vitres.push(f);
    c.fillStyle = '#39507f';
    c.fillRect(f.x, f.y, f.l, f.h);
    c.fillStyle = ENCRE;
    c.fillRect(f.x + f.l / 2 - 0.7, f.y, 1.4, f.h);
    if ((i * 5 + j * 3) % 4) {
      c.beginPath();
      c.arc(f.x + f.l / 2 + ((i + j) % 3) - 1, f.y + 13, 4, 0, T);
      c.fill();
      c.fillRect(f.x + 2.5 + ((i + j) % 3), f.y + 17, 9, 9);
    }
  }
  const cab = { x: 632, y: sol - 82, l: 22, h: 20 };
  vitres.push(cab);
  c.fillStyle = '#39507f';
  c.fillRect(cab.x, cab.y, cab.l, cab.h);
  // rayons et bielles
  c.strokeStyle = '#59637e';
  c.lineWidth = 1.4;
  for (const x of [644, 682, 720]) for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.moveTo(x, sol - 17);
    c.lineTo(x + Math.cos((i / 6) * T) * 13, sol - 17 + Math.sin((i / 6) * T) * 13);
    c.stroke();
  }
  c.strokeStyle = '#8a96b4';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(644, sol - 13);
  c.lineTo(720, sol - 13);
  c.stroke();
  c.lineWidth = 1;
  c.strokeStyle = '#59637e';
  for (const y of [sol - 64, sol - 42]) {
    c.beginPath();
    c.moveTo(668, y);
    c.lineTo(786, y);
    c.stroke();
  }
  return { corps: k.toile, vitres };
}

/** Un signal au bord de la voie : son œil s'ouvre quand le train approche. */
function signalDessine(): HTMLCanvasElement {
  const k = calque(34, 92, 2);
  const c = k.c;
  c.translate(17, 86);
  for (const [dx, couleur] of [[-0.9, '#c9d6f5'], [0, ENCRE]] as const) {
    c.fillStyle = couleur;
    c.strokeStyle = couleur;
    c.save();
    c.translate(dx, dx);
    c.fillRect(-1.8, -66, 3.6, 66);
    forme(c, 'M-7 2 L-4 -6 H4 L7 2 Z');
    forme(c, 'M-8 -56 V-74 C-8 -84 8 -84 8 -74 V-56 Z');
    trait(c, 2, 0, -80, 0, -84);
    c.restore();
  }
  c.fillStyle = '#2a3147';
  c.beginPath();
  c.arc(0, -68, 4.6, 0, T);
  c.fill();
  return k.toile;
}

/** La Gare morte : ses voies, ce qui y passe encore, et ce qui n'y passera plus. */
export class Gare implements Lieu {
  private readonly vive = voieDessinee(false);
  private readonly morte = voieDessinee(true);
  private readonly train = trainDessine();
  private readonly signal = signalDessine();
  private readonly signaux: { x: number; voie: Voie }[];
  private bouffee = 0;

  constructor(private readonly q: Quartier) {
    this.signaux = (q.voies ?? []).flatMap((voie, i) => Array.from({ length: Math.floor(q.largeur / 440) }, (_, k) => ({ x: 210 + k * 440 + (i % 2) * 190, voie })));
  }

  private bande(R: Regard, motif: HTMLCanvasElement, x0: number, x1: number, y: number): void {
    if (!R.visible(R.jx, y, BALLAST + 4)) return;
    for (let x = x0; x < x1; x += MOTIF) {
      if (!R.visible(x + MOTIF / 2, y, MOTIF / 2 + 2)) continue;
      const l = Math.min(MOTIF, x1 - x);
      R.c.drawImage(motif, 0, 0, l * RES, motif.height, x, y - BALLAST, l + 0.5, BALLAST * 2);
    }
  }

  sol(R: Regard): void {
    const { c, p, t } = R;
    for (const r of this.q.rails ?? []) this.bande(R, this.morte, r.x, r.x + r.l, r.y);
    for (const v of this.q.voies ?? []) this.bande(R, this.vive, -AU_DELA, this.q.largeur + AU_DELA, v.c);
    // les rails chantent : la bande s'éclaire, et des chevrons disent d'où il vient
    for (const r of p.train?.rames ?? []) {
      const f = p.train!.alerte(r);
      if (f <= 0 || !R.visible(R.jx, r.voie.c, BALLAST + 20)) continue;
      const y = r.voie.c;
      const x0 = R.jx - 340;
      c.globalAlpha = 0.16 + 0.26 * f;
      c.fillStyle = '#dbe6ff';
      c.fillRect(x0, y - TRAIN.demi, 680, TRAIN.demi * 2);
      c.globalAlpha = 0.55 + 0.4 * f;
      c.strokeStyle = '#f2f6ff';
      c.lineWidth = 2.4;
      c.setLineDash([16, 9]);
      c.lineDashOffset = -t * 60 * r.voie.sens;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(x0, y + s * TRAIN.demi);
        c.lineTo(x0 + 680, y + s * TRAIN.demi);
        c.stroke();
      }
      c.setLineDash([]);
      c.lineWidth = 4;
      c.beginPath();
      const defile = ((t * 190 * r.voie.sens) % 74 + 74) % 74;
      for (let x = Math.floor(x0 / 74) * 74 + defile; x < x0 + 680; x += 74) {
        c.moveTo(x - 6 * r.voie.sens, y - 11);
        c.lineTo(x + 6 * r.voie.sens, y);
        c.lineTo(x - 6 * r.voie.sens, y + 11);
      }
      c.stroke();
      c.globalAlpha = 1;
    }
  }

  /** Où commence le train (bord gauche), et vers où il va. */
  private place(p: Regard['p'], r: NonNullable<Regard['p']['train']>['rames'][number]): number {
    return r.voie.sens > 0 ? r.tete! - LONG : p.quartier.largeur - r.tete!;
  }

  debout(R: Regard, ajouter: (y: number, f: (c: Pinceau) => void) => void): void {
    const { p, visible } = R;
    for (const s of this.signaux) {
      const y = s.voie.c + (s.voie.sens > 0 ? -1 : 1) * (BALLAST + 7);
      if (visible(s.x, y - 40, 50)) ajouter(y, (c) => c.drawImage(this.signal, s.x - 17, y - 86, 34, 92));
    }
    for (const r of p.train?.rames ?? []) {
      if (r.tete === null) continue;
      const x = this.place(p, r);
      const y = r.voie.c;
      if (!visible(x + LONG / 2, y, LONG / 2 + 60)) continue;
      ajouter(y + TRAIN.demi, (c) => {
        const secousse = Math.sin(R.t * 40) * 0.8;
        c.fillStyle = 'rgba(4,5,12,0.6)';
        c.fillRect(x + 6, y - 6, LONG - 26, TRAIN.demi + 12);
        c.save();
        c.translate(x + (r.voie.sens > 0 ? 0 : LONG), y + TRAIN.demi - HAUT + 4 + secousse);
        c.scale(r.voie.sens, 1);
        c.drawImage(this.train.corps, 0, 0, LONG, HAUT);
        c.restore();
      });
    }
  }

  /** Où est la cheminée d'une rame qui passe, si l'on doit y souffler de la fumée. */
  fumer(p: Regard['p'], dt: number): { x: number; y: number }[] {
    this.bouffee -= dt;
    if (this.bouffee > 0) return [];
    this.bouffee = 0.035;
    return (p.train?.rames ?? []).filter((r) => r.tete !== null).map((r) => ({ x: r.voie.sens > 0 ? r.tete! - 54 : p.quartier.largeur - r.tete! + 54, y: r.voie.c - 88 }));
  }

  lueurs({ c, p, t, visible }: Regard): void {
    for (const s of this.signaux) {
      const y = s.voie.c + (s.voie.sens > 0 ? -1 : 1) * (BALLAST + 7) - 68;
      if (!visible(s.x, y, 40)) continue;
      const r = p.train?.rames.find((q) => q.voie === s.voie);
      const f = r ? p.train!.alerte(r) : 0;
      if (f <= 0) continue;
      c.globalAlpha = Math.sin(t * 9) > -0.2 ? 0.95 : 0.25;
      c.drawImage(GLOIRE_FROIDE, s.x - 26, y - 26, 52, 52);
    }
    for (const r of p.train?.rames ?? []) {
      if (r.tete === null) continue;
      const x = this.place(p, r);
      const y = r.voie.c + TRAIN.demi - HAUT + 4;
      if (!visible(x + LONG / 2, y + 40, LONG / 2 + 260)) continue;
      const enX = (u: number, l = 0): number => (r.voie.sens > 0 ? x + u : x + LONG - u - l);
      c.fillStyle = '#7ea6ff';
      for (const f of this.train.vitres) {
        c.globalAlpha = 0.26;
        c.fillRect(enX(f.x, f.l), y + f.y, f.l, f.h);
      }
      // le fanal, et son faisceau
      const fx = enX(798);
      const fy = y + HAUT - 60;
      c.globalAlpha = 0.9;
      c.drawImage(GLOIRE_FROIDE, fx - 46, fy - 46, 92, 92);
      c.globalAlpha = 0.16;
      c.fillStyle = '#cfe0ff';
      c.beginPath();
      c.moveTo(fx, fy - 6);
      c.lineTo(fx + r.voie.sens * 330, fy - 34);
      c.lineTo(fx + r.voie.sens * 330, fy + 76);
      c.lineTo(fx, fy + 8);
      c.fill();
    }
    c.globalAlpha = 1;
  }
}
