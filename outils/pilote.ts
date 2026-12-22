import { QUARTIER, REVERBERE } from '../src/donnees/quartier';
import { Champ } from '../src/moteur/champ';
import type { Entree } from '../src/moteur/types';
import type { Partie } from '../src/moteur/partie';

interface Point { x: number; y: number }

/** Ce qu'un joueur peut voir de la partie. */
export interface Vue extends Point {
  /** Part de vie restante, 0 à 1. */
  vie: number;
  niveau: number;
  temps: number;
  ennemis: (Point & { type: string; etat: string; viseX: number; viseY: number })[];
  cires: Point[];
  fioles: Point[];
  reverberes: (Point & { allume: boolean; progres: number })[];
}

export const voir = (p: Partie): Vue => ({
  x: p.joueur.x, y: p.joueur.y, vie: p.vie / p.stats.vieMax, niveau: p.niveau, temps: p.temps,
  ennemis: p.ennemis, cires: p.cires, fioles: p.fioles, reverberes: p.reverberes,
});

/**
 * moyen : esquive, ramasse, garde les fioles pour les mauvais moments. presse : fonce de lampe en lampe.
 * novice : lent, n'esquive rien, reste planté sous le réverbère — la référence de difficulté.
 * promeneur : un novice qui explore le quartier avant chaque lampe. curieux : pareil, mais il esquive.
 * immobile : ne bouge jamais. campeur : joue jusqu'au niveau 6, puis ne bouge plus. fuyard : court sans rien rallumer.
 */
export type Style = 'moyen' | 'presse' | 'novice' | 'promeneur' | 'curieux' | 'immobile' | 'campeur' | 'fuyard';

/** Pas de jeu entre deux décisions : un humain ne réagit pas à 60 Hz. */
export const REACTION: Record<Style, number> = { moyen: 9, presse: 9, novice: 18, promeneur: 14, curieux: 14, immobile: 60, campeur: 9, fuyard: 9 };

const NIVEAU_CAMPEUR = 6;
/** Jusqu'à quand on se promène avant de chercher la première, la deuxième, la troisième lampe (s). */
const PROMENADE = [25, 80, 140];
const DETOURS: Point[] = [
  { x: 1100, y: 2270 }, { x: 640, y: 1500 }, { x: 1590, y: 1560 }, { x: 910, y: 1010 }, { x: 1460, y: 700 }, { x: 1300, y: 1990 }, { x: 470, y: 1990 },
];
const ARRET: Entree = { x: 0, y: 0 };

/** Joueur automatique : sert à régler l'équilibrage et à jouer la vraie version dans le navigateur. */
export class Pilote {
  private readonly champ = new Champ(QUARTIER.largeur, QUARTIER.hauteur, QUARTIER.batiments, 40, 14);

  /** `detour` : par où commence la promenade. */
  constructor(private readonly style: Style, private detour = 0) {}

  decider(v: Vue): Entree {
    if (this.style === 'promeneur' || this.style === 'curieux') {
      const but = DETOURS[this.detour % DETOURS.length]!;
      if (Math.hypot(but.x - v.x, but.y - v.y) < 60) this.detour += 3;
      const flane = v.temps < (PROMENADE[v.reverberes.filter((r) => r.allume).length] ?? 0);
      if (flane) return this.viser({ ...v, reverberes: [{ ...but, allume: false, progres: 0 }] });
    }
    return this.viser(v);
  }

  private viser(v: Vue): Entree {
    const cible = v.reverberes
      .filter((r) => !r.allume)
      .sort((a, b) => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y))[0];
    if (!cible || this.style === 'immobile' || (this.style === 'campeur' && v.niveau >= NIVEAU_CAMPEUR)) return ARRET;
    const dc = Math.hypot(cible.x - v.x, cible.y - v.y);
    if (this.style === 'novice' || this.style === 'promeneur') return dc < 40 ? ARRET : this.vers(cible, v, 0, 0, 1);

    let fx = 0;
    let fy = 0;
    let pressants = 0;
    for (const e of v.ennemis) {
      if (e.etat === 'feinte') continue;
      const dx = v.x - e.x;
      const dy = v.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 75) pressants++;
      if (e.type === 'moucheur' && (e.etat === 'inspire' || e.etat === 'fonce') && d < 230) {
        // esquive perpendiculaire
        const s = Math.sign(e.viseX * dy - e.viseY * dx) || 1;
        fx += -e.viseY * s * 5;
        fy += e.viseX * s * 5;
      } else if (d < 95) {
        const w = Math.pow((95 - d) / 50, 2);
        fx += (dx / d) * w;
        fy += (dy / d) * w;
      }
    }

    const fiole = v.fioles.map((f) => ({ f, d: Math.hypot(f.x - v.x, f.y - v.y) })).sort((a, b) => a.d - b.d)[0];
    if (fiole && fiole.d < 160 && (pressants >= 4 || (v.vie < 0.4 && pressants >= 2))) return this.vers(fiole.f, v, fx * 0.3, fy * 0.3, 3);

    if (this.style !== 'fuyard' && dc < REVERBERE.rayonTenue - 8) {
      if (pressants === 0) return ARRET;
      const large = dc / REVERBERE.rayonTenue;
      return this.norme(fx + ((cible.x - v.x) / (dc || 1)) * large * large * 3, fy + ((cible.y - v.y) / (dc || 1)) * large * large * 3);
    }
    if (v.vie < 0.45 && this.style !== 'presse') {
      const refuge = v.reverberes.find((r) => r.allume && Math.hypot(r.x - v.x, r.y - v.y) < 500);
      if (refuge) return this.vers(refuge, v, fx, fy, 1.6);
    }
    const c = v.cires.map((c) => ({ c, d: Math.hypot(c.x - v.x, c.y - v.y) })).filter((c) => c.d > 60 && c.d < 190).sort((a, b) => a.d - b.d)[0];
    if (c) {
      fx += ((c.c.x - v.x) / c.d) * 0.8;
      fy += ((c.c.y - v.y) / c.d) * 0.8;
    }
    if (this.style === 'fuyard') {
      // tourner en rond dans le quartier, loin des lampes
      const a = Math.atan2(v.y - QUARTIER.hauteur / 2, v.x - QUARTIER.largeur / 2);
      return this.norme(fx - Math.sin(a) * 1.4, fy + Math.cos(a) * 1.4);
    }
    return this.vers(cible, v, fx, fy, dc < 240 ? 3 : 1.5);
  }

  private vers(but: Point, v: Vue, fx: number, fy: number, envie: number): Entree {
    const d = Math.hypot(but.x - v.x, but.y - v.y) || 1;
    const dir = { x: 0, y: 0 };
    this.champ.viser(but.x, but.y);
    if (d < 80 || !this.champ.direction(v.x, v.y, dir)) {
      dir.x = (but.x - v.x) / d;
      dir.y = (but.y - v.y) / d;
    }
    return this.norme(fx + dir.x * envie, fy + dir.y * envie);
  }

  private norme(x: number, y: number): Entree {
    const n = Math.hypot(x, y);
    return n < 0.05 ? ARRET : { x: x / n, y: y / n };
  }
}
