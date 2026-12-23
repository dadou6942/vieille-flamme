import { PAS, Partie } from './moteur/partie';
import type { Rendu } from './rendu/rendu';

/** Les paliers de l'essai : tant d'ombres, à telle définition, pendant tant de secondes. */
export const PALIERS = [
  { ombres: 20, qualite: 2, duree: 6 }, { ombres: 150, qualite: 2, duree: 7 },
  { ombres: 300, qualite: 2, duree: 9 }, { ombres: 300, qualite: 0, duree: 8 },
] as const;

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
  private readonly qualite: number;
  private premiere = true;
  fini = false;

  constructor(private readonly rendu: Rendu) {
    this.qualite = rendu.qualite;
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
    this.rendu.qualite = PALIERS[this.palier]!.qualite;
    this.rendu.redimensionner();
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
    for (let n = Math.min(4, Math.max(1, Math.round(dt / PAS))); n > 0; n--) p.avancer(PAS, { x: Math.cos(tour), y: Math.sin(tour) });
    for (const e of p.relever()) this.rendu.recevoir(e, p);
    this.rendu.dessiner(p, 1, Math.min(0.1, dt), null);
    if (this.t < P.duree) return;
    this.lignes.push(this.dire(P));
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
    return `${P.ombres} ombres${P.qualite < 2 ? ', image allégée' : ''} : ${(1 / moyenne).toFixed(0)} images/s, médiane ${q(0.5).toFixed(1)} ms, 95 % sous ${q(0.95).toFixed(1)} ms, ${Math.round((100 * lentes) / Math.max(1, t.length))} % lentes`;
  }

  arreter(): void {
    this.fini = true;
    this.rendu.qualite = this.qualite;
    this.rendu.redimensionner();
  }

  get texte(): string {
    return [`MESURE de Noctambre ${__VERSION__}`, releverEcran(), ...this.lignes, `image : ${this.rendu.moteur}, définition habituelle : ${this.qualite} sur 2`].join('\n');
  }
}
