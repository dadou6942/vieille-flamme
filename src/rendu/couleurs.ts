import type { IdLieu, Quartier } from '../donnees/quartier';
import type { Alea } from '../moteur/alea';
import { calque, type Pinceau } from './outils';

/*
  Les choses sont peintes de leurs vraies couleurs, claires : pierre, tuile, cuivre, herbe. C'est la lumière
  qui fait le reste, multipliée par-dessus. Dehors, la nuit les noie dans son bleu ; sous la lanterne,
  elles les retrouvent. Peindre déjà bleu ferait du taupe sous l'ambre.
*/

/** Ce que gagne chaque couleur, du rouge au bleu. */
export type Gain = readonly [number, number, number];

/** Les gris bleutés de la gravure, ramenés à la matière qu'ils figurent. */
export const PIERRE_CLAIRE: Gain = [1.95, 1.66, 1.32];
export const GRAVIER: Gain = [1.62, 1.44, 1.2];
/** Vert-de-gris. */
export const BRONZE: Gain = [1, 1.42, 1.04];
export const HERBE: Gain = [1.38, 1.62, 0.96];
export const BUIS: Gain = [1.1, 1.85, 0.86];
export const MARBRE: Gain = [1.32, 1.22, 1.06];

/** Change la couleur d'un dessin déjà fait sans toucher au noir de l'encre ni aux bords. */
export function teindre(toile: HTMLCanvasElement, gain: Gain): HTMLCanvasElement {
  const c = toile.getContext('2d')!;
  const forme = document.createElement('canvas');
  forme.width = toile.width;
  forme.height = toile.height;
  forme.getContext('2d')!.drawImage(toile, 0, 0);
  const fort = Math.max(1, ...gain);
  const v = Math.round(255 * (1 - 1 / fort));
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'color-dodge';
  c.fillStyle = `rgb(${v},${v},${v})`;
  c.fillRect(0, 0, toile.width, toile.height);
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = `rgb(${gain.map((g) => Math.round((255 * g) / fort)).join(',')})`;
  c.fillRect(0, 0, toile.width, toile.height);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(forme, 0, 0);
  c.restore();
  return toile;
}

/** Un toit : son versant à l'ombre, son versant éclairé. */
export type Toit = readonly [string, string];
const ARDOISE: Toit = ['#434e74', '#6c7aa4'];
const VIN: Toit = ['#6c3448', '#a85a68'];
const CUIVRE: Toit = ['#326660', '#5c9e90'];
const PRUNE: Toit = ['#543f70', '#866aa2'];

export interface Palette {
  /** Les pierres du sol, tirées au sort une à une, et le creux entre elles. */
  pierres: readonly [number, number, number][];
  joint: string;
  toits: readonly Toit[];
  murs: readonly string[];
}

const PAVE: Palette['pierres'] = [[206, 194, 184], [198, 190, 190], [214, 198, 178], [192, 188, 196], [208, 188, 184]];

export const PALETTES: Record<IdLieu, Palette> = {
  cendres: { pierres: PAVE, joint: '#8d8496', toits: [ARDOISE, VIN, ARDOISE, PRUNE], murs: ['#8d8089', '#857c92'] },
  canaux: { pierres: PAVE, joint: '#858790', toits: [CUIVRE, ARDOISE, VIN, CUIVRE], murs: ['#8f8a86', '#878c92'] },
  gare: { pierres: PAVE, joint: '#8b8092', toits: [PRUNE, ARDOISE, PRUNE], murs: ['#8f7a84', '#82788e'] },
  cloches: { pierres: PAVE, joint: '#868c8a', toits: [CUIVRE, ARDOISE], murs: ['#8c8a86', '#848a8e'] },
  jardins: { pierres: PAVE, joint: '#968a98', toits: [PRUNE, CUIVRE], murs: ['#938792', '#8a8296'] },
  place: { pierres: PAVE, joint: '#8d8496', toits: [ARDOISE, VIN, CUIVRE, PRUNE], murs: ['#91838a', '#877e94'] },
};

/** Réduction du lavis : agrandi, il fond tout seul. */
const FIN = 14;

/** De grands lavis d'encre bleue sur tout le quartier : plus sombre au pied des murs, inégal au milieu des rues. */
export function lavis(q: Quartier, a: Alea): HTMLCanvasElement {
  const k = calque(q.largeur / FIN, q.hauteur / FIN, 1);
  const { c } = k;
  c.scale(1 / FIN, 1 / FIN);
  const tache = (x: number, y: number, r: number, couleur: string, force: number): void => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${couleur},${force})`);
    g.addColorStop(1, `rgba(${couleur},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (let i = 0; i < 46; i++) tache(a.entre(0, q.largeur), a.entre(0, q.hauteur), a.entre(150, 380), i % 3 ? '34,18,74' : '255,238,214', i % 3 ? a.entre(0.2, 0.42) : a.entre(0.1, 0.22));
  pied(c, q);
  return k.toile;
}

function pied(c: Pinceau, q: Quartier): void {
  for (const [m, f] of [[34, 0.16], [22, 0.2], [11, 0.26]] as const) {
    c.fillStyle = `rgba(18,8,48,${f})`;
    for (const b of q.batiments) c.fillRect(b.x - m, b.y - m * 0.6, b.l + m * 2, b.h + m * 1.7);
  }
}
