/**
 * Ce qui servira bientôt se prépare ici, un peu à chaque image : confier un dessin à la carte graphique, dessiner un gardien,
 * essayer un mélange. Fait au moment où l'on en a besoin, en plein combat, chacun de ces gestes accrocherait l'image.
 */
export class Atelier {
  private file: { poids: number; faire: () => void }[] = [];

  get reste(): number {
    return this.file.length;
  }

  /** `poids` : part de ce qu'une image peut porter. */
  ajouter(poids: number, faire: () => void): void {
    this.file.push({ poids, faire });
  }

  vider(): void {
    this.file = [];
  }

  /** Une image de plus : on avance d'autant qu'elle peut porter, et d'une tâche au moins. `hate` : combien d'images d'un coup, quand rien ne bouge. */
  avancer(hate = 1): void {
    let charge = 0;
    while (this.file.length && charge < hate) {
      const q = this.file.shift()!;
      charge += q.poids;
      q.faire();
    }
  }
}

/** Toutes les toiles que garde un objet, où qu'il les range. */
export function toilesDe(objet: unknown, profondeur = 4, vues = new Set<HTMLCanvasElement>()): Set<HTMLCanvasElement> {
  if (objet instanceof HTMLCanvasElement) vues.add(objet);
  else if (profondeur > 0 && objet && typeof objet === 'object') {
    const p = Object.getPrototypeOf(objet) as unknown;
    const suite = objet instanceof Map ? [...objet.values()] : Array.isArray(objet) || p === Object.prototype || profondeur === 4 ? Object.values(objet) : [];
    for (const v of suite) toilesDe(v, profondeur - 1, vues);
  }
  return vues;
}
