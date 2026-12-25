import { NIVEAU_EVOLUE, PERCHE } from '../donnees/armes';
import { ENNEMIS, MIME, MOUCHEUR, RUEE, VEUVE, type TypeEnnemi } from '../donnees/ennemis';
import { MARCHAND, PROCESSION } from '../donnees/rencontres';
import { COFFRET, JOUEUR } from '../donnees/lampiste';
import { DERNIERE } from '../donnees/derniere';
import { QUARTIERS, REVERBERE, type Quartier } from '../donnees/quartier';
import { APPARITION } from '../donnees/vagues';
import { borner, creuser, melanger } from '../moteur/geometrie';
import type { Compagnon, Derniere } from '../moteur/derniere';
import { Chasse } from '../moteur/chasse';
import type { Partie } from '../moteur/partie';
import { Siege } from '../moteur/siege';
import type { Ennemi, Evenement } from '../moteur/types';
import { Air } from './air';
import { dessinerLou, VueBut } from './buts';
import { DALLE, Decor, QUAI } from './decor';
import { Eclats } from './eclats';
import { dessinerBrasiers, dessinerCortege, dessinerEtoiles, dessinerFils, dessinerFlammesDeQueue, dessinerSouffle, type Regard } from './effets';
import { dessinerPoteau } from './derniere';
import { Atelier, toilesDe } from './atelier';
import { Guides, type But } from './guides';
import { appuyer, attentes, seVoit } from './reperes';
import { brillerJouets, brulerOmbres, dessinerTir, dresserJouets, eclairerJouets, gelerOmbres, masquent, neiger } from './jouets';
import { dessinerLampiste, flammesDe, lanterne, noeud, type Pose } from './lampiste';
import { poserMorceau } from './planche';
import { Restes } from './restes';
import { dessinerDangers } from './dangers';
import { Canaux } from './canaux';
import { Champs } from './cloches';
import { Gare } from './gare';
import { Jardins } from './jardins';
import type { Lieu } from './lieu';
import { CLIMAT_VILLE, CLIMATS } from './climats';
import { CRANS, type Cran } from './finesse';
import { CARTE } from './gl/matiere';
import type { MoteurGL, Panorama } from './gl/moteur';
import { PinceauGL, type ImageGL } from './gl/pinceau';
import { Lumiere, type CarteLumiere, type Fanal } from './lumiere';
import { AMBRE, AMBRE_CLAIR, ENCRE, FROID, GLOIRE, GLOIRE_FROIDE, GLOIRE_NUIT, NUIT, SANG, type Pinceau } from './outils';
import { Particules } from './particules';
import { Place } from './place';
import { Silhouettes, type Image } from './silhouettes';

const T = Math.PI * 2;
/** Le sol passe un peu sous les murs : leur bord adouci le laisse deviner. */
const SEUIL_MAISON = 3;

/** Clignement du Mime : deux battements rapprochés. Les vraies lueurs, elles, ne cillent pas. */
export function paupiereMime(temps: number, phase: number): number {
  const t = (temps + phase) % MIME.periodeClignement;
  for (const debut of [0, 0.34]) {
    const u = t - debut;
    if (u > 0 && u < 0.24) return Math.abs(u / 0.12 - 1);
  }
  return 1;
}

/** Le cadre où l'on peint le héros à part, pour qu'il prenne la lumière : ses pieds sont en (46, 74). */
const PORTRAIT = { l: 92, h: 84, x: 46, y: 74 };

/** Un habitant qui marche avec nous, la dernière nuit. */
const marcheDe = (k: Compagnon): Pose => ({ qui: k.id, sens: k.sens, marche: k.t * 10.5 + k.y * 0.02, allure: k.allure, concentration: 0, balancier: Math.sin(k.t * 3.1) * 0.16, repit: 0, souffle: k.t });

/** Hauteur des jauges sous la barre d'état. */
export const JAUGES = 84;

/** Place que prend chaque ombre à l'écran : demi-largeur et hauteur. */
const GABARIT: Record<TypeEnnemi, { l: number; h: number }> = {
  rampant: { l: 45, h: 60 }, moucheur: { l: 45, h: 80 }, mime: { l: 45, h: 95 },
  veuve: { l: 45, h: 80 }, ancien: { l: 60, h: 80 }, sonneur: { l: 50, h: 125 }, jumelle: { l: 40, h: 70 },
  porteur: { l: 65, h: 85 }, mere: { l: 95, h: 180 }, veilleur: { l: 90, h: 215 },
  passeur: { l: 110, h: 215 }, chef: { l: 85, h: 215 }, bourdon: { l: 95, h: 200 }, tailleuse: { l: 95, h: 200 },
};

/** Le vide qui luit dans leur manteau : demi-largeur, hauteur, étendue. */
const VIDE: Partial<Record<TypeEnnemi, readonly [number, number, number]>> = {
  mere: [34, 92, 90], passeur: [30, 112, 100], chef: [30, 114, 60], bourdon: [40, 118, 116], tailleuse: [34, 92, 92],
};

/** Le poids de sa chute : particules, tache, secousse. */
const POIDS: Record<TypeEnnemi, number> = {
  rampant: 1, moucheur: 1.6, veuve: 1.8, jumelle: 1.5, sonneur: 2.2, mime: 2.6, ancien: 3, porteur: 3.2, mere: 5, veilleur: 5,
  passeur: 5, chef: 5, bourdon: 5, tailleuse: 5,
};

export interface Pouce {
  actif: boolean;
  x0: number;
  y0: number;
  x: number;
  y: number;
}

export class Rendu {
  /** Le canevas ordinaire, quand il n'y a pas de carte graphique. */
  private ctx: Pinceau | null = null;
  private decor!: Decor;
  /** Ce que le quartier a de propre : son eau, ses trains… */
  private lieu: Lieu | null = null;
  sil = new Silhouettes();
  private readonly voile = new Lumiere();
  /** Le héros et les siens, relevés pour cette image. */
  private vivants = new Map<string, ImageGL>();
  private generation = 0;
  private perduDepuis = 0;
  readonly particules = new Particules();
  private readonly eclats = new Eclats();
  private readonly restes = new Restes();
  private readonly guides = new Guides();
  /** Lou, la Grande Lampe, les pies : ce que montre une nuit à but. */
  private readonly but = new VueBut();
  /** Les lampes ordinaires qui se dressent cette nuit. */
  private lampes: readonly { x: number; y: number; allume: boolean }[] = [];
  private air!: Air;
  private fanaux = new Map<number, Fanal>();

  private largeur = 0;
  private hauteur = 0;
  private dpr = 1;
  echelle = 1;
  vl = 400;
  vh = 800;
  private cx = 0;
  private cy = 0;
  gx = 0;
  gy = 0;
  private secousse = 0;
  /** Poussée de la caméra après un coup, et son retour. */
  private readonly elan = { x: 0, y: 0, vx: 0, vy: 0 };
  /** Clarté chaude sur tout l'écran, le temps d'un battement. */
  private eclair = 0;
  /** Le cadran de la Montre, tant que les ombres restent figées. */
  private cadran = { x: 0, y: 0, r: 0, t: 0, duree: 1 };
  /** 0 → 1 : le Veilleur sort des pavés. */
  private entree = 1;
  private horloge = 0;
  /** Une doublure de Lila salue sans fin. Elles jouent toutes la même scène : un seul dessin leur suffit. */
  private doublure: Pose = { qui: 'actrice', sens: 1, marche: 0, allure: 0, concentration: 0, balancier: 0, repit: 0, souffle: 0 };
  private pose: Pose = { sens: 1, volte: 1, marche: 0, allure: 0, concentration: 0, balancier: 0, repit: 0, souffle: 0 };
  private balancierV = 0;
  /** Son écharpe, point par point, dans la rue : elle a son propre élan. */
  private echarpe: { x: number; y: number; ax: number; ay: number }[] = [];
  /** 0 → 1 : une ombre le cache, on le redessine par-dessus. */
  private cache = 0;
  /** Rougeur au bord de l'écran après un coup. */
  private coup = 0;
  /** 0 → 1 : le quartier se rallume après la victoire. */
  private aube = 0;
  private extinction = 0;
  /** Ni secousse, ni éclat, ni éclair. */
  private calme = false;
  /** La dernière nuit, le Veilleur parti : les ombres attendent sans trembler. */
  private apaisee = false;
  /** Contours nets : un trait clair autour des ombres, une ligne de portée plus forte. */
  contours = false;
  private readonly atelier = new Atelier();
  /** Ce qu'on prépare à chaque image : peu quand le jeu bouge, davantage quand il est arrêté. */
  hate = 1;
  /** La carte graphique dont on a déjà essayé tous les mélanges. */
  private essaye = -1;
  /** Ceux qui restent à faire : une nuit qui commence vide la file, elle ne doit pas les perdre. */
  private essais: (() => void)[] = [];
  /** Hauteur occupée par les jauges, en pixels : les présages restent dessous. */
  hautLibre = JAUGES;
  /** Décalage vertical du cadre, en part de la hauteur : un peu plus de vue vers le haut. */
  private readonly cadrage = 0.045;
  /** Finesse de l'image : 0, la plus belle. Voir `finesse.ts`. */
  cran = 0;

  /** `gl` : le moteur de la carte graphique, s'il y en a une. */
  /** `quartier` : celui où l'on descendra sans doute. Tout s'y prépare pendant qu'on regarde la ville. */
  constructor(private toile: HTMLCanvasElement, private gl: MoteurGL | null = null, private quartier: Quartier = QUARTIERS.cendres) {
    // une carte qui a renoncé en route garde la toile : il en faut une neuve
    if (!gl) this.ctx = toile.getContext('2d', { alpha: false }) ?? this.doubler();
    else this.generation = gl.generation;
    this.redimensionner();
    this.batir();
  }

  get moteur(): string {
    return this.gl ? 'carte graphique' : 'canevas';
  }

  /** Une toile neuve par-dessus l'ancienne, qui garde les gestes. */
  private doubler(): Pinceau {
    const neuve = this.toile.cloneNode() as HTMLCanvasElement;
    neuve.style.pointerEvents = 'none';
    this.toile.after(neuve);
    this.toile = neuve;
    return neuve.getContext('2d', { alpha: false })!;
  }

  /** La carte graphique ne revient pas : on finit au canevas, sur une toile neuve. */
  private renoncer(): void {
    this.gl = null;
    CARTE.active = false;
    this.ctx = this.doubler();
    this.sil = new Silhouettes();
    this.fanaux.clear();
    this.batir();
    this.redimensionner();
  }

  /** Prêt à peindre ? Une carte graphique peut tout oublier quand le téléphone change d'application. */
  private pret(dt: number): boolean {
    const { gl } = this;
    if (!gl) return true;
    if (gl.perdu) {
      this.perduDepuis += dt;
      if (this.perduDepuis > 4) this.renoncer();
      return !this.gl;
    }
    this.perduDepuis = 0;
    if (gl.generation !== this.generation) {
      this.generation = gl.generation;
      this.fanaux.clear();
      this.redimensionner();
      this.preparer();
    }
    return true;
  }

  get crans(): readonly Cran[] {
    return CRANS[this.gl ? 'carte' : 'canevas'];
  }

  /** 2 : tout. 1 : halos courts, sans liserés peints. 0 : ni brume, ni halos, ni ombres longues. */
  private get qualite(): number {
    return this.crans[this.cran]!.effets;
  }

  regler(cran: number): void {
    this.cran = Math.max(0, Math.min(this.crans.length - 1, cran));
    this.redimensionner();
  }

  /** Pour la mesure : le temps de chaque étape de l'image, en millisecondes cumulées. Rien à en dire sans carte graphique. */
  chronometrer(oui: boolean): Map<string, number> | null {
    if (!this.gl) return null;
    return (this.gl.chrono = oui ? new Map() : null);
  }

  /** Taille de l'image peinte, en pixels. */
  get taille(): string {
    return `${this.toile.width}×${this.toile.height}`;
  }

  redimensionner(): void {
    this.largeur = this.toile.clientWidth || window.innerWidth;
    this.hauteur = this.toile.clientHeight || window.innerHeight;
    this.cran = Math.min(this.cran, this.crans.length - 1);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.crans[this.cran]!.definition);
    this.toile.width = Math.round(this.largeur * this.dpr);
    this.toile.height = Math.round(this.hauteur * this.dpr);
    if (this.gl) {
      this.gl.richesse = this.qualite;
      this.gl.dimensionner(this.toile.width, this.toile.height);
    }
    this.echelle = Math.min(this.largeur / 440, this.hauteur / 640);
    this.vl = this.largeur / this.echelle;
    this.vh = this.hauteur / this.echelle;
  }

  apaiser(calme: boolean): void {
    this.calme = calme;
    this.eclats.calme = calme;
    this.particules.densite = calme ? 0.4 : 1;
    this.air.calme = calme;
  }

  private get lumiere(): CarteLumiere {
    return this.gl ? this.gl.lumiere : this.voile;
  }

  /** L'air se courbe : une onde de choc, si la carte graphique sait la peindre. */
  private courber(x: number, y: number, r: number, duree: number, force: number): void {
    if (!this.calme) this.gl?.onde(x, y, r, duree, force);
  }

  private secouer(force: number): void {
    if (!this.calme) this.secousse = Math.max(this.secousse, force);
  }

  /** Un coup pousse la caméra dans son sens, puis elle revient. */
  private bousculer(dx: number, dy: number, force: number): void {
    if (this.calme) return;
    const d = Math.hypot(dx, dy) || 1;
    this.elan.vx += (dx / d) * force * 26;
    this.elan.vy += (dy / d) * force * 26;
  }

  private illuminer(force: number): void {
    if (!this.calme) this.eclair = Math.max(this.eclair, force);
  }

  /** Laisse une autre vue peindre tout l'écran. */
  peindre(vue: (c: Pinceau, l: number, h: number, dpr: number, refleter?: (v: Panorama) => Pinceau) => void): void {
    if (!this.pret(1 / 60)) return;
    this.atelier.avancer(this.hate);
    const { gl } = this;
    if (!gl) return vue(this.ctx!, this.largeur, this.hauteur, this.dpr);
    gl.temps += 1 / 60;
    vue(gl.tableau(this.largeur, this.hauteur), this.largeur, this.hauteur, this.dpr, (v) => gl.refleter(v));
    gl.finir(CLIMAT_VILLE, 0, 0.3);
    gl.pinceau.vider();
  }

  /** Ce que le quartier a de propre se bâtit avec lui. */
  private batir(): void {
    const q = this.quartier;
    if (this.gl && this.decor) {
      this.gl.oublier(this.decor.toiles());
      this.gl.oublier(toilesDe(this.lieu));
      this.gl.oublier(this.sil.autresGardiens(q.gardien));
    }
    this.decor = new Decor(q);
    this.air = new Air(q.id);
    this.air.calme = this.calme;
    this.lieu = q.eaux ? new Canaux(q, this.decor.eau) : q.voies ? new Gare(q) : q.gardien === 'bourdon' ? new Champs() : q.pelouses ? new Jardins(q) : q.id === 'place' ? new Place() : null;
    this.preparer();
  }

  /** Met en file tout ce qui pourra se montrer cette nuit. */
  private preparer(): void {
    const { atelier, gl } = this;
    atelier.vider();
    const envoyer = (toiles: Iterable<HTMLCanvasElement>): void => {
      if (gl) for (const t of toiles) if (!gl.connait(t)) atelier.ajouter(0.2 + (t.width * t.height) / 3e5, () => gl.envoyer(t));
    };
    // la rue d'abord, elle est là dès la première image ; puis les mélanges, les ombres, et le gardien en dernier
    envoyer(this.decor.toiles());
    envoyer(toilesDe(this.lieu));
    if (gl && gl.generation !== this.essaye) {
      this.essaye = gl.generation;
      this.essais = gl.essais(CLIMATS[this.quartier.id]);
    }
    for (const f of this.essais) {
      atelier.ajouter(1, () => {
        this.essais.splice(this.essais.indexOf(f), 1);
        f();
      });
    }
    envoyer(this.sil.toiles());
    for (const f of this.sil.preparer(this.quartier.gardien)) atelier.ajouter(1, () => envoyer(toilesDe(f())));
  }

  /** Tout est-il prêt ? Tant que non, une mesure de vitesse ne voudrait rien dire. */
  get prepare(): boolean {
    return !this.atelier.reste;
  }

  /** Nouvelle nuit. */
  /** On ira là : autant s'y préparer. */
  habiter(q: Quartier): void {
    if (q === this.quartier) return;
    this.quartier = q;
    this.batir();
  }

  recommencer(p: Partie): void {
    this.habiter(p.quartier);
    for (const f of this.fanaux.values()) this.lumiere.oublier(f);
    this.fanaux.clear();
    this.gl?.calmer();
    this.particules.vider();
    this.eclats.vider();
    this.restes.vider();
    this.air.vider();
    this.echarpe = [];
    this.but.recommencer();
    this.pose.qui = p.perso.id;
    this.cache = 0;
    this.eclair = 0;
    Object.assign(this.elan, { x: 0, y: 0, vx: 0, vy: 0 });
    this.cx = p.joueur.x;
    this.cy = p.joueur.y + this.vh * this.cadrage;
    this.aube = 0;
    this.extinction = 0;
    this.coup = 0;
    this.secousse = 0;
    this.cadran.t = 0;
  }

  recevoir(e: Evenement, p: Partie): void {
    const P = this.particules;
    const E = this.eclats;
    const j = p.joueur;
    this.but.recevoir(e, p, P, E);
    switch (e.type) {
      case 'soufflee':
        this.secouer(5);
        break;
      case 'reveilLou':
      case 'huile':
        this.illuminer(0.25);
        break;
      case 'piePrise':
        this.courber(e.x, e.y - 80, 200, 0.5, 7);
        this.illuminer(0.3);
        this.secouer(3);
        break;
      case 'mort': {
        const gros = e.petite ? 0.6 : POIDS[e.ennemi];
        this.restes.naitre(this.imageDe({ type: e.ennemi, petite: e.petite, etat: 'marche', phase: Math.random(), t: 0 } as Ennemi), e.x, e.y, e.x > j.x ? -1 : 1, e.taille, e.x - j.x, e.y - j.y, 20 / gros + 6, 0.5 + 0.12 * gros);
        P.gerbe('encre', e.x, e.y - 6, 2 * gros, 60 * gros, 0.5, 9 * gros * e.taille);
        P.gerbe('braise', e.x, e.y - 8, 4 * gros, 90, 0.7, 3.4);
        E.tacher(e.x, e.y, 13 + 8 * gros);
        E.naitre('etoile', e.x, e.y - 9 * gros, 11 + 9 * gros, 0.16 + 0.05 * gros);
        if (gros < 1.7) break;
        E.naitre('anneau', e.x, e.y - 12, 26 * gros, 0.42, 'ambre');
        this.bousculer(e.x - j.x, e.y - j.y, gros);
        break;
      }
      case 'impact':
        P.gerbe('braise', e.x, e.y, 3, 70, 0.32, 3.2);
        E.naitre('etoile', e.x, e.y, 12, 0.12);
        break;
      case 'touche': {
        P.gerbe('braise', p.joueur.x, p.joueur.y - 20, e.souffle ? 26 : 12, e.souffle ? 230 : 150, 0.7, 4.6);
        P.gerbe('froid', p.joueur.x, p.joueur.y - 14, e.souffle ? 12 : 5, 130, 0.45, 5);
        this.coup = 1;
        this.bousculer(j.x - e.x, j.y - e.y, e.souffle ? 11 : 7);
        E.naitre('etoile', melanger(j.x, e.x, 0.35), melanger(j.y, e.y, 0.35) - 16, e.souffle ? 46 : 30, 0.2, 'froid');
        E.naitre('anneau', j.x, j.y - 14, e.souffle ? 78 : 48, 0.36, 'froid');
        this.secouer(e.souffle ? 9 : 5);
        this.balancierV += (Math.random() - 0.5) * 18;
        break;
      }
      case 'cire':
        P.naitre('braise', e.x, e.y - 10, 0, -40, 0.3, 5);
        break;
      case 'arret':
        this.cadran = { x: e.x, y: e.y, r: p.stats.halo, t: p.pouvoirs.arret + 0.3, duree: p.pouvoirs.arret };
        break;
      case 'pare':
        P.gerbe('froid', e.x, e.y - 46, 22, 210, 0.5, 5);
        E.naitre('anneau', e.x, e.y - 30, 60, 0.4, 'froid');
        this.secouer(3);
        break;
      case 'embrasement':
        P.gerbe('braise', e.x, e.y - 12, 60, e.r * 2.6, 0.9, 6.5);
        E.naitre('rayons', e.x, e.y, e.r * 1.15, 0.5);
        this.courber(e.x, e.y, e.r * 1.5, 0.55, 9);
        E.naitre('etoile', e.x, e.y - 10, 90, 0.26);
        this.illuminer(0.5);
        this.secouer(7);
        break;
      case 'cogne':
        P.gerbe('braise', e.x, e.y - 8, 3, 120, 0.3, 3.4);
        E.naitre('etoile', e.x, e.y - 8, 15, 0.13);
        break;
      case 'cloche':
        this.bousculer(0, -1, e.echo ? 1 : 1.8);
        break;
      case 'niveau':
        if (e.flammes) break; // le coffret a sa propre scène
        P.gerbe('braise', j.x, j.y - 10, 26, 210, 0.9, 5);
        E.naitre('colonne', j.x, j.y, 26, 0.75);
        E.naitre('anneau', j.x, j.y, 120, 0.6);
        break;
      case 'coffret':
        P.gerbe('braise', e.x, e.y - 14, 40, 220, 1, 5);
        E.naitre('colonne', e.x, e.y, 20, 0.9);
        break;
      case 'evolution':
      case 'renaissance':
        P.gerbe('braise', e.x, e.y - 16, 80, 420, 1.3, 6);
        E.naitre('rayons', e.x, e.y - 10, 300, 0.8);
        this.courber(e.x, e.y - 10, 420, 0.8, 11);
        E.naitre('colonne', e.x, e.y, 44, 1.1);
        this.illuminer(0.8);
        this.secouer(6);
        break;
      case 'plongeon':
        P.gerbe('encre', e.x, e.y, 22, 130, 0.8, 16);
        E.naitre('anneau', e.x, e.y, 90, 0.8, 'froid');
        E.naitre('anneau', e.x, e.y, 54, 0.6, 'froid');
        break;
      case 'train':
        this.secouer(5);
        break;
      case 'frisson':
        E.naitre('anneau', e.x, e.y, 110, 0.7, 'froid');
        break;
      case 'main':
        P.gerbe('froid', e.x, e.y, 6, 70, 0.6, 3.4);
        break;
      case 'gardien':
        P.gerbe('encre', e.x, e.y - 10, 40, 160, 1.4, 26);
        P.gerbe('froid', e.x, e.y - 60, 40, 240, 1.3, 6);
        this.secouer(11);
        break;
      case 'phase':
        P.gerbe('froid', e.x, e.y - 80, 50, 320, 1, 6);
        P.gerbe('encre', e.x, e.y - 20, 18, 170, 1.1, 22);
        for (const [r, t] of [[90, 0.6], [170, 1], [260, 1.5]] as const) E.naitre('anneau', e.x, e.y - 20, r, t, 'froid');
        this.courber(e.x, e.y - 40, 300, 0.8, 9);
        this.secouer(7);
        break;
      case 'contrecoup':
        P.gerbe('braise', e.x, e.y - 10, 34, e.r * 2.4, 0.6, 6);
        E.naitre('rayons', e.x, e.y - 8, e.r, 0.4);
        E.naitre('etoile', e.x, e.y - 14, 60, 0.22);
        this.courber(e.x, e.y - 8, e.r * 1.4, 0.45, 8);
        break;
      case 'doublure':
        P.gerbe('braise', e.x, e.y - 26, 22, 130, 0.8, 4.6);
        E.naitre('colonne', e.x, e.y, 26, 0.5);
        E.naitre('anneau', e.x, e.y, 70, 0.45);
        break;
      case 'rideau':
        P.gerbe('braise', e.x, e.y - 22, 46, e.r * 2.6, 0.9, 6);
        E.naitre('rayons', e.x, e.y - 14, e.r * 1.1, 0.5);
        this.courber(e.x, e.y - 14, e.r * 1.4, 0.5, 7);
        this.illuminer(0.2);
        break;
      case 'deuxAs':
        E.naitre('colonne', p.joueur.x, p.joueur.y, 40, 0.9);
        P.gerbe('braise', p.joueur.x, p.joueur.y - 20, 34, 190, 1, 5);
        break;
      case 'ruee':
        for (let i = 0; i < 26; i++) {
          // des lambeaux de nuit arrivent de ce côté-là
          const t = Math.random() * 0.75 + 0.1;
          P.gerbe('encre', melanger(j.x, e.x, t) + (Math.random() - 0.5) * 220, melanger(j.y, e.y, t) + (Math.random() - 0.5) * 220, 1, 40, 1.3, 14);
        }
        this.secouer(5);
        break;
      case 'rueeRompue':
        for (const [r, t] of [[140, 0.5], [300, 0.9], [480, 1.3]] as const) E.naitre('anneau', e.x, e.y, r, t);
        E.naitre('rayons', e.x, e.y - 10, 260, 0.8);
        this.courber(e.x, e.y - 10, 380, 0.8, 8);
        this.illuminer(0.5);
        break;
      case 'fracas':
        P.gerbe('encre', e.x, e.y, 10, e.r * 1.6, 0.6, 15);
        P.gerbe('froid', e.x, e.y, 10, e.r * 1.8, 0.45, 5);
        E.naitre('anneau', e.x, e.y, e.r * 1.25, 0.4, 'froid');
        this.courber(e.x, e.y, e.r * 1.5, 0.45, e.r > 100 ? 9 : 5);
        this.bousculer(j.x - e.x, j.y - e.y, e.r > 100 ? 4 : 2);
        this.secouer(e.r > 100 ? 7 : 3);
        if (e.genre === 'main') P.gerbe('froid', e.x, e.y - 14, 12, 150, 0.6, 4);
        if (e.genre === 'cloche') for (const [r, d] of [[1, 0.7], [0.72, 0.95], [0.45, 1.2]] as const) E.naitre('anneau', e.x, e.y, e.r * r, d, 'froid');
        break;
      case 'mortGardien':
        this.restes.naitre(this.sil.grand(e.ennemi, false)[0]!, e.x, e.y, 1, 1, 0, -1, 14, 3);
        P.gerbe('braise', e.x, e.y - 80, 120, 380, 2.2, 7);
        for (const [r, t] of [[160, 0.7], [360, 1.2], [620, 1.9]] as const) E.naitre('anneau', e.x, e.y - 50, r, t);
        E.naitre('rayons', e.x, e.y - 80, 420, 1.2);
        this.courber(e.x, e.y - 60, 620, 1.3, 15);
        this.illuminer(1);
        this.secouer(12);
        break;
      case 'glas':
        for (const [k, t] of [[1, 1], [0.72, 0.75], [0.4, 0.5]] as const) E.naitre('anneau', e.x, e.y - 40, e.r * k, t, 'froid');
        P.gerbe('froid', e.x, e.y - 72, 12, 130, 0.6, 4);
        break;
      case 'rompu':
        // le fil cède sur toute sa longueur
        for (let i = 0; i <= 12; i++) P.gerbe('froid', melanger(e.x, e.x2, i / 12), melanger(e.y, e.y2, i / 12) - 22, 2, 90, 0.5, 4);
        break;
      case 'cede':
        P.gerbe('encre', e.x, e.y - 14, 26, 190, 0.9, 20);
        P.gerbe('froid', e.x, e.y - 24, 14, 170, 0.7, 5);
        this.secouer(6);
        break;
      case 'morsure':
        P.gerbe('braise', e.x, e.y - 10, 5, 130, 0.35, 4);
        E.naitre('etoile', e.x, e.y - 10, 24, 0.15);
        break;
      case 'etoile':
        P.gerbe('braise', e.x, e.y - 6, 9, 170, 0.45, 4.4);
        E.naitre('etoile', e.x, e.y - 8, 40, 0.2);
        E.naitre('anneau', e.x, e.y, 46, 0.3);
        break;
      case 'fusee':
        P.gerbe('braise', e.x, e.y - 16, 6, 110, 0.35, 3.6);
        break;
      case 'eclat':
        E.naitre('gerbe', e.x, e.y, e.r * 1.05, e.gerbe ? 0.5 : 0.72, e.gerbe ? 'clair' : 'ambre');
        if (e.gerbe) break;
        E.naitre('etoile', e.x, e.y, e.r * 0.62, 0.18);
        E.naitre('anneau', e.x, e.y, e.r, 0.3, 'ambre');
        E.tacher(e.x, e.y, e.r * 0.34);
        P.gerbe('braise', e.x, e.y, 12, e.r * 2.4, 0.7, 4.6);
        this.courber(e.x, e.y, e.r * 1.35, 0.4, e.grand ? 8 : 5);
        this.secouer(e.grand ? 3 : 1.6);
        if (e.grand) this.illuminer(0.2);
        break;
      case 'rebond':
        P.gerbe('poussiere', e.x, e.y, 3, 60, 0.45, 8);
        P.gerbe('braise', e.x, e.y - 14, 5, 130, 0.3, 3.4);
        E.naitre('anneau', e.x, e.y - 14, 26, 0.22);
        break;
      case 'boite':
        P.gerbe('braise', e.x, e.y - 24, e.bal ? 26 : 12, 100, 0.7, 4);
        E.naitre('anneau', e.x, e.y, e.bal ? 110 : 64, 0.45);
        break;
      case 'claque':
        E.naitre('rayons', e.x, e.y - 12, e.r * 0.92, 0.42);
        E.naitre('etoile', e.x, e.y - 18, 58, 0.2);
        P.gerbe('braise', e.x, e.y - 14, 26, e.r * 2.2, 0.65, 5);
        this.courber(e.x, e.y - 8, e.r * 1.4, 0.5, e.r > 120 ? 10 : 7);
        this.secouer(e.r > 120 ? 5 : 3);
        this.illuminer(0.2);
        break;
      case 'soldat':
        P.gerbe('poussiere', e.x, e.y, 5, 55, 0.45, 9);
        E.naitre('anneau', e.x, e.y, 30, 0.26);
        break;
      case 'plomb':
        if (e.volee) this.secouer(1.4);
        break;
      case 'ralliee':
        P.gerbe('braise', e.x, e.y - 16, 12, 100, 0.6, 4);
        E.naitre('colonne', e.x, e.y, 15, 0.5);
        E.naitre('anneau', e.x, e.y, 40, 0.36);
        break;
      case 'tape':
        // toute une troupe frappe à la fois : une étoile suffit à chacune
        E.naitre('etoile', e.x, e.y - 12, 13, 0.12);
        break;
      case 'etincelle':
        E.relier(e.x, e.y, e.x2, e.y2, 0.17);
        E.naitre('etoile', e.x2, e.y2, 17, 0.14);
        P.gerbe('braise', e.x2, e.y2, 3, 120, 0.3, 3.2);
        break;
      case 'prendFeu':
        P.gerbe('braise', e.x, e.y - 12, 5, 80, 0.45, 3.8);
        break;
      case 'gele':
        P.gerbe('froid', e.x, e.y - 8, 3, 46, 0.5, 3);
        break;
      case 'brise':
        E.naitre('etoile', e.x, e.y - 12, 27, 0.17, 'froid');
        P.gerbe('froid', e.x, e.y - 12, 8, 190, 0.42, 4.6);
        break;
      case 'pique':
        E.naitre('rayons', e.x, e.y - 14, 54, 0.24);
        E.naitre('anneau', e.x, e.y - 10, 42, 0.24);
        P.gerbe('braise', e.x, e.y - 14, 9, 200, 0.35, 4);
        break;
      case 'veilleuse':
        E.naitre('etoile', e.x, e.y - 71, 24, 0.16);
        break;
      case 'tocsin':
        E.naitre('anneau', e.x, e.y, e.r, 0.7);
        this.courber(e.x, e.y, e.r * 1.1, 0.7, 8);
        E.naitre('rayons', e.x, e.y - 10, e.r * 0.8, 0.5);
        this.illuminer(0.35);
        this.secouer(4);
        break;
      case 'cierge':
        P.gerbe('braise', e.x, e.y - 30, 8, 60, 0.7, 3.6);
        E.naitre('anneau', e.x, e.y, PROCESSION.escorte, 0.6);
        break;
      case 'offrande':
        P.gerbe('braise', e.x, e.y - 14, 36, 160, 1.2, 5);
        E.naitre('colonne', e.x, e.y, 24, 1.1);
        break;
      case 'profanation':
        P.gerbe('froid', e.x, e.y - 24, 40, 260, 0.9, 6);
        this.secouer(5);
        break;
      case 'fioleTombee':
        P.gerbe('braise', e.x, e.y - 8, 10, 90, 0.5, 4);
        break;
      case 'sursaut': {
        const q = this.but.tete(p, e.indice);
        P.gerbe('braise', q.x, q.y, 26, 260, 0.8, 5);
        break;
      }
      case 'reveilMime':
        P.gerbe('froid', e.x, e.y - 68, 16, 120, 0.6, 5);
        break;
      case 'eteint': {
        const q = this.but.tete(p, e.indice);
        P.gerbe('encre', q.x, q.y, 26, 90, 1.5, 16);
        P.gerbe('braise', q.x, q.y, 10, 70, 0.8, 4);
        break;
      }
      case 'allume': {
        const r = p.reverberes[e.indice]!;
        const q = this.but.tete(p, e.indice);
        P.gerbe('braise', q.x, q.y, 60, 330, 1.4, 6);
        E.naitre('anneau', r.x, r.y, 620, 1.5);
        this.courber(r.x, r.y, 560, 1.3, 11);
        E.naitre('rayons', q.x, q.y, 260, 0.9);
        E.naitre('colonne', r.x, r.y, 34, 1.2);
        this.illuminer(0.7);
        this.secouer(6);
        break;
      }
      case 'mimeAllume':
        P.gerbe('braise', e.x, e.y - 70, 34, 240, 1.1, 5);
        E.naitre('anneau', e.x, e.y, 190, 0.8);
        break;
      case 'pose':
        P.gerbe('braise', e.x, e.y - 66, 90, 360, 2, 6);
        for (const [r, t] of [[220, 1.1], [480, 1.9], [900, 3]] as const) E.naitre('anneau', e.x, e.y, r, t);
        E.naitre('colonne', e.x, e.y, 46, 1.8);
        E.naitre('rayons', e.x, e.y - 66, 360, 1.4);
        this.illuminer(0.8);
        break;
      default:
    }
  }

  /** Convertit une position du monde en pixels CSS (utile aux tests). */
  versEcran(x: number, y: number): { x: number; y: number } {
    return { x: (x - this.gx) * this.echelle, y: (y - this.gy) * this.echelle };
  }

  dessiner(p: Partie, alpha: number, dt: number, pouce: Pouce | null, dtReel = dt): void {
    this.horloge += dt;
    this.eclair = Math.max(0, this.eclair - dtReel * 2.8); // même si la rue se fige, un éclair passe
    if (!this.pret(dtReel)) return;
    this.atelier.avancer(this.hate);
    const { gl } = this;
    const j = p.joueur;
    const jx = melanger(j.ox, j.x, alpha);
    const jy = melanger(j.oy, j.y, alpha);
    this.animer(p, dt, jx, jy);
    this.lampes = this.but.lampes(p);

    this.apaisee = p.apaisee;
    const v = p.gardien ?? p.mere;
    this.entree = v?.geste === 'entree' ? 0.06 + 0.94 * borner(v.t / (v.duree * 0.75), 0, 1) ** 0.6
      : v?.geste === 'releve' ? 1 - 0.5 * Math.sin(borner(v.t / v.duree, 0, 1) * Math.PI) ** 0.7 // il se referme, puis se redresse
      : (v?.leve ?? 1);
    if (gl) {
      gl.temps += dt;
      gl.etape('');
      gl.etape('attente');
      this.releverVivants(gl, p);
      gl.etape('héros');
    }

    // ── cadre
    const s = this.echelle * this.dpr;
    const sx = (this.secousse ? (Math.random() - 0.5) * this.secousse : 0) - this.elan.x;
    const sy = (this.secousse ? (Math.random() - 0.5) * this.secousse : 0) - this.elan.y;
    this.gx = Math.round((this.cx - this.vl / 2 + sx) * s) / s;
    this.gy = Math.round((this.cy - this.vh / 2 + sy) * s) / s;
    const cadrer = (k: Pinceau): void => k.setTransform(s, 0, 0, s, -this.gx * s, -this.gy * s);
    const c = gl ? gl.commencer(this.gx, this.gy, this.vl, this.vh) : this.ctx!;
    if (!gl) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#0a0d1a';
      c.fillRect(0, 0, this.toile.width, this.toile.height);
    }
    cadrer(c);
    const R: Regard = { c, p, alpha, t: this.horloge, jx, jy, visible: (x, y, r) => this.visible(x - r, y - r, r * 2, r * 2) };

    // ── scène, en encre et en pierre
    this.dessinerSol(c);
    this.lieu?.sol(R);
    this.air.sol(c);
    this.eclats.dessinerTaches(c, R.visible);
    this.dessinerOmbresDesMaisons(c);
    this.dessinerOmbresPortees(c, p, alpha, jx, jy);
    this.dessinerBatiments(c);
    this.dessinerDebout(R);
    if (this.lieu instanceof Gare) for (const f of this.lieu.fumer(p, dt)) this.particules.naitre('encre', f.x, f.y, Math.random() * 60 - 30, -90, 1.1, 17);
    this.particules.dessinerEncre(c);
    this.air.devant(c, this);

    // ── lumière
    gl?.etape('scène');
    this.eclairer(p, alpha, jx, jy);
    const climat = CLIMATS[this.quartier.id];
    if (gl) {
      gl.eclairer(climat);
      cadrer(c);
    } else this.voile.appliquer(c);
    dessinerDangers(c, p.dangers, this.horloge, R.visible);

    // ── ce qui brille par soi-même
    c.globalCompositeOperation = 'lighter';
    this.dessinerFenetres(c, p);
    this.dessinerLueurs(R);
    this.lieu?.lueurs(R);
    this.dessinerYeux(c, p, alpha);
    this.restes.braises(c, R.visible);
    this.dessinerFeux(R);
    this.dessinerRencontres(c, p);
    this.particules.dessinerFeux(c);
    this.eclats.dessiner(c);
    c.globalCompositeOperation = 'source-over';
    if (this.aube > 0) this.dessinerAube(c);
    // le rouge monte au bord : un coup, ou une vie qui baisse
    const alerte = p.phase === 'jeu' ? borner(1 - p.vie / (p.stats.vieMax * JOUEUR.seuilAlerte), 0, 1) : 0;
    const rougeur = Math.max(this.coup * 0.5, alerte > 0 ? 0.16 + alerte * 0.2 + 0.06 * Math.sin(this.horloge * 5) : 0);
    const rouge = rougeur > 0.01 ? Math.min(0.75, rougeur * 1.7) : 0;
    const eclair = this.eclair > 0.01 ? this.eclair * 0.34 : 0;
    // ── ce qui doit rester net : après les halos et l'étalonnage
    if (gl) {
      gl.etape('lueurs');
      gl.finir(climat, dt, undefined, eclair, rouge);
      cadrer(c);
    }
    this.montrerHeros(c, p, jx, jy, dtReel);
    this.dessinerTenue(R);
    this.dessinerPortee(c, p, jx, jy);
    this.dessinerVie(c, p, jx, jy);
    this.dessinerPresages(c, p, jx, jy);
    c.globalCompositeOperation = 'source-over';

    // ── écran
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // la carte graphique les a déjà mêlés à l'image finale
    if (!gl && rouge) {
      const g = c.createRadialGradient(this.largeur / 2, this.hauteur / 2, this.hauteur * 0.3, this.largeur / 2, this.hauteur / 2, this.hauteur * 0.6);
      g.addColorStop(0, 'rgba(190,16,48,0)');
      g.addColorStop(1, `rgba(190,16,48,${rouge})`);
      c.fillStyle = g;
      c.fillRect(0, 0, this.largeur, this.hauteur);
    }
    if (!gl && eclair) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = eclair;
      c.fillStyle = '#ffb45c';
      c.fillRect(0, 0, this.largeur, this.hauteur);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }
    if (pouce?.actif) this.dessinerPouce(c, pouce);
    gl?.pinceau.vider();
    gl?.etape('traits nets');
  }

  /** Une ombre passe devant lui : on le montre quand même. On ne doit jamais le chercher des yeux. */
  private montrerHeros(c: Pinceau, p: Partie, jx: number, jy: number, dt: number): void {
    const cache = p.phase !== 'defaite' && (masquent(p, jx, jy) || p.ennemis.some((e) => {
      const g = GABARIT[e.type];
      return e.y > jy && e.etat !== 'emerge' && !e.maitre?.altitude && Math.abs(e.x - jx) < g.l * 0.55 * e.taille + 8 && e.y - jy < g.h * 0.85 * e.taille;
    }));
    this.cache += ((cache ? 1 : 0) - this.cache) * Math.min(1, dt * 11);
    const v = this.vivants.get('heros');
    if (this.cache < 0.05 || (!v && this.cache < 0.5)) return;
    c.save();
    c.translate(jx, jy);
    c.globalAlpha = v ? this.cache * 0.92 : 1;
    if (v) c.drawImage(v as unknown as CanvasImageSource, -PORTRAIT.x, -PORTRAIT.y, PORTRAIT.l, PORTRAIT.h);
    else dessinerLampiste(c, this.pose, p.derniere?.posee);
    c.restore();
  }

  /** Ceux qu'on redessine à chaque image : peints à part d'abord, pour que leur bord accroche la lumière. */
  private releverVivants(gl: MoteurGL, p: Partie): void {
    const { l, h, x, y } = PORTRAIT;
    const res = Math.min(3, this.echelle * this.dpr * 1.1);
    this.vivants.clear();
    this.vivants.set('heros', gl.vivant('heros', l, h, res, (c) => {
      c.translate(x, y);
      dessinerLampiste(c, this.pose, p.derniere?.posee);
    }));
    if (p.doublures.length) this.vivants.set('doublure', gl.vivant('doublure', l, h, res, (c) => {
      c.translate(x, y);
      dessinerLampiste(c, this.doublure);
    }));
    if (p.but?.id === 'escorte') this.vivants.set('lou', gl.vivant('lou', l, h, res, (c) => {
      c.translate(x, y);
      dessinerLou(c, this.but.lou);
    }));
    for (const k of p.derniere?.compagnons ?? []) this.vivants.set(k.id, gl.vivant(k.id, l, h, res, (c) => {
      c.translate(x, y);
      dessinerLampiste(c, marcheDe(k));
    }));
  }

  // ───────────────────────── animation ─────────────────────────

  private animer(p: Partie, dt: number, jx: number, jy: number): void {
    const j = p.joueur;
    const allure = Math.min(1, Math.hypot(j.vx, j.vy) / 90);
    this.pose.allure += (allure - this.pose.allure) * Math.min(1, dt * 12);
    const pied = Math.floor(this.pose.marche / Math.PI);
    this.pose.marche += dt * 11 * this.pose.allure;
    this.pose.souffle! += dt;
    if (Math.abs(j.vx) > 14) this.pose.sens = Math.sign(j.vx);
    this.pose.volte! += (this.pose.sens - this.pose.volte!) * Math.min(1, dt * 18);
    if (Math.floor(this.pose.marche / Math.PI) !== pied && this.pose.allure > 0.5) {
      // le pied se pose : un peu de poussière, ou un rond dans l'eau
      if (this.air.mouille) this.air.rond(jx - this.pose.sens * 2, jy + 1);
      else this.particules.naitre('poussiere', jx - this.pose.sens * 5, jy, -j.vx * 0.12, -14, 0.5, 6);
    }
    this.flotter(dt, jx, jy);
    this.doublure.souffle! += dt * 3;
    this.doublure.marche = Math.sin(this.horloge * 2.6) * 0.9;
    this.doublure.allure = 0.55;
    this.doublure.balancier = Math.sin(this.horloge * 5) * 0.5;
    this.restes.avancer(dt);
    for (const r of this.restes.liste) if (r.duree > 2 && Math.random() < dt * 40) this.particules.naitre('braise', r.x + (Math.random() - 0.5) * 60, r.y - Math.random() * 130, (Math.random() - 0.5) * 40, -60, 1.6, 5);
    this.air.avancer(dt, this, p, jx, jy);
    this.pose.concentration += ((j.immobile ? 0.7 : 0) - this.pose.concentration) * Math.min(1, dt * 9);
    this.pose.repit = j.repit;
    this.balancierV += (-this.pose.balancier * 46 - this.balancierV * 3 + Math.sin(this.pose.marche) * 16 * this.pose.allure) * dt;
    this.pose.balancier += this.balancierV * dt;

    this.secousse = Math.max(0, this.secousse - dt * 26);
    const K = this.elan;
    const pas = Math.min(dt, 0.03);
    K.vx += (-K.x * 420 - K.vx * 30) * pas;
    K.vy += (-K.y * 420 - K.vy * 30) * pas;
    K.x += K.vx * pas;
    K.y += K.vy * pas;
    this.eclats.avancer(dt);
    this.cadran.t = Math.max(0, this.cadran.t - dt);
    this.coup = Math.max(0, this.coup - dt * 2.6);
    const jour = p.phase === 'victoire' ? 1 : (p.derniere?.jour ?? 0);
    if (this.aube < jour) this.aube = Math.min(jour, this.aube + dt / 5);
    else if (this.aube > jour) this.aube = Math.max(jour, this.aube - dt / 2.4); // il est resté : le jour se referme
    if (p.phase === 'defaite') this.extinction = Math.min(1, this.extinction + dt / 1.3);

    const suivi = Math.min(1, dt * 5);
    this.cx += (jx + j.vx * 0.22 - this.cx) * suivi;
    // face à un grand, le regard se partage : il est haut, et doit tenir à l'écran
    const v = p.phase === 'jeu' ? ((p.gardien ?? p.mere)?.e ?? null) : null;
    const partage = v ? borner((v.y - 70 - jy) * 0.42, -95, 60) : 0;
    this.cy += (jy + this.vh * this.cadrage + j.vy * 0.22 + partage - this.cy) * suivi;

    const P = this.particules;
    P.avancer(dt, jx + lanterne(this.pose).x, jy + lanterne(this.pose).y);
    if (p.phase !== 'jeu') return;
    for (const e of p.ennemis) {
      if (e.brulureReste > 0 && Math.random() < dt * 7) P.naitre('braise', e.x + (Math.random() - 0.5) * 12, e.y - 10, 0, -30, 0.4, 3);
    }
    const grand = p.gardien ?? p.mere;
    if (grand && !grand.intouchable && Math.random() < dt * 40 && p.refugeDe(grand.e.x, grand.e.y)) {
      // la lampe le brûle : cela doit se voir
      P.naitre('braise', grand.e.x + (Math.random() - 0.5) * 54, grand.e.y - Math.random() * 120, (Math.random() - 0.5) * 30, -50, 0.8, 5);
    }
    if (Math.random() < dt * 7) {
      const l = lanterne(this.pose);
      P.naitre('braise', jx + l.x, jy + l.y - 4, (Math.random() - 0.5) * 26, -26, 0.9, 2.4);
    }
    this.but.avancer(dt, p, P);
    p.reverberes.forEach((r, i) => {
      const q = this.but.tete(p, i);
      if (r.enCours && Math.random() < dt * 34 * P.densite) {
        const t = Math.random();
        const l = lanterne(this.pose);
        const o = this.but.source(p, { x: jx + l.x, y: jy + l.y });
        P.naitre('braise', melanger(o.x, q.x, t), melanger(o.y, q.y, t) - Math.sin(t * Math.PI) * 14, (Math.random() - 0.5) * 20, -12, 0.45, 3.4);
      }
      if (r.allume && Math.random() < dt * 3) P.naitre('braise', q.x + (Math.random() - 0.5) * 8, q.y - 5, (Math.random() - 0.5) * 14, -20, 1.3, 2.6);
    });
  }

  /** L'écharpe suit : chaque point garde son élan, et reste à sa distance du précédent. */
  private flotter(dt: number, jx: number, jy: number): void {
    const E = this.echarpe;
    const n = noeud(this.pose);
    const x = jx + n.x;
    const y = jy + n.y;
    if (!E.length || Math.hypot(E[0]!.x - x, E[0]!.y - y) > 60) {
      E.length = 0;
      for (let i = 0; i < 7; i++) E.push({ x: x - this.pose.sens * i * 3, y: y + i * 1.5, ax: x - this.pose.sens * i * 3, ay: y + i * 1.5 });
    }
    if (dt > 0) {
      const pas = Math.min(dt, 0.033);
      E[0]!.x = x;
      E[0]!.y = y;
      for (let i = 1; i < E.length; i++) {
        const q = E[i]!;
        const vx = (q.x - q.ax) * 0.9;
        const vy = (q.y - q.ay) * 0.9;
        q.ax = q.x;
        q.ay = q.y;
        q.x += vx + (-this.pose.sens * 260 + Math.sin(this.horloge * 1.3) * 60) * pas * pas;
        q.y += vy + (170 + Math.sin(this.horloge * 6.4 - i * 0.9) * 330) * pas * pas;
      }
      for (let k = 0; k < 4; k++) for (let i = 1; i < E.length; i++) {
        const a = E[i - 1]!;
        const b = E[i]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const f = (d - 3.6) / d;
        const part = i === 1 ? 0 : 0.5;
        a.x += dx * f * part;
        a.y += dy * f * part;
        b.x -= dx * f * (1 - part);
        b.y -= dy * f * (1 - part);
      }
    }
    this.pose.echarpe = E.map((q) => ({ x: q.x - E[0]!.x + n.x, y: Math.min(-3, q.y - E[0]!.y + n.y) }));
  }

  // ───────────────────────── scène ─────────────────────────

  private visible(x: number, y: number, l: number, h: number): boolean {
    return x < this.gx + this.vl && x + l > this.gx && y < this.gy + this.vh && y + h > this.gy;
  }

  private dessinerSol(c: Pinceau): void {
    const dehors = this.gx < 0 || this.gy < 0 || this.gx + this.vl > this.quartier.largeur || this.gy + this.vh > this.quartier.hauteur;
    if (dehors && c instanceof PinceauGL) {
      // l'eau là où on la voit : une bande par côté, qui passe un peu sous la margelle
      const { largeur: L, hauteur: H } = this.quartier;
      const M = 3;
      const x1 = this.gx + this.vl;
      const y1 = this.gy + this.vh;
      const h0 = Math.max(this.gy, M);
      const h1 = Math.min(y1, H - M);
      if (this.gy < 0) c.eau(this.gx, this.gy, this.vl, M - this.gy);
      if (y1 > H) c.eau(this.gx, H - M, this.vl, y1 - H + M);
      if (this.gx < 0) c.eau(this.gx, h0, M - this.gx, h1 - h0);
      if (x1 > L) c.eau(L - M, h0, x1 - L + M, h1 - h0);
    }
    else if (dehors) {
      const derive = (this.horloge * 5) % 240;
      for (let y = Math.floor(this.gy / 240) * 240; y < this.gy + this.vh; y += 240) {
        for (let x = Math.floor((this.gx - derive) / 240) * 240 + derive; x < this.gx + this.vl; x += 240) c.drawImage(this.decor.eau, x, y, 240.6, 240.6);
      }
    }
    const { largeur, hauteur } = this.quartier;
    const x1 = Math.min(this.gx + this.vl, largeur);
    const y1 = Math.min(this.gy + this.vh, hauteur);
    if (c instanceof PinceauGL) {
      const x0 = Math.max(0, this.gx);
      const y0 = Math.max(0, this.gy);
      // sous une maison, personne ne le verra
      const maisons = this.decor.batiments.filter(({ b }) => b.type !== 'wagon' && b.l > 60 && b.h > 60 && this.visible(b.x, b.y, b.l, b.h)).map(({ b }) => ({ x: b.x + SEUIL_MAISON, y: b.y + SEUIL_MAISON, l: b.l - 2 * SEUIL_MAISON, h: b.h - 2 * SEUIL_MAISON }));
      if (x1 > x0 && y1 > y0) c.sol(this.decor.paves, this.decor.lavis, creuser({ x: x0, y: y0, l: x1 - x0, h: y1 - y0 }, maisons), DALLE, largeur, hauteur);
    } else {
      c.save();
      c.beginPath();
      c.rect(0, 0, largeur, hauteur);
      c.clip();
      for (let y = Math.max(0, Math.floor(this.gy / DALLE)) * DALLE; y < y1; y += DALLE) {
        for (let x = Math.max(0, Math.floor(this.gx / DALLE)) * DALLE; x < x1; x += DALLE) c.drawImage(this.decor.paves, x, y, DALLE + 0.6, DALLE + 0.6);
      }
      c.restore();
      c.drawImage(this.decor.lavis, 0, 0, largeur, hauteur);
    }
    for (const t of this.decor.taches) if (this.visible(t.x, t.y, t.l, t.h)) c.drawImage(t.toile, t.x, t.y, t.l, t.h);
    // le quai : au-delà, l'eau noire
    if (dehors) this.dessinerQuai(c);
  }

  /** Le bord de la ville : sa margelle sur les quatre côtés, et au sud, le mur qu'on voit plonger. */
  private dessinerQuai(c: Pinceau): void {
    const { largeur: L, hauteur: H } = this.quartier;
    const { quai } = this.decor;
    const { long, large, haut } = QUAI;
    const k = quai.width / long;
    const poser = (n: number, dessin: (i: number) => void): void => {
      for (let i = 0; i < n; i++) dessin(i);
    };
    // les côtés et le nord : la margelle seule
    c.fillStyle = ENCRE;
    c.globalAlpha = 0.5;
    c.fillRect(-10, H + haut * 0.5, L + 20, haut * 0.5);
    c.globalAlpha = 1;
    if (this.gy < 0) poser(Math.ceil(L / long), (i) => {
      if (this.visible(i * long, -large, long, large)) c.drawImage(quai, 0, 0, quai.width, large * k, i * long, -large + 4, Math.min(long, L - i * long) + 0.5, large);
    });
    for (const x of [-large + 4, L - 4]) {
      if (!this.visible(x, 0, large, H)) continue;
      c.save();
      c.translate(x + (x < 0 ? 0 : large), 0);
      c.rotate(Math.PI / 2);
      c.scale(1, x < 0 ? -1 : 1);
      poser(Math.ceil(H / long), (i) => c.drawImage(quai, 0, 0, quai.width, large * k, i * long, 0, Math.min(long, H - i * long) + 0.5, large));
      c.restore();
    }
    if (this.gy + this.vh > H) poser(Math.ceil(L / long), (i) => {
      if (this.visible(i * long, H, long, haut)) c.drawImage(quai, i * long, H - 4, long + 0.5, large + haut);
    });
  }

  private dessinerBatiments(c: Pinceau): void {
    for (const d of this.decor.batiments) {
      const { b, marge, toile } = d;
      if (this.visible(b.x - marge, b.y - marge, b.l + marge * 2, b.h + marge * 2)) {
        c.drawImage(toile, b.x - marge, b.y - marge, b.l + marge * 2, b.h + marge * 2);
      }
    }
  }

  /** La lune est basse : chaque maison couche son ombre sur la rue. */
  private dessinerOmbresDesMaisons(c: Pinceau): void {
    c.fillStyle = 'rgba(16,8,44,1)';
    for (const [k, f] of [[1, 0.2], [0.72, 0.16]] as const) {
      const dx = 46 * k;
      const dy = 30 * k;
      c.globalAlpha = f;
      for (const { b } of this.decor.batiments) {
        if (b.type === 'haie' || !this.visible(b.x, b.y, b.l + dx, b.h + dy)) continue;
        c.beginPath();
        c.moveTo(b.x + b.l, b.y + 6);
        c.lineTo(b.x + b.l + dx, b.y + 6 + dy);
        c.lineTo(b.x + b.l + dx, b.y + b.h + dy);
        c.lineTo(b.x + dx, b.y + b.h + dy);
        c.lineTo(b.x, b.y + b.h);
        c.lineTo(b.x + b.l, b.y + b.h);
        c.closePath();
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  /** Les silhouettes, couchées sur le pavé par la lanterne et par les réverbères. */
  private coucherOmbres(c: PinceauGL, p: Partie, alpha: number, jx: number, jy: number): void {
    const feux: { x: number; y: number; r: number; f: number }[] = [];
    if (this.extinction < 1 && !p.derniere?.posee) feux.push({ x: jx + lanterne(this.pose).x * 0.27, y: jy, r: p.stats.halo * 1.02, f: 1 - this.extinction });
    for (const r of this.lampes) if (r.allume) feux.push({ x: r.x, y: r.y, r: REVERBERE.refuge.rayon * 1.3, f: 0.75 });
    const grande = p.but instanceof Siege ? p.reverberes[0]! : null;
    if (grande?.allume) feux.push({ x: grande.x, y: grande.y, r: REVERBERE.refuge.rayon * 1.3, f: 0.75 });
    if (p.derniere?.posee) feux.push({ x: DERNIERE.poteau.x, y: DERNIERE.poteau.y, r: p.stats.halo * 1.4, f: 1 });
    const coucher = (im: HTMLCanvasElement, ax: number, ay: number, l: number, h: number, x: number, y: number, taille: number, haut: number): void => {
      for (const q of feux) {
        const dx = x - q.x;
        const dy = y - q.y;
        const d = Math.hypot(dx, dy);
        if (d > q.r || d < 5) continue;
        c.ombre(im, ax, ay, l, h, x, y, dx / d, dy / d, Math.min(haut * (0.5 + d / 75), 150), taille, 0.8 * q.f * Math.min(1, (q.r - d) / 40 + 0.15));
      }
    };
    for (const e of p.ennemis) {
      if (e.etat === 'feinte' || e.maitre?.altitude) continue;
      const x = melanger(e.ox, e.x, alpha);
      const y = melanger(e.oy, e.y, alpha);
      if (!this.visible(x - 90, y - 90, 180, 180)) continue;
      const im = this.imageDe(e);
      coucher(im.encre, im.ax, im.ay, im.l, im.h, x, y, e.taille, im.ay * 0.8 * e.taille);
    }
    const lampe = this.sil.reverbere;
    if (grande && this.visible(grande.x - 160, grande.y - 160, 320, 320)) {
      const g = this.sil.grandeLampe;
      coucher(g.encre, g.ax, g.ay, g.l, g.h, grande.x, grande.y, 1, g.ay * 0.7);
    }
    for (const r of this.lampes) if (this.visible(r.x - 120, r.y - 120, 240, 240)) coucher(lampe.encre, lampe.ax, lampe.ay, lampe.l, lampe.h, r.x, r.y, 1, lampe.ay * 0.8);
    this.quartier.ronds.forEach((r, i) => {
      if (r.type === 'arbre' && this.visible(r.x - 160, r.y - 160, 320, 320)) coucher(this.decor.arbres[i % this.decor.arbres.length]!, 60, 122, 120, 130, r.x, r.y, 1, 104);
    });
    const heros = this.vivants.get('heros');
    if (heros) for (const q of feux.slice(1)) {
      const dx = jx - q.x;
      const dy = jy - q.y;
      const d = Math.hypot(dx, dy);
      const { x, y, l, h } = PORTRAIT;
      if (d < q.r && d > 5) c.ombre(heros, x, y, l, h, jx, jy, dx / d, dy / d, Math.min(h * (0.5 + d / 75), 120), 1, 0.5 * Math.min(1, (q.r - d) / 40));
    }
  }

  /** Les ombres longues qui s'ouvrent en éventail autour de la lanterne. */
  private dessinerOmbresPortees(c: Pinceau, p: Partie, alpha: number, jx: number, jy: number): void {
    const couchees = c instanceof PinceauGL && this.qualite > 0;
    if (couchees) this.coucherOmbres(c, p, alpha, jx, jy);
    c.fillStyle = 'rgba(24,8,46,0.5)';
    const eventail = (x: number, y: number, demi: number, longueur: number, force: number): void => {
      const dx = x - jx;
      const dy = y - jy;
      const d = Math.hypot(dx, dy) || 1;
      if (d > p.stats.halo + 20 || d < 6) return;
      const ux = dx / d;
      const uy = dy / d;
      const L = Math.min(longueur * (0.35 + d / 90), 120);
      c.globalAlpha = force;
      c.beginPath();
      c.moveTo(x - uy * demi, y + ux * demi);
      c.lineTo(x + uy * demi, y - ux * demi);
      c.lineTo(x + ux * L + uy * demi * 1.9, y + uy * L - ux * demi * 1.9);
      c.lineTo(x + ux * L - uy * demi * 1.9, y + uy * L + ux * demi * 1.9);
      c.fill();
    };
    for (const e of p.ennemis) {
      const x = melanger(e.ox, e.x, alpha);
      const y = melanger(e.oy, e.y, alpha);
      if (e.etat === 'feinte' || !this.visible(x - 70, y - 70, 140, 140)) continue;
      const rampe = e.type === 'rampant' || e.type === 'ancien' || e.type === 'porteur';
      if (this.qualite > 0 && !couchees && e.lum > 0.1) eventail(x, y, ENNEMIS[e.type].rayon * e.taille * (rampe ? 0.75 : 0.5), e.maitre ? 110 : rampe ? 26 : 60, e.lum);
      if (e.etat !== 'emerge') continue;
      // la flaque d'où elle sort
      const g = 1.5 - 0.5 * (e.t / APPARITION.emergence);
      c.globalAlpha = 1;
      c.beginPath();
      c.ellipse(x, y, ENNEMIS[e.type].rayon * 1.18 * e.taille * g, ENNEMIS[e.type].rayon * 0.45 * e.taille * g, 0, 0, T);
      c.fill();
    }
    if (!couchees) for (const r of this.lampes) eventail(r.x, r.y, 3.4, 90, 1);
    if (!couchees && p.but instanceof Siege) eventail(p.but.garde.x, p.but.garde.y, 9, 110, 1);
    for (const r of this.quartier.ronds) if (r.type !== 'statue' && !(couchees && r.type === 'arbre')) eventail(r.x, r.y, r.type === 'puits' ? 22 : r.type === 'cloche' ? 40 : r.type === 'fontaine' ? 52 : 5, 90, 1);
    for (const s of p.statues?.statues ?? []) eventail(s.x, s.y, 11, 90, 1);
    c.globalAlpha = 1;
    // l'ombre du Lampiste, à ses pieds
    c.beginPath();
    c.ellipse(jx, jy + 1, 11, 4.4, 0, 0, T);
    c.fill();
  }

  /** Ceux qui sont sortis avec leur lampe, les Mimes allumés, et le poteau qui attend. */
  private dresserDerniere({ c, alpha }: Regard, d: Derniere, ajouter: (y: number, f: () => void) => void): void {
    for (const k of d.compagnons) {
      const x = melanger(k.ox, k.x, alpha);
      const y = melanger(k.oy, k.y, alpha);
      if (!this.visible(x - 26, y - 56, 52, 62)) continue;
      ajouter(y, () => {
        c.save();
        c.translate(x, y);
        c.globalAlpha = Math.min(1, k.t * 1.6);
        c.fillStyle = 'rgba(4,5,12,0.55)';
        c.beginPath();
        c.ellipse(0, 1, 11, 4.2, 0, 0, T);
        c.fill();
        const v = this.vivants.get(k.id);
        if (v) c.drawImage(v as unknown as CanvasImageSource, -PORTRAIT.x, -PORTRAIT.y, PORTRAIT.l, PORTRAIT.h);
        else dessinerLampiste(c, marcheDe(k));
        c.restore();
      });
    }
    for (const l of d.lueurs) if (this.visible(l.x - 20, l.y - 100, 40, 110)) ajouter(l.y, () => this.poser(c, this.sil.reverbere, l.x, l.y, 1, 1, 1, 0, 0));
    const P = DERNIERE.poteau;
    if (this.visible(P.x - 20, P.y - 84, 40, 92)) ajouter(P.y, () => {
      c.save();
      c.translate(P.x, P.y);
      dessinerPoteau(c, d.posee);
      c.restore();
    });
  }

  private dessinerDebout(R: Regard): void {
    const { c, p, alpha, jx, jy } = R;
    type Piece = { y: number; f: () => void };
    const pieces: Piece[] = [];
    for (let i = 0; i < this.quartier.ronds.length; i++) {
      const r = this.quartier.ronds[i]!;
      if ((r.type !== 'puits' && r.type !== 'arbre') || !this.visible(r.x - 60, r.y - 122, 120, 140)) continue;
      pieces.push({
        y: r.y + (r.type === 'puits' ? 10 : 0),
        f: () => {
          if (r.type === 'puits') c.drawImage(this.decor.puits, r.x - 38, r.y - 54, 76, 90);
          else c.drawImage(this.decor.arbres[i % this.decor.arbres.length]!, r.x - 60, r.y - 122, 120, 130);
        },
      });
    }
    this.but.debout(R, (y, f) => pieces.push({ y, f }), (x, y) => this.poser(c, this.sil.grandeLampe, x, y, 1, 1, 1, 0, 0), this.vivants.has('lou') ? (k) => k.drawImage(this.vivants.get('lou') as unknown as CanvasImageSource, -PORTRAIT.x, -PORTRAIT.y, PORTRAIT.l, PORTRAIT.h) : undefined);
    for (const r of this.lampes) {
      if (this.visible(r.x - 20, r.y - 100, 40, 110)) pieces.push({ y: r.y, f: () => this.poser(c, this.sil.reverbere, r.x, r.y, 1, 1, r.allume ? 1 : 0.4, 0, 0) });
    }
    for (const e of p.ennemis) {
      const x = melanger(e.ox, e.x, alpha);
      const y = melanger(e.oy, e.y, alpha);
      const g = GABARIT[e.type];
      if (e.maitre && this.entree <= 0.02) continue;
      if (!this.visible(x - g.l, y - g.h, g.l * 2, g.h + 12)) continue;
      pieces.push({ y, f: () => this.dessinerOmbre(c, e, x, y - (e.maitre?.altitude ?? 0), jx, jy) });
    }
    for (const r of this.restes.liste) if (this.visible(r.x - r.im.ax, r.y - r.im.ay, r.im.l, r.im.h + 12)) pieces.push({ y: r.y, f: () => this.restes.dessiner(c, r) });
    this.air.debout(R.visible, (y, f) => pieces.push({ y, f: () => f(c) }));
    for (const q of p.coffrets) {
      if (!q.pris && this.visible(q.x - 24, q.y - 44, 48, 54)) pieces.push({ y: q.y, f: () => {
        c.fillStyle = 'rgba(8,6,20,0.5)';
        c.beginPath();
        c.ellipse(q.x, q.y, 21, 6, 0, 0, T);
        c.fill();
        poserMorceau(c, 'coffret', q.x - 25, q.y - 43, 50);
      } });
    }
    const { procession, marchand } = p.rencontres;
    if (procession) procession.file.forEach((m, i) => {
      const x = melanger(m.ox, m.x, alpha);
      const y = melanger(m.oy, m.y, alpha);
      if (!m.la || !this.visible(x - 30, y - 66, 60, 76)) return;
      const porte = i === PROCESSION.rang;
      const serie = porte ? this.sil.civiere : this.sil.pleureuse;
      const im = serie[Math.floor(((this.horloge * 0.8 + i * 0.37) % 1) * serie.length)]!;
      pieces.push({ y, f: () => {
        c.globalAlpha = 1 - procession.efface;
        this.poser(c, im, x, y + Math.sin(this.horloge * 3 + i) * 0.8, procession.sensX, 1, 1, 0, -1, 0, 1, false);
        c.globalAlpha = 1;
        if (porte && procession.coffret) poserMorceau(c, 'coffret', x - 22, y - 58, 44);
      } });
    });
    if (marchand && this.visible(marchand.x - 40, marchand.y - 84, 80, 94)) {
      const im = this.sil.marchand[Math.floor(((this.horloge * 0.4) % 1) * this.sil.marchand.length)]!;
      const d = Math.hypot(jx - marchand.x, jy - marchand.y) || 1;
      pieces.push({ y: marchand.y, f: () => this.poser(c, im, marchand.x, marchand.y, jx < marchand.x ? -1 : 1, 1, 1.4, (jx - marchand.x) / d, (jy - marchand.y) / d) });
    }
    for (const k of p.arsenal.chiens) {
      const x = melanger(k.ox, k.x, alpha);
      const y = melanger(k.oy, k.y, alpha);
      if (k.fondu || !this.visible(x - 32, y - 42, 64, 50)) continue;
      const vif = Math.hypot(k.vx, k.vy);
      const im = this.sil.chien[vif < 25 ? 0 : Math.floor(((this.horloge * (1.2 + vif / 130) + k.phase) % 1) * this.sil.chien.length)]!;
      pieces.push({ y, f: () => {
        c.save();
        c.translate(x, y);
        // il fond par les pattes
        c.scale(k.vx < -5 ? -1 : 1, 0.35 + 0.65 * k.cire);
        c.drawImage(im, -24, -34, 50, 38.3);
        c.restore();
      } });
    }
    for (const q of p.arsenal.cierges) {
      if (this.visible(q.x - 10, q.y - 24, 20, 26)) pieces.push({ y: q.y, f: () => c.drawImage(this.sil.cierge, q.x - 10, q.y - 24, 20, 26) });
    }
    dresserJouets(R, (y, f) => pieces.push({ y, f }));
    this.lieu?.debout(R, (y, f) => pieces.push({ y, f: () => f(c) }));
    pieces.push({
      y: jy,
      f: () => {
        c.save();
        c.translate(jx, jy);
        if (p.joueur.repit > 0 && p.phase === 'jeu') c.globalAlpha = 0.75 + 0.25 * Math.sin(this.horloge * 32);
        this.but.porter(c, p, this.pose.volte ?? this.pose.sens, Math.abs(Math.cos(this.pose.marche)) * 2 * this.pose.allure);
        const v = this.vivants.get('heros');
        if (v) c.drawImage(v as unknown as CanvasImageSource, -PORTRAIT.x, -PORTRAIT.y, PORTRAIT.l, PORTRAIT.h);
        else dessinerLampiste(c, this.pose, p.derniere?.posee);
        c.restore();
      },
    });
    for (const d of p.doublures) if (this.visible(d.x - 40, d.y - 70, 80, 80)) pieces.push({
      y: d.y,
      f: () => {
        const f = Math.min(1, d.t * 6, (d.duree - d.t) * 5);
        c.save();
        c.translate(d.x, d.y);
        // elle entre en scène : large et basse, puis debout
        c.scale(d.sens * (1 + 0.5 * (1 - Math.min(1, d.t * 6))), 0.3 + 0.7 * Math.min(1, d.t * 6));
        c.globalAlpha = f * (0.8 + 0.12 * Math.sin(this.horloge * 19 + d.x));
        const v = this.vivants.get('doublure');
        if (v) c.drawImage(v as unknown as CanvasImageSource, -PORTRAIT.x, -PORTRAIT.y, PORTRAIT.l, PORTRAIT.h);
        else dessinerLampiste(c, this.doublure);
        c.restore();
      },
    });
    if (p.derniere) this.dresserDerniere(R, p.derniere, (y, f) => pieces.push({ y, f }));
    pieces.sort((a, b) => a.y - b.y);
    for (const q of pieces) q.f();
    c.globalAlpha = 1;
  }

  private imageDe(e: Ennemi): Image {
    const t = this.horloge;
    if (e.type === 'rampant') {
      const s = e.petite ? this.sil.petite : this.sil.rampant;
      return s[Math.floor(((t * (e.petite ? 2.1 : 1.5) + e.phase) % 1) * s.length)]!;
    }
    if (e.type === 'moucheur') {
      const s = e.etat === 'inspire' || e.etat === 'fonce' ? this.sil.moucheurInspire : this.sil.moucheur;
      return s[Math.floor(((t * 0.9 + e.phase) % 1) * s.length)]!;
    }
    if (e.type === 'veuve') {
      const s = e.etat === 'pleure' ? this.sil.veuveLevee : this.sil.veuve;
      return s[Math.floor(((t * 0.7 + e.phase) % 1) * s.length)]!;
    }
    if (e.type === 'ancien') return this.sil.ancien[Math.floor(((t * 0.8 + e.phase) % 1) * this.sil.ancien.length)]!;
    if (e.maitre) {
      const s = this.sil.grand(e.type, e.etat === 'geste');
      return s[Math.floor(((t * 0.6) % 1) * s.length)]!;
    }
    if (e.type === 'sonneur') {
      const s = e.etat === 'sonne' ? this.sil.sonneurLeve : this.sil.sonneur;
      return s[Math.floor(((t * (e.etat === 'sonne' ? 2.6 : 0.8) + e.phase) % 1) * s.length)]!;
    }
    if (e.type === 'jumelle') {
      const s = e.etat === 'marche' || e.etat === 'emerge' ? this.sil.jumelle : this.sil.jumelleTendue;
      return s[Math.floor(((t * 1.3 + e.phase) % 1) * s.length)]!;
    }
    if (e.type === 'porteur') return this.sil.porteur[Math.floor(((t * 0.7 + e.phase) % 1) * this.sil.porteur.length)]!;
    if (e.etat === 'feinte') return this.sil.reverbere;
    if (e.etat === 'reveil') return this.sil.mimeEveil[Math.min(2, Math.floor((e.t / MIME.dureeReveil) * 3))]!;
    return this.sil.mime[Math.floor(((t * 1.4 + e.phase) % 1) * this.sil.mime.length)]!;
  }

  private dessinerOmbre(c: Pinceau, e: Ennemi, x: number, y: number, jx: number, jy: number): void {
    const sens = e.etat === 'feinte' ? 1 : e.dirX < -0.05 ? -1 : 1;
    // figée, elle tremble ; gelée, seulement quand la glace va lâcher
    if (e.fige > 0 && e.froid > -0.35 && !this.apaisee) x += Math.sin(this.horloge * 60 + e.phase) * 0.8;
    let dy = 0;
    let penche = 0;
    if (e.type === 'moucheur') {
      dy = Math.sin(this.horloge * 2.6 + e.phase) * 2.5 - 2;
      if (e.etat === 'fonce') penche = 0.5;
      if (e.etat === 'inspire') penche = -0.18 * Math.min(1, e.t / MOUCHEUR.inspiration);
      if (e.etat === 'essouffle') penche = 0.24;
    }
    const d = Math.hypot(jx - x, jy - y) || 1;
    if (e.type === 'veuve') dy = Math.sin(this.horloge * 1.8 + e.phase) * 2 - 2;
    const entree = e.maitre ? this.entree : 1;
    let leve = entree;
    let large = 1;
    if (e.etat === 'emerge') {
      // elle jaillit de sa flaque, dépasse un peu, puis retombe à sa taille
      const u = Math.min(1, e.t / APPARITION.emergence) - 1;
      leve = 0.12 + 0.88 * (1 + 2.5 * u * u * u + 1.5 * u * u);
      large = 0.8 + 0.2 * (u + 1);
    } else if (e.etat !== 'feinte' && e.fige <= 0) {
      // elle se dandine, et un coup la tasse et la fait reculer
      const mou = e.maitre ? 0.25 : 1;
      if (e.type !== 'veuve' && e.type !== 'moucheur') penche += Math.sin(this.horloge * 5.2 + e.phase * 9) * 0.035 * mou;
      const k = e.choc * mou;
      large += 0.15 * k;
      leve *= 1 - 0.13 * k;
      penche += (x < jx ? -1 : 1) * sens * 0.12 * k;
      x -= ((jx - x) / d) * 3.4 * k;
      dy -= ((jy - y) / d) * 2.4 * k;
    }
    // dans le halo, le liseré est d'ambre et tourné vers la flamme ; au-dehors, c'est la lune
    // figée par la Montre ou la Clé, l'ambre la quitte
    const dedans = e.lum > 0.5 && e.fige <= 0;
    this.poser(c, this.imageDe(e), x, y + dy, sens, e.taille, 1.2 + e.choc * 1.6, (jx - x) / d, (jy - y) / d, penche, leve, dedans, e.choc, this.contours && e.etat !== 'feinte', large);
  }

  /** Pose une silhouette avec un liseré du côté de la lumière. `eclair` : blanchie par un coup. */
  private poser(c: Pinceau, im: Image, x: number, y: number, sens: number, taille: number, lisere: number, lx: number, ly: number, penche = 0, leve = 1, ambre = true, eclair = 0, net = false, large = 1): void {
    c.save();
    c.translate(x, y);
    if (penche) c.rotate(penche * sens);
    c.scale(sens * taille * large, taille * leve);
    if (net) c.drawImage(this.sil.contour(im), -im.ax, -im.ay, im.l, im.h);
    if (ambre && !this.gl && this.qualite > 1 && (lx || ly)) c.drawImage(im.lisere, -im.ax + lx * sens * lisere, -im.ay + ly * lisere, im.l, im.h);
    c.drawImage(ambre ? im.encre : im.lune, -im.ax, -im.ay, im.l, im.h);
    if (eclair > 0.4) {
      c.globalAlpha = (eclair - 0.4) * (this.gl ? 0.75 : 1.3);
      c.drawImage(im.lisere, -im.ax, -im.ay, im.l, im.h);
      c.globalAlpha = 1;
    }
    c.restore();
  }

  /** La Montre arrêtée : un cadran pâle, à cinq heures dix. */
  private dessinerCadran(c: Pinceau, x: number, y: number, r: number, force: number): void {
    c.strokeStyle = FROID;
    c.globalAlpha = force;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, r, 0, T);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * T;
      const long = i % 3 ? 0.94 : 0.88;
      c.moveTo(x + Math.cos(a) * r * long, y + Math.sin(a) * r * long);
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    for (const [heure, long] of [[5 + 1 / 6, 0.42], [2, 0.66]] as const) {
      const a = (heure / 12) * T - T / 4;
      c.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2);
      c.lineTo(x + Math.cos(a) * r * long, y + Math.sin(a) * r * long);
    }
    c.stroke();
    c.globalAlpha = 1;
  }

  // ───────────────────────── lumière ─────────────────────────

  private eclairer(p: Partie, alpha: number, jx: number, jy: number): void {
    const L = this.lumiere;
    const a = this.aube;
    const mort = 1 - this.extinction;
    // la nuit est bleue, mais on y voit : jamais d'écran noir en jeu
    const base = (0.4 + 0.6 * mort) * (1 + 0.025 * p.nbAllumes);
    const r = Math.round(melanger(this.quartier.nuit[0] * base, 236, a));
    const v = Math.round(melanger(this.quartier.nuit[1] * base, 196, a));
    const b = Math.round(melanger(this.quartier.nuit[2] * base, 158, a));
    L.ouvrir(this.gx, this.gy, this.vl, this.vh, [r, v, b]);

    const vacille = 1 + (Math.sin(this.horloge * 9.1) * 0.5 + Math.sin(this.horloge * 23.7) * 0.3 + Math.sin(this.horloge * 4.3) * 0.4) * 0.012;
    const l = lanterne(this.pose);
    // la source reste au sol, sous la lanterne : le halo dessiné est la portée exacte de l'arme
    const D = p.derniere;
    if (D?.posee) L.halo(DERNIERE.poteau.x, DERNIERE.poteau.y, p.stats.halo * vacille * 1.4, p.murs);
    else if (mort > 0.01) L.halo(jx + l.x * 0.27, jy, p.stats.halo * vacille * mort * 1.05, p.murs, 0.3 + 0.7 * mort);
    if (D) {
      for (const k of D.compagnons) L.point(melanger(k.ox, k.x, alpha), melanger(k.oy, k.y, alpha) - 4, D.lumiere * 1.28, 0.95 * Math.min(1, k.t));
      for (const k of D.lueurs) L.point(k.x, k.y - 6, DERNIERE.mime.lumiere * 1.2, 0.9 * Math.min(1, k.t * 2));
      if (D.etape === 'adieu' && !D.posee) L.point(DERNIERE.poteau.x, DERNIERE.poteau.y - 20, 110, 0.35 + 0.5 * D.pose, D.pose === 0);
    }

    // la lueur froide se noie dans l'ambre : la règle est la même pour un réverbère et pour un Mime
    const horsHalo = (x: number, y: number): number => borner((Math.hypot(x - jx, y - jy) - p.stats.halo * 0.75) / 70, 0, 1);
    this.but.eclairer(L, p, alpha, this.horloge);
    const eclat = p.but instanceof Siege ? this.but.vigueur(p.but, this.horloge) : 1;
    for (let i = 0; i < p.reverberes.length; i++) {
      const q = p.reverberes[i]!;
      if (p.but instanceof Siege && i) break; // cinq branches, mais un seul pied
      if (p.but instanceof Chasse && p.but.pies[i]!.etat !== 'prise') continue; // sa flamme est au bec de la pie
      if (q.allume) {
        let f = this.fanaux.get(i);
        if (!f) {
          f = L.cuire(q.x, q.y, REVERBERE.refuge.rayon * 1.45, p.murs);
          this.fanaux.set(i, f);
        }
        const naissance = Math.min(1, q.allumeDepuis * 2.5 + a);
        const reserve = 0.5 + 0.5 * (q.reserve / REVERBERE.refuge.reserve);
        L.fanal(f, naissance * reserve * eclat * (1 + Math.sin(this.horloge * 5 + i) * 0.03), 0.6 + 0.4 * naissance);
      } else {
        L.point(q.x, q.y - 30, 62, 0.75 * horsHalo(q.x, q.y), true);
        if (q.progres > 0) L.point(q.x, q.y, REVERBERE.rayonTenue * 1.25, (q.enCours ? 0.55 : 0.2) + q.progres * 0.4);
      }
    }
    for (const e of p.ennemis) {
      if (e.etat === 'feinte') L.point(e.x, e.y - 30, 62, 0.75 * horsHalo(e.x, e.y) * paupiereMime(p.temps, e.phase), true);
    }
    for (const q of p.arsenal.cierges) L.point(q.x, q.y, q.rayon * 1.3, 0.85 * borner((q.duree - q.t) * 2, 0, 1));
    for (const q of p.arsenal.brasiers) L.point(q.x, q.y, q.rayon * 1.5, 0.8 * borner((q.duree - q.t) * 2, 0, 1));
    const S = p.arsenal.souffle;
    if (S) for (const k of [0.3, 0.65]) L.point(jx + Math.cos(S.angle) * S.portee * k, jy + Math.sin(S.angle) * S.portee * k, S.portee * (0.4 + k * 0.4), 0.8 * borner(Math.min(S.t, S.duree - S.t) * 8, 0, 1));
    for (const k of p.arsenal.chiens) if (!k.fondu) L.point(melanger(k.ox, k.x, alpha), melanger(k.oy, k.y, alpha) - 10, 46, 0.8);
    const { procession, marchand } = p.rencontres;
    if (marchand) L.point(marchand.x, marchand.y - 14, 74, 0.8);
    if (procession) procession.file.forEach((m, i) => {
      if (m.la) L.point(m.x, m.y - 24, i === PROCESSION.rang ? 60 : 44, 0.8 * (1 - procession.efface), i !== PROCESSION.rang && Math.floor(procession.cierges * PROCESSION.pleureuses) <= (i > PROCESSION.rang ? i - 1 : i));
    });
    for (const o of p.arsenal.encensoirs) L.point(jx + o.dx, jy + o.dy, 42, 0.8);
    for (const f of p.arsenal.phalenes) L.point(melanger(f.ox, f.x, alpha), melanger(f.oy, f.y, alpha) + 10, 30, 0.7);
    for (const q of p.coffrets) if (!q.pris) L.point(q.x, q.y - 8, 60, 0.8);
    for (const t of p.arsenal.projectiles) L.point(melanger(t.ox, t.x, alpha), melanger(t.oy, t.y, alpha), 34, 0.8);
    eclairerJouets(L, p, alpha);
    for (const o of p.ondes) if (o.type !== 'cloche' && o.type !== 'montre' && o.type !== 'note') L.point(o.x, o.y, o.r * 1.6, 1 - (o.r / o.rMax) * 0.5);
  }

  private dessinerFenetres(c: Pinceau, p: Partie): void {
    const allumes = p.reverberes.filter((r) => r.allume);
    if (allumes.length === 0) return;
    for (const d of this.decor.batiments) {
      if (!this.visible(d.b.x, d.b.y, d.b.l, d.b.h)) continue;
      for (const f of d.fenetres) {
        const x = d.b.x + f.x;
        const y = d.b.y + f.y;
        let force = 0;
        for (const r of allumes) {
          const dist = Math.hypot(r.x - x, r.y - y);
          const portee = 480 + this.aube * 900;
          if (dist > portee) continue;
          // les fenêtres se rallument une à une, en s'éloignant du réverbère
          const retard = 0.5 + (dist / portee) * 3 + f.rang * 2.5;
          const t = p.phase === 'victoire' ? this.aube * 6 : r.allumeDepuis;
          if (f.rang < 0.8 || this.aube > 0) force = Math.max(force, borner((t - retard) * 0.8, 0, 1));
        }
        if (force <= 0) continue;
        c.globalAlpha = force * (0.8 + 0.08 * Math.sin(this.horloge * 3 + f.rang * 40));
        c.fillStyle = '#d98232';
        if (f.ronde) {
          c.beginPath();
          c.arc(x + f.l / 2, y + f.h / 2, f.l / 2, 0, T);
          c.fill();
          c.globalAlpha = force * 0.5;
          c.drawImage(GLOIRE, x + f.l / 2 - 44, y + f.h / 2 - 44, 88, 88);
          continue;
        }
        c.fillRect(x + 0.8, y + f.h * 0.3, f.l / 2 - 1.2, f.h * 0.2);
        c.fillRect(x + f.l / 2 + 0.6, y + f.h * 0.3, f.l / 2 - 1.2, f.h * 0.2);
        c.fillRect(x + 0.8, y + f.h * 0.55, f.l / 2 - 1.2, f.h * 0.42);
        c.fillRect(x + f.l / 2 + 0.6, y + f.h * 0.55, f.l / 2 - 1.2, f.h * 0.42);
        c.globalAlpha = force * 0.4;
        c.drawImage(GLOIRE, x + f.l / 2 - 26, y + f.h / 2 - 26, 52, 52);
      }
    }
    c.globalAlpha = 1;
  }

  /** Lueurs des réverbères : ambre s'ils vivent, froide s'ils attendent. Et celles qui mentent. */
  private dessinerLueurs(R: Regard): void {
    const { c, p, jx, jy } = R;
    const poser = (x: number, y: number, r: number, force: number, froid: boolean): void => {
      if (force <= 0.01 || !this.visible(x - r, y - r, r * 2, r * 2)) return;
      c.globalAlpha = force;
      c.drawImage(froid ? GLOIRE_FROIDE : GLOIRE, x - r, y - r, r * 2, r * 2);
    };
    const eclat = p.but instanceof Siege ? this.but.vigueur(p.but, this.horloge) : 1;
    p.reverberes.forEach((r, i) => {
      if (p.but instanceof Chasse && p.but.pies[i]!.etat !== 'prise') return;
      const { x, y } = this.but.tete(p, i);
      if (r.allume) {
        if (this.visible(x - 30, y - 29, 60, 50)) this.air.papillons(c, x, y - 1, x);
        const n = (0.92 + Math.sin(this.horloge * 11 + x) * 0.05) * eclat;
        poser(x, y, 58, n, false);
        poser(x, y, 15, eclat, false);
      } else {
        poser(x, y, 24, 0.75 * (1 - r.progres), true);
        if (r.progres > 0) poser(x, y, 14 + 36 * r.progres, Math.min(1, r.progres * 1.3), false);
      }
    });
    this.but.lueurs(R, poser);
    // les habitants portent des flammes nues : sans ces lueurs, l'ombre de la rue les peindrait en brun
    const brule = (x: number, y: number, pose: Pose, force: number): void => flammesDe(pose, (fx, fy) => {
      const b = Math.sin(this.horloge * 12 + fx * 3);
      poser(x + fx, y + fy, 9.5 + b, 0.85 * force, false);
      poser(x + fx, y + fy, 4.5 + b * 0.3, 0.8 * force, false);
    });
    // et leur lampe éclaire autour d'eux, comme celle qu'on porte
    const porte = (x: number, y: number, pose: Pose, force: number): void => {
      const l = lanterne(pose);
      poser(x + l.x, y + l.y, 22 * (1 + 0.06 * Math.sin(this.horloge * 17)), 0.42 * force, false);
      brule(x, y, pose, force);
    };
    brule(jx, jy, this.pose, 1 - this.extinction);
    for (const d of p.doublures) porte(d.x, d.y, { ...this.doublure, sens: d.sens }, Math.min(1, d.t * 4));
    const D = p.derniere;
    if (D) {
      for (const k of D.compagnons) porte(k.x, k.y, marcheDe(k), Math.min(1, k.t));
      for (const k of D.lueurs) poser(k.x, k.y - 71, 40 + 4 * Math.sin(this.horloge * 9 + k.phase), Math.min(1, k.t * 2), false);
      if (D.posee) for (const r of [64, 18]) poser(DERNIERE.poteau.x, DERNIERE.poteau.y - 68, r, 1, false);
    }
    for (const e of p.ennemis) {
      if (e.etat === 'feinte') poser(e.x, e.y - 71, 24, 0.75 * paupiereMime(p.temps, e.phase), true);
      else if (e.etat === 'reveil') poser(e.x, e.y - 71, 30, 0.75 * (1 - e.t / MIME.dureeReveil), true);
    }
    c.globalAlpha = 1;
  }

  private dessinerYeux(c: Pinceau, p: Partie, alpha: number): void {
    for (const e of p.ennemis) {
      const cible = e.eclaire && p.phase === 'jeu' ? 1 : 0;
      e.lum += (cible - e.lum) * (cible > e.lum ? 0.2 : 0.14);
      if (e.etat === 'feinte' || (e.etat === 'emerge' && e.t < APPARITION.emergence * 0.5)) continue;
      const x = melanger(e.ox, e.x, alpha);
      const y = melanger(e.oy, e.y, alpha);
      const place = GABARIT[e.type];
      if (!this.visible(x - place.l, y - place.h, place.l * 2, place.h + 10)) continue;
      const g = e.petite ? this.sil.regardPetite : this.sil.regard[e.type];
      const sens = e.dirX < -0.05 ? -1 : 1;
      const bat = (this.horloge * 0.35 + e.phase * 3) % 1;
      const paupiere = bat < 0.035 ? 0.1 : 1;
      const ouverture = Math.min(1, e.t * 1.6 + (e.type === 'rampant' ? 0 : 0.4)) * paupiere;
      let taille = e.taille;
      if (e.type === 'moucheur' && e.etat === 'inspire') taille *= 1 + 0.7 * (e.t / MOUCHEUR.inspiration);
      if (e.type === 'mime') taille *= 1.5;
      if (e.type === 'ancien') taille *= 1.9;
      if (e.type === 'veuve') taille *= e.etat === 'pleure' ? 1.7 : 1.15;
      if (e.type === 'jumelle') taille *= 0.9;
      if (e.type === 'sonneur') taille *= e.etat === 'sonne' ? 1.7 : 1.1;
      if (e.type === 'porteur') taille *= 1.25;
      // la cloche les presse : leurs yeux s'agrandissent
      if (e.hate > 0) taille *= 1.35;
      if (e.maitre) {
        // le vide, sous le manteau, luit
        if (this.entree <= 0.02 || e.maitre.altitude) continue;
        c.globalAlpha = (0.32 + 0.1 * Math.sin(this.horloge * 2.3)) * this.entree;
        const V = VIDE[e.type] ?? [46, 128, 124];
        c.drawImage(GLOIRE_NUIT, x - V[0], y - V[1], V[0] * 2, V[2]);
        taille = (e.type === 'veilleur' ? 2.6 : 1.8) * this.entree;
        if (e.etat === 'geste') taille *= 1.3;
      }
      c.globalAlpha = 1 - e.lum * 0.35;
      const l = 26 * taille;
      const h = 16 * taille * ouverture;
      const penche = e.type === 'moucheur' && e.etat === 'fonce' ? 12 * sens : 0;
      c.drawImage((e.proie && this.sil.yeuxDeBraise[e.type]) || this.sil.yeux[e.type], x + g.x * sens * e.taille + penche - l / 2, y + g.y * e.taille - h / 2, l, h);
    }
    c.globalAlpha = 1;
  }

  // ───────────────────────── feu ─────────────────────────

  private dessinerFeux(R: Regard): void {
    const { c, p, alpha, jx, jy } = R;
    // cire
    for (const q of p.cires) {
      const x = melanger(q.ox, q.x, alpha);
      const y = melanger(q.oy, q.y, alpha);
      if (!this.visible(x - 8, y - 8, 16, 16)) continue;
      const r = q.valeur > 1 ? 8.5 : 6.5;
      c.globalAlpha = 0.95 * Math.min(1, (45 - q.age) / 4);
      c.drawImage(GLOIRE, x - r, y - r, r * 2, r * 2);
      c.fillStyle = AMBRE_CLAIR;
      c.beginPath();
      c.moveTo(x, y - 4);
      c.quadraticCurveTo(x + 3, y, x, y + 2.4);
      c.quadraticCurveTo(x - 3, y, x, y - 4);
      c.fill();
    }
    // fioles d'huile : elles brillent et tournent, pour qu'on ait envie de marcher dessus
    for (const f of p.fioles) {
      if (!this.visible(f.x - 40, f.y - 40, 80, 80)) continue;
      const saut = Math.sin(this.horloge * 3 + f.x) * 2.5;
      const pouls = 0.5 + 0.5 * Math.sin(this.horloge * 4 + f.x);
      c.globalAlpha = 0.65 + 0.25 * pouls;
      c.drawImage(GLOIRE, f.x - 34, f.y - 44 + saut, 68, 68);
      c.strokeStyle = AMBRE;
      c.lineWidth = 2;
      c.setLineDash([7, 6]);
      c.lineDashOffset = -this.horloge * 16;
      c.beginPath();
      c.ellipse(f.x, f.y, 20 + pouls * 2, 9 + pouls, 0, 0, T);
      c.stroke();
      c.setLineDash([]);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      poserMorceau(c, 'fiole', f.x - 21, f.y - 37 + saut, 42);
      c.globalCompositeOperation = 'lighter';
    }
    this.dessinerArmes(c, p, alpha, jx, jy);
    dessinerBrasiers(R);
    dessinerSouffle(R);
    dessinerFlammesDeQueue(R);
    dessinerEtoiles(R);
    brulerOmbres(R, this.sil.flammeches);
    gelerOmbres(R, this.sil.cristaux);
    brillerJouets(R, this.sil.flammeches);
    neiger(R);
    // braises lancées
    for (const t of p.arsenal.projectiles) {
      const x = melanger(t.ox, t.x, alpha);
      const y = melanger(t.oy, t.y, alpha) - 12;
      if (t.de) {
        dessinerTir(c, p, t, x, y + 12);
        continue;
      }
      c.globalAlpha = 0.9;
      c.strokeStyle = AMBRE;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - t.vx * 0.05, y - t.vy * 0.05);
      c.stroke();
      c.drawImage(GLOIRE, x - 13, y - 13, 26, 26);
    }
    // le cadran de la Montre, puis les ondes de feu
    const K = this.cadran;
    if (K.t > 0 && K.t < K.duree) this.dessinerCadran(c, K.x, K.y, K.r, 0.6 * (K.t / K.duree));
    for (const o of p.ondes) {
      const t = o.r / o.rMax;
      c.strokeStyle = AMBRE;
      if (o.type === 'cloche') {
        // le bronze : deux anneaux fins, qui s'effacent vite
        for (const [k, f] of [[1, 0.6], [0.8, 0.28]] as const) {
          c.globalAlpha = (1 - t * 0.85) * f;
          c.lineWidth = 3.5 - 2 * t;
          c.beginPath();
          c.arc(o.x, o.y, o.r * k, 0, T);
          c.stroke();
        }
        continue;
      }
      if (o.type === 'montre') {
        this.dessinerCadran(c, o.x, o.y, o.r, 0.9);
        continue;
      }
      if (o.type === 'note') {
        // une note : un rond dans l'air, à peine
        c.globalAlpha = (1 - t) * 0.5;
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(o.x, o.y - 14, o.r, 0, T);
        c.stroke();
        continue;
      }
      c.globalAlpha = (1 - t) * 0.95;
      c.lineWidth = 2 + 8 * (1 - t);
      c.beginPath();
      c.arc(o.x, o.y, o.r, 0, T);
      c.stroke();
      c.lineWidth = 1.4;
      c.beginPath();
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * T + (i % 2) * 0.05;
        const r0 = o.r * (0.72 + (i % 3) * 0.06);
        c.moveTo(o.x + Math.cos(a) * r0, o.y + Math.sin(a) * r0);
        c.lineTo(o.x + Math.cos(a) * o.r * 1.06, o.y + Math.sin(a) * o.r * 1.06);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
    if (this.extinction >= 1) return;

    // le Chapeau est prêt à parer : un éclat pâle sur le bord
    if (p.gardePrete) {
      c.globalAlpha = 0.5 + 0.2 * Math.sin(this.horloge * 3);
      c.drawImage(GLOIRE_FROIDE, jx - 13, jy - 49, 26, 26);
      c.globalAlpha = 1;
    }

    // Hugo chauffé au rouge
    if (p.perso.rouge > 0) {
      c.globalAlpha = Math.min(1, p.perso.rouge * 2) * (0.32 + 0.1 * Math.sin(this.horloge * 14));
      c.drawImage(GLOIRE, jx - 38, jy - 56, 76, 76);
      c.globalAlpha = 1;
    }

    if (p.derniere?.posee) return; // sa lampe n'est plus à sa main
    // le halo réchauffe la pierre, sans la blanchir
    c.globalAlpha = 0.16 * (1 - this.extinction);
    c.drawImage(GLOIRE, jx - p.stats.halo, jy - p.stats.halo, p.stats.halo * 2, p.stats.halo * 2);

    // la lanterne
    const l = lanterne(this.pose);
    const r = 22 * (1 + 0.06 * Math.sin(this.horloge * 17));
    c.globalAlpha = 0.42 * (1 - this.extinction);
    c.drawImage(GLOIRE, jx + l.x - r, jy + l.y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  }

  private dessinerArmes(c: Pinceau, p: Partie, alpha: number, jx: number, jy: number): void {
    const A = p.arsenal;
    // cierges : la place qu'ils tiennent, puis la flamme
    for (const q of A.cierges) {
      if (!this.visible(q.x - 90, q.y - 90, 180, 180)) continue;
      const f = borner((q.duree - q.t) * 2, 0, 1);
      c.globalAlpha = 0.34 * f;
      c.strokeStyle = AMBRE;
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(q.x, q.y, q.rayon, 0, T);
      c.stroke();
      const r = 15 + Math.sin(this.horloge * 15 + q.x) * 1.6;
      c.globalAlpha = 0.95 * f;
      c.drawImage(GLOIRE, q.x - r, q.y - 18 - r, r * 2, r * 2);
    }
    // encensoirs : une chaîne, une boule, une traîne de fumée claire
    const evolue = p.niveaux.encensoir >= NIVEAU_EVOLUE;
    for (const o of A.encensoirs) {
      const x = jx + o.dx;
      const y = jy + o.dy - 10;
      const rayon = Math.hypot(o.dx, o.dy);
      c.strokeStyle = AMBRE;
      c.lineCap = 'round';
      const a0 = Math.atan2(o.dy, o.dx);
      const sens = o.exterieur ? 1 : -1;
      for (let i = 0; i < 4; i++) {
        c.globalAlpha = 0.5 - i * 0.12;
        c.lineWidth = 11 - i * 2;
        c.beginPath();
        c.arc(jx, jy - 10, rayon, a0 + sens * i * 0.17, a0 + sens * (i + 1) * 0.17, sens < 0);
        c.stroke();
      }
      if (!o.exterieur) {
        c.globalAlpha = 0.45;
        c.lineWidth = 1.3;
        c.setLineDash([3, 3]);
        c.beginPath();
        c.moveTo(jx, jy - 24);
        c.quadraticCurveTo(jx + o.dx * 0.5, jy - 6 + o.dy * 0.5, x, y);
        c.stroke();
        c.setLineDash([]);
      }
      c.globalAlpha = 0.9;
      const g = evolue ? 32 : 25;
      c.drawImage(GLOIRE, x - g, y - g, g * 2, g * 2);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      const b = evolue ? 40 : 34;
      c.drawImage(this.sil.encensoir, x - b / 2, y - b / 2, b, b);
      c.globalCompositeOperation = 'lighter';
    }
    // perche : un croissant qui balaie
    for (const f of A.fauches) {
      const t = f.t / PERCHE.geste;
      const tete = f.angle - f.demi + 2 * f.demi * Math.min(1, t * 1.5);
      const queue = f.angle - f.demi + 2 * f.demi * borner(t * 1.5 - 0.5, 0, 1);
      c.fillStyle = AMBRE;
      for (const [k, force] of [[0.62, 0.5], [0.8, 0.55]] as const) {
        c.globalAlpha = force * (1 - t * 0.7);
        c.beginPath();
        c.arc(jx, jy - 6, f.portee, queue, tete);
        c.arc(jx, jy - 6, f.portee * k, tete, queue, true);
        c.fill();
      }
      c.globalAlpha = 0.9 * (1 - t);
      c.strokeStyle = AMBRE_CLAIR;
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(jx, jy - 6, f.portee, queue, tete);
      c.stroke();
    }
    // phalènes : deux ailes qui battent
    for (const f of A.phalenes) {
      const x = melanger(f.ox, f.x, alpha);
      const y = melanger(f.oy, f.y, alpha);
      c.globalAlpha = 0.85;
      c.drawImage(GLOIRE, x - 15, y - 15, 30, 30);
      const aile = 3 + 5 * Math.abs(Math.sin(this.horloge * 21 + f.phase * 3));
      c.globalAlpha = 1;
      c.fillStyle = AMBRE_CLAIR;
      c.beginPath();
      for (const s of [-1, 1]) {
        c.moveTo(x, y);
        c.lineTo(x + s * aile, y - 6);
        c.lineTo(x + s * aile * 0.8, y + 3.5);
      }
      c.fill();
    }
    // coffrets : ils brillent, pour qu'on ait envie d'aller voir
    for (const q of p.coffrets) {
      if (q.pris || !this.visible(q.x - 50, q.y - 60, 100, 100)) continue;
      const r = 40 + 5 * Math.sin(this.horloge * 2.6);
      c.globalAlpha = 0.75;
      c.drawImage(GLOIRE, q.x - r, q.y - 14 - r, r * 2, r * 2);
      if (Math.random() < 0.06) this.particules.naitre('braise', q.x + (Math.random() - 0.5) * 26, q.y - 16, 0, -24, 1, 3);
    }
    // larmes de Veuve : froides, lentes, bien visibles
    for (const l of p.larmes) {
      const x = melanger(l.ox, l.x, alpha);
      const y = melanger(l.oy, l.y, alpha);
      if (!this.visible(x - 24, y - 24, 48, 48)) continue;
      c.globalAlpha = 0.95;
      c.drawImage(GLOIRE_NUIT, x - 24, y - 24, 48, 48);
      const a = Math.atan2(l.vy, l.vx);
      c.fillStyle = '#f2f6ff';
      c.beginPath();
      c.arc(x, y, VEUVE.rayonLarme * 0.62, a - 1.7, a + 1.7);
      c.lineTo(x - Math.cos(a) * 14, y - Math.sin(a) * 14);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  // ───────────────────────── les grands ─────────────────────────

  /** Le jour : une clarté qui descend du ciel, en longs rayons. */
  private dessinerAube(c: Pinceau): void {
    const a = this.aube;
    const h = this.vh;
    c.save();
    c.globalCompositeOperation = 'screen';
    const g = c.createLinearGradient(0, this.gy, 0, this.gy + h);
    g.addColorStop(0, `rgba(255,206,140,${0.62 * a})`);
    g.addColorStop(0.45, `rgba(255,170,120,${0.2 * a})`);
    g.addColorStop(1, 'rgba(255,150,120,0)');
    c.fillStyle = g;
    c.fillRect(this.gx, this.gy, this.vl, h);
    c.translate(this.gx + this.vl * 0.78, this.gy - h * 0.12);
    for (let i = 0; i < 7; i++) {
      const angle = 1.05 + i * 0.2 + Math.sin(this.horloge * 0.16 + i * 1.9) * 0.05;
      const large = 0.035 + (i % 3) * 0.022;
      const L = h * 1.5;
      c.fillStyle = `rgba(255,224,170,${(0.1 + (i % 2) * 0.05) * a})`;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(angle - large) * L, Math.sin(angle - large) * L);
      c.lineTo(Math.cos(angle + large) * L, Math.sin(angle + large) * L);
      c.fill();
    }
    c.restore();
  }

  // ───────────────────────── portée et vie ─────────────────────────

  /** La limite du cercle : un simple fil clair. Assez pour la lire, pas assez pour l'encombrer. */
  private dessinerPortee(c: Pinceau, p: Partie, jx: number, jy: number): void {
    if (p.phase !== 'jeu' && p.phase !== 'choix') return;
    c.beginPath();
    c.arc(jx, jy, p.stats.halo, 0, T);
    c.strokeStyle = '#ffeccb';
    c.globalAlpha = this.contours ? 0.85 : 0.42;
    c.lineWidth = this.contours ? 1.8 : 1;
    c.stroke();
    c.globalAlpha = 1;
  }

  /** La vie, sous les pieds, dès qu'elle est entamée : l'œil n'a pas à quitter le Lampiste. */
  private dessinerVie(c: Pinceau, p: Partie, jx: number, jy: number): void {
    const part = borner(p.vie / p.stats.vieMax, 0, 1);
    if (part >= 0.999 || p.phase !== 'jeu') return;
    const l = 40;
    const y = jy + 12;
    c.fillStyle = ENCRE;
    c.fillRect(jx - l / 2 - 1.5, y - 1.5, l + 3, 7);
    c.fillStyle = SANG;
    c.fillRect(jx - l / 2, y, l * part, 4);
  }

  /** Cercle à tenir autour d'un réverbère, gradué comme un cadran. */
  private dessinerTenue(R: Regard): void {
    const { c, p } = R;
    if (p.but) return this.but.net(R, (x, y, r, presence, progres, dedans, couleur) => this.cadranTenue(c, x, y, r, presence, progres, dedans, couleur));
    for (const r of p.reverberes) {
      if (r.allume) continue;
      const d = Math.hypot(r.x - p.joueur.x, r.y - p.joueur.y);
      if (d > 260) continue;
      const R = REVERBERE.rayonTenue;
      this.cadranTenue(c, r.x, r.y, R, borner((260 - d) / 120, 0, 1), r.progres, r.enCours, FROID);
    }
    const D = p.derniere;
    if (D?.etape !== 'adieu' || D.posee) return;
    const P = DERNIERE.poteau;
    this.cadranTenue(c, P.x, P.y, P.rayon, 1, D.pose, Math.hypot(P.x - p.joueur.x, P.y - p.joueur.y) < P.rayon, AMBRE_CLAIR);
  }

  private cadranTenue(c: Pinceau, x: number, y: number, R: number, presence: number, progres: number, dedans: boolean, couleur: string): void {
    c.save();
    c.translate(x, y);
    if (dedans) {
      // dedans, on est protégé : le cercle s'emplit
      c.globalAlpha = 0.13 + 0.04 * Math.sin(this.horloge * 4);
      c.fillStyle = AMBRE_CLAIR;
      c.beginPath();
      c.arc(0, 0, R, 0, T);
      c.fill();
    }
    c.globalAlpha = presence * 0.9;
    c.strokeStyle = couleur;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, R, 0, T);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * T;
      const k = i % 4 === 0 ? 7 : 3.5;
      c.moveTo(Math.cos(a) * R, Math.sin(a) * R);
      c.lineTo(Math.cos(a) * (R + k), Math.sin(a) * (R + k));
    }
    c.stroke();
    if (progres > 0) {
      c.globalAlpha = 1;
      c.strokeStyle = AMBRE;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(0, 0, R + 1, -Math.PI / 2, -Math.PI / 2 + progres * T);
      c.stroke();
    }
    c.restore();
  }

  /** Les fils des Jumelles, les cierges de la procession, l'étal du marchand. */
  private dessinerRencontres(c: Pinceau, p: Partie): void {
    const j = p.joueur;
    const R: Regard = { c, p, alpha: 1, t: this.horloge, jx: j.x, jy: j.y, visible: (x, y, r) => this.visible(x - r, y - r, r * 2, r * 2) };
    dessinerFils(R);
    dessinerCortege(R);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'lighter';
  }

  // ───────────────────────── présages ─────────────────────────

  private dessinerPresages(c: Pinceau, p: Partie, jx: number, jy: number): void {
    if (p.phase !== 'jeu' && p.phase !== 'choix') return;
    // Moucheur qui inspire : l'air file vers lui, puis la ligne du souffle se dessine.
    for (const e of p.ennemis) {
      if (e.etat !== 'inspire') continue;
      const t = e.t / MOUCHEUR.inspiration;
      const verrou = e.t > MOUCHEUR.inspiration - MOUCHEUR.verrou;
      const y0 = e.y - 24;
      c.strokeStyle = NUIT;
      c.lineWidth = 1.1;
      c.globalAlpha = 0.6 * t;
      c.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * T + e.phase;
        const r1 = 46 * (1 - ((t * 2.2 + i * 0.19) % 1)) + 9;
        c.moveTo(e.x + Math.cos(a) * r1, y0 + Math.sin(a) * r1);
        c.lineTo(e.x + Math.cos(a) * (r1 + 9), y0 + Math.sin(a) * (r1 + 9));
      }
      c.stroke();
      const L = MOUCHEUR.vitesseCharge * MOUCHEUR.dureeCharge;
      // le couloir du souffle : une bande pâle, et des chevrons qui filent vers la cible
      const demi = 15;
      const px = -e.viseY;
      const py = e.viseX;
      const pt = (long: number, large: number): [number, number] => [e.x + e.viseX * long + px * large, e.y - 6 + e.viseY * long + py * large];
      c.globalAlpha = verrou ? 0.3 : 0.16 * t;
      c.fillStyle = NUIT;
      c.beginPath();
      c.moveTo(...pt(8, demi));
      c.lineTo(...pt(L, demi));
      c.lineTo(...pt(L + 12, 0));
      c.lineTo(...pt(L, -demi));
      c.lineTo(...pt(8, -demi));
      c.fill();
      c.globalAlpha = verrou ? 0.95 : 0.45 * t;
      c.lineWidth = verrou ? 2.2 : 1.4;
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const long = 14 + ((i / 5 + this.horloge * 1.5) % 1) * (L - 14);
        c.moveTo(...pt(long - 7, demi * 0.66));
        c.lineTo(...pt(long, 0));
        c.lineTo(...pt(long - 7, -demi * 0.66));
      }
      c.stroke();
    }
    // Médaillons au bord de l'écran : lampes éteintes, gardien, coffres proches… et Mimes, qui se font passer pour des lampes.
    c.globalCompositeOperation = 'source-over';
    this.guides.ouvrir();
    const vue = { gx: this.gx, gy: this.gy, l: this.vl, h: this.vh, haut: this.gy + this.hautLibre / this.echelle };
    /** `vers` : par où passer pour y aller, si ce n'est pas tout droit. */
    const guide = (but: But, x: number, y: number, force: number, grand = false, vers = { x, y }, part?: number, alarme?: number): void => {
      // c'est le but lui-même qui doit se voir : le pont qui y mène peut être à l'écran sans que rien ne dise où aller
      if (seVoit(vue, x, y)) return;
      this.guides.poser(c, but, vue, appuyer(vue, jx, jy, vers), force * borner(1.25 - Math.hypot(x - jx, y - jy) / 2600, 0.6, 1), grand, this.horloge, part, alarme);
    };
    const { alarme } = this.but;
    for (const a of attentes(p, jx, jy, alarme)) guide(a.but, a.x, a.y, a.force, a.grand, a.vers, a.part, a.part === undefined ? 0 : alarme);
    for (const q of p.coffrets) if (!q.pris && (p.plan || Math.hypot(q.x - jx, q.y - jy) < COFFRET.lueur)) guide('coffre', q.x, q.y, 0.95);
    const { procession, marchand } = p.rencontres;
    if (marchand && Math.hypot(marchand.x - jx, marchand.y - jy) < MARCHAND.lueur) guide('ami', marchand.x, marchand.y, 0.95);
    const porte = procession?.coffret ? procession.file[PROCESSION.rang]! : null;
    if (porte?.la && !procession!.efface && Math.hypot(porte.x - jx, porte.y - jy) < MARCHAND.lueur) guide('coffre', porte.x, porte.y, 0.95);
    const { ruee } = p;
    if (ruee && ruee.t > -RUEE.preavis && ruee.t < (ruee.autour?.duree ?? RUEE.duree)) {
      const { x, y } = ruee.autour ?? { x: jx, y: jy };
      for (const a of ruee.angles) guide('foule', x + Math.cos(a) * 700, y + Math.sin(a) * 700, 1, true);
    }
    for (const e of p.ennemis) if (e.type === 'sonneur' && e.etat !== 'emerge' && Math.hypot(e.x - jx, e.y - jy) < 640) guide('cloche', e.x, e.y - 30, 0.95);
    for (const e of p.ennemis) {
      if (e.etat === 'feinte' && !p.but && p.nbAllumes < p.reverberes.length && Math.hypot(e.x - jx, e.y - jy) < MIME.distanceLeurre) guide('lampe', e.x, e.y, 0.62 * paupiereMime(p.temps, e.phase));
    }
    c.globalAlpha = 1;
  }

  private dessinerPouce(c: Pinceau, q: Pouce): void {
    c.strokeStyle = 'rgba(169,196,255,0.32)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(q.x0, q.y0, 46, 0, T);
    c.stroke();
    c.fillStyle = 'rgba(255,196,120,0.28)';
    c.beginPath();
    c.arc(q.x, q.y, 17, 0, T);
    c.fill();
  }
}
