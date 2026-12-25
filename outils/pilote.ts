import { ARMES, IDS_ARMES } from '../src/donnees/armes';
import { estFelee, estOffre, estSavoir, type IdCarte } from '../src/donnees/ameliorations';
import type { IdBut } from '../src/donnees/buts';
import { FELEES } from '../src/donnees/felees';
import { DERNIERE } from '../src/donnees/derniere';
import { TRAIN } from '../src/donnees/fleaux';
import { QUARTIERS, REVERBERE, type Quartier } from '../src/donnees/quartier';
import { Champ } from '../src/moteur/champ';
import type { Danger, Entree, Larme } from '../src/moteur/types';
import type { Partie } from '../src/moteur/partie';
import { dansDanger } from '../src/moteur/veilleur';

interface Point { x: number; y: number }

/** Ce qu'un joueur peut voir de la partie. */
export interface Vue extends Point {
  /** Part de vie restante, 0 à 1. */
  vie: number;
  niveau: number;
  temps: number;
  ennemis: (Point & { type: string; etat: string; viseX: number; viseY: number; assiege: boolean })[];
  cires: Point[];
  fioles: Point[];
  reverberes: (Point & { allume: boolean; progres: number; reserve: number })[];
  coffrets: (Point & { pris: boolean })[];
  larmes: Pick<Larme, 'x' | 'y' | 'vx' | 'vy'>[];
  dangers: Danger[];
  /** Le gardien, ou la Mère. */
  veilleur: Point | null;
  /** Les fils des Jumelles qui balaient la rue. */
  fils: { x1: number; y1: number; x2: number; y2: number; vx: number; vy: number }[];
  /** La dernière nuit, quand tout est calme : le poteau vide. */
  poteau: Point | null;
  /** Ce que la nuit demande, quand ce n'est pas une ronde. */
  but: VueBut | null;
}

/** Le but de la nuit, tel qu'il se lit à l'écran. */
export interface VueBut extends Point {
  id: IdBut;
  etape: string;
  /** Vers où marche Lou. */
  vers: Point | null;
  jarre: Point | null;
  /** Les pies déjà attrapées, dans l'ordre des lampes. */
  prises: boolean[];
}

interface Cible extends Point {
  /** On y est, à cette distance. 0 : il faut marcher dessus. */
  rayon: number;
}

/** Où aller se tenir pour faire ce que la nuit demande. */
function cibleDe(v: Vue): Cible | null {
  const b = v.but;
  if (!b) return null;
  const { x, y } = b;
  if (b.id === 'chasse') {
    const restent = v.reverberes.map((r, i) => ({ x: r.x, y: r.y, allume: r.allume, rayon: b.prises[i] ? REVERBERE.rayonTenue : 0 })).filter((r) => !r.allume);
    // une flamme déjà tombée dans sa lampe d'abord, sinon la pie la plus proche
    return restent.sort((p, q) => q.rayon - p.rayon || Math.hypot(p.x - v.x, p.y - v.y) - Math.hypot(q.x - v.x, q.y - v.y))[0] ?? null;
  }
  if (b.id === 'escorte') {
    if (b.etape === 'noir') return { x, y, rayon: 62 };
    // un peu devant elle, entre la rue et sa lanterne
    const d = Math.hypot(b.vers!.x - x, b.vers!.y - y) || 1;
    return { x: x + ((b.vers!.x - x) / d) * 34, y: y + ((b.vers!.y - y) / d) * 34, rayon: 88 };
  }
  if (b.jarre) return { ...b.jarre, rayon: 0 };
  if (b.etape !== 'assaut') return { x, y, rayon: REVERBERE.rayonTenue };
  // se mettre entre la lampe et ce qui s'en approche le plus
  const pres = v.ennemis.filter((e) => e.assiege && Math.hypot(e.x - x, e.y - y) < 420).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y)).slice(0, 8);
  if (!pres.length) return { x, y, rayon: 90 };
  const cx = pres.reduce((s, e) => s + e.x, 0) / pres.length - x;
  const cy = pres.reduce((s, e) => s + e.y, 0) / pres.length - y;
  const n = Math.hypot(cx, cy) || 1;
  return { x: x + (cx / n) * 82, y: y + (cy / n) * 82, rayon: Math.hypot(v.x - x, v.y - y) > 300 ? 0 : 56 };
}

/** Un train qui approche se lit au sol, comme un coup annoncé. */
export const voiesChaudes = (p: Partie): Danger[] => (p.train?.rames ?? []).filter((r) => p.train!.alerte(r) > 0.35).map((r) => ({
  forme: 'couloir', genre: 'rail', x: 0, y: r.voie.c, r: p.quartier.largeur, demi: TRAIN.demi + 6, angle: 0, t: 1, delai: 2, degats: TRAIN.degats, frappe: false,
}));

export const voir = (p: Partie): Vue => ({
  x: p.joueur.x, y: p.joueur.y, vie: p.vie / p.stats.vieMax, niveau: p.niveau, temps: p.temps,
  ennemis: p.ennemis, cires: p.cires, fioles: p.fioles, reverberes: p.reverberes,
  coffrets: p.coffrets, larmes: p.larmes, dangers: [...p.dangers, ...voiesChaudes(p)], veilleur: (p.gardien ?? p.mere)?.e ?? null,
  fils: p.ennemis.filter((e) => e.lien && e.id < e.lien.id && (e.etat === 'balaie' || e.etat === 'tend'))
    .map((e) => ({ x1: e.x, y1: e.y, x2: e.lien!.x, y2: e.lien!.y, vx: e.viseX, vy: e.viseY })),
  poteau: p.apaisee ? DERNIERE.poteau : null,
  but: p.but && {
    id: p.but.id, etape: p.but.id === 'chasse' ? '' : p.but.etape, x: p.but.garde?.x ?? 0, y: p.but.garde?.y ?? 0,
    vers: p.but.id === 'escorte' ? p.but.but : null, jarre: p.but.id === 'siege' ? p.but.jarre : null,
    prises: p.but.id === 'chasse' ? p.but.pies.map((q) => q.etat === 'prise') : [],
  },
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
const PROMENADE = [25, 80, 150, 225, 310];
const DETOURS: Point[] = [
  { x: 1100, y: 2270 }, { x: 640, y: 1500 }, { x: 1590, y: 1560 }, { x: 910, y: 1010 }, { x: 1460, y: 700 }, { x: 1300, y: 1990 }, { x: 470, y: 1990 },
  { x: 2100, y: 1950 }, { x: 2480, y: 1480 }, { x: 2200, y: 900 },
];

/** Choix d'une carte par quelqu'un qui sait où il va : évoluer d'abord, puis garder ses armes à niveau. */
export function choisirCarte(p: Pick<Partie, 'choix' | 'niveaux'>, style: Style): IdCarte {
  if (style === 'novice' || style === 'promeneur') return p.choix[0]!;
  const n = p.niveaux;
  const note = (id: IdCarte): number => {
    if (estFelee(id)) return FELEES[id].effets.degats === 0.5 || FELEES[id].effets.cadence ? 11 : FELEES[id].niveaux ? 9 : 4;
    if (estSavoir(id)) return 13;
    if (estOffre(id)) return 0;
    const portees = IDS_ARMES.filter((a) => n[a] > 0).length;
    if (id in ARMES) return n[id] >= 5 ? 100 : n[id] > 0 ? 10 + n[id] : portees < 2 ? 9 : 5;
    // une arme de plus, ou plus aucune : cela dépend de ce qu'on porte déjà
    if (id === 'bandouliere') return portees > 2 ? 12 : 7;
    if (id === 'poches' && n.poches === 0) return portees < 2 ? 9 : 3;
    return IDS_ARMES.some((a) => n[a] > 0 && ARMES[a].evolution.avec === id) && n[id] === 0 ? 12 : n[id] > 0 ? 8 : 6;
  };
  return [...p.choix].sort((a, b) => note(b) - note(a))[0]!;
}
const ARRET: Entree = { x: 0, y: 0 };

/** Joueur automatique : sert à régler l'équilibrage et à jouer la vraie version dans le navigateur. */
export class Pilote {
  private readonly champ: Champ;
  private readonly detours: Point[];

  /** `detour` : par où commence la promenade. */
  constructor(private readonly style: Style, private detour = 0, private readonly q: Quartier = QUARTIERS.cendres) {
    this.champ = new Champ(q.largeur, q.hauteur, [...q.batiments, ...(q.eaux ?? [])], 40, 14);
    this.detours = q.id === 'cendres' ? DETOURS : [q.depart, ...q.reverberes, ...q.porches];
  }

  decider(v: Vue): Entree {
    if (v.poteau) return Math.hypot(v.poteau.x - v.x, v.poteau.y - v.y) < 30 ? ARRET : this.vers(v.poteau, v, 0, 0, 1);
    if (this.style === 'promeneur' || this.style === 'curieux') {
      const but = this.detours[this.detour % this.detours.length]!;
      if (Math.hypot(but.x - v.x, but.y - v.y) < 60) this.detour += 3;
      const flane = v.temps < (PROMENADE[v.reverberes.filter((r) => r.allume).length] ?? 0);
      if (flane && !v.but) return this.viser({ ...v, reverberes: [{ ...but, allume: false, progres: 0, reserve: 0 }] });
    }
    return this.viser(v);
  }

  /** Quitter une marque au sol. `retard` : le temps de la voir (s). */
  private esquiver(v: Vue, retard: number): Entree | null {
    let fx = 0;
    let fy = 0;
    for (const d of v.dangers) {
      if (d.frappe || d.t < retard || !dansDanger(d, v.x, v.y, 16)) continue;
      const dx = v.x - d.x;
      const dy = v.y - d.y;
      const n = Math.hypot(dx, dy) || 1;
      if (d.forme === 'anneau') {
        // par où c'est le plus court : dedans ou dehors
        const s = n - d.demi < d.r - n ? -1 : 1;
        fx += (dx / n) * s;
        fy += (dy / n) * s;
      } else if (d.forme === 'couloir') {
        const s = dy * Math.cos(d.angle) - dx * Math.sin(d.angle) >= 0 ? 1 : -1;
        fx -= Math.sin(d.angle) * s;
        fy += Math.cos(d.angle) * s;
      } else if (d.forme === 'rond') {
        fx += dx / n;
        fy += dy / n;
      } else {
        const s = Math.sin(Math.atan2(dy, dx) - d.angle) >= 0 ? 1 : -1;
        fx += -Math.sin(d.angle) * s + (dx / n) * 0.35;
        fy += Math.cos(d.angle) * s + (dy / n) * 0.35;
      }
    }
    for (const f of v.fils) {
      // courir le long du fil, vers le bout le plus proche
      const px = -f.vy;
      const py = f.vx;
      const lat = (v.x - (f.x1 + f.x2) / 2) * px + (v.y - (f.y1 + f.y2) / 2) * py;
      const devant = (v.x - (f.x1 + f.x2) / 2) * f.vx + (v.y - (f.y1 + f.y2) / 2) * f.vy;
      if (Math.abs(lat) > 125 || devant < -14 || devant > 230) continue;
      const s = lat >= 0 ? 1 : -1;
      fx += px * s + f.vx * 0.5;
      fy += py * s + f.vy * 0.5;
    }
    if (!fx && !fy) return null;
    const e = this.norme(fx, fy);
    // acculé à un mur ou à l'eau : le longer
    if (!this.champ.estBloque(v.x + e.x * 34, v.y + e.y * 34)) return e;
    const cotes = [{ x: -e.y, y: e.x }, { x: e.y, y: -e.x }].filter((q) => !this.champ.estBloque(v.x + q.x * 34, v.y + q.y * 34));
    return cotes[0] ?? { x: -e.x, y: -e.y };
  }

  private viser(v: Vue): Entree {
    const lent = this.style === 'novice' || this.style === 'promeneur';
    if (this.style !== 'immobile') {
      const e = this.esquiver(v, lent ? 0.45 : 0.15);
      if (e) return e;
    }
    if (v.veilleur && this.style !== 'immobile' && this.style !== 'campeur') return this.combattre(v, lent);
    const cible: Cible | undefined = cibleDe(v) ?? v.reverberes
      .filter((r) => !r.allume)
      .sort((a, b) => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y))
      .map((r) => ({ x: r.x, y: r.y, rayon: REVERBERE.rayonTenue }))[0];
    const coffret = this.style === 'curieux' || this.style === 'promeneur' ? v.coffrets.find((c) => !c.pris && Math.hypot(c.x - v.x, c.y - v.y) < 480) : undefined;
    if (!cible || this.style === 'immobile' || (this.style === 'campeur' && v.niveau >= NIVEAU_CAMPEUR)) return ARRET;
    const dc = Math.hypot(cible.x - v.x, cible.y - v.y);
    if (lent) return coffret && !v.reverberes.some((r) => r.progres > 0 && !r.allume) ? this.vers(coffret, v, 0, 0, 1) : dc < Math.min(40, cible.rayon) ? ARRET : this.vers(cible, v, 0, 0, 1);

    let fx = 0;
    let fy = 0;
    let pressants = 0;
    for (const l of v.larmes) {
      const dx = v.x - l.x;
      const dy = v.y - l.y;
      if (Math.hypot(dx, dy) > 90 || dx * l.vx + dy * l.vy < 0) continue;
      const s = Math.sign(l.vx * dy - l.vy * dx) || 1;
      fx += (-l.vy / 112) * s * 1.6;
      fy += (l.vx / 112) * s * 1.6;
    }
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

    if (this.style !== 'fuyard' && dc < cible.rayon - 8) {
      if (pressants === 0) return ARRET;
      const large = dc / cible.rayon;
      return this.norme(fx + ((cible.x - v.x) / (dc || 1)) * large * large * 3, fy + ((cible.y - v.y) / (dc || 1)) * large * large * 3);
    }
    if (v.vie < 0.45 && this.style !== 'presse') {
      const refuge = v.reverberes.find((r) => r.allume && r.reserve > 1 && Math.hypot(r.x - v.x, r.y - v.y) < 500);
      if (refuge) return this.vers(refuge, v, fx, fy, 1.6);
    }
    if (coffret) return this.vers(coffret, v, fx, fy, 1.5);
    const c = v.cires.map((c) => ({ c, d: Math.hypot(c.x - v.x, c.y - v.y) })).filter((c) => c.d > 60 && c.d < 190).sort((a, b) => a.d - b.d)[0];
    if (c) {
      fx += ((c.c.x - v.x) / c.d) * 0.8;
      fy += ((c.c.y - v.y) / c.d) * 0.8;
    }
    if (this.style === 'fuyard') {
      // tourner en rond dans le quartier, loin des lampes
      const a = Math.atan2(v.y - this.q.hauteur / 2, v.x - this.q.largeur / 2);
      return this.norme(fx - Math.sin(a) * 1.4, fy + Math.cos(a) * 1.4);
    }
    return this.vers(cible, v, fx, fy, dc < 240 ? 3 : 1.5);
  }

  /** Face au Veilleur : tourner autour de lui à bonne distance ; un joueur lent se contente de rester à portée. */
  private combattre(v: Vue, lent: boolean): Entree {
    const b = v.veilleur!;
    const dx = v.x - b.x;
    const dy = v.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > 260) return this.vers(b, v, 0, 0, 1);
    if (lent) return d < 90 ? this.norme(dx, dy) : d > 150 ? this.norme(-dx, -dy) : ARRET;
    let fx = (dx / d) * (d < 120 ? 1.6 : d > 165 ? -0.9 : 0) - (dy / d) * 0.8;
    let fy = (dy / d) * (d < 120 ? 1.6 : d > 165 ? -0.9 : 0) + (dx / d) * 0.8;
    for (const e of v.ennemis) {
      const ex = v.x - e.x;
      const ey = v.y - e.y;
      const n = Math.hypot(ex, ey) || 1;
      if (e === (b as unknown) || e.etat === 'feinte' || n > 80) continue;
      fx += (ex / n) * 0.7;
      fy += (ey / n) * 0.7;
    }
    // ne pas s'enfermer contre un mur
    if (this.champ.estBloque(v.x + fx * 50, v.y + fy * 50)) return this.norme(-fy, fx);
    return this.norme(fx, fy);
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
