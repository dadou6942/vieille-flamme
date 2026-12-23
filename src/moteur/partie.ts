import { estProposable, IDS_AMELIORATIONS, niveauxVides, peutEvoluer, type IdAmelioration, type Niveaux } from '../donnees/ameliorations';
import { CLOCHE, IDS_ARMES, NIVEAU_EVOLUE, type IdArme } from '../donnees/armes';
import { ANCIEN, ENDURCISSEMENT, ENNEMIS, MIME, MOUCHEUR, PLAFOND_ENNEMIS, VEILLEUR, VEUVE, type TypeEnnemi } from '../donnees/ennemis';
import type { BilanNuit } from '../donnees/cite';
import { cirePourNiveau, COFFRET, EVOLUTION, FIOLE, JOUEUR } from '../donnees/lampiste';
import { effetsPortes, POUVOIRS, pouvoirsPortes, type Piece, type Pouvoirs } from '../donnees/objets';
import { PRESAGES, type FichePresage, type IdPresage } from '../donnees/presages';
import { QUARTIER, REVERBERE } from '../donnees/quartier';
import { etincellesGagnees, durete, PROFONDEUR, talentsVides, type RangsTalents } from '../donnees/talents';
import { APPARITION, ASSAUTS, RYTHME, STAGNATION, VAGUES } from '../donnees/vagues';
import { Alea } from './alea';
import { Arsenal } from './arsenal';
import { Champ } from './champ';
import { borner, melanger, sortirDuRect, sortirDuRond, vueLibre } from './geometrie';
import { Grille } from './grille';
import { calculerStatistiques, type Statistiques } from './statistiques';
import type { Cire, Coffret, Danger, Ennemi, Entree, Evenement, Fiole, Larme, Onde, Phase, Reverbere } from './types';
import { dansDanger, Veilleur } from './veilleur';

export const PAS = 1 / 60;

const MARGE_BORD = 26;
const tmp = { x: 0, y: 0 };

/** Ce qu'on emporte en entrant dans la Nuit. */
export interface Preparatifs {
  arme?: IdArme;
  talents?: RangsTalents;
  /** 1 pour la première nuit ; chaque aube en ouvre une plus dure. */
  profondeur?: number;
  /** Ce qu'il porte : quatre objets au plus. */
  pieces?: readonly Piece[];
  presage?: IdPresage | null;
}

/** Une nuit : tout l'état et toutes les règles, sans aucun affichage. */
export class Partie {
  readonly alea: Alea;
  temps = 0;
  phase: Phase = 'jeu';

  joueur = {
    x: QUARTIER.depart.x,
    y: QUARTIER.depart.y,
    ox: QUARTIER.depart.x,
    oy: QUARTIER.depart.y,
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
  /** Ce que la profondeur ajoute à la Nuit. */
  private readonly durete: number;
  /** Un tiers de vie ou moins : l'Alliance se réveille. */
  private aBout = false;
  /** Temps avant que servent de nouveau le Chapeau, la Gabardine et la Montre (s). */
  private attentes = { pare: 0, ressac: 0, arret: POUVOIRS.arret as number };
  niveaux: Niveaux = niveauxVides();
  stats: Statistiques;
  choix: IdAmelioration[] = [];
  /** D'où vient le choix en cours : un niveau gagné, ou un coffret ouvert. */
  offrande: 'niveau' | 'coffret' = 'niveau';
  /** Flammes encore à prendre dans le coffret ouvert, après celle-ci. */
  flammes = 0;
  /** Fois où l'on peut encore changer les trois cartes. */
  relances: number;
  /** Fois où l'on peut encore se relever. */
  souffles: number;

  ennemis: Ennemi[] = [];
  cires: Cire[] = [];
  ondes: Onde[] = [];
  fioles: Fiole[] = QUARTIER.fioles.map((f) => ({ ...f, age: 0 }));
  larmes: Larme[] = [];
  dangers: Danger[] = [];
  coffrets: Coffret[];
  readonly arsenal = new Arsenal(this);
  /** Présent dès qu'il sort de la Nuit. */
  veilleur: Veilleur | null = null;
  /** Le vent qui tire le Lampiste (unités par seconde). */
  readonly attraction = { x: 0, y: 0 };
  reverberes: Reverbere[] = QUARTIER.reverberes.map((r) => ({
    ...r, allume: false, progres: 0, enCours: false, reserve: 0, allumeDepuis: 0,
  }));

  evenements: Evenement[] = [];
  bilan = { ombres: 0, veuves: 0, anciens: 0, fioles: 0, coffrets: 0, cire: 0, vieMin: 1 };

  readonly murs = QUARTIER.batiments;
  private readonly champ = new Champ(QUARTIER.largeur, QUARTIER.hauteur, QUARTIER.batiments);
  readonly grille = new Grille(QUARTIER.largeur, QUARTIER.hauteur, 60);
  private pas = 0;
  private prochainId = 1;
  private apparitions = 0;
  private prochainAncien: number = ANCIEN.premier;
  /** Compte à rebours avant l'arrivée du Veilleur, ou null. */
  private attenteVeilleur: number | null = null;
  /** Moucheurs en train d'inspirer ou de foncer. */
  private souffleurs = 0;
  /** Le joueur est-il sous la protection d'un réverbère ? */
  private abrite = false;
  /** Où et depuis quand il s'attarde. */
  private halte = { x: QUARTIER.depart.x, y: QUARTIER.depart.y, t: 0 };

  constructor(graine: number, { arme = 'lanterne', talents = talentsVides(), profondeur = 1, pieces = [], presage = null }: Preparatifs = {}) {
    this.alea = new Alea(graine);
    this.armeDeDepart = arme;
    this.talents = { ...talents };
    this.profondeur = profondeur;
    this.pieces = pieces;
    this.pouvoirs = pouvoirsPortes(pieces);
    this.presage = presage ? PRESAGES[presage] : {};
    this.durete = durete(profondeur);
    this.niveaux[arme] = 1;
    this.stats = this.calculer();
    this.vie = this.stats.vieMax;
    this.relances = this.talents.relance;
    this.souffles = this.talents.souffle;
    for (const m of QUARTIER.mimes) this.faireNaitre('mime', m.x, m.y);
    this.coffrets = this.alea.tirer(QUARTIER.coffrets, COFFRET.nombre + this.pouvoirs.coffret).map((c) => ({ ...c, pris: false }));
  }

  /** Tout ce qui le rend plus fort : cartes, talents, objets portés, et ce que la nuit y ajoute. */
  private calculer(): Statistiques {
    const e = effetsPortes(this.pieces);
    return calculerStatistiques(this.niveaux, this.talents, {
      ...e,
      portee: (e.portee ?? 0) + this.pouvoirs.ville * this.nbAllumes,
      degats: (e.degats ?? 0) + (this.aBout ? this.pouvoirs.serment : 0),
      cire: (e.cire ?? 0) + (this.presage.cire ?? 1) - 1,
    });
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
    this.bougerEnnemis(dt);
    this.tirer(dt);
    this.arsenal.avancer(dt);
    this.etendreOndes(dt);
    this.bougerLarmes(dt);
    this.frapperDangers(dt);
    this.ramasserCire(dt);
    this.briserFioles(dt);
    this.ouvrirCoffrets();
    this.attendreVeilleur(dt);
    this.peupler(dt);
    this.ennemis = this.ennemis.filter((e) => !e.mort);

    if (this.vie <= 0 && this.souffles > 0) this.renaitre();
    if (this.vie <= 0) {
      this.vie = 0;
      this.phase = 'defaite';
      this.evenements.push({ type: 'defaite' });
      return;
    }
    if (this.veilleur?.e.mort) {
      this.vaincre();
      return;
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
    if (this.pouvoirs.arret && A.arret <= 0 && this.ennemis.some((e) => e.eclaire && e.type !== 'veilleur')) {
      A.arret = POUVOIRS.arret;
      this.ondes.push({ x: j.x, y: j.y, r: 10, rMax: this.stats.halo, degats: 0, recul: 0, touches: new Set(), fige: this.pouvoirs.arret, type: 'montre' });
      this.evenements.push({ type: 'arret', x: j.x, y: j.y });
    }
    const aBout = this.vie < this.stats.vieMax / 3;
    if (aBout !== this.aBout) {
      this.aBout = aBout;
      if (this.pouvoirs.serment) this.stats = this.calculer();
    }
  }

  /** Le Chapeau est-il prêt à arrêter un coup ? */
  get gardePrete(): boolean {
    return this.pouvoirs.pare > 0 && this.attentes.pare <= 0;
  }

  /** Vide et renvoie les événements depuis le dernier appel. */
  relever(): Evenement[] {
    const e = this.evenements;
    this.evenements = [];
    return e;
  }

  /** Chemin parcouru vers la prochaine amélioration (0 → 1). */
  get progresNiveau(): number {
    return borner(this.cireRecue / cirePourNiveau(this.niveau), 0, 1);
  }

  // ───────────────────────── joueur ─────────────────────────

  private bougerJoueur(dt: number, entree: Entree): void {
    const j = this.joueur;
    j.ox = j.x;
    j.oy = j.y;
    const n = Math.hypot(entree.x, entree.y);
    j.immobile = n < 0.08;
    const v = j.immobile ? 0 : this.stats.vitesse * Math.min(1, n);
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
    for (const m of this.murs) sortirDuRect(j, JOUEUR.rayon, m);
    for (const r of QUARTIER.ronds) sortirDuRond(j, JOUEUR.rayon, r.x, r.y, r.r);
    for (const r of this.reverberes) sortirDuRond(j, JOUEUR.rayon, r.x, r.y, 9);
    j.x = borner(j.x, MARGE_BORD, QUARTIER.largeur - MARGE_BORD);
    j.y = borner(j.y, MARGE_BORD, QUARTIER.hauteur - MARGE_BORD);
    j.repit = Math.max(0, j.repit - dt);
    this.halte.t += dt;
    // face au Veilleur, on tourne en rond autour de lui : la Nuit ne le reproche pas
    if (this.veilleur || this.abrite || Math.hypot(j.x - this.halte.x, j.y - this.halte.y) > STAGNATION.rayon) this.halte = { x: j.x, y: j.y, t: 0 };
  }

  /** 0 → 1 : à quel point il s'est installé loin de toute lampe. */
  get stagnation(): number {
    return borner((this.halte.t - STAGNATION.debut) / (STAGNATION.plein - STAGNATION.debut), 0, 1);
  }

  /** Secondes passées à s'entêter une fois l'afflux à son comble. */
  private get insistance(): number {
    return Math.max(0, this.halte.t - STAGNATION.plein);
  }

  private soigner(v: number): void {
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
    this.bilan.coffrets++;
    this.evenements.push({ type: 'coffret', x: c.x, y: c.y });
    const t = this.alea.suivant();
    this.flammes = t < COFFRET.trois ? 2 : t < COFFRET.deux ? 1 : 0;
    if (!this.proposer('coffret')) this.soigner(40);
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
  toucher(perte: number, x: number, y: number, souffle = false): boolean {
    const j = this.joueur;
    if (j.repit > 0) return false;
    j.repit = JOUEUR.repit;
    if (this.gardePrete) {
      this.attentes.pare = this.pouvoirs.pare;
      this.evenements.push({ type: 'pare', x: j.x, y: j.y });
      return true;
    }
    this.vie -= perte * (1 + PROFONDEUR.degats * this.durete);
    this.evenements.push({ type: 'touche', perte, x, y, souffle });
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

  /** Ce qu'il reste des reculs, des arrêts et des pouvoirs quand on s'installe (voir STAGNATION) : 1 si l'on marche. */
  private get prise(): number {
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
        if (e.etat === 'feinte' && (o.type === 'cloche' || o.type === 'cierge')) return;
        const dx = e.x - o.x;
        const dy = e.y - o.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > o.r) return;
        o.touches.add(e.id);
        this.pousser(e, dx, dy, o.recul);
        if (o.fige && e.type !== 'veilleur') e.fige = Math.max(e.fige, o.fige * this.prise);
        if (o.degats) this.blesser(e, o.degats * (o.type === 'cloche' && (e.type === 'veilleur' || e.type === 'ancien') ? CLOCHE.resonance : 1), true);
      });
      // le feu et le bronze sèchent les larmes
      this.larmes = this.larmes.filter((l) => Math.hypot(l.x - o.x, l.y - o.y) > o.r);
    }
    this.ondes = this.ondes.filter((o) => o.r < o.rMax);
  }

  blesser(e: Ennemi, degats: number, choc: boolean): void {
    if (e.mort) return;
    if (e.type === 'veilleur') {
      if (this.veilleur?.intouchable) return;
      if (this.refugeDe(e.x, e.y)) degats *= 1 + VEILLEUR.brulure;
    }
    if (e.type === 'veilleur' || e.type === 'ancien') degats *= 1 + this.pouvoirs.chasse;
    if (e.etat === 'feinte') this.reveillerMime(e);
    e.vie -= degats;
    e.choc = choc ? 1 : Math.max(e.choc, 0.35);
    if (e.vie > 0) return;
    e.mort = true;
    this.bilan.ombres++;
    if (e.type === 'veuve') this.bilan.veuves++;
    if (e.type === 'ancien') this.bilan.anciens++;
    if (this.bilan.ombres % POUVOIRS.moisson === 0) this.soigner(this.pouvoirs.moisson * this.prise);
    this.evenements.push(e.type === 'veilleur' ? { type: 'mortVeilleur', x: e.x, y: e.y } : { type: 'mort', x: e.x, y: e.y, ennemi: e.type, taille: e.taille });
    if (this.alea.suivant() < ENNEMIS[e.type].fiole * (1 + this.pouvoirs.aubaine)) {
      this.fioles.push({ x: e.x, y: e.y, age: 0 });
      if (this.fioles.length > FIOLE.maximum) this.fioles.shift();
      this.evenements.push({ type: 'fioleTombee', x: e.x, y: e.y });
    }
    let reste = ENNEMIS[e.type].cire;
    while (reste > 0) {
      const valeur = Math.min(reste, reste > 5 ? 2 : 1);
      reste -= valeur;
      const dispersion = ENNEMIS[e.type].cire > 1 ? 16 : 3;
      const x = e.x + this.alea.entre(-dispersion, dispersion);
      const y = e.y + this.alea.entre(-dispersion, dispersion);
      this.cires.push({ x, y, ox: x, oy: y, valeur, attiree: false, v: 0, age: 0 });
    }
    if (this.cires.length > 240) this.cires.splice(0, this.cires.length - 240);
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
      }
    }
    this.cires = this.cires.filter((c) => c.valeur > 0 && c.age < 45);
  }

  private monterNiveau(): void {
    if (this.phase !== 'jeu') return;
    const besoin = cirePourNiveau(this.niveau);
    if (this.cireRecue < besoin) return;
    this.cireRecue -= besoin;
    this.niveau++;
    if (!this.proposer('niveau')) this.soigner(20);
  }

  /** Ouvre un choix de trois cartes. Renvoie faux si plus rien n'est à prendre. */
  private proposer(offrande: 'niveau' | 'coffret'): boolean {
    if (offrande === 'niveau') this.flammes = 0;
    this.choix = this.tirerCartes();
    if (this.choix.length === 0) return false;
    this.offrande = offrande;
    this.phase = 'choix';
    this.evenements.push({ type: 'niveau', niveau: this.niveau, flammes: offrande === 'coffret' ? this.flammes + 1 : 0 });
    return true;
  }

  /** Une évolution prête est toujours proposée. Ensuite, ce qu'on porte déjà sort un peu plus souvent. */
  private tirerCartes(): IdAmelioration[] {
    const n = this.niveaux;
    const cartes = IDS_AMELIORATIONS.filter((id) => peutEvoluer(id, n)).slice(0, 3);
    const reste = IDS_AMELIORATIONS.filter((id) => estProposable(id, n) && !cartes.includes(id));
    while (cartes.length < 3 && reste.length > 0) {
      const poids = reste.map((id) => (n[id] > 0 ? 1.7 : 1));
      let t = this.alea.suivant() * poids.reduce((a, b) => a + b, 0);
      let k = 0;
      while (k < reste.length - 1 && (t -= poids[k]!) > 0) k++;
      cartes.push(reste.splice(k, 1)[0]!);
    }
    return cartes;
  }

  /** Change les trois cartes, si l'on en a encore le droit. */
  relancer(): boolean {
    if (this.phase !== 'choix' || this.relances <= 0) return false;
    this.relances--;
    this.choix = this.tirerCartes();
    return true;
  }

  choisir(id: IdAmelioration): void {
    if (this.phase !== 'choix' || !this.choix.includes(id)) return;
    const maxAvant = this.stats.vieMax;
    if (peutEvoluer(id, this.niveaux)) {
      const { x, y } = this.joueur;
      this.ondes.push({ x, y, r: 10, rMax: EVOLUTION.rayon, degats: EVOLUTION.degats, recul: EVOLUTION.recul, touches: new Set(), fige: EVOLUTION.fige, type: 'souffle' });
      this.evenements.push({ type: 'evolution', x, y });
    }
    this.niveaux[id]++;
    this.stats = this.calculer();
    this.soigner(this.stats.vieMax - maxAvant);
    this.choix = [];
    this.joueur.repit = Math.max(this.joueur.repit, 0.8);
    this.phase = 'jeu';
    if (this.offrande !== 'coffret' || this.flammes <= 0) return;
    // le coffret avait plus d'une flamme : on choisit encore, sans refermer
    this.flammes--;
    this.choix = this.tirerCartes();
    if (this.choix.length) this.phase = 'choix';
  }

  /** Ce que la nuit rapporte, gagnée ou perdue. */
  get etincelles(): number {
    const n = etincellesGagnees({ lampes: this.nbAllumes, ombres: this.bilan.ombres, niveau: this.niveau, aube: this.phase === 'victoire', profondeur: this.profondeur });
    return Math.round(n * (this.presage.etincelles ?? 1));
  }

  /** Ce que la cité retiendra de cette nuit. */
  get nuit(): BilanNuit {
    return {
      ...this.bilan,
      evolutions: IDS_ARMES.filter((id) => this.niveaux[id] >= NIVEAU_EVOLUE).length,
      lampes: this.nbAllumes,
      aube: this.phase === 'victoire',
      profondeur: this.profondeur,
      presage: this.presage.nom !== undefined,
    };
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
    const rang = Math.min(this.nbAllumes, REVERBERE.duree.length - 1);
    for (let i = 0; i < this.reverberes.length; i++) {
      const r = this.reverberes[i]!;
      if (r.allume) {
        r.allumeDepuis += dt;
        const R = REVERBERE.refuge;
        if (Math.hypot(r.x - j.x, r.y - j.y) > R.rayon) r.reserve = Math.min(R.reserve, r.reserve + R.recharge * dt);
        else if (r.reserve > 0) {
          r.reserve = Math.max(0, r.reserve - dt);
          this.soigner(R.soin * (this.presage.soin ?? 1) * dt);
        }
        continue;
      }
      const dedans = Math.hypot(r.x - j.x, r.y - j.y) < REVERBERE.rayonTenue;
      if (!dedans) {
        r.enCours = false;
        continue;
      }
      if (!r.enCours && r.progres === 0) this.evenements.push({ type: 'debutTenue', indice: i });
      r.enCours = true;
      const S = REVERBERE.sursauts;
      const quart = Math.floor(r.progres * S.nombre);
      r.progres += (dt * this.stats.tenue) / REVERBERE.duree[rang]!;
      if (r.progres < 1 && Math.floor(r.progres * S.nombre) > quart) {
        this.ondes.push({ x: r.x, y: r.y, r: 10, rMax: S.rayon, degats: S.degats, recul: S.recul, touches: new Set(), fige: this.pouvoirs.verrou, type: 'reverbere' });
        this.evenements.push({ type: 'sursaut', indice: i });
      }
      if (r.progres >= 1) this.allumer(i);
    }
  }

  private allumer(i: number): void {
    const r = this.reverberes[i]!;
    r.progres = 1;
    r.allume = true;
    r.enCours = false;
    r.reserve = REVERBERE.refuge.reserve;
    const s = REVERBERE.souffle;
    this.stats = this.calculer(); // la Coiffe à miroir compte les lampes
    this.soigner(s.vie * (this.presage.soin ?? 1));
    this.ondes.push({ x: r.x, y: r.y, r: 10, rMax: s.rayon, degats: s.degats, recul: s.recul, touches: new Set(), type: 'reverbere' });
    this.evenements.push({ type: 'allume', indice: i });
    if (this.reverberes.every((q) => q.allume) && !this.veilleur && this.attenteVeilleur === null) {
      this.attenteVeilleur = VEILLEUR.attente;
      this.evenements.push({ type: 'silence' });
    }
  }

  // ───────────────────────── le Veilleur Creux ─────────────────────────

  private attendreVeilleur(dt: number): void {
    if (this.attenteVeilleur === null) return;
    this.attenteVeilleur -= dt;
    if (this.attenteVeilleur > 0) return;
    this.attenteVeilleur = null;
    this.appelerVeilleur();
  }

  /** Il sort des pavés, à quelques pas. */
  appelerVeilleur(): Veilleur {
    const j = this.joueur;
    let x = j.x;
    let y = j.y;
    for (let i = 0; i < 24; i++) {
      // plutôt en contrebas : c'est là que l'écran est dégagé
      const a = Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26;
      const cx = j.x + Math.cos(a) * VEILLEUR.distance;
      const cy = j.y + Math.sin(a) * VEILLEUR.distance;
      if (cx < 60 || cy < 60 || cx > QUARTIER.largeur - 60 || cy > QUARTIER.hauteur - 60) continue;
      if (this.champ.estBloque(cx, cy) || !vueLibre(cx, cy, j.x, j.y, this.murs)) continue;
      x = cx;
      y = cy;
      break;
    }
    const e = this.faireNaitre('veilleur', x, y);
    e.vie = e.vieMax = ENNEMIS.veilleur.vie * (1 + PROFONDEUR.vie * this.durete);
    e.etat = 'geste';
    this.veilleur = new Veilleur(e, this);
    this.evenements.push({ type: 'veilleur', x, y });
    return this.veilleur;
  }

  annoncer(d: Omit<Danger, 't' | 'frappe'>): void {
    this.dangers.push({ ...d, t: 0, frappe: false });
  }

  private frapperDangers(dt: number): void {
    const j = this.joueur;
    for (const d of this.dangers) {
      d.t += dt;
      if (d.frappe || d.t < d.delai) continue;
      d.frappe = true;
      this.evenements.push({ type: 'fracas', x: d.x, y: d.y, r: d.r });
      if (dansDanger(d, j.x, j.y)) this.toucher(d.degats, d.x, d.y);
    }
    this.dangers = this.dangers.filter((d) => d.t < d.delai + 0.35);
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

  private vaincre(): void {
    for (const e of this.ennemis) {
      if (e.mort || e.type === 'veilleur') continue;
      this.bilan.ombres++;
      this.evenements.push({ type: 'mort', x: e.x, y: e.y, ennemi: e.type, taille: e.taille });
    }
    this.ennemis = [];
    this.fioles = [];
    this.larmes = [];
    this.dangers = [];
    this.ondes = [];
    this.arsenal.vider();
    this.phase = 'victoire';
    this.evenements.push({ type: 'victoire' });
  }

  // ───────────────────────── ombres ─────────────────────────

  faireNaitre(type: TypeEnnemi, x: number, y: number): Ennemi {
    const fiche = ENNEMIS[type];
    const dur = 1 + ENDURCISSEMENT.parMinute * (this.temps / 60) + ENDURCISSEMENT.parReverbere * this.nbAllumes + STAGNATION.vie * this.stagnation + STAGNATION.insistance * this.insistance;
    const vie = fiche.vie * dur * (1 + PROFONDEUR.vie * this.durete);
    const e: Ennemi = {
      id: this.prochainId++,
      type, x, y, ox: x, oy: y, rx: 0, ry: 0,
      vie, vieMax: vie,
      etat: type === 'mime' ? 'feinte' : 'emerge',
      t: 0, dirX: 0, dirY: 0, viseX: 0, viseY: 0,
      delaiMorsure: 0, choc: 0,
      eclaire: false, vueLibre: false, aSouffle: false, rechute: 0, fige: 0, brulure: 0, brulureReste: 0, lum: 0,
      phase: this.alea.entre(0, Math.PI * 2),
      taille: type === 'rampant' ? this.alea.entre(0.85, 1.2) : 1,
      mort: false,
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
      e.fige = Math.max(0, e.fige - dt);
      if (e.brulureReste > 0) {
        e.brulureReste -= dt;
        this.blesser(e, e.brulure * dt, false);
        if (e.mort) continue;
      }

      const dx = j.x - e.x;
      const dy = j.y - e.y;
      const d = Math.hypot(dx, dy) || 1;

      // Lumière et ligne de vue : calcul étalé dans le temps.
      if ((this.pas + e.id) % 6 === 0) {
        e.vueLibre = d < 520 && vueLibre(e.x, e.y, j.x, j.y, this.murs);
        e.eclaire = (e.vueLibre && d - (fiche.rayon > 20 ? fiche.rayon : 0) < this.stats.halo + 6) || this.refugeDe(e.x, e.y) !== undefined;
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

      let vitesse = fiche.vitesse * (1 + STAGNATION.hate * this.stagnation);
      const grand = e.type === 'veilleur';
      const refuge = grand ? undefined : this.refugeDe(e.x, e.y);
      if (refuge && refuge.reserve > 0) {
        vitesse *= REVERBERE.refuge.ralenti;
        this.blesser(e, REVERBERE.refuge.brulure * dt, false);
        if (e.mort) continue;
      }
      if (!grand && naissant && Math.hypot(e.x - naissant.x, e.y - naissant.y) < REVERBERE.rayonTenue) {
        vitesse *= 1 - REVERBERE.naissance.ralenti;
        this.blesser(e, REVERBERE.naissance.brulure * dt, false);
        if (e.mort) continue;
      }

      let plante = false;
      if (grand) {
        plante = this.veilleur!.avancer(dt, dx, dy, d);
        e.etat = plante ? 'geste' : 'marche';
        if (!plante && d < 46) plante = true;
      } else if (e.fige > 0 && e.etat !== 'fonce') plante = true;
      else if (e.type === 'moucheur') plante = this.jouerMoucheur(e, dt, dx, dy, d);
      else if (e.type === 'veuve') plante = this.jouerVeuve(e, dx, dy, d);
      if (!plante) {
        if (e.vueLibre) {
          e.dirX = dx / d;
          e.dirY = dy / d;
        } else if ((this.pas + e.id) % 4 === 0 && this.champ.direction(e.x, e.y, tmp)) {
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

      if (d < fiche.rayon * e.taille + JOUEUR.rayon - 2 && e.delaiMorsure <= 0) {
        const souffle = e.etat === 'fonce';
        if (souffle && e.aSouffle) continue;
        if (this.toucher(souffle ? MOUCHEUR.souffle * (1 - this.pouvoirs.discret * this.prise) : fiche.morsure, e.x, e.y, souffle)) {
          e.delaiMorsure = fiche.delaiMorsure;
          if (souffle) e.aSouffle = true;
          else {
            e.rx -= (dx / d) * 150 * fiche.recul;
            e.ry -= (dy / d) * 150 * fiche.recul;
          }
        }
      }
    }
  }

  /** Renvoie vrai si le Moucheur ne marche pas pendant ce pas. */
  private jouerMoucheur(e: Ennemi, dt: number, dx: number, dy: number, d: number): boolean {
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
        if (d < MOUCHEUR.distanceCharge && e.vueLibre && e.t > 0.6 && !this.abrite && this.souffleurs < MOUCHEUR.simultanes + (this.presage.charges ?? 0) + STAGNATION.charges * this.stagnation) {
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
      const v = VEUVE.vitesseLarme;
      this.larmes.push({ x: e.x, y: e.y - 6, ox: e.x, oy: e.y - 6, vx: e.dirX * v, vy: e.dirY * v, age: 0 });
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
      if (a.type !== 'veilleur') {
        a.x += dx * p;
        a.y += dy * p;
      }
      if (e.type !== 'veilleur') {
        e.x -= dx * p;
        e.y -= dy * p;
      }
    });
  }

  private sortirDesMurs(e: Ennemi, rayon: number): boolean {
    let heurt = false;
    for (const m of this.murs) heurt = sortirDuRect(e, rayon, m) || heurt;
    for (const r of QUARTIER.ronds) sortirDuRond(e, rayon, r.x, r.y, r.r);
    e.x = borner(e.x, 10, QUARTIER.largeur - 10);
    e.y = borner(e.y, 10, QUARTIER.hauteur - 10);
    return heurt;
  }

  // ───────────────────────── vagues ─────────────────────────

  private peupler(dt: number): void {
    if (this.attenteVeilleur !== null) return; // un silence, avant lui
    const { debit, moucheurs, veuves } = this.debitActuel();
    this.apparitions += debit * dt;
    if (this.temps >= this.prochainAncien && !this.veilleur && this.ennemis.length < PLAFOND_ENNEMIS && this.trouverOmbre(tmp)) {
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
      this.faireNaitre(type, tmp.x, tmp.y);
    }
    // Une ombre distancée se perd dans la Nuit, et reparaît plus près.
    const e = this.ennemis[this.pas % Math.max(1, this.ennemis.length)];
    if (e && e.type !== 'mime' && Math.hypot(e.x - this.joueur.x, e.y - this.joueur.y) > APPARITION.oubli && this.trouverOmbre(tmp)) {
      e.x = e.ox = tmp.x;
      e.y = e.oy = tmp.y;
      e.eclaire = false;
      e.etat = e.type === 'veilleur' ? 'marche' : 'emerge';
      e.t = 0;
    }
  }

  debitActuel(): { debit: number; moucheurs: number; veuves: number } {
    let k = 0;
    while (k < VAGUES.length - 1 && VAGUES[k + 1]!.t <= this.temps) k++;
    const a = VAGUES[k]!;
    const b = VAGUES[Math.min(k + 1, VAGUES.length - 1)]!;
    const f = b.t > a.t ? borner((this.temps - a.t) / (b.t - a.t), 0, 1) : 0;
    // la vague : un creux, une crête, un creux
    const houle = 0.5 - 0.5 * Math.cos((this.temps / RYTHME.periode) * Math.PI * 2);
    let debit = melanger(a.debit, b.debit, f) * melanger(RYTHME.creux, RYTHME.crete, houle);
    let moucheurs = melanger(a.moucheurs, b.moucheurs, f) * (this.presage.moucheurs ?? 1);
    const veuves = melanger(a.veuves, b.veuves, f) * (this.presage.veuves ?? 1);
    debit *= (1 + PROFONDEUR.debit * this.durete) * (this.presage.debit ?? 1);
    if (this.veilleur) debit *= VEILLEUR.debit;
    if (this.reverberes.some((r) => r.enCours)) {
      const assaut = ASSAUTS[Math.min(this.nbAllumes, ASSAUTS.length - 1)]!;
      debit += assaut.debit;
      moucheurs = Math.max(moucheurs, assaut.moucheurs);
    }
    debit *= 1 + STAGNATION.debit * this.stagnation;
    moucheurs += STAGNATION.moucheurs * this.stagnation;
    return { debit, moucheurs, veuves };
  }

  /** Cherche une place autour du joueur : hors du halo, hors des murs, hors des refuges. */
  private trouverOmbre(sortie: { x: number; y: number }): boolean {
    const j = this.joueur;
    const min = Math.max(APPARITION.min, this.stats.halo + APPARITION.margeHalo);
    const max = Math.max(APPARITION.max, min + 120);
    for (let essai = 0; essai < 14; essai++) {
      // une fois sur trois, droit devant : fuir ne suffit pas
      const angle = !j.immobile && this.alea.suivant() < 0.34
        ? Math.atan2(j.dirY, j.dirX) + this.alea.entre(-0.7, 0.7)
        : this.alea.entre(0, Math.PI * 2);
      const d = this.alea.entre(min, max);
      const x = j.x + Math.cos(angle) * d;
      const y = j.y + Math.sin(angle) * d;
      if (x < 20 || y < 20 || x > QUARTIER.largeur - 20 || y > QUARTIER.hauteur - 20) continue;
      if (this.champ.estBloque(x, y) || this.refugeDe(x, y)) continue;
      sortie.x = x;
      sortie.y = y;
      return true;
    }
    return false;
  }
}
