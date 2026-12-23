import { PIECES } from './pieces';
import url from './pieces.webp';
import type { Pinceau } from './outils';

export type Morceau = (typeof PIECES)[number];

const COLONNES = 8;
/** Côté d'une feuille, dans les dessins de l'atelier. */
export const FEUILLE = 64;

let feuille: HTMLCanvasElement | null = null;
let cote = 0;

/** Ce qui est peint d'avance pour la rue : à charger avant la première image. */
export async function chargerPieces(): Promise<void> {
  const im = new Image();
  im.src = url;
  await im.decode();
  const t = document.createElement('canvas');
  t.width = im.naturalWidth;
  t.height = im.naturalHeight;
  t.getContext('2d')!.drawImage(im, 0, 0);
  cote = im.naturalWidth / COLONNES;
  feuille = t;
}

/** Pose un morceau : (x, y) est le coin de sa feuille, `l` son côté. Tant que la planche n'est pas là, rien. */
export function poserMorceau(c: Pinceau, nom: Morceau, x: number, y: number, l: number): void {
  if (!feuille) return;
  const i = PIECES.indexOf(nom);
  c.drawImage(feuille, (i % COLONNES) * cote, Math.floor(i / COLONNES) * cote, cote, cote, x, y, l, l);
}
