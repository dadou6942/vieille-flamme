import { GARDIEN } from '../donnees/ennemis';
import { BOURDON, CHEF, PASSEUR, TAILLEUSE } from '../donnees/gardiens';
import type { Partie } from './partie';
import type { Danger, Ennemi, Grand } from './types';

const T = Math.PI * 2;

interface Ronde {
  entree: number;
  phases: readonly number[];
  repos: readonly number[];
}
type Marque = Omit<Danger, 't' | 'frappe' | 'x' | 'y'> & { x?: number; y?: number };

/** Entre deux phases : il se tait un instant, et des petites sortent autour de lui. */
export function seRefermer(p: Partie, e: Ennemi, phase: number): void {
  const R = GARDIEN.releve;
  for (let i = 0; i < R.nombre; i++) {
    const a = (i / R.nombre) * T;
    p.naitrePetite(e.x + Math.cos(a) * R.rayon, e.y + Math.sin(a) * R.rayon);
  }
  p.evenements.push({ type: 'phase', phase, x: e.x, y: e.y });
}

/** Ce que les gardiens ont en commun : une ronde vers toi, un repos, un geste. Chacun apporte ses gestes. */
abstract class Meneur<G extends string> implements Grand {
  geste: G | 'entree' | 'marche' | 'releve' = 'entree';
  t = 0;
  duree: number;
  cache = false;
  echo = false;
  protected repos = 0.7;
  private dernier = 'entree';
  private phaseVue = 1;

  constructor(readonly e: Ennemi, protected readonly p: Partie, private readonly ronde: Ronde) {
    this.duree = ronde.entree;
  }

  get phase(): number {
    const part = this.e.vie / this.e.vieMax;
    return 1 + this.ronde.phases.filter((s) => part <= s).length;
  }

  get intouchable(): boolean {
    return this.geste === 'entree' || this.geste === 'releve' || this.cache || (!this.echo && this.phase > this.phaseVue);
  }

  get plancher(): number {
    return this.echo ? -Infinity : (this.ronde.phases[this.phaseVue - 1] ?? 0) * this.e.vieMax;
  }

  avancer(dt: number, dx: number, dy: number, d: number): boolean {
    this.t += dt;
    if (!this.echo && this.geste === 'marche' && this.phase > this.phaseVue) {
      // il finit son geste, puis se referme
      this.phaseVue = this.phase;
      this.geste = 'releve';
      this.t = 0;
      this.duree = GARDIEN.releve.duree;
      seRefermer(this.p, this.e, this.phase);
      return true;
    }
    if (this.geste === 'marche') {
      this.repos -= dt;
      if (this.repos > 0 || d > 480) return false;
      const possibles = this.possibles(d);
      const neufs = possibles.filter((g) => g !== this.dernier);
      const g = this.p.alea.tirer(neufs.length ? neufs : possibles, 1)[0]!;
      this.geste = g;
      this.t = 0;
      this.e.dirX = dx;
      this.lancer(g, dx, dy, d);
      this.p.evenements.push({ type: 'geste', geste: g, x: this.e.x, y: this.e.y });
      return true;
    }
    this.pendant(dt, dx, dy);
    if (this.t < this.duree) return true;
    this.dernier = this.geste;
    this.geste = 'marche';
    this.repos = this.ronde.repos[this.phase - 1]!;
    return false;
  }

  /** Valeur propre à la phase en cours. */
  protected de<V>(v: readonly V[]): V {
    return v[Math.min(this.phase, v.length) - 1]!;
  }

  protected marquer(d: Marque): void {
    this.p.annoncer({ x: this.e.x, y: this.e.y, ...d });
  }

  protected appeler(n: number): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * T;
      this.p.faireNaitre(i === 0 && this.phase === 3 ? 'veuve' : 'rampant', this.e.x + Math.cos(a) * 85, this.e.y + Math.sin(a) * 85);
    }
  }

  protected abstract possibles(d: number): G[];
  protected abstract lancer(g: G, dx: number, dy: number, d: number): void;
  protected pendant(_dt: number, _dx: number, _dy: number): void {}
}

export class Passeur extends Meneur<'rame' | 'nasse' | 'plonge' | 'vagues'> {
  constructor(e: Ennemi, p: Partie) {
    super(e, p, PASSEUR);
  }

  protected possibles(d: number): ('rame' | 'nasse' | 'plonge' | 'vagues')[] {
    return [...(['rame', 'nasse'] as const), ...(d > 190 || this.phase > 1 ? (['plonge'] as const) : []), ...(d < 270 ? (['vagues'] as const) : [])];
  }

  protected lancer(g: 'rame' | 'nasse' | 'plonge' | 'vagues', dx: number, dy: number): void {
    const { joueur: j, alea } = this.p;
    const vers = Math.atan2(dy, dx);
    if (g === 'rame') {
      const R = PASSEUR.rame;
      const n = this.de(R.nombre);
      const abattre = (dans: number, decalage: number): void => {
        for (let i = 0; i < n; i++) this.marquer({ forme: 'couloir', r: R.portee, demi: R.demi, angle: vers + (i - (n - 1) / 2 + decalage) * R.ecart, delai: R.preavis, dans, degats: R.degats });
      };
      abattre(0, 0);
      if (this.phase === 3) abattre(R.reprise, 0.5);
      this.duree = R.preavis + (this.phase === 3 ? R.reprise : 0) + 0.45;
    } else if (g === 'nasse') {
      const N = PASSEUR.nasse;
      const x = j.x + j.vx * 0.25;
      const y = j.y + j.vy * 0.25;
      // l'issue ne regarde jamais le Passeur
      const issue = vers + alea.entre(-1.3, 1.3);
      const trous = this.de(N.trous);
      for (let i = 0; i < N.places - trous; i++) {
        const a = issue + ((i + (trous + 1) / 2) / N.places) * T;
        this.marquer({ forme: 'rond', genre: 'main', x: x + Math.cos(a) * N.cercle, y: y + Math.sin(a) * N.cercle, r: N.rayon, angle: 0, demi: 0, delai: N.preavis, degats: N.degats });
      }
      this.marquer({ forme: 'rond', genre: 'main', x, y, r: N.cercle - N.rayon + 14, angle: 0, demi: 0, delai: N.preavis, dans: N.coeur, degats: N.degats });
      this.duree = N.preavis + N.coeur + 0.3;
    } else if (g === 'vagues') {
      const V = PASSEUR.vagues;
      const n = this.de(V.nombre);
      for (let i = 0; i < n; i++) {
        const dedans = V.depart + i * V.largeur;
        this.marquer({ forme: 'anneau', r: dedans + V.largeur, demi: dedans, angle: 0, delai: V.preavis, dans: i * V.intervalle, degats: V.degats });
      }
      this.duree = V.preavis + n * V.intervalle;
    } else {
      this.cache = true;
      this.duree = PASSEUR.plonge.dessous + PASSEUR.plonge.preavis + 0.5;
      this.p.evenements.push({ type: 'plongeon', x: this.e.x, y: this.e.y });
    }
  }

  protected override pendant(): void {
    if (this.geste !== 'plonge') return;
    const P = PASSEUR.plonge;
    const j = this.p.joueur;
    if (this.cache && this.t >= P.dessous && this.e.vieMax) {
      // il a glissé sous les pavés jusqu'à toi
      const { x, y } = this.p.placeLibre(j.x, j.y, 26);
      this.e.x = this.e.ox = x;
      this.e.y = this.e.oy = y;
      this.cache = false;
      this.marquer({ forme: 'rond', r: P.rayon, angle: 0, demi: 0, delai: P.preavis, degats: P.degats });
    }
  }

  /** Il remonte peu à peu. */
  get leve(): number {
    if (this.geste !== 'plonge') return 1;
    const P = PASSEUR.plonge;
    return this.cache ? Math.max(0, 1 - this.t / 0.45) : Math.min(1, 0.12 + (this.t - P.dessous) / P.preavis);
  }
}

export class Chef extends Meneur<'sifflet' | 'aiguille' | 'quai' | 'appel'> {
  constructor(e: Ennemi, p: Partie) {
    super(e, p, CHEF);
  }

  protected possibles(d: number): ('sifflet' | 'aiguille' | 'quai' | 'appel')[] {
    return [...(['sifflet', 'quai'] as const), ...(d < 270 ? (['aiguille'] as const) : []), ...(this.phase > 1 ? (['appel'] as const) : [])];
  }

  protected lancer(g: 'sifflet' | 'aiguille' | 'quai' | 'appel', dx: number, dy: number): void {
    const { joueur: j, alea } = this.p;
    const vers = Math.atan2(dy, dx);
    if (g === 'sifflet') {
      const S = CHEF.sifflet;
      const n = this.de(S.nombre);
      const base = alea.entre(0, T);
      for (let i = 0; i < n; i++) {
        // chaque voie passe par là où tu seras
        const a = base + (i / n) * Math.PI + alea.entre(-0.15, 0.15);
        const x = j.x + j.vx * 0.3 * i;
        const y = j.y + j.vy * 0.3 * i;
        this.marquer({ forme: 'couloir', genre: 'rail', x: x - Math.cos(a) * S.longueur, y: y - Math.sin(a) * S.longueur, r: S.longueur * 2, demi: S.demi, angle: a, delai: S.preavis, dans: i * S.intervalle, degats: S.degats });
      }
      this.duree = S.preavis + (n - 1) * S.intervalle + 0.4;
    } else if (g === 'aiguille') {
      const A = CHEF.aiguille;
      const pas = this.de(A.pas);
      const sens = alea.suivant() < 0.5 ? -1 : 1;
      // elle part derrière lui, et fait un tour ; en colère, il y a la petite et la grande
      for (let i = 0; i < A.crans; i++) {
        const a = vers + sens * ((i / A.crans) * T + Math.PI / 2);
        for (const s of this.phase === 3 ? [0, Math.PI] : [0]) {
          if (s && i >= A.crans / 2) continue;
          this.marquer({ forme: 'couloir', r: A.portee, demi: A.demi, angle: a + s, delai: A.preavis, dans: i * pas, degats: A.degats });
        }
      }
      this.duree = A.preavis + A.crans * pas + 0.2;
    } else if (g === 'quai') {
      const Q = CHEF.quai;
      const a = vers + Math.PI / 2;
      // la ligne passe sous tes pieds ; un seul côté est dangereux
      const s = alea.suivant() < 0.5 ? -1 : 1;
      this.marquer({
        forme: 'couloir', genre: 'quai',
        x: j.x - Math.cos(a) * Q.longueur + Math.cos(vers) * s * Q.largeur * 0.78, y: j.y - Math.sin(a) * Q.longueur + Math.sin(vers) * s * Q.largeur * 0.78,
        r: Q.longueur * 2, demi: Q.largeur, angle: a, delai: Q.preavis, degats: Q.degats,
      });
      this.duree = Q.preavis + 0.4;
    } else {
      this.duree = CHEF.appel.duree;
      this.appeler(this.de(CHEF.appel.nombre));
    }
  }
}

export class GrandBourdon extends Meneur<'glas' | 'bond' | 'tessons' | 'repons'> {
  constructor(e: Ennemi, p: Partie) {
    super(e, p, BOURDON);
  }

  protected possibles(d: number): ('glas' | 'bond' | 'tessons' | 'repons')[] {
    return [...(['bond', 'tessons'] as const), ...(d < 290 ? (['glas', 'glas'] as const) : []), ...(this.phase > 1 && this.p.bourdons ? (['repons'] as const) : [])];
  }

  protected lancer(g: 'glas' | 'bond' | 'tessons' | 'repons', dx: number, dy: number): void {
    if (g === 'glas') {
      const G = BOURDON.glas;
      const coups = this.de(G.coups);
      for (let k = 0; k < coups; k++) {
        for (let i = k % 2; i < G.anneaux; i += 2) {
          this.marquer({ forme: 'anneau', r: 30 + (i + 1) * G.largeur, demi: 30 + i * G.largeur, angle: 0, delai: G.preavis, dans: k * G.intervalle, degats: G.degats });
        }
      }
      this.duree = G.preavis + (coups - 1) * G.intervalle + 0.3;
    } else if (g === 'tessons') {
      const E = BOURDON.tessons;
      const vers = Math.atan2(dy, dx);
      const jeter = (dans: number, decalage: number): void => {
        for (let i = 0; i < E.nombre; i++) this.marquer({ forme: 'cone', r: E.portee, demi: E.demi, angle: vers + ((i + decalage) / E.nombre) * T, delai: E.preavis, dans, degats: E.degats });
      };
      jeter(0, 0);
      if (this.phase > 1) jeter(E.reprise, 0.5);
      this.duree = E.preavis + (this.phase > 1 ? E.reprise : 0) + 0.4;
    } else if (g === 'bond') {
      this.cache = true;
      this.duree = BOURDON.bond.air + BOURDON.bond.preavis + 0.5;
    } else {
      this.duree = BOURDON.repons.duree;
      for (const c of this.p.bourdons!.cloches) if (Math.hypot(c.x - this.e.x, c.y - this.e.y) < BOURDON.repons.portee && c.repos <= 0) this.p.bourdons!.repondre(c);
      this.appeler(this.phase === 3 ? 9 : 6);
    }
  }

  private pose = false;

  protected override pendant(): void {
    if (this.geste !== 'bond') return;
    const B = BOURDON.bond;
    if (!this.pose && this.t >= B.air * 0.5) {
      this.pose = true;
      const j = this.p.joueur;
      const { x, y } = this.p.placeLibre(j.x + j.vx * 0.2, j.y + j.vy * 0.2, 30);
      this.e.x = this.e.ox = x;
      this.e.y = this.e.oy = y;
      const delai = B.air * 0.5 + B.preavis;
      this.marquer({ forme: 'rond', r: B.rayon, angle: 0, demi: 0, delai, degats: B.degats });
      if (this.phase > 1) this.marquer({ forme: 'anneau', r: B.rayon + B.souffle, demi: B.rayon, angle: 0, delai: B.preavis * 0.7, dans: delai - B.preavis * 0.7 + 0.5, degats: B.degats * 0.7 });
    }
    if (this.cache && this.t >= B.air + B.preavis - 0.12) this.cache = false;
    if (this.t >= this.duree) this.pose = false;
  }

  /** Hauteur du saut (unités) : il monte, puis retombe d'un coup. */
  get altitude(): number {
    if (this.geste !== 'bond') return 0;
    const B = BOURDON.bond;
    const fin = B.air + B.preavis;
    if (this.t < B.air * 0.5) return 700 * (this.t / (B.air * 0.5)) ** 2;
    if (this.t > fin) return 0;
    return 700 * Math.min(1, (fin - this.t) / 0.22);
  }
}

export class Tailleuse extends Meneur<'taille' | 'ronces' | 'semis' | 'haie'> {
  constructor(e: Ennemi, p: Partie) {
    super(e, p, TAILLEUSE);
  }

  protected possibles(d: number): ('taille' | 'ronces' | 'semis' | 'haie')[] {
    return [...(d < TAILLEUSE.taille.proche ? (['taille', 'taille'] as const) : []), ...(['ronces', 'semis'] as const), ...(this.phase > 1 && d < 290 ? (['haie'] as const) : [])];
  }

  protected lancer(g: 'taille' | 'ronces' | 'semis' | 'haie', dx: number, dy: number): void {
    const { joueur: j, alea } = this.p;
    const vers = Math.atan2(dy, dx);
    if (g === 'taille') {
      const C = TAILLEUSE.taille;
      const s = alea.suivant() < 0.5 ? -1 : 1;
      this.marquer({ forme: 'cone', r: C.portee, demi: C.demi, angle: vers + s * C.ecart, delai: C.preavis, degats: C.degats });
      this.marquer({ forme: 'cone', r: C.portee, demi: C.demi, angle: vers - s * C.ecart, delai: C.preavis, dans: C.reprise, degats: C.degats });
      if (this.phase === 3) this.marquer({ forme: 'couloir', r: C.portee * 1.6, demi: 32, angle: vers, delai: C.preavis, dans: C.reprise * 2, degats: C.degats });
      this.duree = C.preavis + C.reprise * (this.phase === 3 ? 2 : 1) + 0.4;
    } else if (g === 'ronces') {
      const R = TAILLEUSE.ronces;
      const n = this.de(R.nombre);
      const lever = (dans: number, decalage: number): void => {
        for (let i = 0; i < n; i++) this.marquer({ forme: 'couloir', genre: 'ronce', r: R.longueur, demi: R.demi, angle: vers + ((i + decalage) / n) * T, delai: R.preavis, dans, degats: R.degats });
      };
      lever(0, 0);
      if (this.phase > 1) lever(R.reprise, 0.5);
      this.duree = R.preavis + (this.phase > 1 ? R.reprise : 0) + 0.4;
    } else if (g === 'semis') {
      const S = TAILLEUSE.semis;
      const n = this.de(S.nombre);
      for (let i = 0; i < n; i++) {
        const a = alea.entre(0, T);
        const d = i === 0 ? 0 : S.autour * Math.sqrt(alea.suivant());
        this.marquer({ forme: 'rond', genre: 'ronce', x: j.x + j.vx * 0.4 + Math.cos(a) * d, y: j.y + j.vy * 0.4 + Math.sin(a) * d, r: S.rayon, angle: 0, demi: 0, delai: S.preavis, dans: i * S.intervalle, degats: S.degats });
      }
      this.duree = S.preavis + n * S.intervalle + 0.2;
    } else {
      const H = TAILLEUSE.haie;
      this.marquer({ forme: 'anneau', genre: 'ronce', r: H.dehors, demi: H.dedans, angle: 0, delai: H.preavis, degats: H.degats });
      this.duree = H.preavis + 0.4;
    }
  }
}
