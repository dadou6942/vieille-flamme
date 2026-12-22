import { QUARTIER, REVERBERE } from '../src/donnees/quartier';
import { Champ } from '../src/moteur/champ';

/** Ce qu'un joueur peut voir de la partie. */
export interface Vue {
  x: number;
  y: number;
  flamme: number;
  flammeMax: number;
  ennemis: { x: number; y: number; type: string; etat: string; viseX: number; viseY: number }[];
  cires: { x: number; y: number }[];
  reverberes: { x: number; y: number; allume: boolean; bloque: boolean }[];
}

export type Style = 'moyen' | 'prudent' | 'presse' | 'immobile' | 'fuyard';

/** Joueur automatique : sert à régler l'équilibrage et à jouer la vraie version dans le navigateur. */
export class Pilote {
  private readonly champ = new Champ(QUARTIER.largeur, QUARTIER.hauteur, QUARTIER.batiments, 40, 14);
  private repos = false;
  private cote = 1;

  constructor(private readonly style: Style) {}

  decider(v: Vue): { x: number; y: number } {
    if (this.style === 'immobile') return { x: 0, y: 0 };
    let fx = 0;
    let fy = 0;
    let proches = 0;
    let danger = Infinity;
    for (const e of v.ennemis) {
      if (e.etat === 'feinte') continue;
      const dx = v.x - e.x;
      const dy = v.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (e.type === 'moucheur' && (e.etat === 'inspire' || e.etat === 'fonce') && d < 230) {
        // esquive perpendiculaire
        const s = Math.sign(e.viseX * dy - e.viseY * dx) || this.cote;
        fx += -e.viseY * s * 5;
        fy += e.viseX * s * 5;
        danger = 0;
        continue;
      }
      danger = Math.min(danger, Math.max(d, 31));
      if (d < 95) {
        proches++;
        const w = Math.pow((95 - d) / 50, 2);
        fx += (dx / d) * w;
        fy += (dy / d) * w;
      }
    }

    const cible = v.reverberes
      .filter((r) => !r.allume)
      .sort((a, b) => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y))[0];
    if (!cible) return { x: 0, y: 0 };
    const dc = Math.hypot(cible.x - v.x, cible.y - v.y);
    const part = v.flamme / v.flammeMax;
    const seuils = { moyen: [0.42, 0.68], prudent: [0.62, 0.9], presse: [0.22, 0.4], fuyard: [0, 0] }[this.style];
    if (part < seuils[0]!) this.repos = true;
    if (part > seuils[1]!) this.repos = false;

    const dansCercle = dc < REVERBERE.rayonTenue - 8;
    if (dansCercle && !cible.bloque && this.style !== 'fuyard') {
      // tenir : rester tant que ce n'est pas trop chaud
      if (danger > 30 && part > 0.2) return { x: 0, y: 0 };
      fx += (cible.x - v.x) * 0.02;
      fy += (cible.y - v.y) * 0.02;
      return this.norme(fx, fy);
    }
    if (this.style !== 'fuyard' && this.repos && danger > 30 && proches <= 5) return { x: 0, y: 0 };

    if (this.repos) {
      // chercher la cire la plus proche
      const c = v.cires.map((c) => ({ c, d: Math.hypot(c.x - v.x, c.y - v.y) })).filter((c) => c.d < 200).sort((a, b) => a.d - b.d)[0];
      if (c) {
        fx += ((c.c.x - v.x) / c.d) * 0.9;
        fy += ((c.c.y - v.y) / c.d) * 0.9;
      }
      if (proches === 0 && !c) return { x: 0, y: 0 };
      return this.norme(fx, fy);
    }
    this.champ.viser(cible.x, cible.y);
    const dir = { x: 0, y: 0 };
    if (dc < 80 || !this.champ.direction(v.x, v.y, dir)) {
      dir.x = (cible.x - v.x) / dc;
      dir.y = (cible.y - v.y) / dc;
    }
    const envie = dc < 240 && part > 0.3 ? 4 : 1.6;
    return this.norme(fx + dir.x * envie, fy + dir.y * envie);
  }

  private norme(x: number, y: number): { x: number; y: number } {
    const n = Math.hypot(x, y);
    return n < 0.05 ? { x: 0, y: 0 } : { x: x / n, y: y / n };
  }
}
