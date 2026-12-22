import { AMELIORATIONS, IDS_AMELIORATIONS, type IdAmelioration } from '../donnees/ameliorations';
import { FLAMBEE, FLAMBEE_OMBRES_MIN, LANTERNE } from '../donnees/armes';
import { ENDURCISSEMENT, ENNEMIS, MIME, MOUCHEUR, PLAFOND_ENNEMIS, type TypeEnnemi } from '../donnees/ennemis';
import { cirePourNiveau, FLAMME, JOUEUR } from '../donnees/flamme';
import { QUARTIER, REVERBERE } from '../donnees/quartier';
import { APPARITION, ASSAUTS, STAGNATION, VAGUES } from '../donnees/vagues';
import { Alea } from './alea';
import { Champ } from './champ';
import { borner, dansRect, melanger, sortirDuRect, sortirDuRond, vueLibre } from './geometrie';
import { Grille } from './grille';
import { attrait, calculerStatistiques, consommation, niveauxVides, rayonBrulure, rayonHalo, type Niveaux, type Statistiques } from './statistiques';
import type { Cire, Ennemi, Entree, Evenement, Onde, Phase, Projectile, Reverbere } from './types';

export const PAS = 1 / 60;

const MARGE_BORD = 26;
const tmp = { x: 0, y: 0 };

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
    /** 0 = lumière large, 1 = lumière concentrée. */
    concentration: 0,
    repit: 0,
    /** Reprise interrompue par un coup (s restantes). */
    interrompu: 0,
  };

  flamme: number = FLAMME.depart;
  /** Rayon réel du halo, lissé : c'est lui qui décide de ce qu'on voit et de ce qu'on vise. */
  halo = rayonHalo(FLAMME.depart);

  niveau = 1;
  cireRecue = 0;
  niveaux: Niveaux = niveauxVides();
  stats: Statistiques = calculerStatistiques(this.niveaux);
  choix: IdAmelioration[] = [];

  ennemis: Ennemi[] = [];
  projectiles: Projectile[] = [];
  cires: Cire[] = [];
  ondes: Onde[] = [];
  reverberes: Reverbere[] = QUARTIER.reverberes.map((r) => ({
    ...r, allume: false, progres: 0, enCours: false, bloque: false, reserve: 0, allumeDepuis: 0,
  }));

  evenements: Evenement[] = [];
  bilan = { ombres: 0, flammeBasse: FLAMME.depart as number };

  private readonly murs = QUARTIER.batiments;
  private readonly champ = new Champ(QUARTIER.largeur, QUARTIER.hauteur, QUARTIER.batiments);
  private readonly grille = new Grille(QUARTIER.largeur, QUARTIER.hauteur, 60);
  private pas = 0;
  private prochainId = 1;
  private rechargeLanterne = 0.4;
  private rechargeFlambee = 1.5;
  private apparitions = 0;
  /** Où et depuis quand le joueur s'attarde. */
  private halte = { x: QUARTIER.depart.x, y: QUARTIER.depart.y, t: 0 };

  constructor(graine: number) {
    this.alea = new Alea(graine);
    for (const m of QUARTIER.mimes) this.faireNaitre('mime', m.x, m.y);
  }

  // ───────────────────────── boucle ─────────────────────────

  avancer(dt: number, entree: Entree): void {
    if (this.phase !== 'jeu') return;
    this.temps += dt;
    this.pas++;

    this.bougerJoueur(dt, entree);
    this.champ.viser(this.joueur.x, this.joueur.y);
    this.grille.vider();
    for (let i = 0; i < this.ennemis.length; i++) this.grille.ajouter(i, this.ennemis[i]!.x, this.ennemis[i]!.y);

    this.vivreFlamme(dt);
    this.tenirReverberes(dt);
    this.bougerEnnemis(dt);
    this.brulerAutour(dt);
    this.tirer(dt);
    this.flamber(dt);
    this.bougerProjectiles(dt);
    this.etendreOndes(dt);
    this.ramasserCire(dt);
    this.peupler(dt);
    this.ennemis = this.ennemis.filter((e) => !e.mort);

    this.bilan.flammeBasse = Math.min(this.bilan.flammeBasse, Math.max(0, this.flamme));
    if (this.flamme <= 0) {
      this.flamme = 0;
      this.phase = 'defaite';
      this.evenements.push({ type: 'defaite' });
      return;
    }
    if (this.reverberes.every((r) => r.allume)) {
      this.vaincre();
      return;
    }
    this.monterNiveau();
  }

  /** Vide et renvoie les événements depuis le dernier appel. */
  relever(): Evenement[] {
    const e = this.evenements;
    this.evenements = [];
    return e;
  }

  get flambeeActive(): boolean {
    return this.niveaux.flambee > 0;
  }

  get rayonBrulure(): number {
    return rayonBrulure(this.halo);
  }

  /** Part de Nuit restante avant la prochaine amélioration (0 → 1). */
  get progresNiveau(): number {
    return borner(this.cireRecue / cirePourNiveau(this.niveau), 0, 1);
  }

  // ───────────────────────── joueur et flamme ─────────────────────────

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
    j.x += j.vx * dt;
    j.y += j.vy * dt;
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
    j.interrompu = Math.max(0, j.interrompu - dt);

    const h = this.halte;
    h.t += dt;
    if (Math.hypot(j.x - h.x, j.y - h.y) > STAGNATION.rayon) this.halte = { x: j.x, y: j.y, t: 0 };

    const c = FLAMME.concentration;
    j.concentration = borner(j.concentration + (j.immobile ? dt / c.montee : -dt / c.descente), 0, 1);
  }

  private vivreFlamme(dt: number): void {
    const j = this.joueur;
    const refuge = this.refugeDe(j.x, j.y);
    const donne = this.reverberes.some((r) => r.enCours);

    if (refuge && refuge.reserve > 0 && this.flamme < this.stats.flammeMax) {
      const soin = Math.min(REVERBERE.refuge.soin * dt, refuge.reserve, this.stats.flammeMax - this.flamme);
      refuge.reserve -= soin;
      this.flamme += soin;
    }
    if (!donne) {
      if (j.immobile) {
        if (j.interrompu <= 0) this.nourrir(this.stats.reprise * j.concentration * dt);
      } else if (!refuge && this.flamme > FLAMME.plancherConsommation) {
        this.flamme = Math.max(FLAMME.plancherConsommation, this.flamme - consommation(this.flamme, this.stats.facteurConsommation) * dt);
      }
    }
    // Le halo se referme d'un coup et se rouvre lentement.
    const cible = rayonHalo(this.flamme, this.stats.facteurHalo, j.concentration);
    this.halo += (cible - this.halo) * Math.min(1, dt * (cible < this.halo ? 11 : 4.5));
  }

  private nourrir(v: number): void {
    this.flamme = Math.min(this.stats.flammeMax, this.flamme + v);
  }

  /** Une ombre atteint la flamme. */
  toucher(perte: number, x: number, y: number, souffle = false): boolean {
    const j = this.joueur;
    if (j.repit > 0) return false;
    this.flamme -= perte;
    j.repit = JOUEUR.repit;
    j.interrompu = FLAMME.concentration.interruption;
    this.evenements.push({ type: 'touche', perte, x, y, souffle });
    return true;
  }

  private brulerAutour(dt: number): void {
    const j = this.joueur;
    if (j.concentration < 0.5) return;
    const r = this.rayonBrulure;
    const degats = this.stats.brulure * j.concentration * dt;
    this.grille.autour(j.x, j.y, r + 16, (i) => {
      const e = this.ennemis[i]!;
      if (e.mort || e.etat === 'feinte') return;
      if (Math.hypot(e.x - j.x, e.y - j.y) < r + e.taille * 6 && e.vueLibre) this.blesser(e, degats, false);
    });
  }

  // ───────────────────────── armes ─────────────────────────

  private tirer(dt: number): void {
    this.rechargeLanterne -= dt;
    if (this.rechargeLanterne > 0) return;
    const j = this.joueur;
    const cibles: { e: Ennemi; d: number }[] = [];
    const portee = this.halo + 12;
    this.grille.autour(j.x, j.y, portee, (i) => {
      const e = this.ennemis[i]!;
      if (e.mort || !e.eclaire || !e.vueLibre || e.etat === 'feinte') return;
      const d = Math.hypot(e.x - j.x, e.y - j.y);
      if (d < portee) cibles.push({ e, d });
    });
    if (cibles.length === 0) {
      this.rechargeLanterne = 0.05;
      return;
    }
    cibles.sort((a, b) => a.d - b.d);

    let braises = this.stats.braises;
    if (this.stats.coutSalve > 0) {
      if (this.flamme > FLAMME.plancherPuissance) this.flamme -= this.stats.coutSalve;
      else braises = 1; // trop faible pour s'ouvrir davantage
    }
    this.rechargeLanterne = LANTERNE.cadence;
    const base = Math.atan2(cibles[0]!.e.y - j.y, cibles[0]!.e.x - j.x);
    for (let k = 0; k < braises; k++) {
      const c = cibles[k];
      let angle: number;
      if (c) angle = Math.atan2(c.e.y - j.y, c.e.x - j.x);
      else {
        const rang = k - cibles.length + 1;
        angle = base + Math.ceil(rang / 2) * LANTERNE.eventail * (rang % 2 ? 1 : -1);
      }
      this.projectiles.push({
        x: j.x, y: j.y, ox: j.x, oy: j.y,
        vx: Math.cos(angle) * LANTERNE.vitesse,
        vy: Math.sin(angle) * LANTERNE.vitesse,
        reste: this.halo * 1.2 + 40,
        degats: this.stats.degats,
      });
    }
    this.evenements.push({ type: 'salve', x: j.x, y: j.y });
  }

  private flamber(dt: number): void {
    if (!this.flambeeActive) return;
    this.rechargeFlambee -= dt;
    if (this.rechargeFlambee > 0) return;
    const f = FLAMBEE[this.niveaux.flambee - 1]!;
    if (this.flamme < FLAMME.plancherPuissance + f.cout) return;
    const j = this.joueur;
    let ombres = 0;
    this.grille.autour(j.x, j.y, f.rayon, (i) => {
      const e = this.ennemis[i]!;
      if (e.etat !== 'feinte' && Math.hypot(e.x - j.x, e.y - j.y) < f.rayon * 0.85) ombres++;
    });
    if (ombres < FLAMBEE_OMBRES_MIN) return;
    this.flamme -= f.cout;
    this.rechargeFlambee = f.delai;
    this.ondes.push({ x: j.x, y: j.y, r: 10, rMax: f.rayon, degats: f.degats, touches: new Set(), type: 'flambee' });
    this.evenements.push({ type: 'flambee', x: j.x, y: j.y, r: f.rayon });
  }

  private bougerProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      p.ox = p.x;
      p.oy = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.reste -= LANTERNE.vitesse * dt;
      if (this.murs.some((m) => dansRect(p.x, p.y, m, -4))) {
        p.reste = 0;
        this.evenements.push({ type: 'impact', x: p.x, y: p.y });
        continue;
      }
      this.grille.autour(p.x, p.y, 24, (i) => {
        const e = this.ennemis[i]!;
        if (e.mort) return false;
        const r = ENNEMIS[e.type].rayon * e.taille + LANTERNE.rayon;
        const dx = e.x - p.x;
        const dy = e.y - 6 - p.y;
        if (dx * dx + dy * dy > r * r) return false;
        const n = Math.hypot(p.vx, p.vy) || 1;
        const recul = LANTERNE.recul * ENNEMIS[e.type].recul;
        e.rx += (p.vx / n) * recul;
        e.ry += (p.vy / n) * recul;
        this.blesser(e, p.degats, true);
        this.evenements.push({ type: 'impact', x: p.x, y: p.y });
        p.reste = 0;
        return true;
      });
    }
    this.projectiles = this.projectiles.filter((p) => p.reste > 0);
  }

  private etendreOndes(dt: number): void {
    for (const o of this.ondes) {
      o.r += (o.type === 'flambee' ? 460 : 520) * dt;
      this.grille.autour(o.x, o.y, o.r, (i) => {
        const e = this.ennemis[i]!;
        if (e.mort || o.touches.has(e.id)) return;
        const dx = e.x - o.x;
        const dy = e.y - o.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > o.r) return;
        o.touches.add(e.id);
        const recul = 230 * ENNEMIS[e.type].recul;
        e.rx += (dx / d) * recul;
        e.ry += (dy / d) * recul;
        this.blesser(e, o.degats, true);
      });
    }
    this.ondes = this.ondes.filter((o) => o.r < o.rMax);
  }

  blesser(e: Ennemi, degats: number, choc: boolean): void {
    if (e.mort) return;
    if (e.etat === 'feinte') this.reveillerMime(e);
    e.vie -= degats;
    e.choc = choc ? 1 : Math.max(e.choc, 0.35);
    if (e.vie > 0) return;
    e.mort = true;
    this.bilan.ombres++;
    this.evenements.push({ type: 'mort', x: e.x, y: e.y, ennemi: e.type, taille: e.taille });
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
      if (d < JOUEUR.aimant) c.attiree = true;
      if (!c.attiree) continue;
      c.v = Math.min(460, c.v + 900 * dt);
      const pas = Math.min(d, c.v * dt);
      c.x += (dx / d) * pas;
      c.y += (dy / d) * pas;
      if (d - pas < JOUEUR.ramassage) {
        this.nourrir(c.valeur * FLAMME.parCire);
        this.cireRecue += c.valeur;
        c.valeur = 0;
        this.evenements.push({ type: 'cire', x: c.x, y: c.y });
      }
    }
    this.cires = this.cires.filter((c) => c.valeur > 0 && c.age < 45);
  }

  private monterNiveau(): void {
    const besoin = cirePourNiveau(this.niveau);
    if (this.cireRecue < besoin) return;
    const libres = IDS_AMELIORATIONS.filter((id) => this.niveaux[id] < AMELIORATIONS[id].niveauMax);
    this.cireRecue -= besoin;
    this.niveau++;
    if (libres.length === 0) {
      this.nourrir(30);
      return;
    }
    this.choix = this.alea.tirer(libres, 3);
    this.phase = 'choix';
    this.evenements.push({ type: 'niveau', niveau: this.niveau });
  }

  choisir(id: IdAmelioration): void {
    if (this.phase !== 'choix' || !this.choix.includes(id)) return;
    const maxAvant = this.stats.flammeMax;
    this.niveaux[id]++;
    this.stats = calculerStatistiques(this.niveaux);
    this.nourrir(Math.max(0, this.stats.flammeMax - maxAvant));
    this.choix = [];
    this.joueur.repit = Math.max(this.joueur.repit, 0.8);
    this.phase = 'jeu';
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
        const loin = Math.hypot(r.x - j.x, r.y - j.y) > REVERBERE.refuge.rayon;
        if (loin) r.reserve = Math.min(REVERBERE.refuge.reserve, r.reserve + REVERBERE.refuge.recharge * dt);
        continue;
      }
      const dedans = Math.hypot(r.x - j.x, r.y - j.y) < REVERBERE.rayonTenue;
      if (!dedans) {
        r.enCours = false;
        r.bloque = false;
        r.progres = Math.max(0, r.progres - REVERBERE.oubli * dt);
        continue;
      }
      r.bloque = this.flamme <= REVERBERE.flammeMin;
      if (r.bloque) {
        r.enCours = false; // la flamme peut reprendre des forces, sur place, si on la laisse faire
        continue;
      }
      if (!r.enCours && r.progres === 0) this.evenements.push({ type: 'debutTenue', indice: i });
      r.enCours = true;
      r.progres += dt / REVERBERE.duree[rang]!;
      this.flamme -= (REVERBERE.don[rang]! / REVERBERE.duree[rang]!) * dt;
      if (r.progres >= 1) this.allumer(i);
    }
  }

  private allumer(i: number): void {
    const r = this.reverberes[i]!;
    r.progres = 1;
    r.allume = true;
    r.enCours = false;
    r.reserve = REVERBERE.refuge.reserve;
    const e = REVERBERE.embrasement;
    this.nourrir(e.flamme);
    this.ondes.push({ x: r.x, y: r.y, r: 10, rMax: e.rayon, degats: e.degats, touches: new Set(), type: 'embrasement' });
    this.evenements.push({ type: 'allume', indice: i });
  }

  private vaincre(): void {
    for (const e of this.ennemis) {
      if (e.mort) continue;
      this.bilan.ombres++;
      this.evenements.push({ type: 'mort', x: e.x, y: e.y, ennemi: e.type, taille: e.taille });
    }
    this.ennemis = [];
    this.projectiles = [];
    this.phase = 'victoire';
    this.evenements.push({ type: 'victoire' });
  }

  // ───────────────────────── ombres ─────────────────────────

  faireNaitre(type: TypeEnnemi, x: number, y: number): Ennemi {
    const fiche = ENNEMIS[type];
    const dur = 1 + ENDURCISSEMENT.parMinute * (this.temps / 60) + ENDURCISSEMENT.parReverbere * this.nbAllumes;
    const vie = fiche.vie * dur;
    const e: Ennemi = {
      id: this.prochainId++,
      type, x, y, ox: x, oy: y, rx: 0, ry: 0,
      vie, vieMax: vie,
      etat: type === 'mime' ? 'feinte' : 'marche',
      t: 0, dirX: 0, dirY: 0, viseX: 0, viseY: 0,
      delaiMorsure: 0, choc: 0,
      eclaire: false, vueLibre: false, aSouffle: false, lum: 0,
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
    for (let i = 0; i < this.ennemis.length; i++) {
      const e = this.ennemis[i]!;
      if (e.mort) continue;
      const fiche = ENNEMIS[e.type];
      e.ox = e.x;
      e.oy = e.y;
      e.t += dt;
      e.delaiMorsure = Math.max(0, e.delaiMorsure - dt);
      e.choc = Math.max(0, e.choc - dt * 5);

      const dx = j.x - e.x;
      const dy = j.y - e.y;
      const d = Math.hypot(dx, dy) || 1;

      // Lumière et ligne de vue : calcul étalé dans le temps.
      if ((this.pas + e.id) % 6 === 0) {
        e.vueLibre = d < 520 && vueLibre(e.x, e.y, j.x, j.y, this.murs);
        e.eclaire = (e.vueLibre && d < this.halo + 6) || this.refugeDe(e.x, e.y) !== undefined;
      }

      if (e.etat === 'feinte') {
        if (d < MIME.distanceReveil && e.vueLibre) this.reveillerMime(e);
        continue;
      }
      if (e.etat === 'reveil') {
        if (e.t > MIME.dureeReveil) {
          e.etat = 'marche';
          e.t = 0;
        }
        continue;
      }

      let vitesse = fiche.vitesse;
      const refuge = this.refugeDe(e.x, e.y);
      if (refuge) {
        vitesse *= REVERBERE.refuge.ralenti;
        this.blesser(e, REVERBERE.refuge.brulure * dt, false);
        if (e.mort) continue;
      }
      if (naissant && Math.hypot(e.x - naissant.x, e.y - naissant.y) < REVERBERE.naissance.rayon) {
        vitesse *= 1 - REVERBERE.naissance.ralenti * naissant.progres;
        this.blesser(e, REVERBERE.naissance.brulure * naissant.progres * dt, false);
        if (e.mort) continue;
      }

      if (e.type === 'moucheur' && this.jouerMoucheur(e, dt, dx, dy, d)) {
        // charge ou immobilité : pas de marche
      } else {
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
        if (this.toucher(souffle ? MOUCHEUR.souffle : fiche.morsure, e.x, e.y, souffle)) {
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
        if (d < MOUCHEUR.distanceCharge && e.vueLibre && e.t > 0.6) {
          e.etat = 'inspire';
          e.t = 0;
          this.evenements.push({ type: 'inspire', x: e.x, y: e.y });
          return true;
        }
        return false;
    }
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
      a.x += dx * p;
      a.y += dy * p;
      e.x -= dx * p;
      e.y -= dy * p;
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
    const { debit, moucheurs } = this.debitActuel();
    this.apparitions += debit * dt;
    while (this.apparitions >= 1) {
      this.apparitions -= 1;
      if (this.ennemis.length >= PLAFOND_ENNEMIS) continue;
      if (this.trouverOmbre(tmp)) this.faireNaitre(this.alea.suivant() < moucheurs ? 'moucheur' : 'rampant', tmp.x, tmp.y);
    }
    // Une ombre distancée se perd dans la Nuit, et reparaît plus près.
    const e = this.ennemis[this.pas % Math.max(1, this.ennemis.length)];
    if (e && e.type !== 'mime' && Math.hypot(e.x - this.joueur.x, e.y - this.joueur.y) > APPARITION.oubli && this.trouverOmbre(tmp)) {
      e.x = e.ox = tmp.x;
      e.y = e.oy = tmp.y;
      e.eclaire = false;
    }
  }

  debitActuel(): { debit: number; moucheurs: number } {
    let k = 0;
    while (k < VAGUES.length - 1 && VAGUES[k + 1]!.t <= this.temps) k++;
    const a = VAGUES[k]!;
    const b = VAGUES[Math.min(k + 1, VAGUES.length - 1)]!;
    const f = b.t > a.t ? borner((this.temps - a.t) / (b.t - a.t), 0, 1) : 0;
    let debit = melanger(a.debit, b.debit, f) * attrait(this.flamme, this.stats.facteurAttrait);
    let moucheurs = melanger(a.moucheurs, b.moucheurs, f);
    if (this.reverberes.some((r) => r.enCours)) {
      const assaut = ASSAUTS[Math.min(this.nbAllumes, ASSAUTS.length - 1)]!;
      debit += assaut.debit;
      moucheurs = Math.max(moucheurs, assaut.moucheurs);
    } else {
      const s = borner((this.halte.t - STAGNATION.debut) / (STAGNATION.plein - STAGNATION.debut), 0, 1);
      debit *= 1 + STAGNATION.debit * s;
      moucheurs += STAGNATION.moucheurs * s;
    }
    return { debit, moucheurs };
  }

  /** Cherche un coin de noir autour du joueur : hors du halo, hors des murs, hors des refuges. */
  private trouverOmbre(sortie: { x: number; y: number }): boolean {
    const j = this.joueur;
    const min = Math.max(APPARITION.min, this.halo + APPARITION.margeHalo);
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
