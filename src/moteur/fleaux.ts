import { NUEE } from '../donnees/ennemis';
import { BOURDONS, MAREE, STATUES, TRAIN } from '../donnees/fleaux';
import { JOUEUR } from '../donnees/lampiste';
import type { Voie } from '../donnees/quartier';
import { borner, melanger, sortirDuRond, vueLibre, type Rect } from './geometrie';
import type { Partie } from './partie';
import type { Ennemi } from './types';

/* Ce que chaque quartier fait à ceux qui passent. Tout s'annonce, et rien ne frappe qui tient une lampe. */

/** Distance d'un point au rectangle le plus proche. 0 dedans. */
export function distanceAux(rects: readonly Rect[], x: number, y: number): number {
  let d = Infinity;
  for (const r of rects) d = Math.min(d, Math.hypot(x - borner(x, r.x, r.x + r.l), y - borner(y, r.y, r.y + r.h)));
  return d;
}

/** Les Canaux : l'eau respire. Haute, elle couvre les quais. */
export class Maree {
  /** 0 = dans son lit, 1 = sur les quais. */
  niveau = 0;
  private presence = 0;
  private repos = 0;
  private annoncee = -1;

  constructor(private readonly p: Partie, private readonly eaux: readonly Rect[], private readonly ponts: readonly Rect[]) {}

  /** 0 → 1 : l'eau va monter. */
  get annonce(): number {
    const t = this.instant;
    return t < 0 && t > -MAREE.annonce ? 1 + t / MAREE.annonce : 0;
  }

  /** Temps depuis la dernière montée ; négatif juste avant la prochaine. */
  private get instant(): number {
    const u = this.p.temps - MAREE.premier;
    if (u < 0) return u;
    const t = u % MAREE.periode;
    return t > MAREE.periode - MAREE.annonce ? t - MAREE.periode : t;
  }

  /** A-t-on les pieds dans l'eau ? Les ponts, eux, restent au sec. */
  noye(x: number, y: number): boolean {
    if (this.niveau <= 0.02 || this.surPont(x, y)) return false;
    return distanceAux(this.eaux, x, y) < MAREE.berge * this.niveau;
  }

  private surPont(x: number, y: number): boolean {
    return this.ponts.some((q) => x > q.x && x < q.x + q.l && y > q.y && y < q.y + q.h);
  }

  avancer(dt: number): void {
    const M = MAREE;
    const t = this.instant;
    const cycle = Math.floor((this.p.temps - M.premier + M.annonce) / M.periode);
    if (t < 0 && t > -M.annonce && this.annoncee !== cycle) {
      this.annoncee = cycle;
      this.p.evenements.push({ type: 'maree' });
    }
    this.niveau = t < 0 ? 0 : t < M.montee ? t / M.montee : t < M.montee + M.haute ? 1 : Math.max(0, 1 - (t - M.montee - M.haute) / M.descente);
    this.niveau = this.niveau * this.niveau * (3 - 2 * this.niveau);

    const j = this.p.joueur;
    this.repos -= dt;
    const haute = this.noye(j.x, j.y);
    const pres = haute || (distanceAux(this.eaux, j.x, j.y) < M.bord && !this.surPont(j.x, j.y));
    if (!pres || this.p.protege) {
      this.presence = 0;
      return;
    }
    this.presence += dt;
    const k = haute ? 1 : 0;
    if (this.presence < M.patience[k]! || this.repos > 0) return;
    this.repos = M.intervalle[k]!;
    const x = j.x + j.vx * 0.3;
    const y = j.y + j.vy * 0.3;
    this.p.annoncer({ forme: 'rond', genre: 'main', x, y, r: M.main.rayon, angle: 0, demi: 0, delai: M.main.preavis, degats: M.main.degats, ombres: M.main.ombres });
    this.p.evenements.push({ type: 'main', x, y });
  }
}

export interface Rame {
  voie: Voie;
  /** Prochain passage (s), et position de l'avant du train, ou null s'il n'est pas là. */
  prochain: number;
  tete: number | null;
  annonce: boolean;
  touche: boolean;
}

/** La Gare morte : le train passe, qu'il y ait quelqu'un ou non. */
export class Train {
  readonly rames: Rame[];

  constructor(private readonly p: Partie, voies: readonly Voie[], private readonly etendue: { x: number; y: number }) {
    this.rames = voies.map((voie, i) => ({ voie, prochain: TRAIN.premier + (i * TRAIN.periode) / voies.length, tete: null, annonce: false, touche: false }));
  }

  /** On n'entend que la voie d'à côté. */
  private annoncer(type: 'sifflet' | 'train', v: Voie): void {
    const { x, y } = this.p.joueur;
    if (Math.abs((v.axe === 'x' ? y : x) - v.c) > TRAIN.audible) return;
    this.p.evenements.push(v.axe === 'x' ? { type, x, y: v.c } : { type, x: v.c, y });
  }

  /** 0 → 1 : les rails chantent. */
  alerte(r: Rame): number {
    return r.tete !== null ? 1 : r.annonce ? borner(1 - (r.prochain - this.p.temps) / TRAIN.annonce, 0.01, 1) : 0;
  }

  avancer(dt: number): void {
    const { joueur: j, temps, ennemis } = this.p;
    const X = TRAIN;
    for (const r of this.rames) {
      const enX = r.voie.axe === 'x';
      const long = enX ? this.etendue.x : this.etendue.y;
      if (r.tete === null) {
        if (!r.annonce && temps > r.prochain - X.annonce) {
          r.annonce = true;
          this.annoncer('sifflet', r.voie);
        }
        if (temps < r.prochain) continue;
        r.tete = 0;
        r.touche = false;
        r.prochain += X.periode;
        this.annoncer('train', r.voie);
      }
      r.tete += X.vitesse * dt;
      if (r.tete - X.longueur > long) {
        r.tete = null;
        r.annonce = false;
        continue;
      }
      const avant = r.voie.sens > 0 ? r.tete : long - r.tete;
      const [a, b] = r.voie.sens > 0 ? [avant - X.longueur, avant] : [avant, avant + X.longueur];
      const pris = (x: number, y: number, marge: number): boolean => {
        const u = enX ? x : y;
        return Math.abs((enX ? y : x) - r.voie.c) < X.demi + marge && u > a - 20 && u < b + 20;
      };
      for (const e of ennemis) {
        if (e.mort || !pris(e.x, e.y, 8)) continue;
        if (e.maitre) {
          if (e.choc > 0.9) continue;
          this.p.blesser(e, X.grands * dt * 8, true, true);
        } else this.p.blesser(e, X.ombres, true, true);
      }
      if (!pris(j.x, j.y, JOUEUR.rayon)) continue;
      if (!r.touche) {
        r.touche = true;
        if (this.p.toucher(X.degats, enX ? j.x - r.voie.sens * 30 : r.voie.c, enX ? r.voie.c : j.y - r.voie.sens * 30)) this.p.bilan.coupsDeRue++;
      }
      // le train ne s'arrête pas : il jette de côté
      const cote = (enX ? j.y : j.x) >= r.voie.c ? 1 : -1;
      if (enX) j.y = r.voie.c + cote * (X.demi + JOUEUR.rayon + 2);
      else j.x = r.voie.c + cote * (X.demi + JOUEUR.rayon + 2);
    }
  }
}

export interface ClocheTombee {
  x: number;
  y: number;
  r: number;
  /** Ombres tombées près d'elle depuis sa dernière réponse. */
  entendu: number;
  repos: number;
  /** Elle vibre (1 → 0). */
  vibre: number;
}

/** Le Champ des cloches : chaque ombre qui tombe les fait frémir. */
export class Bourdons {
  readonly cloches: ClocheTombee[];

  constructor(private readonly p: Partie, ronds: readonly { x: number; y: number; r: number }[]) {
    this.cloches = ronds.map(({ x, y, r }) => ({ x, y, r, entendu: 0, repos: 0, vibre: 0 }));
  }

  entendre(e: Ennemi): void {
    const B = BOURDONS;
    for (const c of this.cloches) {
      if (c.repos > 0 || Math.hypot(c.x - e.x, c.y - e.y) > B.ecoute) continue;
      c.entendu += e.petite ? NUEE.poids : e.type === 'rampant' ? 1 : 2;
      c.vibre = 1;
      if (c.entendu >= B.seuil) this.repondre(c);
    }
  }

  repondre(c: ClocheTombee): void {
    const B = BOURDONS;
    c.entendu = 0;
    c.repos = B.repos;
    this.p.annoncer({ forme: 'rond', genre: 'cloche', x: c.x, y: c.y, r: B.rayon, angle: 0, demi: 0, delai: B.preavis, degats: B.degats, ombres: B.ombres, recul: B.recul });
    this.p.evenements.push({ type: 'frisson', x: c.x, y: c.y });
  }

  avancer(dt: number): void {
    for (const c of this.cloches) {
      c.repos = Math.max(0, c.repos - dt);
      c.vibre = Math.max(0, c.vibre - dt * (c.repos > BOURDONS.repos - BOURDONS.preavis ? 0 : 1.6));
    }
  }
}

export interface Statue {
  x: number;
  y: number;
  ox: number;
  oy: number;
  /** Son socle. */
  x0: number;
  y0: number;
  /** Vers où elle est tournée. */
  sens: number;
  angle: number;
  repos: number;
  /** Elle lève le bras (0 → 1). */
  geste: number;
  /** Elle a bougé pendant ce pas. */
  marche: boolean;
}

/** Les Hauts Jardins : elles ne bougent que hors de ta lumière. */
export class Statues {
  readonly statues: Statue[];
  private entendue = 0;

  constructor(private readonly p: Partie, socles: readonly { x: number; y: number }[]) {
    this.statues = socles.map(({ x, y }) => ({ x, y, ox: x, oy: y, x0: x, y0: y, sens: 1, angle: Math.PI / 2, repos: STATUES.premier, geste: 0, marche: false }));
  }

  avancer(dt: number): void {
    const S = STATUES;
    const { joueur: j, stats, obstacles, reverberes } = this.p;
    this.entendue -= dt;
    // les plus proches viennent, les autres rentrent
    const loin = this.statues.map((s) => Math.hypot(j.x - s.x, j.y - s.y)).sort((a, b) => a - b);
    const limite = Math.min(S.vue, loin[S.meute - 1] ?? Infinity);
    for (const s of this.statues) {
      s.ox = s.x;
      s.oy = s.y;
      s.marche = false;
      const dx = j.x - s.x;
      const dy = j.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      if (s.geste > 0) {
        s.geste = Math.max(0, s.geste - dt / (S.preavis + 0.4));
        continue;
      }
      // éclairée, elle est de pierre. Une lampe allumée la tient aussi.
      const vue = d < stats.halo + S.marge && vueLibre(s.x, s.y, j.x, j.y, this.p.murs);
      const sousLampe = reverberes.some((r) => r.allume && Math.hypot(r.x - s.x, r.y - s.y) < 175);
      if (vue) {
        s.repos -= dt;
        if (d < S.portee && s.repos <= 0 && !this.p.protege && !sousLampe) {
          s.repos = S.repos;
          s.geste = 1;
          s.angle = Math.atan2(dy, dx);
          s.sens = dx < 0 ? -1 : 1;
          this.p.annoncer({ forme: 'cone', genre: 'statue', x: s.x, y: s.y, r: S.portee + 22, angle: s.angle, demi: S.demi, delai: S.preavis, degats: S.degats, ombres: S.ombres });
          this.p.evenements.push({ type: 'pierre', x: s.x, y: s.y, frappe: true });
        }
        continue;
      }
      if (sousLampe) continue;
      // dans le noir, elle vient ; semée, elle rentre à son socle
      const semee = d > limite;
      const bx = semee ? s.x0 : j.x;
      const by = semee ? s.y0 : j.y;
      const b = Math.hypot(bx - s.x, by - s.y);
      if (b < 4) continue;
      const pas = Math.min(b, S.vitesse * dt);
      let ux = (bx - s.x) / b;
      let uy = (by - s.y) / b;
      if (!semee && this.p.voieDepuis(s.x, s.y, tmp)) {
        ux = tmp.x;
        uy = tmp.y;
      }
      s.x += ux * pas;
      s.y += uy * pas;
      for (const m of obstacles) repousser(s, m);
      for (const r of this.p.quartier.ronds) if (r.type !== 'statue') sortirDuRond(s, S.rayon, r.x, r.y, r.r);
      for (const o of this.statues) if (o !== s) sortirDuRond(s, S.rayon, o.x, o.y, S.rayon + 8);
      // pas trop près de l'intérieur du cercle : elle s'arrête à son bord
      s.marche = Math.hypot(s.x - s.ox, s.y - s.oy) > 0.2;
      s.sens = dx < 0 ? -1 : 1;
      if (s.marche && d < 330 && this.entendue <= 0) {
        this.entendue = 1.6;
        this.p.evenements.push({ type: 'pierre', x: s.x, y: s.y, frappe: false });
      }
    }
  }

  /** Personne ne passe à travers la pierre. */
  retenir(q: { x: number; y: number }, rayon: number): void {
    for (const s of this.statues) sortirDuRond(q, rayon, s.x, s.y, STATUES.rayon);
  }

  /** Une lampe qui prend les renvoie toutes sur leur socle. */
  renvoyer(x: number, y: number, r: number): void {
    for (const s of this.statues) {
      if (Math.hypot(s.x - x, s.y - y) > r) continue;
      this.p.evenements.push({ type: 'pierre', x: s.x, y: s.y, frappe: false });
      s.x = s.ox = s.x0;
      s.y = s.oy = s.y0;
      s.geste = 0;
    }
  }
}

const tmp = { x: 0, y: 0 };

function repousser(s: Statue, m: Rect): void {
  const R = STATUES.rayon;
  const cx = borner(s.x, m.x, m.x + m.l);
  const cy = borner(s.y, m.y, m.y + m.h);
  const d = Math.hypot(s.x - cx, s.y - cy);
  if (d >= R) return;
  if (d < 1e-6) {
    s.x = s.ox;
    s.y = s.oy;
    return;
  }
  s.x = melanger(cx, s.x, R / d);
  s.y = melanger(cy, s.y, R / d);
}
