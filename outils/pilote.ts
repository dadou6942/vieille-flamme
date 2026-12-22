import { MAINS } from '../src/donnees/lampiste';
import { QUARTIER, REVERBERE } from '../src/donnees/quartier';
import { Champ } from '../src/moteur/champ';
import type { Entree } from '../src/moteur/types';

/** Ce qu'un joueur peut voir de la partie. */
export interface Vue {
  x: number;
  y: number;
  /** Part de vie restante, 0 à 1. */
  vie: number;
  pleine: boolean;
  niveau: number;
  ennemis: { x: number; y: number; type: string; etat: string; viseX: number; viseY: number }[];
  cires: { x: number; y: number }[];
  mains: { x: number; y: number; frappe: boolean }[];
  reverberes: { x: number; y: number; allume: boolean; progres: number }[];
}

/**
 * moyen : joue correctement. presse : fonce, embrase dès que possible. avare : garde sa flamme pleine.
 * immobile : ne bouge jamais. campeur : joue jusqu'au niveau 6, puis ne bouge plus. fuyard : court sans rien rallumer.
 */
export type Style = 'moyen' | 'presse' | 'avare' | 'immobile' | 'campeur' | 'fuyard';

const NIVEAU_CAMPEUR = 6;

/** Joueur automatique : sert à régler l'équilibrage et à jouer la vraie version dans le navigateur. */
export class Pilote {
  private readonly champ = new Champ(QUARTIER.largeur, QUARTIER.hauteur, QUARTIER.batiments, 40, 14);
  private cote = 1;

  constructor(private readonly style: Style) {}

  decider(v: Vue): Entree {
    const cible = v.reverberes
      .filter((r) => !r.allume)
      .sort((a, b) => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y))[0];
    const dc = cible ? Math.hypot(cible.x - v.x, cible.y - v.y) : Infinity;
    const lache = v.pleine && this.vautLeCoup(v, dc < REVERBERE.rayonTenue && cible!.progres < 0.8);
    if (!cible || this.style === 'immobile' || (this.style === 'campeur' && v.niveau >= NIVEAU_CAMPEUR)) return { x: 0, y: 0, lache };

    let fx = 0;
    let fy = 0;
    for (const m of v.mains) {
      const d = Math.hypot(v.x - m.x, v.y - m.y);
      if (m.frappe || d > MAINS.rayon + 8) continue;
      // sortir du cercle, du côté du réverbère qu'on tient
      const a = dc > 25 ? Math.atan2(cible.y - v.y, cible.x - v.x) : (this.cote * Math.PI) / 2;
      fx += Math.cos(a) * 4;
      fy += Math.sin(a) * 4;
    }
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
      } else if (d < 95) {
        const w = Math.pow((95 - d) / 50, 2);
        fx += (dx / d) * w;
        fy += (dy / d) * w;
      }
    }

    if (this.style !== 'fuyard' && dc < REVERBERE.rayonTenue - 6) {
      // tenir : tourner dans le cercle plutôt que d'y prendre racine
      const a = Math.atan2(v.y - cible.y, v.x - cible.x);
      const large = dc / REVERBERE.rayonTenue;
      fx += -Math.sin(a) * 0.8 - Math.cos(a) * large * large * 2.6;
      fy += Math.cos(a) * 0.8 - Math.sin(a) * large * large * 2.6;
      return this.norme(fx, fy, lache);
    }
    if (v.vie < 0.45 && this.style !== 'presse') {
      const refuge = v.reverberes.find((r) => r.allume && Math.hypot(r.x - v.x, r.y - v.y) < 500);
      if (refuge) return this.vers(refuge, v, fx, fy, 1.6, lache);
    }
    const c = v.cires.map((c) => ({ c, d: Math.hypot(c.x - v.x, c.y - v.y) })).filter((c) => c.d > 60 && c.d < 190).sort((a, b) => a.d - b.d)[0];
    if (c) {
      fx += ((c.c.x - v.x) / c.d) * 0.8;
      fy += ((c.c.y - v.y) / c.d) * 0.8;
    }
    if (this.style === 'fuyard') {
      // tourner en rond dans le quartier, loin des lampes
      const a = Math.atan2(v.y - QUARTIER.hauteur / 2, v.x - QUARTIER.largeur / 2);
      return this.norme(fx - Math.sin(a) * 1.4, fy + Math.cos(a) * 1.4, lache);
    }
    return this.vers(cible, v, fx, fy, dc < 240 ? 3 : 1.5, lache);
  }

  private vautLeCoup(v: Vue, avance: boolean): boolean {
    if (this.style === 'immobile' || this.style === 'campeur' || this.style === 'presse') return true;
    const autour = v.ennemis.filter((e) => e.etat !== 'feinte' && Math.hypot(e.x - v.x, e.y - v.y) < 130).length;
    if (this.style === 'avare') return v.vie < 0.3 || autour >= 14;
    return avance || autour >= 7 || (v.vie < 0.4 && autour >= 3);
  }

  private vers(but: { x: number; y: number }, v: Vue, fx: number, fy: number, envie: number, lache: boolean): Entree {
    const d = Math.hypot(but.x - v.x, but.y - v.y) || 1;
    const dir = { x: 0, y: 0 };
    this.champ.viser(but.x, but.y);
    if (d < 80 || !this.champ.direction(v.x, v.y, dir)) {
      dir.x = (but.x - v.x) / d;
      dir.y = (but.y - v.y) / d;
    }
    return this.norme(fx + dir.x * envie, fy + dir.y * envie, lache);
  }

  private norme(x: number, y: number, lache: boolean): Entree {
    const n = Math.hypot(x, y);
    return n < 0.05 ? { x: 0, y: 0, lache } : { x: x / n, y: y / n, lache };
  }
}
