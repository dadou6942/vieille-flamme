/** Grille de hachage spatial : voisinages rapides même avec 300 ombres. */
export class Grille {
  private readonly cases: number[][];
  /** Celles où il y a quelqu'un : les autres n'ont pas besoin d'être vidées. */
  private readonly prises: number[][] = [];
  private readonly colonnes: number;
  private readonly lignes: number;

  constructor(largeur: number, hauteur: number, private readonly taille: number) {
    this.colonnes = Math.ceil(largeur / taille) + 1;
    this.lignes = Math.ceil(hauteur / taille) + 1;
    this.cases = Array.from({ length: this.colonnes * this.lignes }, () => []);
  }

  vider(): void {
    for (const c of this.prises) c.length = 0;
    this.prises.length = 0;
  }

  private colonne(x: number): number {
    return Math.min(this.colonnes - 1, Math.max(0, Math.floor(x / this.taille)));
  }

  private ligne(y: number): number {
    return Math.min(this.lignes - 1, Math.max(0, Math.floor(y / this.taille)));
  }

  ajouter(indice: number, x: number, y: number): void {
    const c = this.cases[this.ligne(y) * this.colonnes + this.colonne(x)]!;
    if (c.length === 0) this.prises.push(c);
    c.push(indice);
  }

  /** Appelle f(indice) pour chaque élément dont la case touche le carré de demi-côté r. f renvoie vrai pour arrêter. */
  autour(x: number, y: number, r: number, f: (indice: number) => boolean | void): void {
    const c0 = this.colonne(x - r);
    const c1 = this.colonne(x + r);
    const l1 = this.ligne(y + r);
    for (let l = this.ligne(y - r); l <= l1; l++) {
      for (let c = c0; c <= c1; c++) {
        for (const i of this.cases[l * this.colonnes + c]!) if (f(i)) return;
      }
    }
  }
}
