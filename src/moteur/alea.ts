/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export class Alea {
  private etat: number;

  constructor(graine: number) {
    this.etat = graine >>> 0;
  }

  /** Réel dans [0, 1[. */
  suivant(): number {
    this.etat = (this.etat + 0x6d2b79f5) >>> 0;
    let t = this.etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  entre(min: number, max: number): number {
    return min + (max - min) * this.suivant();
  }

  entier(max: number): number {
    return Math.floor(this.suivant() * max);
  }

  /** Tire n éléments distincts. */
  tirer<T>(source: readonly T[], n: number): T[] {
    const reste = [...source];
    const pris: T[] = [];
    while (pris.length < n && reste.length > 0) pris.push(reste.splice(this.entier(reste.length), 1)[0]!);
    return pris;
  }
}
