import { ESCORTE } from '../donnees/buts';
import { RUEE } from '../donnees/ennemis';
import { TRAIN } from '../donnees/fleaux';
import { Protection, type But } from './but';
import { Champ } from './champ';
import { borner, sortirDuRect, sortirDuRond, vueLibre } from './geometrie';
import type { Partie } from './partie';
import type { Ennemi } from './types';

const tmp = { x: 0, y: 0 };
/** Où elle se tient pour rallumer une lampe : juste devant. Et devant sa porte. */
const DEVANT = 30;
const SEUIL = 9;

/** Ramener Lou chez elle. Elle marche en dormant, et rallume les lampes en passant. */
export class Escorte extends Protection implements But {
  readonly id = 'escorte' as const;
  readonly vieGardien = ESCORTE.vieGardien;
  /**
   * marche : elle avance · lampe : elle en rallume une · noir : sa lanterne est éteinte
   * abri : le gardien barre la rue · course : elle s'est réveillée, et reconnaît sa rue
   * porte : sa lampe est allumée, elle court à sa porte · rentree : elle est chez elle
   */
  etape: 'marche' | 'lampe' | 'noir' | 'abri' | 'course' | 'porte' | 'rentree' = 'marche';
  /** Temps passé dans cette étape (s). */
  t = 0;
  /** -1 ou 1 : de quel côté elle regarde. De 0, arrêtée, à 1, en marche. */
  sens = 1;
  allure = 0;
  /** Où l'on en est pour rallumer sa lanterne, de 0 à 1. */
  reprise = 0;
  /** Ce qu'elle faisait quand sa lanterne s'est éteinte. */
  private avant: 'marche' | 'lampe' | 'course' = 'marche';
  private repos: number = ESCORTE.pause;
  /** Depuis quand quelque chose lui barre le passage (s). */
  private gene = 0;
  private readonly route: Champ;
  /** Le seuil de sa maison. */
  readonly maison: { x: number; y: number };

  constructor(p: Partie) {
    const { x, y } = p.joueur;
    // du côté où elle va : elle ne passe pas derrière lui dès le premier pas
    const cote = p.reverberes[0]!.x < x ? -1 : 1;
    super(p, x + 34 * cote, y + 6, ESCORTE.rayon, 1);
    this.sens = cote;
    const { largeur, hauteur, ronds } = p.quartier;
    // elle contourne aussi les arbres, les puits et les cloches
    this.route = new Champ(largeur, hauteur, [...p.obstacles, ...ronds.map((r) => ({ x: r.x - r.r, y: r.y - r.r, l: r.r * 2, h: r.r * 2 }))], 40, 14);
    this.maison = this.trouverPorte();
  }

  /** Sa porte : sur la façade la plus proche de la dernière lampe. À défaut, un portillon juste à côté. */
  private trouverPorte(): { x: number; y: number } {
    const { p } = this;
    const lampe = p.reverberes.at(-1)!;
    const portes = p.quartier.batiments.filter((b) => b.l >= 76).flatMap((b) => [-1, 1].map((s) => {
      // un peu de côté : la lampe ne doit pas la cacher
      const x = borner(lampe.x + s * 40, b.x + 36, b.x + b.l - 36);
      const y = b.y + b.h;
      return { x, y, d: Math.hypot(x - lampe.x, y - lampe.y) + (Math.abs(x - lampe.x) < 30 ? 60 : 0) };
    }));
    const libre = (q: { x: number; y: number }): boolean =>
      vueLibre(lampe.x, lampe.y + DEVANT, q.x, q.y + 14, p.obstacles) && !p.quartier.ronds.some((r) => Math.hypot(r.x - q.x, r.y - q.y - 20) < r.r + 26);
    const q = portes.filter((o) => o.d < ESCORTE.seuil && o.y < lampe.y + 20 && libre(o)).sort((a, b) => a.d - b.d)[0];
    return q ? { x: q.x, y: q.y } : p.placeLibre(lampe.x + 48, lampe.y + 4, 20);
  }

  get debit(): number {
    return this.etape === 'course' ? ESCORTE.debitCourse : ESCORTE.debit;
  }

  /** Jusqu'où porte sa lanterne : moins quand elle faiblit. */
  get lumiere(): number {
    return ESCORTE.lumiere.rayon * (this.garde.flamme > 0 ? 0.55 + 0.45 * this.garde.flamme : 0);
  }

  /** Elle a reconnu sa rue : elle court, les yeux ouverts. */
  get eveillee(): boolean {
    return this.etape === 'course' || this.etape === 'porte' || this.etape === 'rentree' || (this.etape === 'noir' && this.avant === 'course');
  }

  /** Quelqu'un marche-t-il avec elle ? */
  get accompagnee(): boolean {
    const { joueur: j } = this.p;
    return Math.hypot(j.x - this.garde.x, j.y - this.garde.y) < ESCORTE.compagnie;
  }

  protected get exposee(): boolean {
    return this.etape === 'marche' || this.etape === 'lampe' || this.etape === 'course';
  }

  protected get prise(): number {
    return ESCORTE.papier;
  }

  protected preferee(e: Ennemi, dj: number, dg: number): boolean {
    // une fois lancée vers elle, une ombre ne change pas d'avis à chaque pas
    return e.proie ? dg < ESCORTE.attrait + 50 && dg < dj + 40 : dg < ESCORTE.attrait && dg < dj;
  }

  protected eteindre(): void {
    this.avant = this.etape as typeof this.avant;
    this.passer('noir');
    this.reprise = 0;
    this.p.evenements.push({ type: 'soufflee', x: this.garde.x, y: this.garde.y });
  }

  tient(i: number): boolean {
    return this.etape === 'lampe' && i === this.p.nbAllumes && this.accompagnee;
  }

  duree(i: number): number {
    // la dernière est celle de sa porte, qu'il y en ait cinq ou moins
    return i + 1 === this.p.reverberes.length ? ESCORTE.lampes.at(-1)! : ESCORTE.lampes[i]!;
  }

  allumee(i: number): void {
    const E = ESCORTE;
    this.garde.flamme = 1;
    this.repos = E.pause;
    if (i + 1 === this.p.reverberes.length) return this.passer('porte');
    if (i + 1 === E.gardien) {
      this.passer('abri');
      return this.p.attendreLeGardien();
    }
    const course = i + 2 === this.p.reverberes.length;
    this.passer(course ? 'course' : 'marche');
    if (course) this.p.evenements.push({ type: 'reveilLou', x: this.garde.x, y: this.garde.y });
    this.p.lancerRuee(E.ruees[i]!, course ? RUEE.preavis : RUEE.attente);
  }

  /** La rue est libre : elle repart. */
  gardienTombe(x: number, y: number): boolean {
    this.p.coffrets.push({ x, y, pris: false });
    this.repos = ESCORTE.pause;
    this.passer('marche');
    return false;
  }

  private passer(etape: typeof this.etape): void {
    this.etape = etape;
    this.t = 0;
  }

  avancer(dt: number): void {
    const { garde: g, p } = this;
    const E = ESCORTE;
    this.t += dt;
    g.ox = g.x;
    g.oy = g.y;
    this.veillerSurElle(dt);
    const j = p.joueur;
    const d = Math.hypot(j.x - g.x, j.y - g.y);
    if (g.flamme > 0 && d < this.lumiere) p.soigner(E.lumiere.soin * dt);
    let v = 0;
    if (this.etape === 'rentree') {
      if (this.t >= E.porte && p.blanche === null) return p.vaincre();
    } else if (this.etape === 'porte') {
      v = E.course;
      if (this.t > 6) this.passer('rentree');
    } else if (this.etape === 'noir') {
      if (d < E.rallumer.rayon) this.reprise += (dt * p.stats.tenue) / E.rallumer.duree;
      if (this.reprise >= 1) {
        g.flamme = E.rallumer.flamme;
        g.calme = 0;
        this.passer(this.avant);
        p.evenements.push({ type: 'rallumee', x: g.x, y: g.y });
      }
    } else if (this.etape === 'marche' || this.etape === 'course') {
      this.repos -= dt;
      const court = this.etape === 'course';
      const { rails } = this;
      if (rails === 'dessus') v = E.course;
      else if (this.repos <= 0 && this.accompagnee && rails === 'libres') v = (court ? E.course : E.marche) * (g.calme < E.sursaut ? 1 - E.hesite : 1);
    }
    if (v) this.marcher(v, dt);
    this.allure += ((v ? 1 : 0) - this.allure) * Math.min(1, dt * 7);
  }

  /** Où elle va : devant la prochaine lampe, puis à sa porte. */
  get but(): { x: number; y: number } {
    if (this.etape === 'porte' || this.etape === 'rentree') return { x: this.maison.x, y: this.maison.y + SEUIL };
    const r = this.p.reverberes[Math.min(this.p.nbAllumes, this.p.reverberes.length - 1)]!;
    return { x: r.x, y: r.y + DEVANT };
  }

  private marcher(v: number, dt: number): void {
    const { garde: g, p } = this;
    const but = this.but;
    let dx = but.x - g.x;
    let dy = but.y - g.y;
    const d = Math.hypot(dx, dy) || 1;
    // arrivée, ou si près que seul un muret l'arrête
    if (d < 8 || (d < 70 && this.gene > 0.5)) {
      this.gene = 0;
      if (this.etape === 'porte') this.passer('rentree');
      else if (this.etape === 'course') p.allumer(p.nbAllumes);
      else this.passer('lampe');
      return;
    }
    this.route.viser(but.x, but.y);
    if (d > 60 && this.route.direction(g.x, g.y, tmp)) {
      dx = tmp.x * d;
      dy = tmp.y * d;
    }
    const pas = Math.min(d, v * dt);
    const q = { x: g.x + (dx / d) * pas, y: g.y + (dy / d) * pas };
    for (const m of p.obstacles) sortirDuRect(q, 9, m);
    for (const r of p.quartier.ronds) if (r.type !== 'statue') sortirDuRond(q, 9, r.x, r.y, r.r);
    if (Math.abs(q.x - g.x) > pas * 0.25) this.sens = Math.sign(q.x - g.x);
    this.gene = Math.hypot(q.x - g.x, q.y - g.y) < pas * 0.3 ? this.gene + dt : 0;
    g.x = q.x;
    g.y = q.y;
  }

  /** Les pas qu'elle va faire, un tous les `pas`, jusqu'à `longueur` : pour les montrer sur le pavé. */
  tracer(longueur: number, pas: number): { x: number; y: number }[] {
    const but = this.but;
    this.route.viser(but.x, but.y);
    const q = { x: this.garde.x, y: this.garde.y };
    const suite: { x: number; y: number }[] = [];
    for (let fait = 0; fait < longueur; fait += pas) {
      const d = Math.hypot(but.x - q.x, but.y - q.y);
      if (d < pas) break;
      if (d < 60 || !this.route.direction(q.x, q.y, tmp)) {
        tmp.x = (but.x - q.x) / d;
        tmp.y = (but.y - q.y) / d;
      }
      q.x += tmp.x * pas;
      q.y += tmp.y * pas;
      suite.push({ ...q });
    }
    return suite;
  }

  /** Même endormie, elle entend chanter les rails : elle attend le train, et ne s'attarde pas dessus. */
  private get rails(): 'libres' | 'devant' | 'dessus' {
    const { train } = this.p;
    const { y } = this.garde;
    const vers = Math.sign(this.but.y - y);
    for (const r of train?.rames ?? []) {
      if (!train!.alerte(r)) continue;
      const ecart = r.voie.c - y;
      if (Math.abs(ecart) < TRAIN.demi + 12) return 'dessus';
      if (ecart * vers > 0 && Math.abs(ecart) < TRAIN.demi + 44) return 'devant';
    }
    return 'libres';
  }
}
