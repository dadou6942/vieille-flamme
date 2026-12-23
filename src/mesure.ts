import { PAS, Partie } from './moteur/partie';
import type { Rendu } from './rendu/rendu';

interface Palier {
  ombres: number;
  /** Part du chemin entre l'image la plus belle (0) et l'image allégée (1). */
  finesse: number;
  duree: number;
  /** On chronomètre chaque étape de l'image, au lieu de compter les images. */
  etapes?: boolean;
}

/** Les paliers de l'essai : tant d'ombres, à telle finesse, pendant tant de secondes. */
export const PALIERS: readonly Palier[] = [
  { ombres: 20, finesse: 0, duree: 5 }, { ombres: 150, finesse: 0, duree: 5 }, { ombres: 300, finesse: 0, duree: 6 },
  { ombres: 300, finesse: 0.5, duree: 5 }, { ombres: 300, finesse: 1, duree: 5 }, { ombres: 300, finesse: 0, duree: 4, etapes: true },
];

/** Ce que l'écran annonce : de quoi comprendre une bande vide ou une image étirée. */
function releverEcran(): string {
  const sonde = document.createElement('div');
  sonde.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
  document.body.append(sonde);
  const css = getComputedStyle(sonde);
  const haut = parseFloat(css.paddingTop);
  const bas = parseFloat(css.paddingBottom);
  sonde.style.padding = '0';
  const mesurer = (h: string): number => { sonde.style.height = h; return Math.round(sonde.offsetHeight); };
  const [lvh, svh] = [mesurer('100lvh'), mesurer('100svh')];
  sonde.remove();
  const systeme = /(?:iPhone OS|CPU OS|Android) [\d_.]+/.exec(navigator.userAgent)?.[0].replace(/_/g, '.') ?? 'autre';
  const safari = /Version\/([\d.]+)/.exec(navigator.userAgent)?.[1];
  const installe = (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches;
  return [
    `${systeme}${safari ? `, Safari ${safari}` : ''}, ${installe ? 'installé' : 'dans le navigateur'}`,
    `écran ${screen.width}×${screen.height} @${devicePixelRatio}, page ${innerWidth}×${innerHeight}, lvh ${lvh}, svh ${svh}, haut ${haut}, bas ${bas}`,
  ].join('\n');
}

/** Un essai de trente secondes : le vrai jeu, un marcheur automatique, et trois cents ombres. */
export class Mesure {
  readonly partie = new Partie(5);
  private palier = 0;
  private t = 0;
  private images: number[] = [];
  private readonly lignes: string[] = [];
  private readonly habituel: number;
  private chrono: Map<string, number> | null = null;
  private calcul = 0;
  private prises = 0;
  private premiere = true;
  fini = false;

  /** `vecu` : ce que le jeu a vu en vraie partie. */
  constructor(private readonly rendu: Rendu, private readonly vecu = '') {
    this.habituel = rendu.cran;
    const p = this.partie;
    Object.assign(p.niveaux, { lanterne: 6, encensoir: 6, cierges: 6 });
    this.regler();
  }

  get ombres(): number {
    return PALIERS[Math.min(this.palier, PALIERS.length - 1)]!.ombres;
  }

  get reste(): number {
    return Math.ceil(PALIERS.slice(this.palier).reduce((s, p) => s + p.duree, 0) - this.t);
  }

  private regler(): void {
    const P = PALIERS[this.palier]!;
    this.rendu.regler(Math.round(P.finesse * (this.rendu.crans.length - 1)));
    this.premiere = true;
  }

  /** `dt` : le temps réel depuis la dernière image, sans plafond. */
  avancer(dt: number): void {
    if (this.fini) return;
    const p = this.partie;
    const P = PALIERS[this.palier]!;
    // la première demi-seconde d'un palier ne compte pas : les images se préparent
    if (this.t > 0.5 && !this.premiere) this.images.push(dt);
    this.premiere = false;
    this.t += dt;
    p.vie = p.stats.vieMax;
    p.cireRecue = 0;
    for (const e of p.ennemis) e.vie = e.vieMax;
    for (let i = p.ennemis.length; i < P.ombres; i++) {
      const a = i * 2.4;
      const d = 110 + ((i * 37) % 330);
      p.faireNaitre(i % 9 ? 'rampant' : 'moucheur', p.joueur.x + Math.cos(a) * d, p.joueur.y + Math.sin(a) * d);
    }
    const tour = this.palier * 2 + this.t * 0.6;
    const debut = performance.now();
    for (let n = Math.min(4, Math.max(1, Math.round(dt / PAS))); n > 0; n--) {
      p.avancer(PAS, { x: Math.cos(tour), y: Math.sin(tour) });
      p.phase = 'jeu'; // un niveau gagné arrêterait tout : ici, personne ne choisit
    }
    for (const e of p.relever()) this.rendu.recevoir(e, p);
    // les premières images d'un palier ne comptent pas là non plus
    if (P.etapes && !this.chrono && this.t > 0.5) this.chrono = this.rendu.chronometrer(true);
    if (this.chrono) {
      this.calcul += performance.now() - debut;
      this.prises++;
    }
    this.rendu.dessiner(p, 1, Math.min(0.1, dt), null);
    if (this.t < P.duree) return;
    this.lignes.push(P.etapes ? this.detailler() : this.dire(P));
    this.images = [];
    this.t = 0;
    this.palier++;
    if (this.palier < PALIERS.length) this.regler();
    else this.arreter();
  }

  private dire(P: (typeof PALIERS)[number]): string {
    const t = [...this.images].sort((a, b) => a - b);
    const q = (k: number): number => 1000 * (t[Math.min(t.length - 1, Math.floor(t.length * k))] ?? 0);
    const moyenne = t.reduce((a, b) => a + b, 0) / Math.max(1, t.length);
    const lentes = t.filter((d) => d > 1 / 45).length;
    return `${P.ombres} ombres${P.finesse ? (P.finesse < 1 ? ', image moyenne' : ', image allégée') : ''} (${this.rendu.taille}) : ${(1 / moyenne).toFixed(0)} images/s, médiane ${q(0.5).toFixed(1)} ms, 95 % sous ${q(0.95).toFixed(1)} ms, ${Math.round((100 * lentes) / Math.max(1, t.length))} % lentes`;
  }

  /** Ce que coûte chaque étape d'une image. Attendre la carte a son propre prix : on le retire. */
  private detailler(): string {
    if (!this.chrono || !this.prises) return 'étapes : inconnues sans carte graphique';
    const n = this.prises;
    const attente = (this.chrono.get('attente') ?? 0) / n;
    let somme = 0;
    const dits = [...this.chrono].filter(([k]) => k !== 'attente').map(([k, t]) => {
      const v = Math.max(0, t / n - attente);
      somme += v;
      return `${k} ${v.toFixed(1)}`;
    });
    return `étapes en ms, ${PALIERS[this.palier]!.ombres} ombres (${this.rendu.taille}, ${n} images) : ${dits.join(', ')} ; total ${somme.toFixed(1)}, attente ${attente.toFixed(1)}, règles du jeu ${(this.calcul / n).toFixed(1)}`;
  }

  arreter(): void {
    this.fini = true;
    this.rendu.chronometrer(false);
    this.rendu.regler(this.habituel);
  }

  get texte(): string {
    return [`MESURE de Noctambre ${__VERSION__}`, releverEcran(), ...this.lignes, ...(this.vecu ? [this.vecu] : []), `image : ${this.rendu.moteur}, finesse habituelle : cran ${this.habituel + 1} sur ${this.rendu.crans.length}`].join('\n');
  }
}
