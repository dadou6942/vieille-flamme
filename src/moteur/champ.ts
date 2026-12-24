import { dansRect, type Rect } from './geometrie';

const VOISINS = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
] as const;

/** Champ de distances vers le joueur : les ombres contournent les maisons sans calcul individuel. */
export class Champ {
  readonly colonnes: number;
  readonly lignes: number;
  private readonly bloque: Uint8Array;
  private readonly distance: Uint16Array;
  private readonly file: Int32Array;
  private derniere = -1;

  constructor(largeur: number, hauteur: number, murs: readonly Rect[], readonly taille = 40, marge = 10) {
    this.colonnes = Math.ceil(largeur / taille);
    this.lignes = Math.ceil(hauteur / taille);
    const n = this.colonnes * this.lignes;
    this.bloque = new Uint8Array(n);
    this.distance = new Uint16Array(n).fill(65535);
    this.file = new Int32Array(n);
    for (let l = 0; l < this.lignes; l++) {
      for (let c = 0; c < this.colonnes; c++) {
        const x = (c + 0.5) * taille;
        const y = (l + 0.5) * taille;
        if (murs.some((m) => dansRect(x, y, m, marge))) this.bloque[l * this.colonnes + c] = 1;
      }
    }
  }

  private caseDe(x: number, y: number): number {
    const c = Math.min(this.colonnes - 1, Math.max(0, Math.floor(x / this.taille)));
    const l = Math.min(this.lignes - 1, Math.max(0, Math.floor(y / this.taille)));
    return l * this.colonnes + c;
  }

  estBloque(x: number, y: number): boolean {
    return this.bloque[this.caseDe(x, y)] === 1;
  }

  /** Recalcule si le joueur a changé de case. */
  viser(x: number, y: number): void {
    const depart = this.caseDe(x, y);
    if (depart === this.derniere) return;
    this.derniere = depart;
    this.distance.fill(65535);
    this.distance[depart] = 0;
    let tete = 0;
    let queue = 0;
    this.file[queue++] = depart;
    while (tete < queue) {
      const i = this.file[tete++]!;
      const c = i % this.colonnes;
      const l = (i - c) / this.colonnes;
      const d = this.distance[i]! + 1;
      for (let v = 0; v < 4; v++) {
        const nc = c + VOISINS[v]![0];
        const nl = l + VOISINS[v]![1];
        if (nc < 0 || nl < 0 || nc >= this.colonnes || nl >= this.lignes) continue;
        const j = nl * this.colonnes + nc;
        if (this.bloque[j] || this.distance[j]! <= d) continue;
        this.distance[j] = d;
        this.file[queue++] = j;
      }
    }
  }

  /** Longueur du chemin jusqu'à la cible, en longeant les rues. Infinie si rien n'y mène. */
  longueur(x: number, y: number): number {
    const d = this.distance[this.caseDe(x, y)]!;
    return d === 65535 ? Infinity : d * this.taille;
  }

  /** Direction à suivre depuis (x, y), écrite dans sortie. Renvoie faux si aucune issue. */
  direction(x: number, y: number, sortie: { x: number; y: number }): boolean {
    const i = this.caseDe(x, y);
    const c = i % this.colonnes;
    const l = (i - c) / this.colonnes;
    let mieux = this.distance[i]!;
    let bc = -1;
    let bl = -1;
    for (const [dc, dl] of VOISINS) {
      const nc = c + dc;
      const nl = l + dl;
      if (nc < 0 || nl < 0 || nc >= this.colonnes || nl >= this.lignes) continue;
      // pas de diagonale à travers un angle de mur
      if (dc !== 0 && dl !== 0 && (this.bloque[l * this.colonnes + nc] || this.bloque[nl * this.colonnes + c])) continue;
      const d = this.distance[nl * this.colonnes + nc]!;
      if (d < mieux) {
        mieux = d;
        bc = nc;
        bl = nl;
      }
    }
    if (bc < 0) return false;
    const dx = (bc + 0.5) * this.taille - x;
    const dy = (bl + 0.5) * this.taille - y;
    const n = Math.hypot(dx, dy) || 1;
    sortie.x = dx / n;
    sortie.y = dy / n;
    return true;
  }
}
