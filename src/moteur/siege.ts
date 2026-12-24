import { SIEGE } from '../donnees/buts';
import { NUEE } from '../donnees/ennemis';
import { REVERBERE } from '../donnees/quartier';
import { Protection, type But } from './but';
import type { Partie } from './partie';
import type { Ennemi } from './types';

const tmp = { x: 0, y: 0 };

/** Défendre la Grande Lampe : sortir chercher son huile, revenir, tenir l'assaut que chaque branche appelle. */
export class Siege extends Protection implements But {
  readonly id = 'siege' as const;
  readonly vieGardien = SIEGE.vieGardien;
  /**
   * huile : on a de quoi allumer une branche · assaut : elles viennent · sortie : une jarre attend quelque part
   * gardien : les cinq branches brûlent, il ne reste que lui
   */
  etape: 'huile' | 'assaut' | 'sortie' | 'gardien' = 'huile';
  /** Temps passé dans cette étape (s). */
  t = 0;
  /** L'huile à aller chercher. */
  jarre: { x: number; y: number } | null = null;
  /** On la porte. La première attend déjà au pied de la lampe. */
  porte = true;
  private goutte = 0;
  /** Coffres déjà gagnés. */
  private coffres = 0;
  /** Sorties déjà faites : elles changent de côté. */
  private sorties = 0;
  /** Le plus de branches qu'elle ait eues à la fois, et celles dont l'assaut a été rompu : il ne reviendra pas. */
  private record = 0;
  private rompus = 0;
  /** Les verres que les voisins ont posés sur ses flammes : un de plus par branche perdue. */
  verres = 0;

  /** `jarres` : où l'huile attend, dans l'ordre. */
  constructor(p: Partie, readonly jarres: readonly { x: number; y: number }[]) {
    const { x, y } = p.reverberes[0]!;
    super(p, x, y, SIEGE.rayon, 0);
  }

  get debit(): number {
    return SIEGE.debit;
  }

  protected get exposee(): boolean {
    return this.garde.flamme > 0 && this.etape !== 'gardien';
  }

  protected get prise(): number {
    return SIEGE.verre ** this.verres;
  }

  protected preferee(e: Ennemi, dj: number, dg: number): boolean {
    return e.assiege && !(dj < SIEGE.detour && dj < dg);
  }

  tient(i: number): boolean {
    const { joueur: j } = this.p;
    return this.porte && i === this.p.nbAllumes && Math.hypot(this.garde.x - j.x, this.garde.y - j.y) < 96;
  }

  duree(i: number): number {
    return SIEGE.branches[i]! * (i < this.record ? SIEGE.encore.duree : 1);
  }

  allumee(i: number): void {
    const { p, garde: g } = this;
    this.porte = false;
    g.flamme = 1;
    g.calme = 0;
    if (i + 1 === p.reverberes.length) {
      this.passer('gardien');
      return p.attendreLeGardien();
    }
    const A = SIEGE.assauts[i]!;
    const part = i < this.record ? SIEGE.encore.ombres : 1;
    this.record = Math.max(this.record, i + 1);
    this.passer('assaut');
    if (i >= this.rompus) p.lancerRuee(A.nombre * part, SIEGE.attente, { x: g.x, y: g.y, cotes: A.cotes, souffleurs: Math.round(A.souffleurs * part), geants: Math.round(A.geants * part), duree: SIEGE.duree[i]!, distance: SIEGE.distance });
  }

  gardienTombe(): boolean {
    return true;
  }

  /** Un Souffleur n'a qu'un souffle pour elle ; ensuite, il s'en prend au Lampiste. Sinon, quelques-uns la videraient à eux seuls. */
  override mordre(e: Ennemi): void {
    const { flamme } = this.garde;
    super.mordre(e);
    if (e.type === 'moucheur' && this.garde.flamme !== flamme) e.assiege = false;
  }

  /** À bout de flamme, elle perd sa dernière branche. Les ombres ont eu ce qu'elles voulaient : l'assaut s'arrête là. */
  protected eteindre(): void {
    const { p, garde: g } = this;
    const i = p.nbAllumes - 1;
    p.eteindre(i);
    this.verres++;
    g.flamme = i > 0 ? SIEGE.sauvee : 0;
    p.finirRuee();
    for (const e of p.ennemis) e.assiege = false;
  }

  private passer(etape: typeof this.etape): void {
    this.etape = etape;
    this.t = 0;
  }

  avancer(dt: number): void {
    const { p } = this;
    this.t += dt;
    if (p.blanche !== null) return this.veiller();
    this.veillerSurElle(dt);
    if (this.etape === 'gardien') return;
    if (this.etape === 'assaut') {
      if (p.ruee) return;
      this.rompus = Math.max(this.rompus, p.nbAllumes);
      // la place respire : la lampe a de quoi abriter de nouveau, et une fois sur deux quelqu'un y a laissé un coffre
      p.reverberes[0]!.reserve = REVERBERE.refuge.reserve;
      if (p.nbAllumes % 2 === 0 && p.nbAllumes > this.coffres * 2) {
        this.coffres++;
        p.coffrets.push({ ...p.placeLibre(this.garde.x + 58, this.garde.y + 40, 16), pris: false });
      }
      this.sortir();
      return;
    }
    this.filtrer(dt);
    this.prendre();
  }

  /** Une nouvelle jarre attend. */
  private sortir(): void {
    this.passer('sortie');
    this.jarre = { ...this.jarres[this.sorties++ % this.jarres.length]! };
    this.p.evenements.push({ type: 'jarre', x: this.jarre.x, y: this.jarre.y });
  }

  private prendre(): void {
    const { joueur: j } = this.p;
    if (!this.jarre || Math.hypot(this.jarre.x - j.x, this.jarre.y - j.y) > SIEGE.jarre.ramassage) return;
    this.p.evenements.push({ type: 'huile', x: this.jarre.x, y: this.jarre.y });
    this.jarre = null;
    this.porte = true;
    this.passer('huile');
  }

  /** Pendant qu'on est parti, quelques-unes viennent quand même. */
  private filtrer(dt: number): void {
    const { p, garde: g } = this;
    if (!this.exposee) return;
    this.goutte += SIEGE.filet[Math.min(p.nbAllumes, SIEGE.filet.length) - 1]! * dt;
    if (this.goutte < 1) return;
    this.goutte -= 1;
    if (!p.trouverPlace(tmp, SIEGE.distance[0], SIEGE.distance[1], undefined, 0, g)) return;
    const t = p.alea.suivant();
    const e = t < 1 / SIEGE.souffleur ? p.faireNaitre('moucheur', tmp.x, tmp.y) : t < NUEE.chance ? p.naitrePetite(tmp.x, tmp.y) : p.faireNaitre('rampant', tmp.x, tmp.y);
    e.assiege = true;
  }

  /** Après l'aube, les branches s'éteignent une à une : il y a toujours une jarre à aller chercher. */
  private veiller(): void {
    if (this.porte || this.p.nbAllumes === this.p.reverberes.length) return;
    if (!this.jarre) this.sortir();
    this.prendre();
  }
}
