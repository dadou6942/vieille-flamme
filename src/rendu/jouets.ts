import { BOITE, CERCEAU, CERFVOLANT, NIVEAU_EVOLUE } from '../donnees/armes';
import { ENNEMIS } from '../donnees/ennemis';
import { MANIERES } from '../donnees/passifs';
import { borner, melanger } from '../moteur/geometrie';
import type { Partie } from '../moteur/partie';
import type { Boite, Cerceau, CerfVolant, Fusee, Marionnette, Projectile, Soldat } from '../moteur/types';
import type { Regard } from './effets';
import type { CarteLumiere } from './lumiere';
import { AMBRE, AMBRE_CLAIR, calque, GLOIRE, GLOIRE_FROIDE, type Pinceau } from './outils';
import { FEUILLE, poserMorceau, type Morceau } from './planche';

/*
  Les jouets, tels qu'on les voit dans la rue. Trois passages : debout avec le reste de la scène, puis ce qu'ils éclairent,
  puis ce qui brille. Rien ne se cuit ici en pleine nuit : tout vient de la planche, ou de la bande de flammes.
*/

const T = Math.PI * 2;
const CREME = '#f2e2bd';

// ───────────────────────── de quoi poser ─────────────────────────

/** Une langue de feu en six poses, sur une seule bande : tous les feux d'une image ne font alors qu'un dessin. */
const POSES = 6;
export function flammeches(): HTMLCanvasElement {
  const { toile, c } = calque(24 * POSES, 36, 3);
  for (let i = 0; i < POSES; i++) {
    const s = Math.sin((i / POSES) * T);
    const q = Math.cos((i / POSES) * T);
    c.save();
    c.translate(24 * i + 12, 33);
    for (const [k, couleur] of [[1, 'rgba(226,84,18,0.5)'], [0.76, 'rgba(255,150,50,0.75)'], [0.46, 'rgba(255,232,180,0.95)']] as const) {
      const l = 8.4 * k;
      const h = 29 * k * (1 + 0.07 * s);
      c.fillStyle = couleur;
      c.beginPath();
      c.moveTo(0, 1.5 * k);
      c.bezierCurveTo(-l, 1, -l * 1.3, -h * 0.36, -l * 0.62 + s, -h * 0.55);
      c.bezierCurveTo(-l * 0.3, -h * 0.7, s * 1.8 - 1, -h * 0.84, 1.2 + q * 2.8 * k, -h);
      c.bezierCurveTo(l * 0.5 + s, -h * 0.75, l * 1.25, -h * 0.52, l, -h * 0.28);
      c.bezierCurveTo(l * 0.86, -h * 0.08, l * 0.5, 1, 0, 1.5 * k);
      c.fill();
    }
    c.restore();
  }
  return toile;
}

/** Pose une flamme, en mélange additif : (x, y) est son pied, `h` sa hauteur, `t` sa place dans la danse. */
function flammeche(c: Pinceau, bande: HTMLCanvasElement, x: number, y: number, h: number, t: number): void {
  const i = Math.floor((((t % 1) + 1) % 1) * POSES);
  const l = bande.width / POSES;
  const k = h / 29;
  c.drawImage(bande, i * l, 0, l, bande.height, x - 12 * k, y - 33 * k, 24 * k, 36 * k);
}

/** Le givre qui prend une ombre : trois bouquets de cristaux. Pour chaque aiguille : son pied, sa hauteur, sa largeur, où elle penche. */
const BOUQUETS = [
  [[-9, 19, 7, -7], [8, 23, 7, 6], [-1, 32, 9, -1], [-14, 11, 6, -7], [13, 13, 6, 8], [4, 15, 7, 3], [-5, 12, 7, -3]],
  [[9, 20, 7, 8], [-7, 25, 8, -5], [2, 30, 9, 3], [14, 11, 6, 7], [-13, 14, 6, -8], [-3, 16, 7, -2], [7, 11, 6, 3]],
  [[-10, 21, 7, -8], [6, 30, 9, 3], [-3, 26, 8, -3], [13, 16, 7, 8], [-15, 10, 5, -6], [1, 14, 7, 0], [10, 10, 6, 5]],
] as const;
export function cristaux(): HTMLCanvasElement {
  const { toile, c } = calque(48 * BOUQUETS.length, 48, 3);
  c.lineJoin = 'round';
  for (const [i, bouquet] of BOUQUETS.entries()) for (const [x, h, l, q] of bouquet) {
    c.save();
    c.translate(48 * i + 24 + x, 42);
    // deux facettes, l'une dans la lumière, et l'arête entre elles
    for (const [bord, teinte] of [[-l / 2, 'rgba(116,182,246,0.5)'], [l / 2, 'rgba(48,96,190,0.5)']] as const) {
      c.fillStyle = teinte;
      c.beginPath();
      c.moveTo(0, 1);
      c.lineTo(bord * 0.8, 0);
      c.lineTo(bord + q * 0.72, -h * 0.72);
      c.lineTo(q, -h);
      c.lineTo(q * 0.66 + l * 0.08, -h * 0.66);
      c.fill();
    }
    c.strokeStyle = 'rgba(214,236,255,0.85)';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(-l * 0.4, 0);
    c.lineTo(q * 0.72 - l / 2, -h * 0.72);
    c.lineTo(q, -h);
    c.lineTo(q * 0.72 + l / 2, -h * 0.72);
    c.moveTo(q, -h);
    c.lineTo(q * 0.66 + l * 0.08, -h * 0.66);
    c.lineTo(0, 0);
    c.stroke();
    c.restore();
  }
  return toile;
}

/** Pose un morceau par le point (ax, ay) de sa feuille, `k` fois sa taille. */
const planter = (c: Pinceau, nom: Morceau, ax: number, ay: number, k: number): void => poserMorceau(c, nom, -ax * k, -ay * k, FEUILLE * k);

function ombreAuSol(c: Pinceau, x: number, y: number, r: number, force = 0.5): void {
  c.fillStyle = `rgba(8,6,20,${force})`;
  c.beginPath();
  c.ellipse(x, y, r, r * 0.36, 0, 0, T);
  c.fill();
}

const gloire = (c: Pinceau, x: number, y: number, r: number, froide = false): void => c.drawImage(froide ? GLOIRE_FROIDE : GLOIRE, x - r, y - r, r * 2, r * 2);

/** De rien à sa taille, en la dépassant un peu. */
const jaillir = (u: number): number => (u >= 1 ? 1 : 0.15 + 0.85 * (1 + 2.6 * (u - 1) ** 3 + 1.6 * (u - 1) ** 2));

const ou = (q: { x: number; y: number; ox: number; oy: number }, alpha: number): [number, number] => [melanger(q.ox, q.x, alpha), melanger(q.oy, q.y, alpha)];

/** Le rayon d'un cerceau ou d'un cerf-volant, comme le compte le moteur. */
const rayonDe = (table: readonly { taille: number }[], niveau: number, zone: number): number => (table[Math.max(1, niveau) - 1]!.taille) * (1 + (zone - 1) * 0.6);

// ───────────────────────── debout, avec le reste de la scène ─────────────────────────

/** Il roule debout : de face quand il file sur le côté, de tranche quand il vient vers nous. */
function dresserCerceau(c: Pinceau, k: Cerceau, x: number, y: number, r: number, feu: boolean): void {
  const cote = (r * 2 * FEUILLE) / 58;
  ombreAuSol(c, x, y, r * 0.6);
  c.save();
  c.translate(x, y - r * 0.94);
  c.scale(profil(k) * (k.vx < 0 ? -1 : 1), 1);
  c.rotate(k.roule);
  poserMorceau(c, feu ? 'cerceauFeu' : 'cerceau', -cote / 2, -cote / 2, cote);
  c.restore();
}
const profil = (k: Cerceau): number => 0.3 + 0.7 * (Math.abs(k.vx) / (Math.hypot(k.vx, k.vy) || 1));

/** À quelle hauteur volent un cerf-volant et sa ficelle. */
const VOL = 17;

function dresserCerfVolant(c: Pinceau, k: CerfVolant, x: number, y: number, taille: number, { jx, jy, t }: Regard): void {
  ombreAuSol(c, x, y, taille * 0.62, 0.34);
  const angle = Math.atan2(y - jy, x - jx);
  const d = Math.hypot(x - jx, y - jy);
  // sa queue prend du retard sur lui
  const retard = borner(k.w, -7, 7) * 0.05;
  const points = Array.from({ length: 7 }, (_, i) => {
    const a = angle - retard * i + Math.sin(t * 7 - i * 1.1) * 0.022 * i;
    const r = Math.max(6, d - taille * 0.9 - i * 6);
    return [jx + Math.cos(a) * r, jy - VOL + Math.sin(a) * r] as const;
  });
  c.strokeStyle = CREME;
  c.lineWidth = 1.7;
  c.beginPath();
  points.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
  c.stroke();
  c.fillStyle = '#e02a30';
  c.beginPath();
  for (const [px, py] of points.slice(2)) for (const s of [-1, 1]) {
    c.moveTo(px, py);
    c.lineTo(px + s * 5, py - 3.2);
    c.lineTo(px + s * 5, py + 3.2);
  }
  c.fill();
  c.save();
  c.translate(x, y - VOL);
  c.rotate(angle + T / 4 + borner(k.w, -5, 5) * 0.05);
  planter(c, 'cerfvolant', 32, 30, (taille * 2.35) / 52);
  c.restore();
}

/** Le Dragon : la tête d'abord vers le large, puis dans le sens où il file ; son corps ondule derrière. */
function dresserDragon(c: Pinceau, k: CerfVolant, alpha: number, x: number, y: number, taille: number, t: number): void {
  const n = k.corps.length;
  const tourner = (a: number): void => {
    c.rotate(a);
    if (Math.cos(a) < 0) c.scale(1, -1); // sa crête reste en haut
  };
  const lieux = [[x, y] as [number, number], ...k.corps.map((q) => ou(q, alpha))];
  for (const [i, [qx, qy]] of lieux.entries()) if (i % 2 === 0) ombreAuSol(c, qx, qy + 3, i ? 9 : 14, 0.3);
  for (let i = n; i >= 1; i--) {
    const [qx, qy] = lieux[i]!;
    const [ax, ay] = lieux[i - 1]!;
    const r = (taille / 27) * (1 - (0.5 * i) / n);
    c.save();
    c.translate(qx, qy - VOL + Math.sin(t * 7 - i * 0.85) * 2.6);
    tourner(Math.atan2(ay - qy, ax - qx));
    if (i === n) planter(c, 'dragonQueue', 44, 32, 0.6 * r);
    else planter(c, 'dragonAnneau', 32, 33, 0.6 * r);
    c.restore();
  }
  c.save();
  c.translate(x, y - VOL + Math.sin(t * 7) * 2.6);
  tourner(k.a + Math.atan(k.w * 0.7));
  planter(c, 'dragonTete', 27, 33, (0.72 * taille) / 27);
  c.restore();
}

/** Taille de la boîte dans la rue, et le haut de sa caisse au-dessus du sol. */
const COFFRE = 0.66;
const DESSUS = (33 - 59.5) * COFFRE;

function dresserBoite(c: Pinceau, b: Boite, t: number): void {
  const joue = b.t < b.duree;
  // son couvercle se lève, tremble, puis tombe
  const tremble = joue && b.duree - b.t < 0.4 ? Math.sin(t * 70) * 1.3 : 0;
  const ouvert = joue ? Math.min(1, b.t / 0.3) : Math.max(0.14, Math.sin(borner((b.t - b.duree) / BOITE.echo, 0, 1) * Math.PI) * 0.8);
  ombreAuSol(c, b.x, b.y, 21);
  c.save();
  c.translate(b.x + tremble, b.y);
  const k = jaillir(b.t / 0.22);
  c.scale(k, k);
  c.save();
  c.translate(0, DESSUS);
  c.scale(1, ouvert);
  planter(c, 'boiteCouvercle', 29, 33, COFFRE);
  c.restore();
  if (joue && b.coups < 2) {
    c.save();
    c.translate(0, DESSUS + 1);
    c.scale(tournoyer(t, b.x), Math.min(1, Math.max(0.05, (b.t - 0.15) * 5)));
    planter(c, 'danseuse', 32, 60, 0.44);
    c.restore();
  }
  planter(c, 'boite', 29, 59.5, COFFRE);
  c.restore();
}
/** Elle tourne sur elle-même : large, étroite, puis de dos. */
const tournoyer = (t: number, phase: number): number => {
  const v = Math.cos(t * 4.4 + phase);
  return Math.abs(v) < 0.16 ? 0.16 * (v < 0 ? -1 : 1) : v;
};

/** Le dernier bal : deux danseuses valsent autour de la boîte. */
const cavalieres = (b: Boite, t: number): { x: number; y: number; phase: number }[] => [0, Math.PI].map((s) => ({ x: b.x + Math.cos(t * 1.9 + s) * 36, y: b.y + 4 + Math.sin(t * 1.9 + s) * 15, phase: s }));

function dresserSoldat(c: Pinceau, s: Soldat): void {
  const sens = Math.cos(s.a) < 0 ? -1 : 1;
  const recul = Math.max(0, 1 - s.coup / 0.16);
  ombreAuSol(c, s.x, s.y, 12);
  c.save();
  c.translate(s.x - Math.cos(s.a) * 2.8 * recul, s.y);
  c.rotate(-sens * 0.1 * recul);
  c.scale(sens, jaillir(s.t / 0.24));
  planter(c, s.coup < 0.3 ? 'soldatTire' : 'soldat', 32, 60, 0.66);
  c.restore();
}

const BONNETS = ['pantinFou', 'pantinLoup', 'pantinRoi'] as const;
/** Une marionnette, morceau par morceau : ses membres pendent à leurs articulations, et rien ne la tient. */
function dresserMarionnette(c: Pinceau, m: Marionnette, x: number, y: number, t: number): void {
  const pas = t * 8 + m.phase;
  const frappe = Math.max(0, 1 - m.coup / 0.26);
  const sens = m.vx < -4 ? -1 : 1;
  const saut = Math.abs(Math.sin(pas)) * 3.4 + frappe * 6;
  ombreAuSol(c, x, y, 10, 0.44);
  c.save();
  c.translate(x, y - saut);
  c.globalAlpha = sortir(m, t);
  c.scale(sens, jaillir(m.t / 0.3));
  c.rotate(Math.sin(pas * 0.5) * 0.13 + frappe * 0.34);
  const membre = (ax: number, ay: number, a: number, k: number): void => {
    c.save();
    c.translate(ax, ay);
    c.rotate(a);
    planter(c, 'pantinMembre', 32, 6, k);
    c.restore();
  };
  const bras = 1.1 + 0.5 * Math.sin(pas);
  membre(3, -11, -0.18 - 0.5 * Math.sin(pas), 0.25);
  membre(-3, -11, 0.18 + 0.5 * Math.sin(pas), 0.25);
  membre(-5, -20.5, melanger(bras, 0.6, frappe), 0.24);
  c.save();
  c.translate(0, -8);
  planter(c, 'pantinCorps', 32, 54, 0.38);
  c.restore();
  membre(5, -20.5, melanger(-bras, -1.7, frappe), 0.24);
  c.translate(0, -21.5);
  c.rotate(Math.sin(pas * 0.5 + 1) * 0.16);
  planter(c, BONNETS[m.genre % 3]!, 32, 55, 0.44);
  c.restore();
}
/** Avant de quitter la scène, elle clignote. */
const sortir = (m: Marionnette, t: number): number => (m.duree - m.t < 1 ? 0.55 + 0.4 * Math.sin(t * 26) : 1);

/** Ajoute ce qui se tient debout, chacun à sa profondeur. */
export function dresserJouets(R: Regard, ajouter: (y: number, f: () => void) => void): void {
  const { c, p, alpha, t, visible } = R;
  const A = p.arsenal;
  if (A.cerceaux.length) {
    const r = rayonDe(CERCEAU.niveaux, p.niveaux.cerceau, p.stats.zone);
    for (const k of A.cerceaux) {
      const [x, y] = ou(k, alpha);
      if (visible(x, y - r, r * 1.3)) ajouter(y, () => dresserCerceau(c, k, x, y, r, p.niveaux.cerceau >= NIVEAU_EVOLUE));
    }
  }
  if (A.cerfs.length) {
    const taille = rayonDe(CERFVOLANT.niveaux, p.niveaux.cerfvolant, p.stats.zone);
    for (const k of A.cerfs) {
      const [x, y] = ou(k, alpha);
      // il vole : il passe devant ce qui est à sa hauteur
      if (k.corps.length) ajouter(Math.max(y, ...k.corps.map((q) => q.y)) + 8, () => dresserDragon(c, k, alpha, x, y, taille, t));
      else if (visible(x, y, 90)) ajouter(y + 8, () => dresserCerfVolant(c, k, x, y, taille, R));
    }
  }
  for (const b of A.boites) {
    if (!visible(b.x, b.y - 20, 70)) continue;
    ajouter(b.y, () => dresserBoite(c, b, t));
    if (b.coups > 1 && b.t < b.duree) for (const q of cavalieres(b, t)) ajouter(q.y, () => {
      ombreAuSol(c, q.x, q.y, 9);
      c.save();
      c.translate(q.x, q.y);
      c.scale(tournoyer(t * 1.3, q.phase), Math.min(1, b.t * 3));
      planter(c, 'danseuse', 32, 60, 0.6);
      c.restore();
    });
  }
  for (const s of A.soldats) if (visible(s.x, s.y - 16, 26)) ajouter(s.y, () => dresserSoldat(c, s));
  for (const m of A.marionnettes) {
    const [x, y] = ou(m, alpha);
    if (visible(x, y - 20, 30)) ajouter(y, () => dresserMarionnette(c, m, x, y, t));
  }
}

/** L'un d'eux se tient-il devant lui ? On ne doit jamais chercher le héros des yeux. */
export function masquent(p: Partie, jx: number, jy: number): boolean {
  const devant = (q: { x: number; y: number }, l: number): boolean => q.y > jy && q.y - jy < 36 && Math.abs(q.x - jx) < l;
  const { marionnettes, soldats, boites } = p.arsenal;
  return marionnettes.some((m) => devant(m, 18)) || soldats.some((s) => devant(s, 20)) || boites.some((b) => devant(b, 30));
}

// ───────────────────────── ce qu'ils éclairent ─────────────────────────

export function eclairerJouets(L: CarteLumiere, p: Partie, alpha: number): void {
  const A = p.arsenal;
  const r = A.cerceaux.length ? rayonDe(CERCEAU.niveaux, p.niveaux.cerceau, p.stats.zone) : 0;
  for (const k of A.cerceaux) L.point(...ou(k, alpha), r * (p.niveaux.cerceau >= NIVEAU_EVOLUE ? 3.2 : 2.2), 0.7);
  for (const k of A.cerfs) {
    L.point(...ou(k, alpha), 62, 0.7);
    for (let i = 2; i < k.corps.length; i += 3) L.point(...ou(k.corps[i]!, alpha), 46, 0.6);
  }
  for (const b of A.boites) L.point(b.x, b.y - 8, b.coups > 1 ? 120 : 88, 0.85 * Math.min(1, b.t * 4));
  for (const s of A.soldats) L.point(s.x, s.y - 10, 50, 0.9 * Math.min(1, s.t * 4));
  // une troupe serrée n'éclaire pas plus qu'une poignée
  for (const m of A.marionnettes) L.point(...ou(m, alpha), 40, 0.75 / (1 + A.marionnettes.length / 9));
  for (const f of A.fusees) if (f.t > 0 && !f.gerbe) {
    const q = enVol(f, f.t / f.vol);
    L.point(q.x, q.y, 54, 0.8);
  }
}

// ───────────────────────── ce qui brille ─────────────────────────

/** Une fusée monte puis retombe : où elle est, à la part `u` de son vol. */
function enVol(f: Fusee, u: number): { x: number; y: number } {
  const haut = f.gerbe ? 20 : 64 + Math.hypot(f.x - f.x0, f.y - f.y0) * 0.16;
  return { x: melanger(f.x0, f.x, u), y: melanger(f.y0, f.y, u) - 4 * u * (1 - u) * haut };
}

function brillerFusees({ c, p, visible }: Regard): void {
  for (const f of p.arsenal.fusees) {
    const u = f.t / f.vol;
    if (u <= 0 || u >= 1) continue;
    const q = enVol(f, u);
    if (!visible(q.x, q.y, 60) && !visible(f.x, f.y, f.rayon)) continue;
    // sa traîne d'étincelles
    for (let i = f.gerbe ? 2 : 5; i >= 1; i--) {
      const a = enVol(f, Math.max(0, u - i * 0.055));
      c.globalAlpha = 0.85 - i * 0.14;
      gloire(c, a.x, a.y, (f.gerbe ? 8 : 13) - i * 1.4);
    }
    if (f.gerbe) {
      c.globalAlpha = 1;
      gloire(c, q.x, q.y, 9);
      continue;
    }
    // la place où elle tombera
    c.globalAlpha = 0.34 * u;
    c.strokeStyle = AMBRE_CLAIR;
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(f.x, f.y, f.rayon * (1.3 - 0.3 * u), 0, T);
    c.stroke();
    const e = enVol(f, Math.min(1, u + 0.03));
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.save();
    c.translate(q.x, q.y);
    c.rotate(Math.atan2(e.y - q.y, e.x - q.x) + T / 4);
    planter(c, 'fusee', 32, 32, 0.42);
    c.restore();
    c.globalCompositeOperation = 'lighter';
  }
}

function brillerCerceaux({ c, p, alpha, t, visible }: Regard, bande: HTMLCanvasElement): void {
  if (!p.arsenal.cerceaux.length) return;
  const r = rayonDe(CERCEAU.niveaux, p.niveaux.cerceau, p.stats.zone);
  for (const k of p.arsenal.cerceaux) {
    const [x, y] = ou(k, alpha);
    if (!visible(x, y - r, r * 2)) continue;
    // chaque mur touché le rend plus fort : il brille d'autant
    const force = k.murs / CERCEAU.murs;
    c.globalAlpha = 0.26 + 0.5 * force;
    gloire(c, x, y - r * 0.94, r * (1.35 + 0.25 * force));
    const n = 1 / (Math.hypot(k.vx, k.vy) || 1);
    c.strokeStyle = AMBRE_CLAIR;
    c.lineCap = 'round';
    c.lineWidth = 1.5;
    c.globalAlpha = 0.3 + 0.3 * force;
    c.beginPath();
    for (const [i, h] of [0.35, 0.95, 1.55].entries()) {
      const d = r * profil(k) + 5 + i * 3;
      c.moveTo(x - k.vx * n * d, y - r * h - k.vy * n * d);
      c.lineTo(x - k.vx * n * (d + 15 + 9 * force), y - r * h - k.vy * n * (d + 15 + 9 * force));
    }
    c.stroke();
    if (p.niveaux.cerceau < NIVEAU_EVOLUE) continue;
    c.globalAlpha = 0.95;
    for (let i = 0; i < 9; i++) {
      const a = k.roule + (i / 9) * T;
      flammeche(c, bande, x + Math.cos(a) * r * profil(k), y - r * 0.94 + Math.sin(a) * r + 3, 17 + 5 * Math.sin(i * 2.4), t * 1.9 + i * 0.37);
    }
  }
}

function brillerCerfs({ c, p, alpha, t, jx, jy }: Regard, bande: HTMLCanvasElement): void {
  for (const k of p.arsenal.cerfs) {
    const [x, y] = ou(k, alpha);
    c.strokeStyle = CREME;
    c.lineWidth = 1.1;
    c.globalAlpha = 0.6;
    c.beginPath();
    c.moveTo(jx, jy - VOL - 3);
    // la ficelle prend le vent quand il tourne
    const creux = -borner(k.w, -6, 6) * 3;
    c.quadraticCurveTo((jx + x) / 2 - Math.sin(k.a) * creux, (jy + y) / 2 - VOL + Math.cos(k.a) * creux, x, y - VOL);
    c.stroke();
    const vif = Math.min(1, Math.abs(k.w) / 4);
    c.globalAlpha = 0.2 + 0.28 * vif;
    gloire(c, x, y - VOL, 34);
    if (!k.corps.length) continue;
    // le Dragon brûle ce qu'il frôle : sa crête est en feu
    const a = k.a + Math.atan(k.w * 0.7);
    c.globalAlpha = 0.9;
    gloire(c, x + Math.cos(a) * 20, y - VOL + Math.sin(a) * 20 + 4, 17 + Math.sin(t * 15) * 2);
    for (const [i, q] of k.corps.entries()) {
      const [qx, qy] = ou(q, alpha);
      flammeche(c, bande, qx, qy - VOL - 9 + i * 0.6 + Math.sin(t * 7 - (i + 1) * 0.85) * 2.6, 17 - i * 0.9, t * 1.8 + i * 0.29);
    }
  }
}

function brillerBoites({ c, p, t, visible }: Regard): void {
  for (const b of p.arsenal.boites) {
    if (!visible(b.x, b.y, b.rayon)) continue;
    const u = borner(b.t / b.duree, 0, 1);
    c.globalAlpha = 0.5 * Math.min(1, b.t * 4);
    gloire(c, b.x, b.y - 22, b.coups > 1 ? 62 : 44);
    // jusqu'où claquera le couvercle : le cercle se referme en même temps que la musique
    c.strokeStyle = AMBRE;
    c.lineWidth = 1.3;
    c.globalAlpha = 0.24 + 0.2 * u;
    c.setLineDash([4, 9]);
    c.lineDashOffset = -t * 12;
    c.beginPath();
    c.arc(b.x, b.y, b.rayon, 0, T);
    c.stroke();
    c.setLineDash([]);
    if (u >= 1) continue;
    c.globalAlpha = 0.75;
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(b.x, b.y, b.rayon, -T / 4, -T / 4 + u * T);
    c.stroke();
    // trois notes s'envolent
    c.fillStyle = c.strokeStyle = AMBRE_CLAIR;
    c.lineWidth = 1.3;
    for (let i = 0; i < 3; i++) {
      const v = (t * 0.75 + i / 3) % 1;
      const x = b.x + (i - 1) * 15 + Math.sin(v * 7 + i * 2) * 5;
      const y = b.y - 34 - v * 34;
      c.globalAlpha = Math.sin(v * Math.PI) * Math.min(1, b.t * 3);
      c.beginPath();
      c.ellipse(x, y, 3, 2.3, -0.3, 0, T);
      c.fill();
      c.beginPath();
      c.moveTo(x + 2.7, y);
      c.lineTo(x + 2.7, y - 10);
      c.lineTo(x + 6.4, y - 7.4);
      c.stroke();
    }
  }
}

function brillerTroupes({ c, p, alpha, visible }: Regard): void {
  const A = p.arsenal;
  for (const s of A.soldats) {
    if (!visible(s.x, s.y - 16, 40)) continue;
    c.globalAlpha = 0.22 * Math.min(1, s.t * 4);
    gloire(c, s.x, s.y - 14, 26);
    if (s.coup > 0.1) continue;
    // la poudre
    c.globalAlpha = 1 - s.coup / 0.1;
    gloire(c, s.x + (Math.cos(s.a) < 0 ? -22 : 22), s.y - 20, 16);
  }
  if (!A.marionnettes.length) return;
  // leurs fils montent, et ne tiennent à rien
  c.strokeStyle = AMBRE_CLAIR;
  c.lineWidth = 0.9;
  const pudeur = 1 / (1 + A.marionnettes.length / 7);
  for (const [h0, h1, force] of [[0, 24, 0.5], [24, 48, 0.28], [48, 76, 0.12]] as const) {
    c.globalAlpha = force * pudeur;
    c.beginPath();
    for (const m of A.marionnettes) {
      const [x, y] = ou(m, alpha);
      if (!visible(x, y - 40, 60)) continue;
      for (const e of [-1, 0, 1]) {
        const y0 = y - (e ? 17 : 39);
        const vers = (h: number): number => x + e * (12 - h * 0.13);
        c.moveTo(vers(h0), y0 - h0);
        c.lineTo(vers(h1), y0 - h1);
      }
    }
    c.stroke();
  }
  c.globalAlpha = 0.3 * pudeur;
  for (const m of A.marionnettes) {
    const [x, y] = ou(m, alpha);
    if (visible(x, y - 18, 24)) gloire(c, x, y - 18, 22);
  }
}

/** Tout ce que font briller les jouets, en mélange additif. */
export function brillerJouets(R: Regard, bande: HTMLCanvasElement): void {
  brillerCerceaux(R, bande);
  brillerCerfs(R, bande);
  brillerBoites(R);
  brillerTroupes(R);
  brillerFusees(R);
  R.c.globalAlpha = 1;
}

/** Une balle de plomb, ou le trait d'une lampe : celui-là part de sa flamme et descend. */
export function dessinerTir(c: Pinceau, p: Partie, q: Projectile, x: number, y: number): void {
  const lampe = q.de === 'lampe';
  const descendu = lampe ? borner((MANIERES.veilleuse.portee * p.stats.zone * 1.2 - q.reste) / 110, 0, 1) : 1;
  const haut = lampe ? melanger(66, 14, descendu) : 12;
  const pente = lampe && descendu < 1 ? (52 / 110) * Math.hypot(q.vx, q.vy) : 0;
  c.globalAlpha = 0.95;
  c.strokeStyle = lampe ? AMBRE : AMBRE_CLAIR;
  c.lineWidth = lampe ? 3 : q.perces ? 3.2 : 2.4;
  c.beginPath();
  c.moveTo(x, y - haut);
  c.lineTo(x - q.vx * 0.06, y - haut - (q.vy + pente) * 0.06);
  c.stroke();
  gloire(c, x, y - haut, lampe ? 15 : q.perces ? 12 : 9);
}

// ───────────────────────── ce que font les objets ─────────────────────────

/** Une ombre qui brûle porte sa flamme, tant que cela dure. */
export function brulerOmbres({ c, p, alpha, t, visible }: Regard, bande: HTMLCanvasElement): void {
  for (const e of p.ennemis) {
    if (e.brulureReste <= 0) continue;
    const [x, y] = ou(e, alpha);
    if (!visible(x, y - 14, 30)) continue;
    const r = ENNEMIS[e.type].rayon * e.taille;
    c.globalAlpha = Math.min(1, e.brulureReste * 3) * 0.9;
    if (r > 20) for (const [i, k] of [0.62, 1, 0.78].entries()) flammeche(c, bande, x + (i - 1.1) * r * 0.52, y - r * (0.5 + 0.18 * (i % 2)), (12 + r * 0.7) * k, t * (1.6 + i * 0.3) + e.phase + i * 0.4);
    else flammeche(c, bande, x, y - r * 0.35, 12 + r * 0.7, t * 1.8 + e.phase);
  }
  c.globalAlpha = 1;
}

/** Le givre monte au pied de celles qui s'attardent sous la neige, puis les tient tout entières. */
export function gelerOmbres({ c, p, alpha, visible, jx, jy }: Regard, bande: HTMLCanvasElement): void {
  const n = p.niveaux.neige;
  if (!n) return;
  const { gel, duree } = MANIERES.neige;
  const l = bande.width / BOUQUETS.length;
  for (const e of p.ennemis) {
    const prise = e.froid < 0 ? 1 : (e.froid / gel[n - 1]! - 0.45) / 0.55;
    if (prise <= 0) continue;
    const [x, y] = ou(e, alpha);
    if (!visible(x, y - 14, 34)) continue;
    const k = (0.42 + (ENNEMIS[e.type].rayon * e.taille) / 21) * (e.froid < 0 ? jaillir((duree + e.froid) / 0.14) : 0.6 * prise);
    // prise juste derrière lui, elle ne le cache pas
    const devant = y < jy + 2 && jy - y < 44 && Math.abs(x - jx) < 26 ? 0.3 : 1;
    c.globalAlpha = (e.froid < 0 ? Math.min(1, -e.froid * 5) : 0.7 * prise) * devant;
    c.drawImage(bande, (e.id % BOUQUETS.length) * l, 0, l, bande.height, x - 24 * k, y + 4 - 42 * k, 48 * k, 48 * k);
  }
  c.globalAlpha = 1;
}

/** La Boule à neige : il neige dans le cercle, et nulle part ailleurs. */
export function neiger({ c, p, t, jx, jy }: Regard): void {
  const n = p.niveaux.neige;
  if (!n) return;
  const H = p.stats.halo;
  c.fillStyle = '#dcebff';
  c.globalAlpha = 0.9;
  c.beginPath();
  for (let i = 0; i < 22 + 9 * n; i++) {
    const chute = i * 0.618 + t * (0.09 + 0.07 * ((i * 0.37) % 1));
    const y = (2 * (chute % 1) - 1) * H;
    const x = (2 * ((i * 0.7548 + Math.floor(chute) * 0.31) % 1) - 1) * H + Math.sin(t * 1.4 + i) * 7;
    // un flocon se perd en approchant du bord
    const r = (1.3 + 0.55 * (i % 3)) * Math.min(1, (1 - Math.hypot(x, y) / H) * 7);
    if (r < 0.3) continue;
    c.moveTo(jx + x + r, jy + y);
    c.arc(jx + x, jy + y, r, 0, T);
  }
  c.fill();
  c.globalAlpha = 1;
}
