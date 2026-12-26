import type { IdHabitant, IdMonument } from '../donnees/cite';
import type { IdPerso } from '../donnees/personnages';
import { CONSTELLATIONS } from '../donnees/etoiles';
import { Alea } from '../moteur/alea';
import { borner, melanger } from '../moteur/geometrie';
import type { Panorama } from './gl/moteur';
import { PinceauGL } from './gl/pinceau';
import { dessinerLampiste, flammesDe, lanterne, type Pose } from './lampiste';
import { calque, ENCRE, lueur, type Calque, type Pinceau } from './outils';

const T = Math.PI * 2;

/** Ce que la vue montre : les lampes rallumées, qui est revenu, ce qui s'est rallumé. */
export interface EtatCite {
  lampes: number;
  habitants: readonly IdHabitant[];
  monuments: readonly IdMonument[];
  aubes: number;
  /** Étoiles remises dans le ciel. */
  etoiles: readonly number[];
  /** Clarté du ciel, de 0 à 1 : la nuit, puis le jour de la fin. */
  jour?: number;
  /** Il a posé sa lampe. */
  libre?: boolean;
  /** Qui attend sur l'autre rive. */
  qui?: IdPerso;
}

/* La ville est dessinée dans son propre repère : 440 unités de large, l'eau à y = 0, le ciel vers le haut. */
const LARGE = 440;
const HAUT = 560;
const BAS = 260;
/** Hauteur de la plus haute flèche. */
const FLECHES = 428;
/** On dessine plus large que l'écran d'un téléphone, pour les fenêtres larges. */
const MARGE = 420;

interface Fenetre { x: number; y: number; l: number; h: number; ordre: number; phase: number; arc: boolean }

const HALO = lueur(64, [[0, 'rgba(255,214,140,0.9)'], [0.2, 'rgba(255,168,70,0.42)'], [0.55, 'rgba(230,110,30,0.1)'], [1, 'rgba(210,90,20,0)']]);

/** Ton d'une rangée, de la plus lointaine (0) à la plus proche (1). */
const ton = (k: number): { mur: string; toit: string; trait: string } => {
  const m = (a: number, b: number): number => Math.round(melanger(a, b, k));
  return {
    mur: `rgb(${m(74, 30)},${m(94, 40)},${m(156, 82)})`,
    toit: `rgb(${m(54, 17)},${m(71, 24)},${m(126, 54)})`,
    trait: `rgb(${m(30, 5)},${m(41, 8)},${m(84, 20)})`,
  };
};

export class VueCite {
  private fond: Calque | null = null;
  private resolution = 0;
  private fenetres: Fenetre[] = [];
  private cheminees: { x: number; y: number; ordre: number }[] = [];
  /** Les fenêtres allumées et leurs halos, recuits seulement quand leur nombre change. */
  private vitres: Calque | null = null;
  private halos: Calque | null = null;
  /** La ville sous le soleil : une teinte chaude à sa forme, cuite le jour où il se lève. */
  private dore: Calque | null = null;
  private cuites = -1;
  private horloge = 0;
  /** Part de la ville éclairée, qui rejoint doucement sa vraie valeur : on voit les fenêtres s'allumer. */
  private montre = -1;
  private cadre = { x: 0.5, y: 0.7, s: 1, pret: false };
  private fumees: { x: number; y: number; t: number; d: number }[] = [];
  private cendres = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), v: 0.4 + Math.random(), p: Math.random() * T }));
  private pas = 0;
  mouvementReduit = false;
  /** Prévenu à chaque fenêtre qui s'allume pendant qu'on regarde. */
  surFenetre: (() => void) | null = null;

  /** Fenêtres allumées pour un nombre de lampes : vite au début, puis de plus en plus lentement, jamais toutes. */
  private nombre(lampes: number): number {
    return Math.min(this.fenetres.length, Math.round(this.fenetres.length * (1 - Math.exp(-lampes / 46)) + Math.min(lampes, 6)));
  }

  /** Repart de cette ville-là, sans animation. */
  poser(lampes: number): void {
    this.montre = lampes;
  }

  /**
   * `eau` : hauteur de l'eau à l'écran (0 = haut, 1 = bas) ; `haut` : pixels à laisser au-dessus des flèches.
   * `refleter` : la carte graphique peint le ciel et l'eau elle-même. `serre` : de combien, au plus, on peut s'approcher.
   * `milieu` : où se tient la ville en largeur (0 = gauche, 1 = droite), quand un panneau couvre un côté.
   */
  dessiner(c: Pinceau, l: number, h: number, dpr: number, dt: number, e: EtatCite, eau: number, haut: number, refleter?: (v: Panorama) => Pinceau, serre = 1, milieu = 0.5): void {
    this.horloge += dt;
    this.pas = dt;
    const s0 = Math.min(l / LARGE, h / 640);
    const zoom = Math.max(0.25, Math.min(serre, (h * eau - haut) / FLECHES / s0));
    this.preparer(Math.min(3, s0 * dpr));
    if (this.montre < 0) this.montre = e.lampes;
    const avant = this.nombre(Math.floor(this.montre));
    const vise = e.lampes - this.montre;
    if (vise > 0) this.montre = Math.min(e.lampes, this.montre + dt * Math.max(1.1, vise * 0.5));
    else this.montre = e.lampes;
    if (this.nombre(Math.floor(this.montre)) > avant) this.surFenetre?.();

    const q = this.cadre;
    const k = q.pret && !this.mouvementReduit ? Math.min(1, dt * 5) : 1;
    q.x += (milieu - q.x) * k;
    q.y += (eau - q.y) * k;
    q.s += (zoom - q.s) * k;
    q.pret = true;
    const s = s0 * q.s;
    const ox = l * q.x;
    const oy = h * q.y;
    /** De quoi couvrir l'écran des deux côtés de la ville. */
    const demi = Math.max(ox, l - ox) / s;

    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.peindreCiel(c, l, h, ox, oy, s, e, !!refleter);
    c.setTransform(dpr * s, 0, 0, dpr * s, ox * dpr, oy * dpr);
    const f = this.fond!;
    c.drawImage(f.toile, -f.l / 2, -HAUT, f.l, f.h);
    this.prolonger(c, demi);
    if (e.jour) this.dorer(c, e.jour, demi);
    this.eclairer(c, e);
    if (refleter) {
      c = refleter({
        eau: (oy + 4 * s) * dpr, unite: s * dpr, soleil: [(ox + 34 * s) * dpr, (oy - 372 * s) * dpr, 78 * s * dpr],
        chaud: Math.max(borner(e.aubes / 6, 0, 1), e.jour ?? 0), jour: e.jour ?? 0, eclat: this.cuites / Math.max(1, this.fenetres.length),
      });
      c.setTransform(dpr * s, 0, 0, dpr * s, ox * dpr, oy * dpr);
    } else this.peindreEau(c, demi * 2, (h - oy) / s, e);
    this.peindreQuai(c, demi * 2, (h - oy) / s, e.jour ?? 0, e.libre ?? false, e.qui);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.peindreCendres(c, l, h);
  }

  /** Le soleil passe sur les toits. */
  private dorer(c: Pinceau, jour: number, demi: number): void {
    const f = this.fond!;
    if (!this.dore) {
      const d = (this.dore = calque(f.l, f.h, 1));
      d.c.drawImage(f.toile, 0, 0, f.l, f.h);
      d.c.globalCompositeOperation = 'source-in';
      const g = d.c.createLinearGradient(0, HAUT - FLECHES, 0, HAUT);
      g.addColorStop(0, '#ffc98a');
      g.addColorStop(0.7, '#e08f7c');
      g.addColorStop(1, '#a1688c');
      d.c.fillStyle = g;
      d.c.fillRect(0, 0, f.l, f.h);
    }
    c.globalAlpha = 0.34 * jour;
    c.drawImage(this.dore.toile, -f.l / 2, -HAUT, f.l, f.h);
    this.prolonger(c, demi, this.dore);
    c.globalAlpha = 1;
  }

  /** Écran large : les faubourgs du bord se répètent, en miroir, jusqu'au bout de la rive. */
  private prolonger(c: Pinceau, demi: number, f = this.fond!): void {
    const pas = MARGE - 40;
    const r = f.toile.width / f.l;
    const B = f.l / 2;
    for (let i = 0; B + i * pas < demi; i++) {
      const miroir = i % 2 === 0;
      for (const cote of [-1, 1]) {
        c.save();
        if (cote > 0) c.translate(B + i * pas, 0);
        else c.translate(-B - (miroir ? i : i + 1) * pas, 0);
        if (miroir) c.scale(-1, 1);
        c.drawImage(f.toile, cote > 0 ? (f.l - pas) * r : 0, 0, pas * r, f.toile.height, miroir && cote > 0 ? -pas : 0, -HAUT, pas, f.h);
        c.restore();
      }
    }
  }

  // ───────────────────────── gravure, une fois pour toutes ─────────────────────────

  private preparer(resolution: number): void {
    if (this.fond && Math.abs(resolution - this.resolution) < 0.02) return;
    this.resolution = resolution;
    this.fenetres = [];
    this.cheminees = [];
    this.cuites = -1;
    this.dore = null;
    this.vitres = calque(LARGE + 40, HAUT, resolution);
    this.halos = calque(LARGE + 40, HAUT, resolution / 2);
    const f = (this.fond = calque(LARGE + MARGE * 2, HAUT + 6, resolution));
    const c = f.c;
    c.translate(f.l / 2, HAUT);
    const a = new Alea(1742);
    this.graverLointain(c, a);
    this.graverColline(c);
    // cinq rangées de maisons, de la crête vers le quai
    const RANGS = [
      { y: -258, demi: 74, k: 0.12, l: [17, 25], h: [20, 30] },
      { y: -205, demi: 124, k: 0.32, l: [20, 29], h: [24, 36] },
      { y: -150, demi: 170, k: 0.52, l: [22, 33], h: [28, 42] },
      { y: -92, demi: 212, k: 0.74, l: [25, 37], h: [32, 48] },
      { y: -30, demi: 640, k: 1, l: [28, 43], h: [36, 58] },
    ] as const;
    this.graverEglise(c, 0, -282, 0.05);
    this.graverObservatoire(c, 96, -238, 0.25);
    this.graverMoulin(c, 158, -178, 0.45);
    this.graverPhare(c, -196, -96, 0.6);
    RANGS.forEach((r, i) => {
      if (i === 2) this.graverHorloge(c, 52, -152, 0.5);
      let x = -r.demi;
      while (x < r.demi) {
        const l = a.entre(r.l[0], r.l[1]);
        // plus basses devant le théâtre, pour qu'on le voie
        const h = a.entre(r.h[0], r.h[1]) * (Math.abs(x) > 230 ? 0.8 : i === 4 && x + l > -112 && x < -34 ? 0.42 : 1);
        const reserve = (i === 3 && x + l > -112 && x < -34) || (i === 4 && RESERVES.some(([p, q]) => x + l > p && x < q));
        // la pente : la colline monte vers le milieu
        const y = r.y + (i < 4 ? Math.abs(x + l / 2) ** 1.6 * 0.0062 * (1.25 - r.k * 0.5) : 0) + a.entre(-3, 3);
        if (!reserve) this.graverMaison(c, a, x, y, l, h, r.k, i);
        x += l - 1.5;
      }
      if (i === 3) this.graverTheatre(c, -73, -84, 0.72);
    });
    this.graverLogis(c);
    this.graverQuai(c);
    // la lumière gagne depuis le quai, avec un peu de hasard
    this.fenetres.sort((p, q) => p.ordre - q.ordre);
  }

  private graverLointain(c: Pinceau, a: Alea): void {
    for (const [y, h, coul] of [[-150, 60, '#2c3b70'], [-96, 44, '#26345f']] as const) {
      c.fillStyle = coul;
      c.beginPath();
      c.moveTo(-LARGE / 2 - MARGE, 0);
      let x = -LARGE / 2 - MARGE;
      let v = y;
      while (x < LARGE / 2 + MARGE) {
        c.lineTo(x, v);
        x += a.entre(26, 60);
        v = y + a.entre(-h / 2, h / 2);
      }
      c.lineTo(x, v); // au-delà du bord : la crête continue quand les faubourgs se répètent
      c.lineTo(x, 0);
      c.fill();
    }
  }

  private graverColline(c: Pinceau): void {
    const g = c.createLinearGradient(0, -300, 0, 0);
    g.addColorStop(0, '#3a4b86');
    g.addColorStop(1, '#141c3a');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-330, 0);
    c.bezierCurveTo(-230, -30, -190, -170, -86, -262);
    c.bezierCurveTo(-40, -296, 50, -296, 92, -258);
    c.bezierCurveTo(190, -180, 240, -40, 340, 0);
    c.fill();
    // hachures de pente
    c.strokeStyle = 'rgba(9,13,30,0.32)';
    c.lineWidth = 0.7;
    c.beginPath();
    for (let i = 0; i < 120; i++) {
      const x = -260 + i * 4.4;
      const y = -278 + Math.abs(x) ** 1.6 * 0.034;
      c.moveTo(x, y + 8);
      c.lineTo(x + 7, y + 46);
    }
    c.stroke();
  }

  /** Une maison de profil ou de pignon, avec ses fenêtres. */
  private graverMaison(c: Pinceau, a: Alea, x: number, y: number, l: number, h: number, k: number, rang: number): void {
    const t = ton(k);
    const pignon = a.suivant() < 0.45;
    const toit = h * a.entre(0.42, 0.68);
    c.lineWidth = 0.5 + 0.5 * k;
    c.strokeStyle = t.trait;
    // cheminée
    const cx = x + l * a.entre(0.2, 0.75);
    if (a.suivant() < 0.6) {
      c.fillStyle = t.toit;
      const ch = toit * a.entre(0.75, 1.1);
      c.fillRect(cx, y - h - ch, 3.4 + k, ch);
      c.strokeRect(cx, y - h - ch, 3.4 + k, ch);
      if (a.suivant() < 0.5) this.cheminees.push({ x: cx + 2, y: y - h - ch, ordre: (4 - rang) * 0.18 + a.suivant() * 0.5 });
    }
    c.fillStyle = t.mur;
    c.fillRect(x, y - h, l, h + 40);
    c.strokeRect(x, y - h, l, h + 40);
    // ombre du mur, en hachures
    c.save();
    c.beginPath();
    c.rect(x, y - h, l, h + 30);
    c.clip();
    c.globalAlpha = 0.42;
    c.lineWidth = 0.55;
    c.beginPath();
    for (let i = 0; i < h + l; i += 3.1) {
      c.moveTo(x + l, y - h + i);
      c.lineTo(x + l - l * 0.34, y - h + i + l * 0.34);
    }
    c.stroke();
    c.restore();
    // toit
    c.fillStyle = t.toit;
    c.strokeStyle = t.trait;
    c.lineWidth = 0.6 + 0.5 * k;
    c.beginPath();
    if (pignon) {
      c.moveTo(x - 1.5, y - h + 1);
      c.lineTo(x + l / 2, y - h - toit * 1.15);
      c.lineTo(x + l + 1.5, y - h + 1);
    } else {
      const b = l * a.entre(0.1, 0.22);
      c.moveTo(x - 1.6, y - h + 1);
      c.lineTo(x + b, y - h - toit * 0.85);
      c.lineTo(x + l - b, y - h - toit * 0.85);
      c.lineTo(x + l + 1.6, y - h + 1);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.save();
    c.clip();
    c.globalAlpha = 0.55;
    c.lineWidth = 0.5;
    c.beginPath();
    for (let i = 3; i < toit * 1.2; i += 3) {
      c.moveTo(x - 2, y - h - i);
      c.lineTo(x + l + 2, y - h - i);
    }
    c.stroke();
    // l'arête prend un peu de ciel
    c.restore();
    c.strokeStyle = `rgba(176,198,255,${0.5 - 0.22 * k})`;
    c.lineWidth = 0.6;
    c.beginPath();
    if (pignon) {
      c.moveTo(x - 1, y - h);
      c.lineTo(x + l / 2, y - h - toit * 1.15);
    } else {
      c.moveTo(x + l * 0.2, y - h - toit * 0.85);
      c.lineTo(x + l * 0.8, y - h - toit * 0.85);
    }
    c.stroke();
    // fenêtres
    const fl = 2.5 + 1.7 * k;
    const fh = fl * 1.55;
    const n = Math.max(1, Math.floor((l - 4) / (fl * 2.5)));
    for (let et = 0; et < Math.floor((h - 3) / (fh * 1.9)); et++) {
      for (let i = 0; i < n; i++) {
        if (a.suivant() < 0.24) continue;
        this.percer(c, a, x + ((i + 0.5) * l) / n - fl / 2, y - h + 4 + et * fh * 1.9, fl, fh, rang, a.suivant() < 0.3);
      }
    }
    if (pignon && l > 20) this.percer(c, a, x + l / 2 - fl / 2, y - h - toit * 0.42, fl, fh, rang, true);
  }

  private percer(c: Pinceau, a: Alea, x: number, y: number, l: number, h: number, rang: number, arc: boolean, ordre?: number): void {
    c.fillStyle = 'rgba(7,10,24,0.82)';
    this.baie(c, x, y, l, h, arc);
    c.fill();
    if (Math.abs(x) > 225) return; // les maisons hors du téléphone restent dans la nuit
    this.fenetres.push({ x, y, l, h, arc, ordre: ordre ?? (4 - rang) * 0.17 + a.suivant() * 0.72 + Math.abs(x) * 0.0006, phase: a.suivant() * T });
  }

  private baie(c: Pinceau, x: number, y: number, l: number, h: number, arc: boolean): void {
    c.beginPath();
    if (!arc) c.rect(x, y, l, h);
    else {
      c.moveTo(x, y + h);
      c.lineTo(x, y + l * 0.45);
      c.quadraticCurveTo(x + l * 0.06, y, x + l / 2, y - l * 0.24);
      c.quadraticCurveTo(x + l * 0.94, y, x + l, y + l * 0.45);
      c.lineTo(x + l, y + h);
      c.closePath();
    }
  }

  private silhouette(c: Pinceau, k: number, trace: () => void): void {
    const t = ton(k);
    c.fillStyle = t.mur;
    c.strokeStyle = t.trait;
    c.lineWidth = 0.7 + 0.4 * k;
    c.beginPath();
    trace();
    c.closePath();
    c.fill();
    c.stroke();
    c.save();
    c.clip();
    c.globalAlpha = 0.4;
    c.lineWidth = 0.55;
    c.beginPath();
    for (let i = -300; i < 300; i += 3.2) {
      c.moveTo(i, 0);
      c.lineTo(i + 180, -HAUT);
    }
    c.stroke();
    c.restore();
  }

  /** Sainte-Veille : deux flèches, une rosace. */
  private graverEglise(c: Pinceau, x: number, y: number, k: number): void {
    const t = ton(k);
    this.silhouette(c, k, () => {
      c.moveTo(x - 34, y + 30);
      c.lineTo(x - 34, y - 62);
      c.lineTo(x - 25, y - 134);
      c.lineTo(x - 16, y - 62);
      c.lineTo(x - 13, y - 50);
      c.lineTo(x, y - 70);
      c.lineTo(x + 13, y - 50);
      c.lineTo(x + 16, y - 62);
      c.lineTo(x + 25, y - 118);
      c.lineTo(x + 34, y - 62);
      c.lineTo(x + 34, y + 30);
    });
    c.strokeStyle = t.trait;
    c.lineWidth = 0.8;
    c.beginPath();
    for (const q of [-25, 25]) {
      const haut = q < 0 ? -134 : -118;
      c.moveTo(x + q, y + haut);
      c.lineTo(x + q, y + haut - 9);
      c.moveTo(x + q - 3, y + haut - 6);
      c.lineTo(x + q + 3, y + haut - 6);
      c.moveTo(x + q - 9, y - 62);
      c.lineTo(x + q + 9, y - 62);
      c.moveTo(x + q - 9, y - 30);
      c.lineTo(x + q + 9, y - 30);
    }
    c.stroke();
    c.fillStyle = 'rgba(7,10,24,0.8)';
    c.beginPath();
    c.arc(x, y - 36, 8.5, 0, T);
    c.fill();
    for (const q of [-27.5, 22.5]) for (const v of [-55, -24]) {
      this.baie(c, x + q, y + v, 5, 15, true);
      c.fill();
    }
    this.baie(c, x - 5, y - 18, 10, 24, true);
    c.fill();
    c.stroke();
  }

  private graverObservatoire(c: Pinceau, x: number, y: number, k: number): void {
    this.silhouette(c, k, () => {
      c.rect(x - 15, y - 24, 30, 54);
    });
    this.silhouette(c, k + 0.1, () => {
      c.moveTo(x - 17, y - 24);
      c.arc(x, y - 24, 17, Math.PI, 0);
    });
    c.fillStyle = 'rgba(7,10,24,0.85)';
    c.beginPath();
    c.moveTo(x + 1, y - 24);
    c.lineTo(x + 6, y - 39.5);
    c.lineTo(x + 11, y - 36.5);
    c.lineTo(x + 7, y - 24);
    c.fill();
  }

  private graverMoulin(c: Pinceau, x: number, y: number, k: number): void {
    this.silhouette(c, k, () => {
      c.moveTo(x - 12, y + 30);
      c.lineTo(x - 8, y - 32);
      c.quadraticCurveTo(x, y - 46, x + 8, y - 32);
      c.lineTo(x + 12, y + 30);
    });
    c.fillStyle = 'rgba(7,10,24,0.85)';
    this.baie(c, x - 2.5, y - 12, 5, 8, true);
    c.fill();
  }

  private graverPhare(c: Pinceau, x: number, y: number, k: number): void {
    c.fillStyle = ton(k + 0.1).toit;
    c.beginPath();
    c.moveTo(x - 60, y + 96);
    c.quadraticCurveTo(x - 24, y - 6, x, y - 8);
    c.quadraticCurveTo(x + 24, y - 6, x + 50, y + 96);
    c.fill();
    this.silhouette(c, k - 0.1, () => {
      c.moveTo(x - 9, y);
      c.lineTo(x - 6, y - 78);
      c.lineTo(x + 6, y - 78);
      c.lineTo(x + 9, y);
    });
    this.silhouette(c, k + 0.2, () => {
      c.moveTo(x - 9, y - 78);
      c.lineTo(x + 9, y - 78);
      c.lineTo(x + 7, y - 82);
      c.lineTo(x + 5, y - 82);
      c.lineTo(x + 5, y - 93);
      c.lineTo(x + 7, y - 93);
      c.lineTo(x, y - 102);
      c.lineTo(x - 7, y - 93);
      c.lineTo(x - 5, y - 93);
      c.lineTo(x - 5, y - 82);
      c.lineTo(x - 7, y - 82);
    });
    c.fillStyle = 'rgba(7,10,24,0.85)';
    c.fillRect(x - 4, y - 92, 8, 9);
    c.fillRect(x - 1.5, y - 60, 3, 6);
    c.fillRect(x - 1.5, y - 34, 3, 6);
  }

  private graverHorloge(c: Pinceau, x: number, y: number, k: number): void {
    this.silhouette(c, k, () => {
      c.moveTo(x - 12, y + 20);
      c.lineTo(x - 12, y - 86);
      c.lineTo(x - 15, y - 88);
      c.lineTo(x - 9, y - 98);
      c.lineTo(x, y - 124);
      c.lineTo(x + 9, y - 98);
      c.lineTo(x + 15, y - 88);
      c.lineTo(x + 12, y - 86);
      c.lineTo(x + 12, y + 20);
    });
    c.fillStyle = 'rgba(7,10,24,0.8)';
    c.beginPath();
    c.arc(x, y - 72, 8.4, 0, T);
    c.fill();
    c.stroke();
  }

  private graverTheatre(c: Pinceau, x: number, y: number, k: number): void {
    this.silhouette(c, k, () => {
      c.moveTo(x - 38, y + 34);
      c.lineTo(x - 38, y - 30);
      c.lineTo(x - 42, y - 34);
      c.lineTo(x, y - 56);
      c.lineTo(x + 42, y - 34);
      c.lineTo(x + 38, y - 30);
      c.lineTo(x + 38, y + 34);
    });
    const t = ton(k);
    c.strokeStyle = t.trait;
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(x - 40, y - 30);
    c.lineTo(x + 40, y - 30);
    c.stroke();
    c.fillStyle = 'rgba(7,10,24,0.8)';
    for (let i = 0; i < 5; i++) {
      this.baie(c, x - 32 + i * 13.4, y - 18, 9, 24, true);
      c.fill();
    }
    c.beginPath();
    c.arc(x, y - 40, 4.4, 0, T);
    c.fill();
  }

  /** Les trois logis du quai : la cirerie, la fonderie, la maison du guet. */
  private graverLogis(c: Pinceau): void {
    for (const [id, x, l, h, toit] of LOGIS) {
      this.silhouette(c, 0.94, () => c.rect(x, -h - 26, l, h));
      c.fillStyle = ton(1).toit;
      c.beginPath();
      if (id === 'veuve') {
        c.moveTo(x - 5, -h - 26);
        c.lineTo(x + l / 2, -h - 26 - toit);
        c.lineTo(x + l + 5, -h - 26);
      } else {
        c.moveTo(x - 4, -h - 25);
        c.lineTo(x + 7, -h - 26 - toit);
        c.lineTo(x + l - 7, -h - 26 - toit);
        c.lineTo(x + l + 4, -h - 25);
      }
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(176,198,255,0.3)';
      c.lineWidth = 0.7;
      c.beginPath();
      for (let i = 4; i < toit; i += 4) {
        const f = id === 'veuve' ? (l / 2 + 4) * (1 - i / toit) : l / 2 - 1 - (6 * i) / toit;
        c.moveTo(x + l / 2 - f, -h - 26 - i);
        c.lineTo(x + l / 2 + f, -h - 26 - i);
      }
      c.stroke();
      c.strokeStyle = ton(1).trait;
      c.fillStyle = 'rgba(5,8,20,0.9)';
      for (const [bx, by, bl, bh] of baiesDe(id)) {
        this.baie(c, bx, by, bl, bh, true);
        c.fill();
        c.stroke();
      }
    }
    // la grande cheminée du fondeur
    this.silhouette(c, 1, () => c.rect(116, -118, 9, 42));
    // l'enseigne de la cirière : un cierge
    c.strokeStyle = ENCRE;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(4, -62);
    c.lineTo(13, -62);
    c.moveTo(11, -62);
    c.lineTo(11, -50);
    c.stroke();
  }

  private graverQuai(c: Pinceau): void {
    const g = c.createLinearGradient(0, -28, 0, 4);
    g.addColorStop(0, '#26315c');
    g.addColorStop(1, '#0d1328');
    c.fillStyle = g;
    c.fillRect(-LARGE / 2 - MARGE, -27, LARGE + MARGE * 2, 32);
    c.strokeStyle = 'rgba(5,8,20,0.7)';
    c.lineWidth = 0.8;
    c.beginPath();
    for (let r = 0; r < 4; r++) {
      const y = -27 + r * 7.6;
      c.moveTo(-LARGE / 2 - MARGE, y);
      c.lineTo(LARGE / 2 + MARGE, y);
      for (let x = -LARGE / 2 - MARGE + (r % 2) * 9; x < LARGE / 2 + MARGE; x += 18) {
        c.moveTo(x, y);
        c.lineTo(x, y + 7.6);
      }
    }
    c.stroke();
    c.strokeStyle = 'rgba(176,198,255,0.4)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-LARGE / 2 - MARGE, -27.4);
    c.lineTo(LARGE / 2 + MARGE, -27.4);
    c.stroke();
    // les becs de gaz du quai
    for (const x of BECS) {
      c.strokeStyle = ENCRE;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x, -27);
      c.lineTo(x, -47);
      c.stroke();
      c.fillStyle = ENCRE;
      c.beginPath();
      c.moveTo(x - 3.2, -47);
      c.lineTo(x - 4.2, -54);
      c.lineTo(x, -58);
      c.lineTo(x + 4.2, -54);
      c.lineTo(x + 3.2, -47);
      c.fill();
    }
    // le pont
    c.fillStyle = '#1a2347';
    c.strokeStyle = ENCRE;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-LARGE / 2 - MARGE, -20);
    c.lineTo(-222, -20);
    c.quadraticCurveTo(-150, -44, -78, -20);
    c.lineTo(-78, 5);
    for (const x of [-94, -142, -190]) {
      c.lineTo(x, 5);
      c.bezierCurveTo(x - 2, -20, x - 32, -20, x - 34, 5);
    }
    c.lineTo(-LARGE / 2 - MARGE, 5);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(176,198,255,0.36)';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-222, -21);
    c.quadraticCurveTo(-150, -45, -78, -21);
    c.stroke();
    for (const [x, y] of LANTERNES_PONT) {
      c.fillStyle = ENCRE;
      c.fillRect(x - 0.7, y - 12, 1.4, 12);
      c.fillRect(x - 2.4, y - 18, 4.8, 6.6);
    }
  }

  // ───────────────────────── lumières ─────────────────────────

  private feu(c: Pinceau, x: number, y: number, r: number, force: number): void {
    c.globalAlpha = borner(force, 0, 1);
    c.drawImage(HALO, x - r, y - r, r * 2, r * 2);
  }

  /** Ajoute aux deux couches les fenêtres qui viennent de s'allumer. */
  private cuireFenetres(n: number): void {
    const [v, g] = [this.vitres!, this.halos!];
    if (this.cuites < 0 || this.cuites > n) {
      for (const k of [v, g]) {
        k.c.globalCompositeOperation = 'source-over';
        k.c.clearRect(-k.l, -k.h * 2, k.l * 3, k.h * 3);
        k.c.setTransform(k.toile.width / k.l, 0, 0, k.toile.height / k.h, k.toile.width / 2, k.toile.height);
      }
      this.cuites = 0;
    }
    v.c.fillStyle = '#ffc56b';
    g.c.globalCompositeOperation = 'lighter';
    for (let i = this.cuites; i < n; i++) {
      const f = this.fenetres[i]!;
      this.baie(v.c, f.x, f.y, f.l, f.h, f.arc);
      v.c.fill();
      if (i % 2 === 0) this.feu(g.c, f.x + f.l / 2, f.y + f.h / 2, 9 + f.l * 2.4, 0.42);
    }
    this.cuites = n;
  }

  private eclairer(c: Pinceau, e: EtatCite): void {
    const t = this.horloge;
    const n = this.nombre(Math.floor(this.montre));
    const direct = c instanceof PinceauGL;
    if (direct) this.cuites = n;
    else if (n !== this.cuites) this.cuireFenetres(n);
    const poser = (k: Calque): void => c.drawImage(k.toile, -k.l / 2, -k.h, k.l, k.h);
    c.globalAlpha = 1;
    if (direct) {
      // la carte graphique peut les peindre une à une : chacune a sa bougie
      for (let i = 0; i < n; i++) {
        const f = this.fenetres[i]!;
        c.fillStyle = TEINTES_FENETRE[i % TEINTES_FENETRE.length]!;
        this.baie(c, f.x, f.y, f.l, f.h, f.arc);
        c.fill();
      }
    } else poser(this.vitres!);
    // une fenêtre sur neuf vacille : quelqu'un marche devant une bougie
    c.fillStyle = '#2a1c1c';
    for (let i = 0; i < n; i += 9) {
      const f = this.fenetres[i]!;
      c.globalAlpha = 0.3 * (0.5 + 0.5 * Math.sin(t * 2.1 + f.phase * 3));
      this.baie(c, f.x, f.y, f.l, f.h, f.arc);
      c.fill();
    }
    c.globalAlpha = 1;
    const M = new Set(e.monuments);
    c.fillStyle = '#ffd896';
    if (M.has('eglise')) {
      c.beginPath();
      c.arc(0, -318, 8, 0, T);
      c.fill();
      for (const q of [-27, 23]) for (const v of [-55, -24]) {
        this.baie(c, q, -282 + v, 4, 14, true);
        c.fill();
      }
      this.baie(c, -4, -299, 8, 22, true);
      c.fill();
      c.strokeStyle = '#5b3a1c';
      c.lineWidth = 0.8;
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        c.moveTo(0, -318);
        c.lineTo(Math.cos((i * T) / 6) * 8, -318 + Math.sin((i * T) / 6) * 8);
      }
      c.moveTo(4, -318);
      c.arc(0, -318, 4, 0, T);
      c.stroke();
    }
    if (M.has('horloge')) {
      c.fillStyle = '#ffe3b0';
      c.beginPath();
      c.arc(52, -224, 7.6, 0, T);
      c.fill();
      c.strokeStyle = '#2a1a10';
      c.lineWidth = 1.1;
      c.beginPath();
      // cinq heures dix, un mardi
      for (const [ang, r] of [[(5.17 / 12) * T, 4], [(10 / 60) * T, 6]] as const) {
        c.moveTo(52, -224);
        c.lineTo(52 + Math.sin(ang) * r, -224 - Math.cos(ang) * r);
      }
      c.stroke();
    }
    c.fillStyle = '#ffc872';
    if (M.has('theatre')) {
      for (let i = 0; i < 5; i++) {
        this.baie(c, -104.4 + i * 13.4, -101, 7.8, 22, true);
        c.fill();
      }
      c.beginPath();
      c.arc(-73, -124, 3.8, 0, T);
      c.fill();
    }
    if (M.has('moulin')) {
      this.baie(c, 156, -189.500, 4, 7, true);
      c.fill();
    }
    if (M.has('observatoire')) {
      c.beginPath();
      c.moveTo(97.500, -262.500);
      c.lineTo(102, -276.500);
      c.lineTo(106.200, -274);
      c.lineTo(102.500, -262.500);
      c.fill();
    }
    if (M.has('phare')) c.fillRect(-199.5, -187.5, 7, 8);
    for (const [id] of LOGIS) {
      if (!e.habitants.includes(id)) continue;
      c.fillStyle = id === 'fondeur' ? '#ff9a3c' : '#ffcf83';
      for (const [x, y, l, h] of baiesDe(id)) {
        this.baie(c, x + 0.8, y + 0.8, l - 1.6, h - 1.6, true);
        c.fill();
      }
    }
    this.tournerAiles(c, M.has('moulin'));

    c.globalCompositeOperation = 'lighter';
    // une lueur d'ensemble qui monte des rues, puis quelques halos
    const eclat = n / Math.max(1, this.fenetres.length);
    if (eclat > 0) {
      const g = c.createRadialGradient(0, -90, 10, 0, -90, 250);
      g.addColorStop(0, `rgba(255,150,60,${0.3 * eclat})`);
      g.addColorStop(1, 'rgba(255,120,40,0)');
      c.globalAlpha = 1;
      c.fillStyle = g;
      c.fillRect(-260, -340, 520, 340);
    }
    if (direct) for (let i = 0; i < n; i += 2) {
      const f = this.fenetres[i]!;
      this.feu(c, f.x + f.l / 2, f.y + f.h / 2, 9 + f.l * 2.4, 0.4 + 0.05 * Math.sin(t * 3 + f.phase * 7));
    } else poser(this.halos!);
    // les dernières allumées se remarquent
    if (e.lampes > this.montre) for (let i = Math.max(0, n - 4); i < n; i++) {
      const f = this.fenetres[i]!;
      this.feu(c, f.x + f.l / 2, f.y + f.h / 2, 34, 0.9);
    }
    BECS.forEach((x, i) => {
      if (e.lampes >= 1 + i * 2) this.feu(c, x, -52, 25, 0.95 + 0.05 * Math.sin(t * 7 + i));
    });
    if (M.has('pont')) for (const [x, y] of LANTERNES_PONT) this.feu(c, x, y - 15, 22, 0.95);
    if (M.has('eglise')) this.feu(c, 0, -312, 60, 0.6);
    if (M.has('horloge')) this.feu(c, 52, -224, 34, 0.7);
    if (M.has('theatre')) this.feu(c, -73, -92, 58, 0.55);
    if (M.has('moulin')) this.feu(c, 158, -186, 24, 0.7);
    if (M.has('observatoire')) {
      this.feu(c, 102, -270, 26, 0.8);
      this.rayon(c, 102, -270, -1.18, 260, 0.05, 0.2);
    }
    if (M.has('phare')) {
      this.feu(c, -196, -183, 40, 1);
      const a = this.mouvementReduit ? -0.5 : Math.sin(t * 0.32) * 1.5 - 0.5;
      this.rayon(c, -196, -183, a, 420, 0.07, 0.34);
      this.rayon(c, -196, -183, a + Math.PI, 200, 0.07, 0.2);
    }
    for (const [id, x, l, h] of LOGIS) {
      if (!e.habitants.includes(id)) continue;
      const v = id === 'fondeur' ? 0.75 + 0.2 * Math.sin(t * 5) * Math.sin(t * 2.3) : 0.8;
      this.feu(c, x + l / 2, -h * 0.55 - 20, 46, v);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    this.fumer(c, eclat, e.habitants.includes('fondeur'));
  }

  private rayon(c: Pinceau, x: number, y: number, a: number, portee: number, demi: number, force: number): void {
    const g = c.createRadialGradient(x, y, 4, x, y, portee);
    g.addColorStop(0, `rgba(255,226,170,${force})`);
    g.addColorStop(1, 'rgba(255,200,120,0)');
    c.globalAlpha = 1;
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, portee, a - demi, a + demi);
    c.fill();
  }

  private tournerAiles(c: Pinceau, tourne: boolean): void {
    c.save();
    c.translate(158, -212);
    c.rotate(tourne && !this.mouvementReduit ? this.horloge * 0.5 : 0.5);
    c.strokeStyle = ton(0.8).trait;
    c.fillStyle = tourne ? 'rgba(196,160,120,0.5)' : 'rgba(120,142,206,0.4)';
    c.lineWidth = 1.1;
    for (let i = 0; i < 4; i++) {
      c.rotate(T / 4);
      c.beginPath();
      c.rect(1, 4, 6, 25);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 30);
      c.stroke();
    }
    c.restore();
  }

  private fumer(c: Pinceau, eclat: number, forge: boolean): void {
    const dt = this.pas;
    if (this.fumees.length < 26 && Math.random() < dt * 5.5) {
      const vives = this.cheminees.filter((k) => Math.abs(k.x) < 220 && k.ordre < eclat * 1.2);
      const k = forge && Math.random() < 0.4 ? { x: 120.500, y: -118 } : vives[Math.floor(Math.random() * vives.length)];
      if (k) this.fumees.push({ x: k.x, y: k.y, t: 0, d: 0.6 + Math.random() });
    }
    c.fillStyle = '#a9bdf0';
    for (const f of this.fumees) {
      f.t += dt;
      c.globalAlpha = 0.16 * Math.sin(borner(f.t / 5, 0, 1) * Math.PI);
      c.beginPath();
      c.arc(f.x + f.t * 3.4 * f.d + Math.sin(f.t + f.d * 9) * 2, f.y - f.t * 8, 2 + f.t * 1.5, 0, T);
      c.fill();
    }
    this.fumees = this.fumees.filter((f) => f.t < 5);
    c.globalAlpha = 1;
  }

  // ───────────────────────── ciel, eau, quai ─────────────────────────

  /** Les étoiles regagnées, froides et fixes. Une constellation entière montre son dessin. */
  private peindreEtoiles(c: Pinceau, ox: number, oy: number, s: number, etoiles: readonly number[], force: number): void {
    if (!etoiles.length) return;
    c.globalAlpha = force;
    const E = 0.62;
    CONSTELLATIONS.forEach(({ places, traits }, k) => {
      const [x0, y0] = AU_CIEL[k]!;
      const en = (i: number): [number, number] => [ox + (x0 + places[i]![0] * E) * s, oy + (y0 + places[i]![1] * E) * s];
      const la = places.map((_, i) => etoiles.includes(k * 6 + i));
      if (la.every(Boolean)) {
        c.strokeStyle = 'rgba(200,216,255,0.42)';
        c.lineWidth = Math.max(0.8, 0.8 * s);
        c.beginPath();
        for (const [a, b] of traits) {
          c.moveTo(...en(a));
          c.lineTo(...en(b));
        }
        c.stroke();
      }
      la.forEach((oui, i) => {
        if (!oui) return;
        const [x, y] = en(i);
        const bat = this.mouvementReduit ? 1 : 0.82 + 0.18 * Math.sin(this.horloge * 1.7 + (k * 6 + i) * 2.4);
        const r = 5.4 * s * bat;
        c.globalAlpha = 0.22 * bat * force;
        c.fillStyle = '#b9ccff';
        c.beginPath();
        c.arc(x, y, r * 1.5, 0, T);
        c.fill();
        c.globalAlpha = force;
        c.fillStyle = '#eef3ff';
        c.beginPath();
        for (let q = 0; q < 8; q++) {
          const a = (q * Math.PI) / 4;
          const d = q % 2 ? r * 0.24 : r;
          c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
        }
        c.fill();
      });
    });
  }

  /** Il se rallume par le bord, comme une braise sur laquelle on souffle. */
  private leverSoleil(c: Pinceau, x: number, y: number, r: number, jour: number): void {
    const k = borner(jour * 1.15, 0, 1);
    const h = c.createRadialGradient(x, y, r * 0.8, x, y, r * 4.6);
    h.addColorStop(0, 'rgba(255,226,160,0.75)');
    h.addColorStop(0.3, 'rgba(255,190,116,0.26)');
    h.addColorStop(1, 'rgba(255,170,100,0)');
    c.globalAlpha = k * k;
    c.fillStyle = h;
    c.beginPath();
    c.arc(x, y, r * 4.6, 0, T);
    c.fill();
    c.globalAlpha = 1;
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, T);
    c.clip();
    const d = (1 - k) * r * 1.5;
    const g = c.createRadialGradient(x + d, y + d, 0, x + d, y + d, r * 1.12);
    g.addColorStop(0, '#fff3cf');
    g.addColorStop(0.72, '#ffd98f');
    g.addColorStop(0.93, '#ffb45f');
    g.addColorStop(1, k < 1 ? 'rgba(255,170,90,0)' : '#ffb45f');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }

  private peindreCiel(c: Pinceau, l: number, h: number, ox: number, oy: number, s: number, e: EtatCite, nu = false): void {
    const x = ox + 34 * s;
    const y = oy - 372 * s;
    const r = 78 * s;
    const jour = e.jour ?? 0;
    if (!nu) this.peindreFondDuCiel(c, l, h, ox, oy, s, e);
    if (jour > 0) this.leverSoleil(c, x, y, r, jour);
    c.globalAlpha = 1;
    if (jour < 1) this.peindreEtoiles(c, ox, oy, s, e.etoiles, 1 - jour);
    c.globalAlpha = 1;
  }

  private peindreFondDuCiel(c: Pinceau, l: number, h: number, ox: number, oy: number, s: number, e: EtatCite): void {
    const g = c.createLinearGradient(0, 0, 0, oy);
    g.addColorStop(0, '#080c1d');
    g.addColorStop(0.45, '#1b2750');
    g.addColorStop(1, '#5069b4');
    c.fillStyle = g;
    c.fillRect(0, 0, l, h);
    const jour = e.jour ?? 0;
    if (jour > 0) {
      const m = c.createLinearGradient(0, 0, 0, oy);
      m.addColorStop(0, '#34508f');
      m.addColorStop(0.42, '#8a7fae');
      m.addColorStop(0.78, '#f0a878');
      m.addColorStop(1, '#ffd59a');
      c.globalAlpha = jour;
      c.fillStyle = m;
      c.fillRect(0, 0, l, h);
      c.globalAlpha = 1;
    }
    // le soleil mort : un disque d'encre, et ce qui lui reste de couronne
    const x = ox + 34 * s;
    const y = oy - 372 * s;
    const r = 78 * s;
    const chaud = Math.max(borner(e.aubes / 6, 0, 1), jour);
    const cg = c.createRadialGradient(x, y, r * 0.96, x, y, r * 1.9);
    cg.addColorStop(0, `rgba(${Math.round(melanger(176, 255, chaud))},${Math.round(melanger(200, 206, chaud))},${Math.round(melanger(255, 150, chaud))},0.62)`);
    cg.addColorStop(0.1, `rgba(${Math.round(melanger(130, 255, chaud))},${Math.round(melanger(158, 160, chaud))},${Math.round(melanger(238, 80, chaud))},0.25)`);
    cg.addColorStop(1, 'rgba(90,120,220,0)');
    c.fillStyle = cg;
    c.beginPath();
    c.arc(x, y, r * 1.9, 0, T);
    c.fill();
    c.fillStyle = '#070a18';
    c.beginPath();
    c.arc(x, y, r, 0, T);
    c.fill();
    c.strokeStyle = 'rgba(120,146,220,0.16)';
    c.lineWidth = 1;
    c.beginPath();
    // hachuré en croissant : il garde un peu de volume
    for (let i = -r; i < r; i += 4.5 * s) {
      const w = Math.sqrt(r * r - i * i);
      c.moveTo(x - w * 0.97, y + i);
      c.lineTo(x - w * 0.97 + (w * w * 0.5) / r, y + i);
    }
    c.stroke();
    // nuages gravés
    c.strokeStyle = 'rgba(150,176,240,0.17)';
    c.lineWidth = 1.1 * s;
    c.beginPath();
    for (let i = 0; i < 26; i++) {
      const py = oy - (200 + ((i * 53) % 330)) * s;
      const d = ((i * 137 + this.horloge * (2 + (i % 3))) % 900) - 450;
      const w = 40 + ((i * 29) % 70);
      c.moveTo(ox + (d - w) * s, py);
      c.quadraticCurveTo(ox + d * s, py - 4 * s, ox + (d + w) * s, py);
    }
    c.stroke();
  }

  private peindreEau(c: Pinceau, l: number, h: number, e: EtatCite): void {
    const t = this.horloge;
    const g = c.createLinearGradient(0, 4, 0, h);
    g.addColorStop(0, '#2c3d77');
    g.addColorStop(0.35, '#172248');
    g.addColorStop(1, '#070b1a');
    c.fillStyle = g;
    c.fillRect(-l / 2, 4, l, h);
    const jour = e.jour ?? 0;
    if (jour > 0) {
      const m = c.createLinearGradient(0, 4, 0, h);
      m.addColorStop(0, '#f2b083');
      m.addColorStop(0.3, '#9a7ba6');
      m.addColorStop(1, '#2c3f78');
      c.globalAlpha = jour * 0.9;
      c.fillStyle = m;
      c.fillRect(-l / 2, 4, l, h);
      c.globalAlpha = 1;
    }
    // les reflets : la ville, à l'envers et brisée
    const n = this.nombre(Math.floor(this.montre));
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = '#ff9f46';
    const reflet = (x: number, larg: number, long: number, force: number): void => {
      for (let i = 0; i < long; i += 5) {
        const y = 8 + i;
        const w = larg * (0.7 + 0.5 * Math.sin(t * 1.7 + i * 0.9 + x));
        c.globalAlpha = force * (1 - i / long);
        c.fillRect(x - w / 2 + Math.sin(t * 1.3 + i * 0.6 + x) * 1.6, y, Math.max(0.6, w), 2);
      }
    };
    for (let i = 0; i < n; i += 5) reflet(this.fenetres[i]!.x, 5, 46 + (i % 4) * 12, 0.3);
    if (jour > 0) {
      c.fillStyle = '#ffdca0';
      reflet(34, 74, 128, 0.75 * jour);
      c.fillStyle = '#ff9f46';
    }
    BECS.forEach((x, i) => {
      if (e.lampes >= 1 + i * 2) reflet(x, 8, 80, 0.55);
    });
    if (e.monuments.includes('pont')) for (const [x] of LANTERNES_PONT) reflet(x, 7, 74, 0.5);
    for (const [id, x, w] of LOGIS) if (e.habitants.includes(id)) reflet(x + w / 2, 17, 92, 0.42);
    c.globalCompositeOperation = 'source-over';
    // rides
    c.strokeStyle = 'rgba(164,190,255,0.2)';
    c.lineWidth = 0.9;
    c.globalAlpha = 1;
    c.beginPath();
    for (let i = 0; i < 44; i++) {
      const y = 9 + (i / 44) ** 1.4 * BAS;
      const x = ((i * 97 + t * (3 + (i % 4))) % (l + 60)) - l / 2 - 30;
      const w = 7 + (i % 5) * 5 + y * 0.1;
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x, y - 1.6, x + w, y);
    }
    c.stroke();
  }

  /** Au premier plan, l'autre rive : le Lampiste regarde sa ville. */
  private peindreQuai(c: Pinceau, l: number, h: number, jour: number, libre: boolean, qui?: IdPerso): void {
    const y = 104;
    if (h < y - 60) return;
    c.fillStyle = `rgb(${Math.round(12 + 34 * jour)},${Math.round(18 + 24 * jour)},${Math.round(38 + 34 * jour)})`;
    c.beginPath();
    c.moveTo(-l / 2, y + 4);
    c.quadraticCurveTo(-60, y - 9, l / 2, y + 7);
    c.lineTo(l / 2, h + 4);
    c.lineTo(-l / 2, h + 4);
    c.fill();
    c.strokeStyle = 'rgba(150,176,240,0.45)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-l / 2, y + 4);
    c.quadraticCurveTo(-60, y - 9, l / 2, y + 7);
    c.stroke();
    const x = 118;
    const pose: Pose = { qui, sens: -1, marche: 0, allure: 0, concentration: 0, balancier: this.mouvementReduit ? 0 : Math.sin(this.horloge * 1.2) * 0.22, repit: 0, souffle: this.mouvementReduit ? undefined : this.horloge };
    const lp = lanterne(pose);
    c.save();
    c.translate(x, y + 2);
    c.scale(1.5, 1.5);
    dessinerLampiste(c, pose, libre);
    c.globalCompositeOperation = 'lighter';
    if (!libre) {
      this.feu(c, lp.x, lp.y, 34 + Math.sin(this.horloge * 9) * 1.2, 0.55);
      this.feu(c, lp.x - 10, 2, 52, 0.3);
      flammesDe(pose, (x, y) => this.feu(c, x, y, 11 + Math.sin(this.horloge * 9 + x) * 0.8, 0.5));
    }
    c.restore();
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  private peindreCendres(c: Pinceau, l: number, h: number): void {
    c.fillStyle = '#c5d4ff';
    for (const q of this.cendres) {
      const y = (q.y * h + this.horloge * 9 * q.v) % h;
      const x = (q.x * l + Math.sin(this.horloge * 0.5 * q.v + q.p) * 16 + l) % l;
      c.globalAlpha = 0.14 + 0.2 * q.v * (0.5 + 0.5 * Math.sin(this.horloge + q.p));
      c.fillRect(x, y, 1.6, 1.6);
    }
    c.globalAlpha = 1;
  }
}

/** Chaque bougie a sa couleur, à peine différente. */
const TEINTES_FENETRE = ['#ffb551', '#ffc370', '#ffa63e', '#ffbc60', '#ffae49'];

/** Becs de gaz du quai : un de plus toutes les deux lampes. */
const BECS = [-24, 60, 158, 206, -64];
const LANTERNES_PONT = [[-222, -20], [-186, -30.5], [-150, -32], [-114, -30.5], [-78, -20]] as const;
/** Où se lève chaque constellation, autour du soleil mort. */
const AU_CIEL: readonly [number, number][] = [[-208, -452], [-208, -384], [150, -456], [-126, -446], [146, -382], [66, -446], [-122, -380], [150, -314]];
/** Logis des habitants, sur le quai : place, largeur, hauteur du mur, hauteur du toit. */
const LOGIS: readonly [IdHabitant, number, number, number, number][] = [
  ['ciriere', -18, 50, 44, 24], ['fondeur', 72, 62, 38, 20], ['veuve', 172, 30, 74, 30],
];
/** Places laissées libres sur le quai pour ces logis et pour le pont. */
const RESERVES: readonly [number, number][] = [[-18, 32], [72, 134], [170, 204]];
function baiesDe(id: IdHabitant): [number, number, number, number][] {
  if (id === 'ciriere') return [[-10, -56, 12, 19], [13, -56, 12, 19]];
  if (id === 'fondeur') return [[80, -57, 24, 29], [111, -53, 12, 15]];
  return [[181, -88, 12, 18], [183, -54, 8, 13]];
}
