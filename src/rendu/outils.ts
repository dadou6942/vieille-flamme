export const ENCRE = '#05070f';
export const AMBRE = '#ffae4a';
export const AMBRE_CLAIR = '#ffe2ab';
export const FROID = '#a9c4ff';
/** Ce que la Nuit prépare : yeux, coups annoncés. Jamais un réverbère, jamais la lune. */
export const NUIT = '#a964ff';
export const NUIT_CLAIRE = '#eadcff';
/** La vie : seul rouge du jeu, pour qu'on ne la confonde jamais avec la flamme. */
export const SANG = '#ee5a72';

/** Ce dont le jeu se sert pour dessiner. Le canevas le fournit, et le pinceau de la carte graphique aussi. */
export type Pinceau = Pick<CanvasRenderingContext2D,
  | 'save' | 'restore' | 'setTransform' | 'translate' | 'scale' | 'rotate' | 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'quadraticCurveTo' | 'bezierCurveTo'
  | 'arc' | 'ellipse' | 'rect' | 'roundRect' | 'clip' | 'fill' | 'stroke' | 'fillRect' | 'strokeRect' | 'drawImage' | 'setLineDash' | 'createLinearGradient' | 'createRadialGradient'
  | 'fillStyle' | 'strokeStyle' | 'globalAlpha' | 'lineWidth' | 'lineCap' | 'lineJoin' | 'lineDashOffset' | 'globalCompositeOperation'>;

export interface Calque {
  toile: HTMLCanvasElement;
  c: CanvasRenderingContext2D;
  /** Taille en unités du monde. */
  l: number;
  h: number;
}

/** Un calque hors écran dont le repère est en unités du monde. */
export function calque(l: number, h: number, resolution: number): Calque {
  const toile = document.createElement('canvas');
  toile.width = Math.max(1, Math.ceil(l * resolution));
  toile.height = Math.max(1, Math.ceil(h * resolution));
  const c = toile.getContext('2d')!;
  c.scale(resolution, resolution);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  return { toile, c, l, h };
}

export type Arret = [number, string];

export function lueur(taille: number, arrets: Arret[]): HTMLCanvasElement {
  const { toile, c } = calque(taille, taille, 1);
  const g = c.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2);
  for (const [p, coul] of arrets) g.addColorStop(p, coul);
  c.fillStyle = g;
  c.fillRect(0, 0, taille, taille);
  return toile;
}

/** La même silhouette, remplie d'une seule couleur : sert au liseré de lumière. */
export function teinter(source: HTMLCanvasElement, couleur: string): HTMLCanvasElement {
  const t = document.createElement('canvas');
  t.width = source.width;
  t.height = source.height;
  const c = t.getContext('2d')!;
  c.drawImage(source, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = couleur;
  c.fillRect(0, 0, t.width, t.height);
  return t;
}

/** Les trois lueurs du jeu : la flamme, la lampe qui attend, et la Nuit. */
export const GLOIRE = lueur(128, [[0, 'rgba(255,236,196,0.95)'], [0.14, 'rgba(255,190,100,0.6)'], [0.45, 'rgba(240,120,40,0.16)'], [1, 'rgba(220,90,20,0)']]);
export const GLOIRE_FROIDE = lueur(128, [[0, 'rgba(226,236,255,0.95)'], [0.12, 'rgba(150,182,255,0.55)'], [0.5, 'rgba(80,110,220,0.12)'], [1, 'rgba(60,90,220,0)']]);
export const GLOIRE_NUIT = lueur(128, [[0, 'rgba(240,228,255,0.95)'], [0.12, 'rgba(180,120,255,0.6)'], [0.5, 'rgba(120,50,230,0.16)'], [1, 'rgba(90,40,220,0)']]);
