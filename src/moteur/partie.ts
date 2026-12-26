import { ACCORD, accordDe, type IdAccord } from '../donnees/accords';
import { armesVides, estAmelioration, estArme, estFelee, estOffre, estSavoir, estProposable, etaler, IDS_AMELIORATIONS, niveauxVides, penchant, peutEvoluer, type IdAmelioration, type IdCarte, type Niveaux } from '../donnees/ameliorations';
import { BOITE, CLOCHE, IDS_ARMES, NIVEAU_EVOLUE, NIVEAU_MAX_ARME, type IdArme } from '../donnees/armes';
import {
  ANCIEN, ENDURCISSEMENT, ENNEMIS, GARDIEN, MERE, MIME, MOUCHEUR, NUEE, PLAFOND_ENNEMIS, PORTEUR, RUEE, SONNEUR, VEILLEUR, VEUVE, VISITEURS, type TypeEnnemi,
} from '../donnees/ennemis';
import { BLANCHE, etincellesBlanches } from '../donnees/blanche';
import { DERNIERE } from '../donnees/derniere';
import { EXPEDITION, type Bagage, type Etape } from '../donnees/expedition';
import { BRANCHES, ESCORTE, HATE_DES_HEURES, SIEGE, type IdBut } from '../donnees/buts';
import type { BilanNuit } from '../donnees/cite';
import { PERSONNAGES, REGLES, type IdPerso } from '../donnees/personnages';
import { contrecoup, effetsDuPerso, encaisse, goutteRamassee, gouttesEnPlus, leurre, nouvelEtat, savoirDu, vivre, type EtatPerso } from './personnage';
import { FELEES, IDS_FELEES, TIRAGE_FELEES, type IdFelee } from '../donnees/felees';
import { cirePourNiveau, COFFRET, EVOLUTION, FIOLE, JOUEUR } from '../donnees/lampiste';
import { MANIERES, PASSIFS, type Effets } from '../donnees/passifs';
import { effetsPortes, POUVOIRS, pouvoirsPortes, type Piece, type Pouvoirs } from '../donnees/objets';
import { PRESAGES, type FichePresage, type IdPresage } from '../donnees/presages';
import { MAREE } from '../donnees/fleaux';
import { QUARTIERS, REVERBERE, TIRAGE, type Bande, type IdLieu, type IdQuartier, type Quartier } from '../donnees/quartier';
import { OFFRES, RENCONTRES, type IdOffre } from '../donnees/rencontres';
import { etincellesGagnees, durete, PROFONDEUR, talentsVides, type RangsTalents } from '../donnees/talents';
import { APPARITION, ASSAUTS, RYTHME, STAGNATION, VAGUES } from '../donnees/vagues';
import { DONS_VERRE, donsVitrail, effetsVitrail, type IdDonVerre } from '../donnees/vitrail';
import { abordsDe, type Abords } from './abords';
import { Alea } from './alea';
import { Arsenal } from './arsenal';
import { Champ } from './champ';
import { borner, melanger, sortirDuRect, sortirDuRond, vueLibre, type Rect } from './geometrie';
import { Grille } from './grille';
import { estLourd, rallier } from './jouets';
import { briser, craquer, etincelle, piquer, propager, refroidir, veiller } from './manieres';
import { Bourdons, Maree, Statues, Train } from './fleaux';
import { Mere } from './mere';
import { Chef, GrandBourdon, Passeur, Tailleuse } from './meneurs';
import { Derniere } from './derniere';
import { Chasse } from './chasse';
import { Escorte } from './escorte';
import { Siege } from './siege';
import { Rencontres } from './rencontres';
import { calculerStatistiques, type Statistiques } from './statistiques';
import { leLong, tirerJarres, tirerLampes, tirerMimes, tirerTraversee } from './tirage';
import type { Cire, Coffret, Danger, Doublure, Ennemi, Entree, Evenement, Fiole, Grand, Larme, Onde, Phase, Reverbere } from './types';
import { dansDanger, Veilleur } from './veilleur';
import { jouerJumelle, jouerSonneur } from './visiteurs';

export const PAS = 1 / 60;

const MARGE_BORD = 26;
const tmp = { x: 0, y: 0 };
/** Le milieu d'un coup, là où l'on voit et entend l'impact. */
const milieu = (d: Danger): { x: number; y: number } => (d.forme === 'couloir' ? { x: d.x + (Math.cos(d.angle) * d.r) / 2, y: d.y + (Math.sin(d.angle) * d.r) / 2 } : { x: d.x, y: d.y });

/** Ce qu'on emporte en entrant dans la Nuit. */
export interface Preparatifs {
  arme?: IdArme;
  talents?: RangsTalents;
  /** 1 pour la première nuit ; chaque aube en ouvre une plus dure. */
  profondeur?: number;
  /** Ce qu'il porte : quatre objets au plus. */
  pieces?: readonly Piece[];
  presage?: IdPresage | null;
  /** Les verres posés à Sainte-Veille. */
  vitrail?: readonly number[];
  quartier?: IdLieu;
  /** Qui porte la lampe. La première et la dernière nuit, c'est toujours le Noctambre. */
  perso?: IdPerso;
  /** Nuits déjà vécues. La toute première reste la plus simple ; ensuite, la Nuit a plus d'un tour. */
  nuits?: number;
  /** Nuits qui comptent pour les découvertes. Absent : celles qu'on a vécues. */
  decouvertes?: number;
  /** Nuits déjà passées sur la Grand-Place sans voir le jour. */
  veilles?: number;
  /** Ce que la nuit demande. La première et la dernière sont toujours des rondes. */
  but?: IdBut;
  /** Une nuit courte, au milieu d'une expédition. */
  etape?: Etape;
}

/** Une ruée qui en veut à une place, et non au Lampiste. */
export interface Assaut {
  x: number;
  y: number;
  /** De combien de côtés elle arrive, et combien de Souffleurs et de Géants la suivent. */
  cotes: number;
  souffleurs: number;
  geants: number;
  /** Temps qu'elle met à sortir de la Nuit (s), et à quelle distance. */
  duree: number;
  distance: readonly [number, number];
}

/** Une nuit : tout l'état et toutes les règles, sans aucun affichage. */
export class Partie {
  readonly alea: Alea;
  temps = 0;
  phase: Phase = 'jeu';

  readonly quartier: Quartier;
  readonly nuits: number;

  joueur = {
    x: 0,
    y: 0,
    ox: 0,
    oy: 0,
    vx: 0,
    vy: 0,
    dirX: 0,
    dirY: -1,
    immobile: true,
    repit: 0,
  };

  /** À zéro, la nuit est finie. */
  vie: number = JOUEUR.vie;

  niveau = 1;
  cireRecue = 0;
  readonly armeDeDepart: IdArme;
  readonly talents: RangsTalents;
  readonly profondeur: number;
  readonly pieces: readonly Piece[];
  readonly pouvoirs: Pouvoirs;
  readonly presage: Partial<FichePresage>;
  private readonly verres: Effets;
  readonly dons: ReadonlySet<IdDonVerre>;
  /** Ce que la profondeur ajoute à la Nuit. */
  private readonly durete: number;
  /** Un tiers de vie ou moins : l'Alliance se réveille. */
  private aBout = false;
  /** Temps avant que servent de nouveau le Chapeau, la Gabardine et la Montre, puis le Chardon et la Veilleuse (s). */
  private attentes = { pare: 0, ressac: 0, arret: POUVOIRS.arret as number, chardon: 0, veilleuse: 0 };
  niveaux: Niveaux = niveauxVides();
  /** Ce que cette nuit laisse trouver en chemin. */
  readonly etalage: readonly IdAmelioration[];
  /** Cartes fêlées acceptées cette nuit. */
  felees: IdFelee[] = [];
  /** Ce que réveillent deux armes évoluées, portées ensemble. */
  accords: IdAccord[] = [];
  /** Vie maximale cédée au marchand, jusqu'à l'aube. */
  private cedee = 0;
  /** Le marchand a vendu une heure de veille : la prochaine lampe prend deux fois plus vite. */
  veille = false;
  /** Il a vendu son plan : tous les coffrets se devinent de loin. */
  plan = false;
  /** Qui porte la lampe, et où en est sa règle. */
  readonly perso: EtatPerso;
  /** Lila : celles qui jouent son rôle en ce moment. */
  doublures: Doublure[] = [];
  stats: Statistiques;
  choix: IdCarte[] = [];
  /** D'où vient le choix en cours : un niveau gagné, un coffret ouvert, le marchand, la flamme qu'il a vendue, ou Rose, à une halte. */
  offrande: 'niveau' | 'coffret' | 'marchand' | 'flamme' | 'pacte' = 'niveau';
  /** Flammes encore à prendre dans le coffret ouvert, après celle-ci. */
  flammes = 0;
  /** Fois où l'on peut encore changer les trois cartes. */
  relances: number;
  /** Fois où l'on peut encore se relever. */
  souffles: number;

  ennemis: Ennemi[] = [];
  cires: Cire[] = [];
  ondes: Onde[] = [];
  fioles: Fiole[];
  larmes: Larme[] = [];
  dangers: Danger[] = [];
  coffrets: Coffret[];
  readonly arsenal = new Arsenal(this);
  /** Le gardien du quartier, dès qu'il sort de la Nuit. */
  gardien: Grand | null = null;
  /** La Mère des Veuves, tant qu'elle est là. */
  mere: Grand | null = null;
  readonly rencontres: Rencontres;
  /** Le vent qui tire le Lampiste (unités par seconde). */
  readonly attraction = { x: 0, y: 0 };
  reverberes: Reverbere[];

  evenements: Evenement[] = [];
  bilan = { ombres: 0, veuves: 0, anciens: 0, fioles: 0, coffrets: 0, cire: 0, vieMin: 1, felees: 0, rue: 0, coupsDeRue: 0, tues: {} as Partial<Record<TypeEnnemi, number>> };

  /** Ce qui arrête la lumière et les tirs. */
  readonly murs: Quartier['batiments'];
  /** L'eau : on la voit, on tire par-dessus, on n'y marche pas. */
  readonly eaux: readonly Bande[];
  /** Tout ce qui arrête les pas. */
  readonly obstacles: readonly Rect[];
  /** Le danger du quartier, s'il en a un. */
  readonly maree: Maree | null;
  readonly train: Train | null;
  readonly bourdons: Bourdons | null;
  readonly statues: Statues | null;
  /** Arbres, puits, cloches tombées : tout ce qui est rond et ne bouge pas. */
  private readonly fixes: Quartier['ronds'];
  private readonly abords: Abords;
  private readonly champ: Champ;
  readonly grille: Grille;
  private pas = 0;
  private prochainId = 1;
  private apparitions = 0;
  private prochainAncien: number = ANCIEN.premier;
  /** Compte à rebours avant l'arrivée du gardien, ou null. Pareil pour la Mère. */
  private attenteGardien: number | null = null;
  private attenteMere: number | null = null;
  /** Ceux qui viennent cette nuit, dans l'ordre, et quand. */
  private readonly visiteurs: ('sonneur' | 'jumelle' | 'porteur')[] = [];
  private prochainVisiteur: number = VISITEURS.premier;
  /** La foule qui arrive d'un seul côté, ou de deux, de son annonce à sa déroute. `t` : temps depuis sa sortie, négatif avant. */
  ruee: { t: number; angles: number[]; reste: number; total: number; vaincues: number; autour: Assaut | null } | null = null;
  /** Moucheurs en train d'inspirer ou de foncer. */
  private souffleurs = 0;
  /** Le joueur est-il sous la protection d'un réverbère ? */
  private abrite = false;
  /** La nuit blanche : secondes tenues après l'aube, ou null tant qu'on n'est pas resté. */
  blanche: number | null = null;
  private prochainGrand = 0;
  private prochaineExtinction = 0;
  private retours: TypeEnnemi[] = [];
  private nbRetours = 0;
  /** Ce que la dernière nuit a de propre, ou null les autres nuits. */
  readonly derniere: Derniere | null = null;
  /** Ce que cette nuit demande de particulier, ou null quand c'est une ronde. */
  but: Escorte | Siege | Chasse | null = null;
  /** Une nuit courte de l'expédition, ou null. */
  readonly etape: Etape | null;
  /** Où et depuis quand il s'attarde. */
  private halte = { x: 0, y: 0, t: 0 };

  constructor(readonly graine: number, readonly preparatifs: Preparatifs = {}) {
    const { perso = 'noctambre', talents = talentsVides(), pieces = [], vitrail = [], quartier = 'cendres', nuits = 0, decouvertes = nuits, veilles = 0, etape = null } = preparatifs;
    let { arme = 'lanterne', profondeur = 1, presage = null } = preparatifs;
    this.alea = new Alea(graine);
    const q = (this.quartier = QUARTIERS[quartier]);
    this.nuits = nuits;
    this.etape = etape;
    const derniere = quartier === 'place';
    if (derniere) {
      this.derniere = new Derniere(this, veilles);
      profondeur = DERNIERE.profondeur;
      presage = null;
    }
    this.murs = q.batiments;
    this.eaux = q.eaux ?? [];
    this.obstacles = this.eaux.length ? [...q.batiments, ...this.eaux] : q.batiments;
    this.maree = this.eaux.length ? new Maree(this, this.eaux, q.ponts ?? []) : null;
    this.train = q.voies ? new Train(this, q.voies, { x: q.largeur, y: q.hauteur }) : null;
    const cloches = q.ronds.filter((r) => r.type === 'cloche');
    this.bourdons = cloches.length ? new Bourdons(this, cloches) : null;
    const socles = q.ronds.filter((r) => r.type === 'statue');
    this.statues = socles.length ? new Statues(this, socles) : null;
    this.fixes = q.ronds.filter((r) => r.type !== 'statue');
    this.abords = abordsDe(q, this.obstacles, this.fixes);
    this.champ = new Champ(q.largeur, q.hauteur, this.obstacles);
    this.grille = new Grille(q.largeur, q.hauteur, 60);
    Object.assign(this.joueur, { x: q.depart.x, y: q.depart.y, ox: q.depart.x, oy: q.depart.y });
    Object.assign(this.halte, q.depart);
    this.perso = nouvelEtat(nuits > 0 && !derniere ? perso : 'noctambre');
    arme = PERSONNAGES[this.perso.id].arme ?? arme;
    this.armeDeDepart = arme;
    this.talents = { ...talents };
    this.profondeur = profondeur;
    this.pieces = pieces;
    this.pouvoirs = pouvoirsPortes(pieces);
    this.presage = presage ? PRESAGES[presage] : {};
    this.verres = effetsVitrail(vitrail);
    this.dons = donsVitrail(vitrail);
    this.durete = durete(profondeur) + (preparatifs.etape?.durete ?? 0);
    this.niveaux[arme] = 1 + this.pouvoirs.avance;
    // un tirage à part : ce qu'on trouve ne change ni les lampes, ni ceux qui viennent
    const sort = new Alea((etape?.sort ?? graine) ^ 0x5f3759df);
    this.etalage = etaler(arme, decouvertes, (source, n) => sort.tirer(source, n));
    this.stats = this.calculer();
    this.vie = this.stats.vieMax;
    this.relances = this.talents.relance + (this.dons.has('idee') ? 1 : 0);
    if (this.dons.has('depart')) this.cireRecue = cirePourNiveau(1) - 1;
    this.souffles = this.talents.souffle;
    const bagage = etape?.bagage ?? null;
    if (bagage) this.deballer(bagage);
    if (etape) {
      if (!bagage) for (let i = 1; i <= EXPEDITION.avance; i++) this.cireRecue += this.prixDe(i);
      this.prochainAncien = Math.max(EXPEDITION.geant, ANCIEN.premier - etape.heure);
      this.prochainVisiteur = Math.max(EXPEDITION.visiteur, VISITEURS.premier - etape.heure);
    }
    // la première nuit est toujours la même ; ensuite, les lampes changent de place, et la Nuit peut demander autre chose
    const but = nuits > 0 && !derniere ? (preparatifs.but ?? 'ronde') : 'ronde';
    const place = but === 'siege' ? q.reverberes[this.alea.tirer(SIEGE.places[q.id as IdQuartier], 1)[0]!]! : null;
    const jarres = place ? tirerJarres(q, place, this.alea) : [];
    const nombre = etape?.lampes ?? TIRAGE.lampes;
    const lampes = place ? BRANCHES.slice(0, nombre).map((b) => ({ ...place, ...b }))
      : but === 'escorte' ? tirerTraversee(q, this.alea, nombre)
      : nuits > 0 && !derniere ? tirerLampes(q, this.alea, nombre) : q.reverberes.slice(0, nombre);
    if (place) {
      const { x, y } = this.placeLibre(place.x, place.y + SIEGE.depart, JOUEUR.rayon);
      Object.assign(this.joueur, { x, y, ox: x, oy: y });
      Object.assign(this.halte, { x, y });
    }
    this.reverberes = lampes.map((r) => ({ ...r, allume: false, progres: 0, enCours: false, reserve: 0, allumeDepuis: 0 }));
    this.fioles = (place ? jarres : lampes).map((r) => ({ ...r.fiole, age: 0 }));
    if (this.dons.has('fiole')) this.fioles.push({ ...this.placeLibre(q.depart.x + 66, q.depart.y - 20, 14), age: 0 });
    if (bagage?.fioles) this.poserFioles(bagage.fioles);
    const autres = q.reverberes.filter((r) => !lampes.includes(r));
    const mimes = nuits === 0 || derniere || but === 'chasse' ? q.mimes : tirerMimes(q, [...lampes, ...jarres.slice(0, TIRAGE.lampes)], this.alea);
    for (const m of mimes) this.faireNaitre('mime', m.x, m.y);
    this.coffrets = this.alea.tirer(but === 'escorte' ? leLong([q.depart, ...lampes], q.coffrets) : q.coffrets, (etape ? EXPEDITION.coffres : COFFRET.nombre) + this.pouvoirs.coffret + (this.dons.has('coffret') ? 1 : 0) + (bagage?.plan ? 1 : 0)).map((c) => ({ ...c, pris: false }));
    if (nuits > 0 && !derniere) {
      const connus = (['sonneur', 'jumelle', 'porteur'] as const).filter((k) => decouvertes >= VISITEURS.des[k]);
      this.visiteurs = this.alea.tirer(connus, connus.length);
    }
    if (but === 'escorte') this.but = new Escorte(this);
    if (but === 'chasse') this.but = new Chasse(this, autres);
    if (place) this.but = new Siege(this, jarres.map(({ x, y }) => ({ x, y })));
    const t = nuits > 0 ? this.alea.suivant() : 1;
    this.rencontres = new Rencontres(this, nuits === 0 || derniere || etape ? null : t < RENCONTRES.deux ? 'deux' : t < (1 + RENCONTRES.deux) / 2 ? 'procession' : 'marchand');
  }

  // ───────────────────────── l'expédition ─────────────────────────

  /** Il reprend la route avec ce qu'il avait en main, et les blessures qu'il avait. */
  private deballer(b: Bagage): void {
    this.niveaux = { ...niveauxVides(), ...b.niveaux };
    this.felees = [...b.felees];
    this.accords = [...b.accords];
    this.cedee = b.cedee;
    this.veille = b.veille;
    this.plan = b.plan;
    this.niveau = b.niveau;
    this.cireRecue = b.cire;
    this.relances = b.relances;
    this.souffles = b.souffles;
    this.vie = b.vie;
    this.perso.proposes = b.proposes;
    this.perso.savoirs = [...b.savoirs];
    this.stats = this.calculer();
    this.vie = Math.min(this.stats.vieMax, b.vie);
  }

  /** Tout ce qui le suivra à la prochaine étape. */
  get bagage(): Bagage {
    const halte = this.etape?.escale === true;
    return {
      niveaux: { ...this.niveaux }, felees: [...this.felees], accords: [...this.accords],
      savoirs: [...this.perso.savoirs], proposes: this.perso.proposes,
      niveau: this.niveau, cire: this.cireRecue, vie: Math.ceil(this.vie),
      relances: this.relances, souffles: this.souffles, cedee: this.cedee, veille: this.veille,
      // un plan et des fioles ne servent que la nuit d'après
      plan: halte && this.plan, fioles: halte ? this.fioles.length : 0,
    };
  }

  /** Les lampes que la Nuit compte : celles de cette nuit, et l'avance qu'elle a prise en route. */
  private get lampesComptees(): number {
    return this.nbAllumes + (this.etape?.acquises ?? 0);
  }

  /** Une halte lui tend quelque chose : un coffre d'une flamme ou plus, ou les pactes de Rose. Faux s'il n'y a plus rien à prendre. */
  offrir(quoi: 'coffret' | 'pacte', nombre: number): boolean {
    if (quoi === 'coffret') {
      this.flammes = nombre - 1;
      return this.proposer('coffret');
    }
    this.choix = this.alea.tirer(this.pactesLibres(), nombre);
    this.offrande = 'pacte';
    if (this.choix.length) this.phase = 'choix';
    return this.choix.length > 0;
  }

  /** Les niveaux que valent ses dernières gouttes, ramassées après la dernière lampe. Vrai tant qu'il en reste un à choisir. */
  solder(): boolean {
    while (this.phase === 'jeu' && this.cireRecue >= this.prixDuNiveau) this.monterNiveau();
    return this.phase === 'choix';
  }

  /** De la vie en plus, jusqu'au bout de l'expédition. */
  fortifier(v: number): void {
    this.cedee -= v;
    this.recalculer();
  }

  /** Le joueur est-il sous la protection d'un réverbère ? */
  get protege(): boolean {
    return this.abrite;
  }

  /** Tout ce qui le rend plus fort : cartes, talents, objets portés, et ce que la nuit y ajoute. */
  private calculer(): Statistiques {
    const e = effetsPortes(this.pieces);
    for (const plus of [this.verres, effetsDuPerso(this)]) for (const [k, v] of Object.entries(plus) as [keyof Effets, number][]) e[k] = (e[k] ?? 0) + v;
    const lampes = this.reverberes ? this.nbAllumes : 0;
    const f = (cle: keyof Effets): number => (e[cle] ?? 0) + this.felees.reduce((s, id) => s + (FELEES[id].effets[cle] ?? 0), 0);
    return calculerStatistiques(this.niveaux, this.talents, {
      ...e,
      vitesse: f('vitesse'),
      cadence: f('cadence'),
      vieMax: f('vieMax') - this.cedee,
      portee: f('portee') + this.pouvoirs.ville * lampes,
      degats: f('degats') + MANIERES.poches * this.niveaux.poches * armesVides(this.niveaux) + (this.aBout ? this.pouvoirs.serment : 0) + (this.accords.includes('unisson') ? ACCORD.unisson.degats * (1 + this.pouvoirs.accords) : 0) + (this.dons.has('soleil') ? DONS_VERRE.soleil * lampes : 0),
      cire: f('cire') + (this.presage.cire ?? 1) - 1,
    });
  }

  /** Recalcule tout, et rend ou reprend la vie maximale qui a changé. */
  private recalculer(): void {
    const avant = this.stats.vieMax;
    this.stats = this.calculer();
    if (this.stats.vieMax > avant) this.soigner(this.stats.vieMax - avant);
    this.vie = Math.min(this.vie, this.stats.vieMax);
  }

  /** Part des soins que rendent les lampes. */
  private get soinDesLampes(): number {
    return (this.etape ? EXPEDITION.soin : 1) * (this.presage.soin ?? 1) * (this.perso.savoirs.includes('geste') ? REGLES.geste.soin : 1) * this.felees.reduce((k, id) => k * (1 - (FELEES[id].sevrage ?? 0)), 1);
  }

  // ───────────────────────── boucle ─────────────────────────

  avancer(dt: number, entree: Entree): void {
    if (this.phase !== 'jeu') return;
    this.temps += dt;
    this.pas++;

    this.bougerJoueur(dt, entree);
    this.veillerSurLui(dt);
    this.champ.viser(this.joueur.x, this.joueur.y);
    this.grille.vider();
    for (let i = 0; i < this.ennemis.length; i++) this.grille.ajouter(i, this.ennemis[i]!.x, this.ennemis[i]!.y);

    this.tenirReverberes(dt);
    this.derniere?.avancer(dt);
    this.but?.avancer(dt);
    if (this.phase !== 'jeu') return; // la lampe est posée, ou Lou est rentrée
    this.maree?.avancer(dt);
    this.bourdons?.avancer(dt);
    this.statues?.avancer(dt);
    this.bougerEnnemis(dt);
    this.train?.avancer(dt);
    if (!this.apaisee) {
      this.tirer(dt);
      this.manier(dt);
      this.arsenal.avancer(dt);
    }
    this.etendreOndes(dt);
    this.bougerLarmes(dt);
    this.frapperDangers(dt);
    this.ramasserCire(dt);
    this.briserFioles(dt);
    this.ouvrirCoffrets();
    if (this.phase === 'jeu') this.rencontres.avancer(dt);
    this.attendreGrands(dt);
    if (this.blanche !== null) this.veillerEncore(dt);
    if (this.ruee) this.deferler(dt);
    if (!this.apaisee) this.peupler(dt);
    this.ennemis = this.ennemis.filter((e) => !e.mort);

    if (this.vie <= 0 && this.souffles > 0) this.renaitre();
    if (this.vie <= 0) {
      this.vie = 0;
      this.phase = 'defaite';
      this.evenements.push({ type: 'defaite' });
      return;
    }
    if (this.mere?.e.mort) this.mere = null;
    if (this.gardien?.e.mort) {
      const { type, x, y } = this.gardien.e;
      this.gardien = null;
      if (this.derniere) {
        this.derniere.gardienTombe(type);
        if (this.apaisee) this.apaiser();
      } else if (this.blanche === null && (!this.but || this.but.gardienTombe(x, y))) return this.vaincre();
    }
    this.monterNiveau();
  }

  /** Les pouvoirs de ce qu'il porte, qui se rechargent tout seuls. */
  private veillerSurLui(dt: number): void {
    const A = this.attentes;
    const j = this.joueur;
    A.pare -= dt;
    A.ressac -= dt;
    A.arret -= dt;
    this.bilan.vieMin = Math.min(this.bilan.vieMin, this.vie / this.stats.vieMax);
    if (this.pouvoirs.arret && A.arret <= 0 && this.ennemis.some((e) => e.eclaire && !e.maitre)) {
      A.arret = POUVOIRS.arret;
      this.ondes.push({ x: j.x, y: j.y, r: 10, rMax: this.stats.halo, degats: 0, recul: 0, touches: new Set(), fige: this.pouvoirs.arret, type: 'montre' });
      this.evenements.push({ type: 'arret', x: j.x, y: j.y });
    }
    if (!this.apaisee && vivre(this, dt)) this.stats = this.calculer();
    const aBout = this.vie < this.stats.vieMax / 3;
    if (aBout !== this.aBout) {
      this.aBout = aBout;
      if (this.pouvoirs.serment) this.stats = this.calculer();
    }
  }

  /** Ce qui arrête un coup de loin en loin : le Chapeau, ou le pressentiment de Rose (s). 0 : rien. */
  private get pare(): number {
    const { pressentiment } = REGLES.rose;
    if (!this.perso.savoirs.includes('pressentiment')) return this.pouvoirs.pare;
    return this.pouvoirs.pare ? Math.min(this.pouvoirs.pare, pressentiment) : pressentiment;
  }

  /** Est-il prêt à arrêter un coup ? */
  get gardePrete(): boolean {
    return this.pare > 0 && this.attentes.pare <= 0;
  }

  /** Vide et renvoie les événements depuis le dernier appel. */
  relever(): Evenement[] {
    const e = this.evenements;
    this.evenements = [];
    return e;
  }

  /** Chemin parcouru vers la prochaine amélioration (0 → 1). */
  get progresNiveau(): number {
    return borner(this.cireRecue / this.prixDuNiveau, 0, 1);
  }

  // ───────────────────────── joueur ─────────────────────────

  private bougerJoueur(dt: number, entree: Entree): void {
    const j = this.joueur;
    j.ox = j.x;
    j.oy = j.y;
    const n = Math.hypot(entree.x, entree.y);
    j.immobile = n < 0.08;
    const v = j.immobile ? 0 : this.stats.vitesse * Math.min(1, n) * (this.maree?.noye(j.x, j.y) ? 1 - MAREE.ralenti : 1);
    const cx = j.immobile ? 0 : (entree.x / n) * v;
    const cy = j.immobile ? 0 : (entree.y / n) * v;
    const reponse = Math.min(1, dt * 16);
    j.vx += (cx - j.vx) * reponse;
    j.vy += (cy - j.vy) * reponse;
    j.x += (j.vx + this.attraction.x) * dt;
    j.y += (j.vy + this.attraction.y) * dt;
    this.attraction.x = this.attraction.y = 0;
    if (!j.immobile) {
      j.dirX = entree.x / n;
      j.dirY = entree.y / n;
    }
    for (const m of this.obstacles) sortirDuRect(j, JOUEUR.rayon, m);
    for (const r of this.fixes) sortirDuRond(j, JOUEUR.rayon, r.x, r.y, r.r);
    this.statues?.retenir(j, JOUEUR.rayon);
    for (const r of this.reverberes) sortirDuRond(j, JOUEUR.rayon, r.x, r.y, this.but?.id === 'siege' ? SIEGE.rayon : 9);
    if (this.but instanceof Chasse) for (const r of this.but.perchoirs) sortirDuRond(j, JOUEUR.rayon, r.x, r.y, 9);
    j.x = borner(j.x, MARGE_BORD, this.quartier.largeur - MARGE_BORD);
    j.y = borner(j.y, MARGE_BORD, this.quartier.hauteur - MARGE_BORD);
    j.repit = Math.max(0, j.repit - dt);
    this.halte.t += dt;
    // face à un grand, on tourne en rond autour de lui : la Nuit ne le reproche pas
    if (this.gardien || this.mere || this.abrite || this.ruee?.autour || Math.hypot(j.x - this.halte.x, j.y - this.halte.y) > STAGNATION.rayon) this.halte = { x: j.x, y: j.y, t: 0 };
  }

  /** 0 → 1 : à quel point il s'est installé loin de toute lampe. */
  get stagnation(): number {
    return borner((this.halte.t - STAGNATION.debut) / (STAGNATION.plein - STAGNATION.debut), 0, 1);
  }

  /** Secondes passées à s'entêter une fois l'afflux à son comble. */
  private get insistance(): number {
    return Math.max(0, this.halte.t - STAGNATION.plein);
  }

  soigner(v: number): void {
    this.vie = Math.min(this.stats.vieMax, this.vie + v);
  }

  /** Une deuxième mèche : il se relève, et la Nuit recule d'un pas. */
  private renaitre(): void {
    const j = this.joueur;
    this.souffles--;
    this.vie = this.stats.vieMax / 2;
    j.repit = 2.5;
    this.larmes = [];
    this.ondes.push({ x: j.x, y: j.y, r: 10, rMax: 260, degats: 60, recul: 320, touches: new Set(), fige: 1, type: 'souffle' });
    this.evenements.push({ type: 'renaissance', x: j.x, y: j.y });
  }

  private ouvrirCoffrets(): void {
    const j = this.joueur;
    if (this.phase !== 'jeu') return;
    const c = this.coffrets.find((k) => !k.pris && Math.hypot(k.x - j.x, k.y - j.y) < COFFRET.ramassage);
    if (!c) return;
    c.pris = true;
    this.prendreCoffret(c.x, c.y);
  }

  prendreCoffret(x: number, y: number): void {
    this.bilan.coffrets++;
    this.evenements.push({ type: 'coffret', x, y });
    const t = this.alea.suivant();
    this.flammes = t < COFFRET.trois ? 2 : t < COFFRET.deux ? 1 : 0;
    if (!this.proposer('coffret')) this.soigner(this.etape ? EXPEDITION.plein.coffre : 40);
  }

  private briserFioles(dt: number): void {
    const j = this.joueur;
    for (const f of this.fioles) {
      f.age += dt;
      if (Math.hypot(f.x - j.x, f.y - j.y) > FIOLE.ramassage) continue;
      f.age = Infinity;
      this.bilan.fioles++;
      j.repit = Math.max(j.repit, 0.5);
      const force = 1 + this.pouvoirs.huile;
      this.ondes.push({ x: f.x, y: f.y, r: 10, rMax: FIOLE.rayon * force, degats: FIOLE.degats * force, recul: FIOLE.recul, touches: new Set(), type: 'fiole' });
      this.evenements.push({ type: 'embrasement', x: f.x, y: f.y, r: FIOLE.rayon * force });
    }
    this.fioles = this.fioles.filter((f) => f.age !== Infinity);
  }

  /** Un coup porté au Lampiste. */
  toucher(perte: number, x: number, y: number, souffle = false, repit: number = JOUEUR.repit): boolean {
    const j = this.joueur;
    if (j.repit > 0 || this.apaisee) return false;
    j.repit = repit;
    if (this.gardePrete) {
      this.attentes.pare = this.pare;
      this.evenements.push({ type: 'pare', x: j.x, y: j.y });
      return true;
    }
    this.vie -= perte * encaisse(this) * (1 + PROFONDEUR.degats * this.durete) * this.felees.reduce((k, id) => k + (FELEES[id].fragile ?? 0), 1) * (1 + BLANCHE.degats * this.minutesBlanches) * (this.derniere?.coups ?? 1);
    this.evenements.push({ type: 'touche', perte, x, y, souffle });
    contrecoup(this);
    if (this.pouvoirs.ressac && this.attentes.ressac <= 0) {
      this.attentes.ressac = this.pouvoirs.ressac;
      const R = POUVOIRS.ressac;
      this.ondes.push({ x: j.x, y: j.y, r: 10, rMax: R.rayon, degats: R.degats, recul: R.recul, touches: new Set(), type: 'souffle' });
    }
    return true;
  }

  // ───────────────────────── armes ─────────────────────────

  private tirer(dt: number): void {
    this.arsenal.frapper(dt);
  }

  /** Ce que ses objets font d'eux-mêmes (voir manieres.ts). */
  private manier(dt: number): void {
    const A = this.attentes;
    const n = this.niveaux;
    A.chardon -= dt;
    A.veilleuse -= dt;
    if (n.bouillotte) this.soigner(MANIERES.bouillotte * n.bouillotte * this.prise * dt);
    if (n.chardon && A.chardon <= 0 && piquer(this)) A.chardon = MANIERES.chardon.delai;
    if (n.veilleuse && A.veilleuse <= 0) A.veilleuse = veiller(this) ? MANIERES.veilleuse.delai / this.stats.cadence : 0.1;
  }

  /** Ce qu'il reste des reculs, des arrêts et des pouvoirs quand on s'installe (voir STAGNATION) : 1 si l'on marche. */
  get prise(): number {
    return 1 - STAGNATION.aplomb * this.stagnation;
  }

  pousser(e: Ennemi, dx: number, dy: number, force: number): void {
    const n = Math.hypot(dx, dy) || 1;
    const recul = force * ENNEMIS[e.type].recul * this.prise;
    e.rx += (dx / n) * recul;
    e.ry += (dy / n) * recul;
  }

  private etendreOndes(dt: number): void {
    for (const o of this.ondes) {
      o.r += 520 * dt;
      this.grille.autour(o.x, o.y, o.r, (i) => {
        const e = this.ennemis[i]!;
        if (e.mort || o.touches.has(e.id)) return;
        if (e.etat === 'feinte' && (o.type === 'cloche' || o.type === 'cierge' || o.type === 'note')) return;
        const dx = e.x - o.x;
        const dy = e.y - o.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > o.r) return;
        o.touches.add(e.id);
        this.pousser(e, dx, dy, o.recul);
        if (o.fige && !e.maitre) e.fige = Math.max(e.fige, o.fige * this.prise);
        if (o.degats) this.blesser(e, o.degats * (!estLourd(e) ? 1 : o.type === 'cloche' ? CLOCHE.resonance : o.type === 'boite' ? BOITE.poids : 1), true);
      });
      // le feu et le bronze sèchent les larmes
      this.larmes = this.larmes.filter((l) => Math.hypot(l.x - o.x, l.y - o.y) > o.r);
    }
    this.ondes = this.ondes.filter((o) => o.r < o.rMax);
  }

  /** `rue` : c'est le quartier qui frappe, pas lui. */
  blesser(e: Ennemi, degats: number, choc: boolean, rue = false): void {
    if (e.mort) return;
    if (e.maitre) {
      if (e.maitre.intouchable) return;
      if (this.refugeDe(e.x, e.y)) degats *= 1 + VEILLEUR.brulure;
    }
    if (e.maitre || e.type === 'ancien') degats *= 1 + this.pouvoirs.chasse + (this.dons.has('chasse') ? DONS_VERRE.chasse : 0);
    if (e.etat === 'feinte') this.reveillerMime(e);
    if (e.froid < 0 && choc) degats = briser(this, e, degats);
    e.vie = Math.max(e.vie - degats, e.maitre?.plancher ?? -Infinity);
    e.choc = choc ? 1 : Math.max(e.choc, 0.35);
    if (choc && !rue && this.niveaux.allumettes) craquer(this, e, degats);
    if (e.vie > 0) return;
    e.mort = true;
    this.compter(e.type);
    if (rue) this.bilan.rue++;
    if (e.ruee && this.ruee) this.ruee.vaincues++;
    if (this.bilan.ombres % POUVOIRS.moisson === 0) this.soigner(this.pouvoirs.moisson * this.prise);
    this.evenements.push(e.maitre ? { type: 'mortGardien', ennemi: e.type, x: e.x, y: e.y } : { type: 'mort', x: e.x, y: e.y, ennemi: e.type, taille: e.taille, petite: e.petite });
    this.tomber(e);
    if (this.alea.suivant() < ENNEMIS[e.type].fiole * (1 + this.pouvoirs.aubaine) * (e.petite ? NUEE.goutte : 1)) {
      this.fioles.push({ x: e.x, y: e.y, age: 0 });
      if (this.fioles.length > FIOLE.maximum) this.fioles.shift();
      this.evenements.push({ type: 'fioleTombee', x: e.x, y: e.y });
    }
    this.semer(e.x, e.y, (e.petite && this.alea.suivant() >= NUEE.goutte ? 0 : ENNEMIS[e.type].cire) + gouttesEnPlus(this, e), ENNEMIS[e.type].cire > 1 ? 16 : 3);
  }

  /** Des gouttes tombent autour d'un point. */
  semer(cx: number, cy: number, total: number, dispersion: number, grosse = 2): void {
    let reste = total;
    while (reste > 0) {
      const valeur = Math.min(reste, reste > 5 ? grosse : 1);
      reste -= valeur;
      const x = cx + this.alea.entre(-dispersion, dispersion);
      const y = cy + this.alea.entre(-dispersion, dispersion);
      this.cires.push({ x, y, ox: x, oy: y, valeur, attiree: false, v: 0, age: 0 });
    }
    if (this.cires.length > 240) this.cires.splice(0, this.cires.length - 240);
  }

  private compter(type: TypeEnnemi): void {
    this.bilan.ombres++;
    if (type === 'veuve') this.bilan.veuves++;
    if (type === 'ancien') this.bilan.anciens++;
    this.bilan.tues[type] = (this.bilan.tues[type] ?? 0) + 1;
  }

  /** Ce que sa mort entraîne : un fil rompu, un cercueil ouvert, une cloche qui se tait. */
  private tomber(e: Ennemi): void {
    if (e.lien) {
      this.evenements.push({ type: 'rompu', x: e.x, y: e.y, x2: e.lien.x, y2: e.lien.y });
      e.lien.lien = null;
      e.lien.etat = 'marche';
      e.lien = null;
    }
    if (e.type === 'sonneur' && !this.ennemis.some((a) => a.type === 'sonneur' && !a.mort)) for (const a of this.ennemis) a.hate = 0;
    if (e.type === 'porteur') {
      this.evenements.push({ type: 'cede', x: e.x, y: e.y });
      for (let i = 0; i < PORTEUR.contenu; i++) {
        const a = (i / PORTEUR.contenu) * Math.PI * 2 + e.phase;
        this.faireNaitre('rampant', e.x + Math.cos(a) * PORTEUR.cercle, e.y + Math.sin(a) * PORTEUR.cercle);
      }
    }
    this.bourdons?.entendre(e);
    if (e.brulureReste > 0 && this.niveaux.allumettes) propager(this, e);
    if (this.niveaux.marionnettes) rallier(this.arsenal, this, e);
    if (e.type === 'mere') this.coffrets.push({ x: e.x, y: e.y, pris: false });
    const F = ACCORD.follets;
    if (this.accords.includes('follets') && this.ondes.length < 30 && this.alea.suivant() < F.chance * (e.petite ? NUEE.poids : 1)) {
      this.ondes.push({ x: e.x, y: e.y, r: 8, rMax: F.rayon * this.stats.zone, degats: F.degats * this.stats.degats * (1 + this.pouvoirs.accords), recul: 70, touches: new Set([e.id]), type: 'follet' });
    }
  }

  // ───────────────────────── cire et niveaux ─────────────────────────

  private ramasserCire(dt: number): void {
    const j = this.joueur;
    for (const c of this.cires) {
      c.ox = c.x;
      c.oy = c.y;
      c.age += dt;
      const dx = j.x - c.x;
      const dy = j.y - c.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < this.stats.aimant) c.attiree = true;
      if (!c.attiree) continue;
      c.v = Math.min(460, c.v + 900 * dt);
      const pas = Math.min(d, c.v * dt);
      c.x += (dx / d) * pas;
      c.y += (dy / d) * pas;
      if (d - pas < JOUEUR.ramassage) {
        this.cireRecue += c.valeur * this.stats.cire;
        this.bilan.cire += c.valeur * this.stats.cire;
        c.valeur = 0;
        this.evenements.push({ type: 'cire', x: c.x, y: c.y });
        goutteRamassee(this);
        etincelle(this);
      }
    }
    this.cires = this.cires.filter((c) => c.valeur > 0 && c.age < 45);
  }

  /** Les gouttes qu'il faut pour le prochain niveau. En expédition, la note grimpe plus vite : on finit de s'équiper en dix minutes, pas en quatre. */
  private prixDe(niveau: number): number {
    const prix = cirePourNiveau(niveau);
    return this.etape ? Math.round(prix * (1 + EXPEDITION.cherte * (niveau - 1))) : prix;
  }
  private get prixDuNiveau(): number {
    return this.prixDe(this.niveau);
  }

  private monterNiveau(): void {
    if (this.phase !== 'jeu') return;
    const besoin = this.prixDuNiveau;
    if (this.cireRecue < besoin) return;
    this.cireRecue -= besoin;
    this.niveau++;
    if (this.dons.has('niveau')) this.soigner(DONS_VERRE.niveau);
    if (!this.proposer('niveau')) this.soigner(this.etape ? EXPEDITION.plein.niveau : 20);
  }

  /** Ouvre un choix de trois cartes, quatre pour Rose. Renvoie faux si plus rien n'est à prendre. */
  private proposer(offrande: 'niveau' | 'coffret' | 'flamme'): boolean {
    if (offrande !== 'coffret') this.flammes = 0;
    this.choix = offrande === 'niveau' ? this.feler(this.tirerCartes()) : this.tirerCartes();
    if (this.choix.length === 0) return false;
    this.offrande = offrande;
    this.phase = 'choix';
    // la flamme du marchand se prend sur-le-champ, dans le même geste : rien à annoncer
    if (offrande !== 'flamme') this.evenements.push({ type: 'niveau', niveau: this.niveau, flammes: offrande === 'coffret' ? this.flammes + 1 : 0 });
    return true;
  }

  /** Une évolution prête est toujours proposée. Ensuite, ce qu'on porte déjà, et ce qui le fera évoluer, sort plus souvent. */
  private tirerCartes(): IdAmelioration[] {
    const n = this.niveaux;
    const { cartes: nombre } = PERSONNAGES[this.perso.id];
    const cartes = IDS_AMELIORATIONS.filter((id) => peutEvoluer(id, n)).slice(0, nombre);
    const reste = IDS_AMELIORATIONS.filter((id) => estProposable(id, n) && !cartes.includes(id) && (n[id] > 0 || this.etalage.includes(id)));
    while (cartes.length < nombre && reste.length > 0) {
      const poids = reste.map((id) => penchant(id, n, this.nuits));
      let t = this.alea.suivant() * poids.reduce((a, b) => a + b, 0);
      let k = 0;
      while (k < reste.length - 1 && (t -= poids[k]!) > 0) k++;
      cartes.push(reste.splice(k, 1)[0]!);
    }
    return cartes;
  }

  /** À certains niveaux, la dernière carte est un savoir-faire ; de temps en temps, elle est fêlée. Jamais à la place d'une évolution. */
  private feler(cartes: IdAmelioration[]): IdCarte[] {
    const T = TIRAGE_FELEES;
    if (this.nuits > 0 && cartes.length && !peutEvoluer(cartes.at(-1)!, this.niveaux)) {
      const savoir = savoirDu(this);
      if (savoir) return [...cartes.slice(0, cartes.length < 3 ? cartes.length : -1), savoir];
    }
    if (this.nuits < 1 || cartes.length < 3 || this.niveau < T.niveau || this.felees.length >= T.maximum) return cartes;
    if (this.alea.suivant() >= T.chance || peutEvoluer(cartes.at(-1)!, this.niveaux)) return cartes;
    const libres = this.pactesLibres();
    if (!libres.length) return cartes;
    return [...cartes.slice(0, -1), this.alea.tirer(libres, 1)[0]!];
  }

  /** Ceux qu'il n'a pas encore acceptés, et qu'il peut payer. */
  private pactesLibres(): IdFelee[] {
    const jeunes = this.plusJeuneArme();
    return IDS_FELEES.filter((id) => !this.felees.includes(id) && (!FELEES[id].niveaux || jeunes) && this.stats.vieMax + (FELEES[id].effets.vieMax ?? 0) >= 50);
  }

  private plusJeuneArme(): IdArme | undefined {
    const n = this.niveaux;
    return IDS_ARMES.filter((id) => n[id] > 0 && n[id] < NIVEAU_MAX_ARME).sort((a, b) => n[a] - n[b])[0];
  }

  /** Change les trois cartes, si l'on en a encore le droit. */
  relancer(): boolean {
    if (this.phase !== 'choix' || this.offrande === 'marchand' || this.offrande === 'pacte' || this.relances <= 0) return false;
    this.relances--;
    // un savoir-faire ne passe pas deux fois : changer les cartes ne le reprend pas
    const savoir = this.choix.find(estSavoir);
    const cartes = this.tirerCartes();
    this.choix = savoir ? [...cartes.slice(0, cartes.length < 3 ? cartes.length : -1), savoir] : this.offrande === 'niveau' ? this.feler(cartes) : cartes;
    return true;
  }

  choisir(id: IdCarte): void {
    if (this.phase !== 'choix' || !this.choix.includes(id)) return;
    if (estOffre(id)) return this.acheter(id);
    if (estFelee(id)) {
      this.felees.push(id);
      this.bilan.felees++;
      const arme = FELEES[id].niveaux ? this.plusJeuneArme() : undefined;
      if (arme) this.niveaux[arme] = Math.min(NIVEAU_MAX_ARME, this.niveaux[arme] + FELEES[id].niveaux!);
    } else if (estSavoir(id)) {
      this.perso.savoirs.push(id);
      if (id === 'marc') this.relances += REGLES.rose.relances;
    } else if (estAmelioration(id)) {
      const evolue = peutEvoluer(id, this.niveaux);
      this.niveaux[id]++;
      // deux as : le deuxième niveau n'est jamais une évolution, qui mérite son moment
      if (this.perso.savoirs.includes('deuxAs') && this.niveaux[id] < (estArme(id) ? NIVEAU_MAX_ARME : PASSIFS[id].niveauMax) && this.alea.suivant() < REGLES.rose.deuxAs) {
        this.niveaux[id]++;
        this.evenements.push({ type: 'deuxAs' });
      }
      if (evolue) this.evoluer(id as IdArme);
    }
    this.recalculer();
    this.choix = [];
    this.joueur.repit = Math.max(this.joueur.repit, 0.8);
    this.phase = 'jeu';
    if (this.offrande !== 'coffret' || this.flammes <= 0) return;
    // le coffret avait plus d'une flamme : on choisit encore, sans refermer
    this.flammes--;
    this.choix = this.tirerCartes();
    if (this.choix.length) this.phase = 'choix';
  }

  private evoluer(id: IdArme): void {
    const { x, y } = this.joueur;
    const E = EVOLUTION;
    // deux armes évoluées, et une troisième se réveille
    const neufs = IDS_ARMES.filter((k) => k !== id && this.niveaux[k] >= NIVEAU_EVOLUE).map((k) => accordDe(k, id)).filter((a) => !this.accords.includes(a));
    const accords = [...new Set(neufs)];
    this.accords.push(...accords);
    this.ondes.push({ x, y, r: 10, rMax: E.rayon, degats: E.degats, recul: E.recul, touches: new Set(), fige: E.fige, type: 'souffle' });
    this.evenements.push({ type: 'evolution', x, y, accords });
  }

  // ───────────────────────── le marchand ─────────────────────────

  ouvrirEtal(offres: IdOffre[]): void {
    this.offrande = 'marchand';
    this.choix = [...offres];
    this.phase = 'choix';
    this.evenements.push({ type: 'etal' });
  }

  /** Peut-on le payer sans en mourir ? */
  peutPayer(id: IdOffre): boolean {
    const o = OFFRES[id];
    return o.toujours ? this.stats.vieMax - o.prix >= 50 : this.vie > o.prix + 5;
  }

  /** Passer son chemin : il attendra. */
  refuser(): void {
    if (this.phase !== 'choix' || (this.offrande !== 'marchand' && this.offrande !== 'pacte')) return;
    this.choix = [];
    this.joueur.repit = Math.max(this.joueur.repit, 0.8);
    this.phase = 'jeu';
  }

  private acheter(id: IdOffre): void {
    if (!this.peutPayer(id)) return;
    const o = OFFRES[id];
    if (o.toujours) this.cedee += o.prix;
    else this.vie -= o.prix;
    this.recalculer();
    this.choix = [];
    this.joueur.repit = Math.max(this.joueur.repit, 0.8);
    this.phase = 'jeu';
    this.rencontres.marchand = null;
    switch (id) {
      case 'flamme':
        this.proposer('flamme');
        break;
      case 'souffle':
        this.souffles++;
        break;
      case 'veille':
        this.veille = true;
        break;
      case 'plan': {
        this.plan = true;
        const libres = this.quartier.coffrets.filter((c) => !this.coffrets.some((k) => k.x === c.x && k.y === c.y));
        for (const c of this.alea.tirer(libres, 1)) this.coffrets.push({ ...c, pris: false });
        break;
      }
      case 'fioles':
        this.poserFioles(3);
        break;
    }
  }

  /** Des fioles, en rond à ses pieds. */
  poserFioles(nombre: number): void {
    const { x, y } = this.joueur;
    for (let i = 0; i < nombre; i++) {
      const a = Math.PI / 2 + (i / nombre) * Math.PI * 2;
      const q = { x: x + Math.cos(a) * 62, y: y + Math.sin(a) * 62 };
      for (const m of this.obstacles) sortirDuRect(q, 14, m);
      this.fioles.push({ ...q, age: 0 });
    }
  }

  /** Ce que la nuit rapporte, gagnée ou perdue. */
  get etincelles(): number {
    const e = this.etape;
    const n = e ? etincellesGagnees({
      lampes: this.nbAllumes, ombres: this.bilan.ombres, niveau: 1 + this.niveau - (e.bagage?.niveau ?? 1), aube: false, profondeur: this.profondeur,
      enPlus: this.phase !== 'victoire' ? 0 : e.gardien ? EXPEDITION.etincelles.finale : EXPEDITION.etincelles.etape,
    }) : etincellesGagnees({ lampes: this.nbAllumes, ombres: this.bilan.ombres, niveau: this.niveau, aube: this.phase === 'victoire', profondeur: this.profondeur });
    return Math.round(n * ((this.presage.etincelles ?? 1) + (this.dons.has('etincelles') ? DONS_VERRE.etincelles : 0)));
  }

  /** Ce que la cité retiendra de cette nuit. */
  get nuit(): BilanNuit {
    // en expédition, une nuit ne se vante que de ce qu'elle a fait elle-même
    const avant = this.etape?.bagage;
    return {
      ...this.bilan,
      evolutions: IDS_ARMES.filter((id) => this.niveaux[id] >= NIVEAU_EVOLUE && !((avant?.niveaux[id] ?? 0) >= NIVEAU_EVOLUE)).length,
      armes: IDS_ARMES.filter((id) => this.niveaux[id] > 0).length,
      accords: this.accords.length - (avant?.accords.length ?? 0),
      temps: this.temps,
      lampes: this.nbAllumes,
      aube: this.phase === 'victoire' && !this.etape,
      profondeur: this.profondeur,
      presage: this.presage.nom !== undefined,
      perso: this.perso.id,
      savoirs: this.perso.savoirs.length,
      quartier: this.quartier.id,
      but: this.but0,
      intacte: this.but === null || this.but.intacte,
    };
  }

  /** Ce que cette nuit demandait, même une fois l'aube passée. */
  private get but0(): IdBut {
    return this.nuits > 0 && !this.derniere ? (this.preparatifs.but ?? 'ronde') : 'ronde';
  }

  // ───────────────────────── réverbères ─────────────────────────

  get nbAllumes(): number {
    return this.reverberes.reduce((n, r) => n + (r.allume ? 1 : 0), 0);
  }

  refugeDe(x: number, y: number): Reverbere | undefined {
    return this.reverberes.find((r) => r.allume && Math.hypot(r.x - x, r.y - y) < REVERBERE.refuge.rayon);
  }

  private tenirReverberes(dt: number): void {
    const j = this.joueur;
    const { but } = this;
    const rang = Math.min(this.nbAllumes, REVERBERE.duree.length - 1);
    for (let i = 0; i < this.reverberes.length; i++) {
      const r = this.reverberes[i]!;
      if (r.allume) {
        r.allumeDepuis += dt;
        if (i > 0 && but?.id === 'siege') continue; // cinq branches, mais un seul refuge
        const R = REVERBERE.refuge;
        if (Math.hypot(r.x - j.x, r.y - j.y) > R.rayon) r.reserve = Math.min(R.reserve, r.reserve + R.recharge * dt);
        else if (r.reserve > 0) {
          r.reserve = Math.max(0, r.reserve - dt);
          this.soigner(R.soin * this.soinDesLampes * dt);
        }
        continue;
      }
      const dedans = but ? but.tient(i) : Math.hypot(r.x - j.x, r.y - j.y) < REVERBERE.rayonTenue;
      if (!dedans) {
        r.enCours = false;
        continue;
      }
      if (!r.enCours && r.progres === 0) this.evenements.push({ type: 'debutTenue', indice: i });
      r.enCours = true;
      const S = REVERBERE.sursauts;
      const quart = Math.floor(r.progres * S.nombre);
      r.progres += (dt * this.stats.tenue * (this.veille ? 2 : 1)) / (but ? but.duree(i) : REVERBERE.duree[rang]!);
      if (r.progres < 1 && Math.floor(r.progres * S.nombre) > quart) {
        this.ondes.push({ x: r.x, y: r.y, r: 10, rMax: S.rayon, degats: S.degats, recul: S.recul, touches: new Set(), fige: this.pouvoirs.verrou, type: 'reverbere' });
        this.evenements.push({ type: 'sursaut', indice: i });
      }
      if (r.progres >= 1) this.allumer(i);
    }
  }

  allumer(i: number): void {
    const r = this.reverberes[i]!;
    r.progres = 1;
    r.allume = true;
    r.enCours = false;
    (this.but?.id === 'siege' ? this.reverberes[0]! : r).reserve = REVERBERE.refuge.reserve;
    const s = REVERBERE.souffle;
    this.veille = false;
    this.stats = this.calculer(); // la Coiffe à miroir compte les lampes
    this.soigner((s.vie + (this.dons.has('lampe') ? DONS_VERRE.lampe : 0)) * this.soinDesLampes);
    this.ondes.push({ x: r.x, y: r.y, r: 10, rMax: s.rayon, degats: s.degats, recul: s.recul, touches: new Set(), type: 'reverbere' });
    this.statues?.renvoyer(r.x, r.y, s.rayon);
    this.evenements.push({ type: 'allume', indice: i });
    if (this.blanche !== null) return; // après l'aube, plus personne n'attend sous la cinquième
    if (this.derniere) return this.derniere.allumee(i);
    if (this.but) return this.but.allumee(i);
    if (this.nuits > 1 && !this.etape && this.nbAllumes === MERE.lampe) this.attenteMere = MERE.attente;
    this.enchainer();
  }

  /** Ce qu'une lampe de plus appelle : une ruée, puis le gardien sous la dernière. */
  enchainer(): void {
    if (RUEE.lampes.some((n) => n === this.nbAllumes) && (this.nuits > 0 || this.nbAllumes === RUEE.lampes.at(-1))) this.lancerRuee(RUEE.nombre[this.nbAllumes]!);
    if (this.reverberes.every((q) => q.allume) && !this.gardien && this.attenteGardien === null) this.attendreLeGardien();
  }

  /** Un cri dans la rue : autour, les ombres se hâtent. */
  crier(x: number, y: number, portee: number, duree: number): void {
    for (const e of this.ennemis) if (!e.maitre && Math.hypot(e.x - x, e.y - y) < portee) e.hate = Math.max(e.hate, duree);
  }

  /** Ce qu'il lui faudrait marcher pour aller là, par les rues. */
  marche(x: number, y: number): number {
    return this.champ.longueur(x, y);
  }

  eteindre(i: number): void {
    Object.assign(this.reverberes[i]!, { allume: false, progres: 0, reserve: 0, allumeDepuis: 0, enCours: false });
    this.stats = this.calculer();
    this.evenements.push({ type: 'eteint', indice: i });
  }

  /** La Nuit retient son souffle : le gardien va venir. */
  get silence(): boolean {
    return this.attenteGardien !== null;
  }

  /** Un silence, puis il sort des pavés. Au milieu d'une expédition, personne n'attend sous la dernière lampe : la nuit s'arrête là. */
  attendreLeGardien(): void {
    if (this.etape && !this.etape.gardien) return this.vaincre();
    this.attenteGardien = VEILLEUR.attente;
    this.attenteMere = null;
    this.ruee = null;
    this.rencontres.congedier();
    if (this.mere) this.mere.e.mort = true; // elle lui laisse la place
    this.evenements.push({ type: 'silence' });
  }

  /** Ce que la profondeur ajoute au nombre des ombres. */
  get rudesse(): number {
    return 1 + PROFONDEUR.debit * this.durete;
  }

  /** Une foule va venir d'un seul côté. `autour` : elle en veut à cette place. */
  lancerRuee(nombre: number, attente: number = RUEE.attente, autour: Assaut | null = null): void {
    const total = Math.round(nombre * this.rudesse);
    this.ruee = { t: -attente, angles: [], reste: total, total, vaincues: 0, autour };
  }

  // ───────────────────────── les grands ─────────────────────────

  private attendreGrands(dt: number): void {
    if (this.attenteMere !== null && (this.attenteMere -= dt) <= 0) {
      this.attenteMere = null;
      this.appelerMere();
    }
    if (this.attenteGardien !== null && (this.attenteGardien -= dt) <= 0) {
      this.attenteGardien = null;
      this.appelerGardien();
    }
  }

  appelerMere(): Grand {
    const e = this.dresser('mere', MERE.distance);
    return (this.mere = e.maitre = new Mere(e, this));
  }

  /** Chaque quartier a le sien, sous la cinquième lampe. */
  appelerGardien(type: TypeEnnemi = this.quartier.gardien): Grand {
    const e = this.dresser(type, VEILLEUR.distance);
    if (this.but) e.vie = e.vieMax *= this.but.vieGardien;
    const G = type === 'passeur' ? Passeur : type === 'chef' ? Chef : type === 'bourdon' ? GrandBourdon : type === 'tailleuse' ? Tailleuse : Veilleur;
    return (this.gardien = e.maitre = new G(e, this));
  }

  /** La place praticable la plus proche de (x, y). */
  placeLibre(x: number, y: number, rayon: number): { x: number; y: number } {
    const q = { x, y };
    for (let i = 0; i < 3; i++) for (const m of this.obstacles) sortirDuRect(q, rayon, m);
    return q;
  }

  /** De quel côté marcher pour rejoindre le Lampiste, en contournant murs et canaux. */
  voieDepuis(x: number, y: number, sortie: { x: number; y: number }): boolean {
    return this.champ.direction(x, y, sortie);
  }

  /**
   * Vers où marcher pour atteindre (x, y) : le point du chemin qui passe à `distance` d'ici.
   * Dans les rues ouvertes, c'est le but lui-même ; aux Canaux, c'est souvent un pont.
   */
  versLeBut(x: number, y: number, distance = 210): { x: number; y: number } {
    if (!this.eaux.length) return { x, y };
    const j = this.joueur;
    if (vueLibre(x, y, j.x, j.y, this.eaux)) return { x, y };
    const q = { x, y };
    for (let i = 0; i < 220 && Math.hypot(q.x - j.x, q.y - j.y) > distance; i++) {
      if (!this.champ.direction(q.x, q.y, tmp)) return { x, y };
      q.x += tmp.x * 24;
      q.y += tmp.y * 24;
    }
    return q;
  }

  /** Un grand sort des pavés, à quelques pas. */
  private dresser(type: TypeEnnemi, distance: number): Ennemi {
    const j = this.joueur;
    const q = this.quartier;
    let x = j.x;
    let y = j.y;
    for (let i = 0; i < 24; i++) {
      // plutôt en contrebas : c'est là que l'écran est dégagé
      const a = Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26;
      const cx = j.x + Math.cos(a) * distance;
      const cy = j.y + Math.sin(a) * distance;
      if (cx < 60 || cy < 60 || cx > q.largeur - 60 || cy > q.hauteur - 60) continue;
      if (this.champ.estBloque(cx, cy) || !vueLibre(cx, cy, j.x, j.y, this.murs)) continue;
      x = cx;
      y = cy;
      break;
    }
    const e = this.faireNaitre(type, x, y);
    const evoluees = type === 'mere' ? 0 : IDS_ARMES.filter((id) => this.niveaux[id] >= NIVEAU_EVOLUE).length;
    e.vie = e.vieMax = ENNEMIS[type].vie * (1 + PROFONDEUR.vie * this.durete) * (1 + (GARDIEN.ombre[evoluees] ?? GARDIEN.ombre.at(-1)!));
    e.etat = 'geste';
    this.evenements.push({ type: 'gardien', ennemi: type, x, y });
    return e;
  }

  /** `dans` : secondes avant même que la marque paraisse. */
  annoncer({ dans = 0, ...d }: Omit<Danger, 't' | 'frappe'>): void {
    this.dangers.push({ ...d, t: -dans, frappe: false });
  }

  private frapperDangers(dt: number): void {
    const j = this.joueur;
    for (const d of this.dangers) {
      d.t += dt;
      if (d.frappe || d.t < d.delai) continue;
      d.frappe = true;
      this.evenements.push({ type: 'fracas', ...milieu(d), r: d.forme === 'couloir' ? d.demi * 2 : d.r, genre: d.genre });
      if (dansDanger(d, j.x, j.y) && this.toucher(d.degats, d.x, d.y) && d.ombres) this.bilan.coupsDeRue++;
      if (!d.ombres) continue;
      // ce que la rue fait, elle le fait aussi aux ombres
      this.grille.autour(d.x, d.y, d.r, (i) => {
        const e = this.ennemis[i]!;
        if (e.mort || e.maitre || e.etat === 'feinte' || !dansDanger(d, e.x, e.y)) return;
        if (d.recul) this.pousser(e, e.x - d.x, e.y - d.y, d.recul);
        this.blesser(e, d.ombres!, true, true);
      });
    }
    this.dangers = this.dangers.filter((d) => d.t < d.delai + 0.35);
  }

  lancerLarme(x: number, y: number, angle: number): void {
    const v = VEUVE.vitesseLarme;
    this.larmes.push({ x, y, ox: x, oy: y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, age: 0 });
  }

  private bougerLarmes(dt: number): void {
    const j = this.joueur;
    for (const l of this.larmes) {
      l.ox = l.x;
      l.oy = l.y;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.age += dt;
      if (Math.hypot(l.x - j.x, l.y - j.y) < VEUVE.rayonLarme + JOUEUR.rayon - 2) {
        this.toucher(VEUVE.degats * (1 - this.pouvoirs.discret * this.prise), l.x, l.y);
        l.age = Infinity;
      } else if (this.secheLarme(l.x, l.y)) {
        l.age = Infinity;
        this.evenements.push({ type: 'impact', x: l.x, y: l.y });
      }
    }
    this.larmes = this.larmes.filter((l) => l.age < VEUVE.dureeLarme);
  }

  /** La lumière d'un réverbère, vivant ou qui prend, sèche les larmes. Les murs les arrêtent. */
  private secheLarme(x: number, y: number): boolean {
    for (const r of this.reverberes) {
      const portee = r.allume ? (r.reserve > 0 ? REVERBERE.refuge.rayon : 0) : r.enCours ? REVERBERE.rayonTenue + 14 : 0;
      if (portee && Math.hypot(r.x - x, r.y - y) < portee) return true;
    }
    return this.murs.some((m) => x > m.x && x < m.x + m.l && y > m.y && y < m.y + m.h);
  }

  vaincre(): void {
    for (const e of this.ennemis) {
      if (e.mort || e.maitre) continue;
      this.compter(e.type);
      this.evenements.push({ type: 'mort', x: e.x, y: e.y, ennemi: e.type, taille: e.taille, petite: e.petite });
    }
    this.ennemis = [];
    this.fioles = [];
    this.larmes = [];
    this.dangers = [];
    this.ondes = [];
    this.arsenal.vider();
    this.phase = 'victoire';
    if (this.etape) {
      // la route continue : rien de ce qu'elles ont laissé n'est perdu
      this.ruee = null;
      for (const c of this.cires) this.cireRecue += c.valeur * this.stats.cire;
      this.cires = [];
    }
    this.evenements.push({ type: this.etape && !this.etape.gardien ? 'franchie' : 'victoire' });
  }

  // ───────────────────────── la dernière nuit ─────────────────────────

  /** Le Veilleur est rentré : plus rien ne frappe, ni d'un côté ni de l'autre. */
  get apaisee(): boolean {
    return this.derniere?.etape === 'adieu';
  }

  private apaiser(): void {
    this.larmes = [];
    this.dangers = [];
    this.arsenal.vider();
  }

  /** Une ombre s'en va, sans qu'on l'ait touchée. */
  dissiper(e: Ennemi): void {
    e.mort = true;
    this.compter(e.type);
    this.evenements.push({ type: 'mort', x: e.x, y: e.y, ennemi: e.type, taille: e.taille, petite: e.petite });
  }

  /** Elle s'est consumée sur une flamme qu'on gardait : elle ne laisse rien. */
  consumer(e: Ennemi): void {
    e.mort = true;
    if (e.ruee && this.ruee) this.ruee.vaincues++;
    this.evenements.push({ type: 'mort', x: e.x, y: e.y, ennemi: e.type, taille: e.taille, petite: e.petite });
  }

  /** Il pose sa lampe. Le jour fera le reste. */
  poserLaLampe(): void {
    this.evenements.push({ type: 'pose', x: DERNIERE.poteau.x, y: DERNIERE.poteau.y });
    this.vaincre();
  }

  // ───────────────────────── la nuit blanche ─────────────────────────

  /** Les minutes passées à rester, qui pèsent de plus en plus. */
  private get minutesBlanches(): number {
    const m = (this.blanche ?? 0) / 60;
    return m * (1 + BLANCHE.acceleration * m);
  }

  /** Ce que rapporte d'être resté. L'aube est déjà comptée. */
  get etincellesBlanches(): number {
    return etincellesBlanches(this.blanche ?? 0);
  }

  /** L'aube est là, mais il reste dehors : la Nuit revient, et ne s'arrêtera plus. */
  rester(): boolean {
    if (this.phase !== 'victoire' || this.blanche !== null || this.derniere || this.etape) return false;
    this.phase = 'jeu';
    this.blanche = 0;
    this.gardien = null;
    // Lou est rentrée : il ne reste que des lampes à tenir. La Grande Lampe, elle, a toujours besoin d'huile
    if (this.but?.id === 'escorte') this.but = null;
    this.vie = this.stats.vieMax;
    this.joueur.repit = 1.5;
    this.halte = { x: this.joueur.x, y: this.joueur.y, t: 0 };
    this.bilan.tues = {};
    this.apparitions = 0;
    this.prochainAncien = this.temps + ANCIEN.intervalle / 2;
    this.prochainVisiteur = this.temps + VISITEURS.intervalle / 2;
    this.prochainGrand = BLANCHE.premierGrand;
    this.prochaineExtinction = BLANCHE.extinction;
    this.evenements.push({ type: 'blanche' });
    return true;
  }

  private veillerEncore(dt: number): void {
    const B = BLANCHE;
    const t = (this.blanche! += dt);
    if (t >= this.prochaineExtinction) {
      this.prochaineExtinction = t + Math.max(B.extinctionPlancher, B.extinction - 3 * this.nbRetours);
      let k = -1;
      this.reverberes.forEach((r, i) => {
        if (r.allume && (k < 0 || r.allumeDepuis > this.reverberes[k]!.allumeDepuis)) k = i;
      });
      if (this.but?.id === 'siege') k = this.nbAllumes - 1;
      if (k >= 0) this.eteindre(k);
    }
    if (t < this.prochainGrand || this.gardien || this.mere) return;
    if (!this.retours.length) this.retours = this.alea.tirer(['veilleur', 'passeur', 'chef', 'bourdon', 'tailleuse', 'mere'] as const, 6);
    const type = this.retours.pop()!;
    const { e } = type === 'mere' ? this.appelerMere() : this.appelerGardien(type);
    e.vie = e.vieMax *= B.vieGrand + B.vieParGrand * this.nbRetours++;
    this.prochainGrand = t + Math.max(B.plancher, B.intervalle - 4 * this.nbRetours);
  }

  // ───────────────────────── ombres ─────────────────────────

  faireNaitre(type: TypeEnnemi, x: number, y: number): Ennemi {
    const fiche = ENNEMIS[type];
    const dur = 1 + ENDURCISSEMENT.parMinute * (this.heure / 60) + ENDURCISSEMENT.parReverbere * this.lampesComptees + STAGNATION.vie * this.stagnation + STAGNATION.insistance * this.insistance + BLANCHE.vie * this.minutesBlanches;
    const vie = fiche.vie * dur * (1 + PROFONDEUR.vie * this.durete);
    const e: Ennemi = {
      id: this.prochainId++,
      type, x, y, ox: x, oy: y, rx: 0, ry: 0,
      vie, vieMax: vie,
      etat: type === 'mime' ? 'feinte' : 'emerge',
      t: 0, dirX: 0, dirY: 0, viseX: 0, viseY: 0,
      delaiMorsure: 0, choc: 0,
      eclaire: false, vueLibre: false, aGue: true, aSouffle: false, rechute: 0, fauchee: 0, fige: 0, froid: 0, brulure: 0, brulureReste: 0, lum: 0,
      phase: this.alea.entre(0, Math.PI * 2),
      taille: type === 'rampant' ? this.alea.entre(0.85, 1.2) : 1,
      petite: false, ruee: false,
      mort: false,
      hate: 0, repos: type === 'sonneur' ? SONNEUR.premier : 0.8, lien: null, maitre: null, leurre: null,
      assiege: false, proie: false, voitProie: false,
    };
    this.ennemis.push(e);
    return e;
  }

  private reveillerMime(e: Ennemi): void {
    e.etat = 'reveil';
    e.t = 0;
    this.evenements.push({ type: 'reveilMime', x: e.x, y: e.y });
  }

  private bougerEnnemis(dt: number): void {
    const j = this.joueur;
    const naissant = this.reverberes.find((r) => r.enCours);
    this.abrite = naissant !== undefined || (this.refugeDe(j.x, j.y)?.reserve ?? 0) > 0;
    let souffleurs = 0;
    for (const e of this.ennemis) if (e.etat === 'inspire' || e.etat === 'fonce') souffleurs++;
    this.souffleurs = souffleurs;
    const { but } = this;
    const gardien = but && but.id !== 'chasse' ? but : null;
    const garde = gardien?.garde ?? null;
    // la lanterne de Lou ralentit ce qui l'approche
    const lueur = but?.id === 'escorte' ? but.lumiere : 0;
    const leurres = this.doublures.length > 0 || this.arsenal.boites.length > 0;
    const neige = this.niveaux.neige > 0;
    for (let i = 0; i < this.ennemis.length; i++) {
      const e = this.ennemis[i]!;
      if (e.mort) continue;
      const fiche = ENNEMIS[e.type];
      e.ox = e.x;
      e.oy = e.y;
      e.t += dt;
      e.delaiMorsure = Math.max(0, e.delaiMorsure - dt);
      e.choc = Math.max(0, e.choc - dt * 5);
      e.rechute = Math.max(0, e.rechute - dt);
      e.fauchee = Math.max(0, e.fauchee - dt);
      e.fige = Math.max(0, e.fige - dt);
      e.hate = Math.max(0, e.hate - dt);
      if (e.brulureReste > 0) {
        e.brulureReste -= dt;
        this.blesser(e, e.brulure * dt, false);
        if (e.mort) continue;
      }

      let dx = j.x - e.x;
      let dy = j.y - e.y;
      let d = Math.hypot(dx, dy) || 1;

      // Lumière et ligne de vue : calcul étalé dans le temps.
      if ((this.pas + e.id) % 6 === 0) {
        e.vueLibre = d < 520 && vueLibre(e.x, e.y, j.x, j.y, this.murs);
        // elle te voit par-dessus l'eau, mais il lui faut un pont
        e.aGue = !e.vueLibre || !this.eaux.length || vueLibre(e.x, e.y, j.x, j.y, this.eaux);
        e.eclaire = (e.vueLibre && d - (fiche.rayon > 20 ? fiche.rayon : 0) < this.stats.halo + 6) || this.refugeDe(e.x, e.y) !== undefined;
        e.leurre = leurres && !e.maitre ? leurre(this, e) : null;
        if (garde) {
          e.proie = gardien!.veut(e, d);
          e.voitProie = e.proie && vueLibre(e.x, e.y, garde.x, garde.y, this.obstacles);
        }
      }

      if (e.etat === 'feinte') {
        if (d < MIME.distanceReveil && e.vueLibre) this.reveillerMime(e);
        continue;
      }
      if (e.etat === 'emerge') {
        if (e.t > APPARITION.emergence) {
          e.etat = 'marche';
          e.t = 0;
        }
        continue;
      }
      if (e.etat === 'reveil') {
        if (e.t > MIME.dureeReveil) {
          e.etat = 'marche';
          e.t = 0;
        }
        continue;
      }

      let vitesse = fiche.vitesse * (e.petite ? melanger(NUEE.vitesse[1], NUEE.vitesse[0], (e.taille - NUEE.taille[0]) / (NUEE.taille[1] - NUEE.taille[0])) : 1) * (1 + STAGNATION.hate * this.stagnation) * (e.hate > 0 ? 1 + SONNEUR.hate : 1);
      const grand = e.maitre !== null;
      // elle court à la doublure, ou à la musique, et n'a plus d'yeux pour personne
      const double = e.leurre && e.leurre.t < e.leurre.duree ? e.leurre : null;
      const dj = d;
      const ux = dx / d;
      const uy = dy / d;
      // ou à la flamme qu'on garde
      const proie = !double && garde && e.proie ? garde : null;
      const vers = double ?? proie;
      if (vers) {
        dx = vers.x - e.x;
        dy = vers.y - e.y;
        d = Math.hypot(dx, dy) || 1;
      }
      const refuge = grand ? undefined : this.refugeDe(e.x, e.y);
      if (refuge && refuge.reserve > 0) {
        vitesse *= REVERBERE.refuge.ralenti;
        this.blesser(e, REVERBERE.refuge.brulure * dt, false);
        if (e.mort) continue;
      }
      if (lueur && !grand && Math.hypot(e.x - garde!.x, e.y - garde!.y) < lueur) vitesse *= 1 - ESCORTE.lumiere.ralenti;
      if (this.maree && !grand && this.maree.noye(e.x, e.y)) vitesse *= 1 - MAREE.ralenti;
      if (neige && !grand) vitesse *= refroidir(this, e, dt, dj);
      if (!grand && naissant && Math.hypot(e.x - naissant.x, e.y - naissant.y) < REVERBERE.rayonTenue) {
        vitesse *= 1 - REVERBERE.naissance.ralenti;
        this.blesser(e, REVERBERE.naissance.brulure * dt, false);
        if (e.mort) continue;
      }

      let plante = false;
      if (grand) {
        plante = e.maitre!.avancer(dt, dx, dy, d);
        e.etat = plante ? 'geste' : 'marche';
        if (!plante && d < 46) plante = true;
      } else if (e.fige > 0 && e.etat !== 'fonce') plante = true;
      else if (e.type === 'moucheur') plante = this.jouerMoucheur(e, dt, dx, dy, d, proie !== null);
      else if (e.type === 'veuve') plante = this.jouerVeuve(e, dx, dy, d);
      else if (e.type === 'sonneur') plante = jouerSonneur(this, e, dt, dx, dy, d);
      else if (e.type === 'jumelle') plante = jouerJumelle(this, e, dt);
      if (double && d < 20) plante = true;
      if (!plante) {
        if (double || (proie ? e.voitProie : e.vueLibre && e.aGue)) {
          e.dirX = dx / d;
          e.dirY = dy / d;
        } else if ((this.pas + e.id) % 4 === 0 && (proie ? gardien!.voie(e.x, e.y, tmp) : this.champ.direction(e.x, e.y, tmp))) {
          e.dirX = melanger(e.dirX, tmp.x, 0.5);
          e.dirY = melanger(e.dirY, tmp.y, 0.5);
        }
        // une démarche qui hésite, plutôt que des lignes droites
        const derive = Math.sin(this.temps * 1.7 + e.phase) * 0.28;
        e.x += (e.dirX - e.dirY * derive) * vitesse * dt;
        e.y += (e.dirY + e.dirX * derive) * vitesse * dt;
      }

      e.x += e.rx * dt;
      e.y += e.ry * dt;
      const frein = Math.max(0, 1 - 7 * dt);
      e.rx *= frein;
      e.ry *= frein;

      this.ecarter(i, e);
      const heurt = this.sortirDesMurs(e, fiche.rayon * 0.8);
      if (heurt && e.etat === 'fonce') {
        e.etat = 'essouffle';
        e.t = 0;
      }

      if (proie && Math.hypot(e.x - proie.x, e.y - proie.y) < fiche.rayon * e.taille + proie.rayon) {
        gardien!.mordre(e);
        if (e.mort) continue;
      }
      if (dj < fiche.rayon * e.taille + JOUEUR.rayon - 2 && e.delaiMorsure <= 0 && e.froid >= 0) {
        const souffle = e.etat === 'fonce';
        if (souffle && e.aSouffle) continue;
        if (this.toucher(souffle ? MOUCHEUR.souffle * (1 - this.pouvoirs.discret * this.prise) : fiche.morsure * (e.petite ? NUEE.morsure : 1), e.x, e.y, souffle, e.petite ? NUEE.repit : undefined)) {
          e.delaiMorsure = fiche.delaiMorsure;
          if (souffle) e.aSouffle = true;
          else {
            e.rx -= ux * 150 * fiche.recul;
            e.ry -= uy * 150 * fiche.recul;
          }
        }
      }
    }
  }

  /** Renvoie vrai si le Moucheur ne marche pas pendant ce pas. */
  private jouerMoucheur(e: Ennemi, dt: number, dx: number, dy: number, d: number, enchasse: boolean): boolean {
    switch (e.etat) {
      case 'inspire': {
        if (e.t < MOUCHEUR.inspiration - MOUCHEUR.verrou) {
          e.viseX = dx / d;
          e.viseY = dy / d;
          e.dirX = e.viseX;
          e.dirY = e.viseY;
        }
        if (e.t >= MOUCHEUR.inspiration) {
          e.etat = 'fonce';
          e.t = 0;
          e.aSouffle = false;
          this.evenements.push({ type: 'charge', x: e.x, y: e.y });
        }
        return true;
      }
      case 'fonce':
        e.x += e.viseX * MOUCHEUR.vitesseCharge * dt;
        e.y += e.viseY * MOUCHEUR.vitesseCharge * dt;
        if (e.t >= MOUCHEUR.dureeCharge) {
          e.etat = 'essouffle';
          e.t = 0;
        }
        return true;
      case 'essouffle':
        if (e.t >= MOUCHEUR.essoufflement) {
          e.etat = 'marche';
          e.t = 0;
        }
        return true;
      default:
        if (d < MOUCHEUR.distanceCharge && e.t > 0.6 && (enchasse ? e.voitProie : e.vueLibre && !this.abrite) && this.souffleurs < MOUCHEUR.simultanes + (this.presage.charges ?? 0) + STAGNATION.charges * this.stagnation) {
          this.souffleurs++;
          e.etat = 'inspire';
          e.t = 0;
          this.evenements.push({ type: 'inspire', x: e.x, y: e.y });
          return true;
        }
        return false;
    }
  }

  /** La Veuve s'arrête à distance, lève son voile, et laisse partir une larme. */
  private jouerVeuve(e: Ennemi, dx: number, dy: number, d: number): boolean {
    e.dirX = dx / d;
    e.dirY = dy / d;
    if (e.etat === 'pleure') {
      if (e.t < VEUVE.preavis) return true;
      e.etat = 'marche';
      e.t = 0;
      this.lancerLarme(e.x, e.y - 6, Math.atan2(e.dirY, e.dirX));
      this.evenements.push({ type: 'larme', x: e.x, y: e.y });
      return true;
    }
    if (e.vueLibre && d < VEUVE.portee && e.t > VEUVE.delai) {
      e.etat = 'pleure';
      e.t = 0;
      return true;
    }
    return e.vueLibre && d < VEUVE.distance;
  }

  private ecarter(i: number, e: Ennemi): void {
    const r = ENNEMIS[e.type].rayon * e.taille;
    this.grille.autour(e.x, e.y, r + 14, (k) => {
      if (k <= i) return;
      const a = this.ennemis[k]!;
      if (a.mort || a.etat === 'feinte') return;
      const dx = a.x - e.x;
      const dy = a.y - e.y;
      const min = (r + ENNEMIS[a.type].rayon * a.taille) * 0.9;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 < 1e-6) return;
      const d = Math.sqrt(d2);
      const p = ((min - d) / d) * 0.22;
      if (!a.maitre) {
        a.x += dx * p;
        a.y += dy * p;
      }
      if (!e.maitre) {
        e.x -= dx * p;
        e.y -= dy * p;
      }
    });
  }

  private sortirDesMurs(e: Ennemi, rayon: number): boolean {
    let heurt = false;
    const pres = this.abords.pres(e.x, e.y);
    for (const m of pres.rects) heurt = sortirDuRect(e, rayon, m) || heurt;
    for (const r of pres.ronds) sortirDuRond(e, rayon, r.x, r.y, r.r);
    this.statues?.retenir(e, rayon);
    e.x = borner(e.x, 10, this.quartier.largeur - 10);
    e.y = borner(e.y, 10, this.quartier.hauteur - 10);
    return heurt;
  }

  // ───────────────────────── vagues ─────────────────────────

  private peupler(dt: number): void {
    if (this.attenteGardien !== null || this.attenteMere !== null) return; // un silence, avant eux
    const { debit, moucheurs, veuves } = this.debitActuel();
    this.apparitions += debit * dt;
    this.visiter();
    if (this.temps >= this.prochainAncien && !this.gardien && !this.mere && this.ennemis.length < PLAFOND_ENNEMIS && this.trouverOmbre(tmp)) {
      this.prochainAncien += ANCIEN.intervalle * (this.presage.anciens ?? 1);
      this.faireNaitre('ancien', tmp.x, tmp.y);
    }
    while (this.apparitions >= 1) {
      this.apparitions -= 1;
      if (this.ennemis.length >= PLAFOND_ENNEMIS) continue;
      if (!this.trouverOmbre(tmp)) continue;
      const t = this.alea.suivant();
      let type: TypeEnnemi = t < moucheurs ? 'moucheur' : t < moucheurs + veuves ? 'veuve' : 'rampant';
      if (type === 'veuve' && this.ennemis.filter((e) => e.type === 'veuve').length >= VEUVE.maximum + (this.presage.veuves ? 3 : 0)) type = 'rampant';
      if (type === 'rampant' && this.alea.suivant() < this.partDesNuees) this.grappe(tmp.x, tmp.y, this.alea.entier(NUEE.nombre[1] - NUEE.nombre[0] + 1) + NUEE.nombre[0]);
      else this.faireNaitre(type, tmp.x, tmp.y);
    }
    // Une ombre distancée se perd dans la Nuit, et reparaît plus près.
    const e = this.ennemis[this.pas % Math.max(1, this.ennemis.length)];
    if (e && e.type !== 'mime' && !e.assiege && Math.hypot(e.x - this.joueur.x, e.y - this.joueur.y) > APPARITION.oubli && this.trouverOmbre(tmp)) {
      // les Jumelles ne se séparent pas
      for (const q of e.lien ? [e, e.lien] : [e]) {
        q.x = q.ox = tmp.x + (q === e ? 0 : 16);
        q.y = q.oy = tmp.y;
        q.eclaire = false;
        q.etat = q.maitre ? 'marche' : 'emerge';
        q.t = 0;
      }
    }
  }

  /** Sonneur, Jumelles, Porteur : à leur tour, et à la place d'un peu de la foule. */
  private get partDesNuees(): number {
    return NUEE.chance * borner((this.heure - NUEE.debut) / (NUEE.plein - NUEE.debut), 0, 1) * (this.gardien || this.derniere ? GARDIEN.nuees : 1);
  }

  /** Une petite : un Rôdeur à peine formé. */
  naitrePetite(x: number, y: number): Ennemi {
    const e = this.faireNaitre('rampant', x, y);
    e.petite = true;
    e.taille = this.alea.entre(NUEE.taille[0], NUEE.taille[1]);
    e.vie = e.vieMax *= NUEE.vie;
    return e;
  }

  /** Des petites, serrées les unes contre les autres. */
  private grappe(x: number, y: number, n: number): void {
    const a = this.alea.entre(0, Math.PI * 2);
    for (let i = 0; i < n && this.ennemis.length < PLAFOND_ENNEMIS; i++) {
      // la première au milieu, les autres autour
      const t = a + (i / Math.max(1, n - 1)) * Math.PI * 2;
      const d = i ? NUEE.ecart * this.alea.entre(0.7, 1.1) : 0;
      const px = x + Math.cos(t) * d;
      const py = y + Math.sin(t) * d;
      const libre = !this.champ.estBloque(px, py);
      this.naitrePetite(libre ? px : x + i * 0.5, libre ? py : y);
    }
  }

  /** La ruée : un silence, une annonce, puis tout arrive du même côté. */
  private deferler(dt: number): void {
    const r = this.ruee!;
    const j = this.joueur;
    const A = r.autour;
    const centre = A ?? j;
    r.t += dt;
    if (r.angles.length === 0 && r.t >= -RUEE.preavis) {
      r.angles = this.cotesOuverts(centre, A?.cotes ?? 1);
      for (const a of r.angles) this.evenements.push({ type: 'ruee', x: centre.x + Math.cos(a) * 400, y: centre.y + Math.sin(a) * 400 });
    }
    if (r.t < 0) return;
    const distance = A?.distance ?? RUEE.distance;
    const sorties = Math.min(r.total, Math.ceil((r.t / (A?.duree ?? RUEE.duree)) * r.total));
    while (r.total - r.reste < sorties) {
      r.reste--;
      const rang = r.total - r.reste;
      const place = this.ennemis.length < PLAFOND_ENNEMIS
        && (this.trouverPlace(tmp, distance[0], distance[1], r.angles[rang % r.angles.length]!, RUEE.front, centre) || (A ? this.trouverPlace(tmp, distance[0], distance[1], undefined, 0, centre) : this.trouverOmbre(tmp)));
      if (!place) {
        r.vaincues++;
        continue;
      }
      // Souffleurs et Géants suivent la foule, à intervalles réguliers
      const tour = (n: number): boolean => n > 0 && rang % Math.ceil(r.total / n) === 0;
      const e = A && tour(A.geants) ? this.faireNaitre('ancien', tmp.x, tmp.y)
        : A && tour(A.souffleurs) ? this.faireNaitre('moucheur', tmp.x, tmp.y)
        : this.alea.suivant() < RUEE.grandes ? this.faireNaitre('rampant', tmp.x, tmp.y) : this.naitrePetite(tmp.x, tmp.y);
      e.ruee = true;
      e.assiege = A !== null;
    }
    if (r.reste > 0) return;
    // un assaut n'est pas rompu tant qu'un Géant frappe encore la lampe
    const geant = A !== null && this.ennemis.some((e) => e.ruee && e.type === 'ancien' && !e.mort);
    if (r.vaincues >= r.total * RUEE.rompre && !geant) {
      for (const c of this.cires) c.attiree = true;
      this.evenements.push({ type: 'rueeRompue', x: j.x, y: j.y, gouttes: this.cires.length });
    } else if (r.t < RUEE.oubli) return;
    this.finirRuee();
  }

  finirRuee(): void {
    for (const e of this.ennemis) e.ruee = false;
    this.ruee = null;
  }

  /** Les côtés par où la rue est la plus dégagée : c'est de là que vient la ruée. S'ils sont deux, ils ne se touchent pas. */
  private cotesOuverts(j: { x: number; y: number }, nombre: number): number[] {
    const cotes = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      let libre = 0;
      for (const da of [-0.4, 0, 0.4]) for (let d = 120; d <= 520; d += 50) {
        const x = j.x + Math.cos(a + da) * d;
        const y = j.y + Math.sin(a + da) * d;
        if (x > 20 && y > 20 && x < this.quartier.largeur - 20 && y < this.quartier.hauteur - 20 && !this.champ.estBloque(x, y)) libre++;
      }
      return { a, libre };
    }).sort((a, b) => b.libre - a.libre);
    const choix = [this.alea.tirer(cotes.slice(0, 3), 1)[0]!.a];
    while (choix.length < nombre) {
      const autre = cotes.find((c) => choix.every((a) => Math.cos(a - c.a) < -0.2));
      if (!autre) break;
      choix.push(autre.a);
    }
    return choix;
  }

  private visiter(): void {
    const V = VISITEURS;
    if (!this.visiteurs.length || this.temps < this.prochainVisiteur || this.gardien || this.mere || this.ennemis.length > PLAFOND_ENNEMIS - 10) return;
    const type = this.visiteurs[0]!;
    if (this.ennemis.some((e) => e.type === type && !e.mort)) {
      this.prochainVisiteur = this.temps + 6;
      return;
    }
    if (!this.trouverOmbre(tmp)) return;
    this.visiteurs.push(this.visiteurs.shift()!);
    this.prochainVisiteur = this.temps + Math.max(V.plancher, V.intervalle - V.presse * (this.profondeur - 1));
    this.apparitions -= V.poids[type];
    const { x, y } = tmp;
    const a = this.faireNaitre(type, x, y);
    if (type !== 'jumelle') return;
    const b = this.faireNaitre(type, x + 16, y);
    a.lien = b;
    b.lien = a;
  }

  /** L'heure qu'il est pour la Nuit : c'est elle qui fait grossir la foule, et l'endurcit. */
  get heure(): number {
    return (this.etape?.heure ?? 0) + this.temps * (1 + HATE_DES_HEURES[this.but?.id ?? 'ronde'] * (this.profondeur - 1));
  }

  debitActuel(): { debit: number; moucheurs: number; veuves: number } {
    const { heure } = this;
    let k = 0;
    while (k < VAGUES.length - 1 && VAGUES[k + 1]!.t <= heure) k++;
    const a = VAGUES[k]!;
    const b = VAGUES[Math.min(k + 1, VAGUES.length - 1)]!;
    const f = b.t > a.t ? borner((heure - a.t) / (b.t - a.t), 0, 1) : 0;
    // la vague : un creux, une crête, un creux
    const houle = 0.5 - 0.5 * Math.cos((this.temps / RYTHME.periode) * Math.PI * 2);
    let debit = melanger(a.debit, b.debit, f) * melanger(RYTHME.creux, RYTHME.crete, houle);
    let moucheurs = melanger(a.moucheurs, b.moucheurs, f) * (this.presage.moucheurs ?? 1);
    const veuves = melanger(a.veuves, b.veuves, f) * (this.presage.veuves ?? 1);
    debit *= (1 + PROFONDEUR.debit * this.durete) * (this.presage.debit ?? 1);
    debit *= this.gardien ? VEILLEUR.debit : (this.but?.debit ?? 1);
    debit *= (1 + BLANCHE.debit * this.minutesBlanches) * (this.derniere?.debit ?? 1);
    if (this.mere) debit *= MERE.debit;
    if (this.reverberes.some((r) => r.enCours)) {
      const assaut = ASSAUTS[Math.min(this.lampesComptees, ASSAUTS.length - 1)]!;
      debit += assaut.debit;
      moucheurs = Math.max(moucheurs, assaut.moucheurs);
    }
    debit *= 1 + STAGNATION.debit * this.stagnation;
    moucheurs += STAGNATION.moucheurs * this.stagnation;
    return { debit, moucheurs, veuves };
  }

  /** Cherche une place autour du joueur : hors du halo, hors des murs, hors des refuges. */
  private trouverOmbre(sortie: { x: number; y: number }): boolean {
    const min = Math.max(APPARITION.min, this.stats.halo + APPARITION.margeHalo);
    return this.trouverPlace(sortie, min, Math.max(APPARITION.max, min + 120));
  }

  /** Une place libre autour de lui, ou de `centre` ; `cote` et `front` : seulement de ce côté-là. */
  trouverPlace(sortie: { x: number; y: number }, min: number, max: number, cote?: number, front = 0, centre: { x: number; y: number } = this.joueur): boolean {
    const j = this.joueur;
    for (let essai = 0; essai < 14; essai++) {
      // une fois sur trois, droit devant : fuir ne suffit pas
      const angle = cote !== undefined
        ? cote + this.alea.entre(-front, front)
        : centre === j && !j.immobile && this.alea.suivant() < 0.34
        ? Math.atan2(j.dirY, j.dirX) + this.alea.entre(-0.7, 0.7)
        : this.alea.entre(0, Math.PI * 2);
      const d = this.alea.entre(min, max);
      const x = centre.x + Math.cos(angle) * d;
      const y = centre.y + Math.sin(angle) * d;
      if (x < 20 || y < 20 || x > this.quartier.largeur - 20 || y > this.quartier.hauteur - 20) continue;
      if (this.champ.estBloque(x, y) || this.refugeDe(x, y)) continue;
      sortie.x = x;
      sortie.y = y;
      return true;
    }
    return false;
  }
}
