import { ACCORD, IDS_ACCORDS, type IdAccord } from '../donnees/accords';
import { CHIEN, CIERGES, CLOCHE, ENCENSOIR, LANTERNE, PERCHE, PHALENES, SOUFFLET, type IdArme } from '../donnees/armes';
import { ENNEMIS } from '../donnees/ennemis';
import { dansRect, sortirDuRect } from './geometrie';
import { REGLES } from '../donnees/personnages';
import { jouerLaTroupe, monterLaGarde, ouvrirBoites, planer, rouler, tirerFusees, volerFusees } from './jouets';
import type { Partie } from './partie';
import type { Boite, Cerceau, CerfVolant, Chien, Cierge, Encensoir, Ennemi, Etoile, Fauche, Fusee, Marionnette, Phalene, Projectile, Soldat } from './types';

const TOUR = Math.PI * 2;
/** Temps que met une étoile à tomber (s). */
export const CHUTE = 0.32;

/** Écart entre deux angles, ramené entre 0 et π. */
export const ecartAngle = (a: number, b: number): number => Math.abs(((((a - b + Math.PI) % TOUR) + TOUR) % TOUR) - Math.PI);

/** Toutes les armes du Lampiste. Elles frappent seules ; marcher suffit à les diriger. */
export class Arsenal {
  projectiles: Projectile[] = [];
  encensoirs: Encensoir[] = [];
  cierges: Cierge[] = [];
  phalenes: Phalene[] = [];
  fauches: Fauche[] = [];
  chiens: Chien[] = [];
  etoiles: Etoile[] = [];
  /** Ce que le Soufflet laisse brûler sur les pavés. */
  brasiers: Cierge[] = [];
  /** La bouffée en cours du Soufflet, ou null. */
  souffle: { angle: number; demi: number; portee: number; t: number; duree: number } | null = null;
  /** Les jouets (voir jouets.ts). */
  fusees: Fusee[] = [];
  cerceaux: Cerceau[] = [];
  cerfs: CerfVolant[] = [];
  boites: Boite[] = [];
  soldats: Soldat[] = [];
  marionnettes: Marionnette[] = [];
  /** D'où souffle le vent des cerfs-volants (rad), et ombres vaincues depuis la dernière qui a changé de camp. */
  vent = Math.PI / 2;
  credit = 0;

  /** Temps avant le prochain coup de chaque arme. */
  readonly attente: Record<IdArme, number> = {
    lanterne: 0.4, encensoir: 0, cloche: 0.8, perche: 0.5, cierges: 0.6, phalenes: 0, chien: 0, soufflet: 0.5,
    artifice: 0.7, cerceau: 0, cerfvolant: 0, boite: 1, soldats: 0.2, marionnettes: 0,
  };
  private attenteAccord = Object.fromEntries(IDS_ACCORDS.map((id) => [id, 1.2])) as Record<IdAccord, number>;
  private ticSouffle = 0;
  private depot = 0;
  private tour = 0;
  /** Coups de cloche encore à venir. */
  private echos: { t: number; rang: number }[] = [];

  constructor(private readonly p: Partie) {}

  /** Ce que l'Habit de dompteur ajoute à ce qui se bat pour toi : papillons, chiens, soldats, marionnettes. */
  get dressage(): number {
    return 1 + this.p.pouvoirs.compagnons;
  }
  /** Ce que le Tisonnier ajoute à tout ce qui brûle. */
  private get braise(): number {
    return 1 + this.p.pouvoirs.brulures;
  }

  /** Ce que le Diapason ajoute aux combinaisons. */
  private get accord(): number {
    return 1 + this.p.pouvoirs.accords;
  }

  /** Fait frapper toutes les armes portées. */
  frapper(dt: number): void {
    const n = this.p.niveaux;
    for (const id of Object.keys(this.attente) as IdArme[]) this.attente[id] -= dt;
    if (n.lanterne) this.lancer(n.lanterne - 1);
    this.tourner(dt, n.encensoir - 1);
    this.sonner(dt, n.cloche - 1);
    if (n.perche) this.faucher(n.perche - 1);
    if (n.cierges) this.poser(n.cierges - 1);
    this.voler(dt, n.phalenes - 1);
    this.souffler(dt, n.soufflet - 1);
    this.chasser(dt, n.chien - 1);
    tirerFusees(this, this.p, n.artifice - 1);
    rouler(this, this.p, dt, n.cerceau - 1);
    planer(this, this.p, dt, n.cerfvolant - 1);
    ouvrirBoites(this, this.p, dt, n.boite - 1);
    monterLaGarde(this, this.p, dt, n.soldats - 1);
    jouerLaTroupe(this, this.p, dt, n.marionnettes - 1);
    for (const id of this.p.accords) this.accorder(id, dt);
  }

  /** Fait vivre ce qui est déjà parti : braises, cierges, gestes. */
  avancer(dt: number): void {
    this.bougerProjectiles(dt);
    this.cierges = this.bruler(this.cierges, dt);
    this.brasiers = this.bruler(this.brasiers, dt);
    for (const f of this.fauches) f.t += dt;
    this.fauches = this.fauches.filter((f) => f.t < PERCHE.geste);
    this.tomber(dt);
    volerFusees(this, this.p, dt);
  }

  vider(): void {
    this.projectiles = [];
    this.encensoirs = [];
    this.cierges = [];
    this.phalenes = [];
    this.fauches = [];
    this.chiens = [];
    this.etoiles = [];
    this.brasiers = [];
    this.souffle = null;
    this.echos = [];
    this.fusees = [];
    this.cerceaux = [];
    this.cerfs = [];
    this.boites = [];
    this.soldats = [];
    this.marionnettes = [];
  }

  /** Les ombres visibles à moins de `portee`, de la plus proche à la plus lointaine. */
  cibles(portee: number): { e: Ennemi; d: number }[] {
    const { joueur: j, ennemis } = this.p;
    const liste: { e: Ennemi; d: number }[] = [];
    this.p.grille.autour(j.x, j.y, portee + 30, (i) => {
      const e = ennemis[i]!;
      if (e.mort || !e.eclaire || e.etat === 'feinte') return;
      const d = Math.hypot(e.x - j.x, e.y - j.y) - (e.maitre ? ENNEMIS[e.type].rayon : 0);
      if (d < portee) liste.push({ e, d });
    });
    return liste.sort((a, b) => a.d - b.d);
  }

  // ───────── lanterne ─────────

  private lancer(rang: number): void {
    if (this.attente.lanterne > 0) return;
    const { joueur: j, stats } = this.p;
    const L = LANTERNE.niveaux[rang]!;
    const cibles = this.cibles(stats.halo + 6);
    if (cibles.length === 0) {
      this.attente.lanterne = 0.05;
      return;
    }
    this.attente.lanterne = L.delai / stats.cadence;
    // la foule ne sert pas de bouclier à un grand : une braise sur deux ou trois est pour lui
    const grand = L.braises > 1 ? cibles.findIndex((c) => c.e.maitre) : -1;
    if (grand >= L.braises) cibles.splice(L.braises - 1, 0, cibles.splice(grand, 1)[0]!);
    const base = Math.atan2(cibles[0]!.e.y - j.y, cibles[0]!.e.x - j.x);
    for (let k = 0; k < L.braises; k++) {
      const c = cibles[k];
      let angle: number;
      if (c) angle = Math.atan2(c.e.y - j.y, c.e.x - j.x);
      else {
        const ecart = k - cibles.length + 1;
        angle = base + Math.ceil(ecart / 2) * LANTERNE.eventail * (ecart % 2 ? 1 : -1);
      }
      this.projectiles.push({
        x: j.x, y: j.y, ox: j.x, oy: j.y,
        vx: Math.cos(angle) * LANTERNE.vitesse,
        vy: Math.sin(angle) * LANTERNE.vitesse,
        reste: stats.halo * 1.2 + 40,
        degats: L.degats * stats.degats,
        perces: L.perce ? new Set() : undefined,
      });
    }
    this.p.evenements.push({ type: 'salve', x: j.x, y: j.y });
  }

  /** Une braise tirée par quelqu'un d'autre. */
  tirer(x: number, y: number, angle: number, reste: number, degats: number, perce: boolean, de: 'soldat' | 'lampe'): void {
    this.projectiles.push({ x, y, ox: x, oy: y, vx: Math.cos(angle) * LANTERNE.vitesse, vy: Math.sin(angle) * LANTERNE.vitesse, reste, degats, perces: perce ? new Set() : undefined, de });
  }

  private bougerProjectiles(dt: number): void {
    const { murs, grille, ennemis, evenements } = this.p;
    for (const b of this.projectiles) {
      b.ox = b.x;
      b.oy = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.reste -= LANTERNE.vitesse * dt;
      if (murs.some((m) => dansRect(b.x, b.y, m, -4))) {
        b.reste = 0;
        evenements.push({ type: 'impact', x: b.x, y: b.y });
        continue;
      }
      grille.autour(b.x, b.y, 38, (i) => {
        const e = ennemis[i]!;
        if (e.mort || b.perces?.has(e.id)) return false;
        const r = ENNEMIS[e.type].rayon * e.taille + LANTERNE.rayon;
        const dx = e.x - b.x;
        const dy = e.y - 6 - b.y;
        if (dx * dx + dy * dy > r * r) return false;
        this.p.pousser(e, b.vx, b.vy, LANTERNE.recul);
        this.p.blesser(e, b.degats, true);
        evenements.push({ type: 'impact', x: b.x, y: b.y });
        if (b.perces) {
          b.perces.add(e.id);
          return false;
        }
        if (e.petite && e.mort) return false; // une petite n'arrête pas une braise
        b.reste = 0;
        return true;
      });
    }
    this.projectiles = this.projectiles.filter((b) => b.reste > 0);
  }

  // ───────── encensoir ─────────

  private tourner(dt: number, rang: number): void {
    this.encensoirs.length = 0;
    if (rang < 0) return;
    const { joueur: j, stats, grille, ennemis } = this.p;
    const E = ENCENSOIR.niveaux[rang]!;
    this.tour += E.tour * stats.cadence * dt;
    const ronde = (n: number, rayon: number, sens: number, exterieur: boolean): void => {
      for (let i = 0; i < n; i++) {
        const a = sens * this.tour * (exterieur ? 0.72 : 1) + (i / n) * TOUR;
        this.encensoirs.push({ dx: Math.cos(a) * rayon, dy: Math.sin(a) * rayon, a: a + (sens * Math.PI) / 2, exterieur });
      }
    };
    ronde(E.nombre, E.orbite * stats.zone, 1, false);
    ronde(E.exterieur, ENCENSOIR.orbiteExterieure * stats.zone, -1, true);
    for (const o of this.encensoirs) {
      const x = j.x + o.dx;
      const y = j.y + o.dy;
      grille.autour(x, y, 46, (i) => {
        const e = ennemis[i]!;
        if (e.mort || e.rechute > 0 || e.etat === 'feinte') return;
        const r = ENNEMIS[e.type].rayon * e.taille + ENCENSOIR.taille;
        if ((e.x - x) ** 2 + (e.y - y) ** 2 > r * r) return;
        e.rechute = ENCENSOIR.rechute / stats.cadence;
        this.p.pousser(e, e.x - j.x, e.y - j.y, ENCENSOIR.recul);
        this.p.blesser(e, E.degats * stats.degats, true);
        this.p.evenements.push({ type: 'cogne', x: e.x, y: e.y });
      });
    }
  }

  // ───────── cloche ─────────

  private sonner(dt: number, rang: number): void {
    for (const e of this.echos) {
      e.t -= dt;
      if (e.t <= 0) this.tinter(e.rang, true);
    }
    this.echos = this.echos.filter((e) => e.t > 0);
    if (rang < 0 || this.attente.cloche > 0) return;
    const C = CLOCHE.niveaux[rang]!;
    // elle attend d'avoir quelqu'un à qui parler
    if (!this.presence(C.rayon * this.p.stats.zone * 0.92)) return;
    this.attente.cloche = C.delai / this.p.stats.cadence;
    this.tinter(rang, false);
    for (let k = 1; k < C.coups; k++) this.echos.push({ t: CLOCHE.echo * k, rang });
  }

  private tinter(rang: number, echo: boolean): void {
    const { joueur: j, stats } = this.p;
    const C = CLOCHE.niveaux[rang]!;
    const r = C.rayon * stats.zone;
    this.p.ondes.push({ x: j.x, y: j.y, r: 10, rMax: r, degats: C.degats * stats.degats, recul: C.recul, touches: new Set(), fige: C.fige, type: 'cloche' });
    this.p.evenements.push({ type: 'cloche', x: j.x, y: j.y, r, echo });
  }

  presence(rayon: number): boolean {
    const { joueur: j, grille, ennemis } = this.p;
    let proche = false;
    grille.autour(j.x, j.y, rayon, (i) => {
      const e = ennemis[i]!;
      if (!e.mort && e.etat !== 'feinte' && Math.hypot(e.x - j.x, e.y - j.y) < rayon) proche = true;
      return proche;
    });
    return proche;
  }

  // ───────── perche ─────────

  private faucher(rang: number): void {
    if (this.attente.perche > 0) return;
    const { joueur: j, stats, grille, ennemis } = this.p;
    const F = PERCHE.niveaux[rang]!;
    const portee = F.portee * stats.zone;
    const [cible] = this.cibles(portee);
    if (!cible) {
      this.attente.perche = 0.06;
      return;
    }
    this.attente.perche = F.delai / stats.cadence;
    const angle = Math.atan2(cible.e.y - j.y, cible.e.x - j.x);
    this.fauches.push({ angle, demi: F.demi, portee, t: 0 });
    this.p.evenements.push({ type: 'fauche', x: j.x, y: j.y });
    grille.autour(j.x, j.y, portee + 30, (i) => {
      const e = ennemis[i]!;
      if (e.mort || e.etat === 'feinte' || !e.eclaire) return;
      const dx = e.x - j.x;
      const dy = e.y - j.y;
      const d = Math.hypot(dx, dy);
      if (d - ENNEMIS[e.type].rayon * e.taille > portee || (d > 26 && ecartAngle(Math.atan2(dy, dx), angle) > F.demi)) return;
      this.p.pousser(e, dx, dy, F.recul);
      this.p.blesser(e, F.degats * stats.degats, true);
    });
  }

  // ───────── cierges ─────────

  private poser(rang: number): void {
    if (this.attente.cierges > 0) return;
    const { joueur: j, stats, alea } = this.p;
    const C = CIERGES.niveaux[rang]!;
    this.attente.cierges = C.delai / stats.cadence;
    let { x, y } = j;
    // à l'arrêt, ils s'écartent les uns des autres au lieu de s'empiler
    if (this.cierges.some((c) => Math.hypot(c.x - x, c.y - y) < 34)) {
      const a = alea.entre(0, TOUR);
      const d = alea.entre(40, 95) * stats.zone;
      x += Math.cos(a) * d;
      y += Math.sin(a) * d;
      if (this.p.obstacles.some((m) => dansRect(x, y, m, 6))) ({ x, y } = j);
    }
    this.planter(x, y, C.duree, C.rayon, C.brulure, C.eclat);
  }

  private planter(x: number, y: number, duree: number, rayon: number, brulure: number, eclat: number): void {
    const { stats } = this.p;
    this.cierges.push({ x, y, t: 0, duree, rayon: rayon * stats.zone, brulure: brulure * stats.degats * this.braise, eclat: eclat * stats.degats, tic: 0 });
    if (this.cierges.length > CIERGES.maximum + (this.p.accords.includes('vepres') ? ACCORD.vepres.nombre : 0)) this.cierges.shift();
  }

  private bruler(liste: Cierge[], dt: number): Cierge[] {
    const { grille, ennemis } = this.p;
    for (const c of liste) {
      c.t += dt;
      c.tic -= dt;
      if (c.tic <= 0) {
        c.tic += CIERGES.tic;
        grille.autour(c.x, c.y, c.rayon + 26, (i) => {
          const e = ennemis[i]!;
          if (e.mort || e.etat === 'feinte') return;
          if (Math.hypot(e.x - c.x, e.y - c.y) < c.rayon + ENNEMIS[e.type].rayon * 0.4) this.p.blesser(e, c.brulure * CIERGES.tic, false);
        });
      }
      if (c.t >= c.duree && c.eclat > 0) {
        this.p.ondes.push({ x: c.x, y: c.y, r: 8, rMax: c.rayon * 1.35, degats: c.eclat, recul: 160, touches: new Set(), type: 'cierge' });
        this.p.evenements.push({ type: 'cogne', x: c.x, y: c.y });
      }
    }
    return liste.filter((c) => c.t < c.duree);
  }

  // ───────── phalènes ─────────

  private voler(dt: number, rang: number): void {
    if (rang < 0) {
      this.phalenes.length = 0;
      return;
    }
    const { joueur: j, stats, alea } = this.p;
    const F = PHALENES.niveaux[rang]!;
    while (this.phalenes.length < F.nombre) {
      this.phalenes.push({ x: j.x, y: j.y - 20, ox: j.x, oy: j.y - 20, vx: 0, vy: 0, cible: null, repos: alea.entre(0, 0.5), phase: alea.entre(0, TOUR) });
    }
    const portee = stats.halo * 1.1;
    let proies: Ennemi[] | null = null;
    for (const f of this.phalenes) {
      f.ox = f.x;
      f.oy = f.y;
      f.repos -= dt;
      if (f.cible && (f.cible.mort || Math.hypot(f.cible.x - j.x, f.cible.y - j.y) > portee * 1.25)) f.cible = null;
      if (!f.cible && f.repos <= 0) {
        proies ??= this.cibles(portee).map((c) => c.e);
        f.cible = proies.length ? proies[alea.entier(Math.min(proies.length, 14))]! : null;
        if (!f.cible) f.repos = 0.2;
      }
      // sans proie, elles tournent autour de la lanterne
      const a = this.p.temps * 2.1 + f.phase;
      const bx = f.cible ? f.cible.x : j.x + Math.cos(a) * 42;
      const by = f.cible ? f.cible.y - 8 : j.y - 20 + Math.sin(a * 1.3) * 26;
      const dx = bx - f.x;
      const dy = by - f.y;
      const d = Math.hypot(dx, dy) || 1;
      const v = Math.min(PHALENES.vitesse * stats.cadence, f.cible ? 1e9 : d * 4);
      const vire = Math.min(1, dt * 9);
      f.vx += ((dx / d) * v - f.vx) * vire;
      f.vy += ((dy / d) * v - f.vy) * vire;
      // un vol de papillon : jamais tout à fait droit
      const flotte = Math.sin(this.p.temps * 13 + f.phase * 5) * 46;
      f.x += (f.vx - (dy / d) * flotte) * dt;
      f.y += (f.vy + (dx / d) * flotte) * dt;
      if (Math.hypot(f.x - j.x, f.y - j.y) > 620) {
        f.x = f.ox = j.x;
        f.y = f.oy = j.y - 20;
      }
      const e = f.cible;
      if (!e || Math.hypot(e.x - f.x, e.y - 8 - f.y) > ENNEMIS[e.type].rayon * e.taille + 7) continue;
      if (F.brulure) this.enflammer(e, F.brulure * this.dressage, 2);
      this.p.blesser(e, F.degats * stats.degats * this.dressage, true);
      this.p.evenements.push({ type: 'impact', x: f.x, y: f.y });
      f.cible = null;
      f.repos = PHALENES.repos / stats.cadence;
    }
    if (this.phalenes.length > F.nombre) this.phalenes.length = F.nombre;
  }
  // ───────── soufflet ─────────

  private souffler(dt: number, rang: number): void {
    if (rang < 0) return;
    const { joueur: j, stats, grille, ennemis } = this.p;
    const S = SOUFFLET.niveaux[rang]!;
    const angle = Math.atan2(j.dirY, j.dirX);
    if (!this.souffle) {
      // il garde son air tant qu'il n'y a personne devant
      if (this.attente.soufflet > 0 || !this.presence(S.portee * stats.zone * 1.15)) return;
      this.souffle = { angle, demi: S.demi, portee: S.portee * stats.zone, t: 0, duree: S.souffle };
      this.ticSouffle = 0;
      this.depot = 0.1;
      this.p.evenements.push({ type: 'souffleFeu', x: j.x, y: j.y });
    }
    const o = this.souffle;
    o.t += dt;
    o.demi = S.demi;
    o.portee = S.portee * stats.zone;
    // la bouffée suit la marche, avec un peu de retard
    const ecart = ((((angle - o.angle + Math.PI) % TOUR) + TOUR) % TOUR) - Math.PI;
    o.angle += ecart * Math.min(1, dt * 9);
    this.ticSouffle -= dt * stats.cadence;
    if (this.ticSouffle <= 0) {
      this.ticSouffle += SOUFFLET.tic;
      grille.autour(j.x, j.y, o.portee + 30, (i) => {
        const e = ennemis[i]!;
        if (e.mort || e.etat === 'feinte' || !e.vueLibre) return;
        const dx = e.x - j.x;
        const dy = e.y - j.y;
        const d = Math.hypot(dx, dy);
        const r = ENNEMIS[e.type].rayon * e.taille;
        if (d - r > o.portee || (d > 24 && ecartAngle(Math.atan2(dy, dx), o.angle) > o.demi + r / Math.max(40, d))) return;
        if (S.brulure) this.enflammer(e, S.brulure, SOUFFLET.dureeBrulure);
        this.p.pousser(e, dx, dy, SOUFFLET.recul);
        this.p.blesser(e, S.degats * stats.degats, false);
      });
    }
    // la rue garde le feu un instant : qui te suit marche dedans
    this.depot -= dt * stats.cadence;
    if (this.depot <= 0) {
      const { depot, foyer, brule, rayon } = SOUFFLET.sol;
      this.depot += depot;
      const x = j.x + Math.cos(o.angle) * o.portee * foyer;
      const y = j.y + Math.sin(o.angle) * o.portee * foyer;
      if (!this.p.obstacles.some((m) => dansRect(x, y, m, 4))) this.brasiers.push({ x, y, t: 0, duree: brule, rayon: rayon * (S.demi / 0.55) ** 0.5 * stats.zone, brulure: S.sol * stats.degats * this.braise, eclat: 0, tic: 0 });
    }
    if (o.t < o.duree) return;
    this.souffle = null;
    this.attente.soufflet = S.delai / stats.cadence;
  }

  /** Une ombre prend feu. Deux feux ne s'ajoutent pas : le plus fort l'emporte. */
  enflammer(e: Ennemi, brulure: number, duree: number): void {
    e.brulure = Math.max(e.brulureReste > 0 ? e.brulure : 0, brulure * this.p.stats.degats * this.braise);
    e.brulureReste = Math.max(e.brulureReste, duree);
  }

  // ───────── chien de cire ─────────

  private chasser(dt: number, rang: number): void {
    if (rang < 0) {
      this.chiens.length = 0;
      return;
    }
    const { joueur: j, stats, alea, murs, grille, ennemis } = this.p;
    const C = CHIEN.niveaux[rang]!;
    while (this.chiens.length < C.chiens) {
      this.chiens.push({ x: j.x, y: j.y, ox: j.x, oy: j.y, vx: 0, vy: 0, cible: null, reste: C.morsures, repos: 0.4, cire: 1, fondu: false, phase: alea.entre(0, TOUR) });
    }
    let proies: Ennemi[] | null = null;
    for (const [k, c] of this.chiens.entries()) {
      c.ox = c.x;
      c.oy = c.y;
      c.repos -= dt;
      if (c.fondu) {
        if (c.repos > 0) continue;
        // il se refait dans la main du Lampiste
        Object.assign(c, { fondu: false, cire: 1, x: j.x, y: j.y, ox: j.x, oy: j.y, vx: 0, vy: 0, cible: null, reste: C.morsures });
      }
      const loin = Math.hypot(c.x - j.x, c.y - j.y);
      c.cire = Math.min(1, c.cire + (loin > stats.halo * CHIEN.laisse ? -dt / CHIEN.fonte : dt * 1.5));
      if (c.cire <= 0) {
        c.fondu = true;
        c.repos = CHIEN.refaire;
        c.cible = null;
        this.p.evenements.push({ type: 'cogne', x: c.x, y: c.y });
        continue;
      }
      if (c.cible && (c.cible.mort || !c.cible.eclaire)) c.cible = null;
      if (!c.cible && c.reste > 0 && c.repos <= 0) {
        proies ??= this.cibles(stats.halo).map((q) => q.e);
        // la plus proche de lui, parmi celles du cercle ; à plusieurs, ils se partagent la rue
        const prises = new Set(this.chiens.map((q) => q.cible));
        const libres = proies.filter((e) => !prises.has(e));
        c.cible = (libres.length ? libres : proies).reduce<Ennemi | null>((m, e) => (!m || Math.hypot(e.x - c.x, e.y - c.y) < Math.hypot(m.x - c.x, m.y - c.y) ? e : m), null);
        if (!c.cible) c.repos = 0.12;
      }
      // sans proie, il trotte à côté
      const a = c.phase + k * 1.9;
      const bx = c.cible ? c.cible.x : j.x + Math.cos(a) * 34 + j.dirX * 26;
      const by = c.cible ? c.cible.y : j.y + Math.sin(a) * 24 + j.dirY * 26;
      const dx = bx - c.x;
      const dy = by - c.y;
      const d = Math.hypot(dx, dy) || 1;
      const v = c.cible ? CHIEN.vitesse * stats.cadence : Math.min(CHIEN.vitesse, Math.max(0, d - 6) * 5);
      const vire = Math.min(1, dt * 12);
      c.vx += ((dx / d) * v - c.vx) * vire;
      c.vy += ((dy / d) * v - c.vy) * vire;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      for (const m of murs) sortirDuRect(c, 8, m);
      const e = c.cible;
      if (!e) {
        if (c.reste <= 0 && loin < 70) {
          c.reste = C.morsures;
          c.repos = CHIEN.repos / stats.cadence;
        }
        continue;
      }
      if (Math.hypot(e.x - c.x, e.y - c.y) > ENNEMIS[e.type].rayon * e.taille + 12) continue;
      const gueule = C.gueule * stats.zone;
      grille.autour(c.x, c.y, gueule + 26, (i) => {
        const o = ennemis[i]!;
        if (o.mort || o.etat === 'feinte' || Math.hypot(o.x - c.x, o.y - c.y) > gueule + ENNEMIS[o.type].rayon * o.taille * 0.6) return;
        if (C.brulure) this.enflammer(o, C.brulure * this.dressage, CHIEN.dureeBrulure);
        this.p.pousser(o, o.x - j.x, o.y - j.y, CHIEN.recul);
        this.p.blesser(o, C.degats * stats.degats * this.dressage * (o.maitre ? CHIEN.grand : 1), true);
      });
      this.p.evenements.push({ type: 'morsure', x: e.x, y: e.y });
      c.cible = null;
      c.reste--;
      c.repos = 0.1;
    }
    if (this.chiens.length > C.chiens) this.chiens.length = C.chiens;
  }

  // ───────── accords ─────────

  private accorder(id: IdAccord, dt: number): void {
    const { joueur: j, stats, alea } = this.p;
    if (id === 'unisson' || id === 'follets') return; // l'un est dans les statistiques, l'autre dans la mort des ombres
    this.attenteAccord[id] -= dt * stats.cadence;
    if (this.attenteAccord[id] > 0) return;
    if (!this.presence(stats.halo * 1.2)) {
      this.attenteAccord[id] = 0.1;
      return;
    }
    this.attenteAccord[id] = ACCORD[id].delai;
    switch (id) {
      case 'midi': {
        const M = ACCORD.midi;
        const base = alea.entre(0, TOUR);
        for (let i = 0; i < M.braises; i++) {
          const a = base + (i / M.braises) * TOUR;
          this.projectiles.push({
            x: j.x, y: j.y, ox: j.x, oy: j.y, vx: Math.cos(a) * LANTERNE.vitesse, vy: Math.sin(a) * LANTERNE.vitesse,
            reste: stats.halo * 1.25 + 40, degats: M.degats * stats.degats * this.accord, perces: undefined,
          });
        }
        this.p.evenements.push({ type: 'salve', x: j.x, y: j.y });
        break;
      }
      case 'moisson': {
        const M = ACCORD.moisson;
        this.p.ondes.push({ x: j.x, y: j.y, r: 10, rMax: M.rayon * stats.zone, degats: M.degats * stats.degats * this.accord, recul: M.recul, touches: new Set(), type: 'moisson' });
        this.p.evenements.push({ type: 'fauche', x: j.x, y: j.y });
        break;
      }
      case 'tocsin': {
        const K = ACCORD.tocsin;
        const r = K.rayon * stats.zone;
        this.p.ondes.push({ x: j.x, y: j.y, r: 10, rMax: r, degats: K.degats * stats.degats * this.accord, recul: 60, touches: new Set(), fige: K.fige, type: 'cloche' });
        this.p.evenements.push({ type: 'tocsin', x: j.x, y: j.y, r });
        break;
      }
      case 'vepres': {
        const V = ACCORD.vepres;
        for (let i = 0; i < V.nombre; i++) {
          const a = (i / V.nombre) * TOUR;
          const q = { x: j.x + Math.cos(a) * V.orbite * stats.zone, y: j.y + Math.sin(a) * V.orbite * stats.zone };
          if (this.p.murs.some((m) => dansRect(q.x, q.y, m, 6))) continue;
          this.planter(q.x, q.y, V.duree, V.rayon, V.brulure * this.accord, 0);
        }
        break;
      }
      case 'lactee': {
        const proies = this.cibles(stats.halo * 1.15);
        const c = proies[alea.entier(proies.length)];
        if (c) this.etoiles.push({ x: c.e.x, y: c.e.y, t: 0, degats: ACCORD.lactee.degats * this.accord });
        break;
      }
    }
  }

  /** Une bougie de plus, comme celles qu'on porte : Alice ne laisse rien perdre. */
  offrirUneBougie(): void {
    const { joueur: j, niveaux } = this.p;
    const C = CIERGES.niveaux[Math.max(0, niveaux.cierges - 1)]!;
    this.planter(j.x, j.y, C.duree, C.rayon, C.brulure, C.eclat);
  }

  /** Les étoiles mettent un instant à tomber, puis frappent tout ce qui est dessous. */
  private tomber(dt: number): void {
    const { grille, ennemis, stats, evenements } = this.p;
    const L = ACCORD.lactee;
    for (const o of this.etoiles) {
      const avant = o.t;
      o.t += dt;
      if (avant >= CHUTE || o.t < CHUTE) continue;
      const r = (o.rayon ?? L.rayon) * stats.zone;
      grille.autour(o.x, o.y, r + 26, (i) => {
        const e = ennemis[i]!;
        if (e.mort || e.etat === 'feinte' || Math.hypot(e.x - o.x, e.y - o.y) > r + ENNEMIS[e.type].rayon * 0.5) return;
        this.p.pousser(e, e.x - o.x, e.y - o.y, 80);
        this.p.blesser(e, (o.degats ?? L.degats) * stats.degats, true);
      });
      const S = REGLES.jules.sol;
      if (o.sol) this.brasiers.push({ x: o.x, y: o.y, t: 0, duree: S.duree, rayon: S.rayon * stats.zone, brulure: S.brulure * stats.degats * this.braise, eclat: 0, tic: 0 });
      evenements.push({ type: 'etoile', x: o.x, y: o.y });
    }
    this.etoiles = this.etoiles.filter((o) => o.t < CHUTE + 0.25);
  }
}
