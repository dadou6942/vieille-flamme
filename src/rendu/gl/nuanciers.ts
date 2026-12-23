import { couleur, type Quatre } from './couleur';

/** Un dégradé, écrit comme ceux du canevas. Les deux cercles d'un dégradé rond ont le même centre. */
export class Degrade {
  readonly arrets: [number, string][] = [];
  constructor(readonly rond: boolean, readonly x0: number, readonly y0: number, readonly x1: number, readonly y1: number, readonly r0 = 0, readonly r1 = 0) {}

  addColorStop(p: number, c: string): void {
    this.arrets.push([p, c]);
  }

  cle(): string {
    return `${this.rond ? this.r0 / this.r1 : 0}|${this.arrets.join('|')}`;
  }

  /** 256 nuances prémultipliées, du départ à l'arrivée. */
  etaler(): Uint8Array {
    const t = new Uint8Array(256 * 4);
    const base = this.rond ? this.r0 / this.r1 : 0;
    const lus = this.arrets.map(([p, c]) => [base + p * (1 - base), couleur(c)] as const).sort((a, b) => a[0] - b[0]);
    if (!lus.length) return t;
    for (let i = 0; i < 256; i++) {
      const p = i / 255;
      let k = 0;
      while (k < lus.length && lus[k]![0] <= p) k++;
      const avant = lus[Math.max(0, k - 1)]!;
      const apres = lus[Math.min(lus.length - 1, k)]!;
      const m = apres[0] > avant[0] ? Math.min(1, Math.max(0, (p - avant[0]) / (apres[0] - avant[0]))) : 0;
      const mele = (j: 0 | 1 | 2 | 3): number => (avant[1] as Quatre)[j] * (1 - m) + (apres[1] as Quatre)[j] * m;
      const a = mele(3);
      t[i * 4] = mele(0) * a;
      t[i * 4 + 1] = mele(1) * a;
      t[i * 4 + 2] = mele(2) * a;
      t[i * 4 + 3] = a * 255;
    }
    return t;
  }
}
