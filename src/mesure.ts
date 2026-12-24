import type { TypeEnnemi } from './donnees/ennemis';
import { QUARTIERS, type IdQuartier } from './donnees/quartier';
import { PAS, Partie } from './moteur/partie';
import { RATEE } from './rendu/finesse';
import type { Rendu } from './rendu/rendu';

/** `foule` : une rue vide de tout sauf d'ombres. `combat` : ce qu'une vraie nuit montre de plus chargé. */
type Scene = 'foule' | 'combat';

interface Palier {
  scene: Scene;
  quartier: IdQuartier;
  ombres: number;
  /** Part du chemin entre l'image la plus belle (0) et l'image allégée (1). */
  finesse: number;
  duree: number;
  /** On chronomètre chaque étape de l'image, au lieu de compter les images. */
  etapes?: boolean;
}

/**
 * Les paliers de l'essai : telle scène, tant d'ombres, à telle finesse, pendant tant de secondes. La foule seule ne disait pas ce qu'on
 * ressentait en jeu : les combats y ajoutent le gardien, les lampes allumées, cinq armes au plus fort, les ombres qui tombent et l'eau.
 */
export const PALIERS: readonly Palier[] = [
  { scene: 'foule', quartier: 'cendres', ombres: 20, finesse: 0, duree: 4 }, { scene: 'foule', quartier: 'cendres', ombres: 300, finesse: 0, duree: 5 },
  { scene: 'combat', quartier: 'cendres', ombres: 180, finesse: 0, duree: 7 }, { scene: 'combat', quartier: 'cendres', ombres: 180, finesse: 0, duree: 3, etapes: true },
  { scene: 'combat', quartier: 'canaux', ombres: 180, finesse: 0, duree: 7 }, { scene: 'combat', quartier: 'canaux', ombres: 180, finesse: 0, duree: 3, etapes: true },
  { scene: 'combat', quartier: 'canaux', ombres: 180, finesse: 1, duree: 4 },
];

/** Qui se presse dans un combat, en plus des petites : une ombre sur trois n'est pas un Rôdeur. */
const MELEE: readonly TypeEnnemi[] = ['rampant', 'rampant', 'moucheur', 'rampant', 'jumelle', 'rampant', 'veuve', 'rampant', 'rampant', 'sonneur', 'rampant', 'moucheur', 'rampant', 'ancien', 'rampant', 'porteur'];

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

/** Un essai d'une demi-minute : le vrai jeu, un marcheur automatique, une foule, puis de vrais combats. */
export class Mesure {
  partie!: Partie;
  private palier = 0;
  private t = 0;
  private images: number[] = [];
  private readonly lignes: string[] = [];
  private readonly habituel: number;
  private chrono: Map<string, number> | null = null;
  private calcul = 0;
  private prises = 0;
  private premiere = true;
  /** Temps passé à attendre que la scène soit prête (s). */
  private attente = 0;
  private nees = 0;
  fini = false;

  /** `vecu` : ce que le jeu a vu en vraie partie. */
  constructor(private readonly rendu: Rendu, private readonly vecu = '') {
    this.habituel = rendu.cran;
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
    const avant = PALIERS[this.palier - 1];
    if (avant?.scene !== P.scene || avant.quartier !== P.quartier) this.dresser(P);
    this.rendu.regler(Math.round(P.finesse * (this.rendu.crans.length - 1)));
    this.premiere = true;
    this.attente = 0;
  }

  private dresser({ scene, quartier }: Palier): void {
    const p = (this.partie = new Partie(5, { quartier, nuits: 12 }));
    if (scene === 'foule') Object.assign(p.niveaux, { lanterne: 6, encensoir: 6, cierges: 6 });
    else {
      Object.assign(p.niveaux, { lanterne: 6, encensoir: 6, cloche: 6, perche: 6, phalenes: 6 });
      for (const r of p.reverberes.slice(1)) Object.assign(r, { allume: true, progres: 1 });
      // sous une lampe allumée, près de l'eau s'il y en a : là où l'on se bat pour de bon
      const eau = (r: { x: number; y: number }): number => Math.min(1e9, ...p.eaux.map((e) => Math.hypot(Math.max(e.x - r.x, 0, r.x - e.x - e.l), Math.max(e.y - r.y, 0, r.y - e.y - e.h))));
      const r = [...p.reverberes.slice(1)].sort((a, b) => eau(a) - eau(b))[0]!;
      const { x, y } = p.placeLibre(r.x, r.y + 60, 14);
      Object.assign(p.joueur, { x, y, ox: x, oy: y });
      p.appelerGardien();
    }
    this.nees = 0;
    this.rendu.recommencer(p);
  }

  private peupler(P: Palier): void {
    const p = this.partie;
    p.vie = p.stats.vieMax;
    p.cireRecue = 0;
    // dans la foule, chacune reprend sa vie à chaque image ; au combat, seul le gardien tient bon
    for (const e of p.ennemis) if (P.scene === 'foule' || e.maitre) e.vie = e.vieMax;
    while (p.ennemis.length < P.ombres) {
      const i = this.nees++;
      const a = i * 2.4;
      const d = 110 + ((i * 37) % 330);
      const { x, y } = p.placeLibre(p.joueur.x + Math.cos(a) * d, p.joueur.y + Math.sin(a) * d, 12);
      // comme dans une vraie nuit : deux petites pour une grande
      if (P.scene === 'combat' && i % 3) p.naitrePetite(x, y);
      else p.faireNaitre(P.scene === 'combat' ? MELEE[(i / 3) % MELEE.length]! : i % 9 ? 'rampant' : 'moucheur', x, y);
    }
  }

  /** `dt` : le temps réel depuis la dernière image, sans plafond. */
  avancer(dt: number): void {
    if (this.fini) return;
    const P = PALIERS[this.palier]!;
    const p = this.partie;
    // un quartier qui se prépare n'est pas encore une mesure
    const pret = this.rendu.prepare || this.attente > 5;
    if (!pret) this.attente += dt;
    // la première demi-seconde d'un palier ne compte pas : les images se préparent
    if (this.t > 0.5 && !this.premiere) this.images.push(dt);
    this.premiere = false;
    if (pret) this.t += dt;
    this.peupler(P);
    const tour = this.palier * 2 + this.t * (P.scene === 'foule' ? 0.6 : 1.1);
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
    this.rendu.chronometrer(false);
    this.chrono = null;
    this.calcul = this.prises = 0;
    this.images = [];
    this.t = 0;
    this.palier++;
    if (this.palier < PALIERS.length) this.regler();
    else this.arreter();
  }

  /** « combat à Noyelune, 110 ombres et un gardien, image allégée (472×1093) » */
  private nommer(P: Palier): string {
    const ou = P.scene === 'foule' ? `${P.ombres} ombres` : `combat à ${QUARTIERS[P.quartier].nom}, ${P.ombres} ombres et un gardien`;
    return `${ou}${P.finesse ? (P.finesse < 1 ? ', image moyenne' : ', image allégée') : ''} (${this.rendu.taille}`;
  }

  private dire(P: Palier): string {
    const t = [...this.images].sort((a, b) => a - b);
    const q = (k: number): number => 1000 * (t[Math.min(t.length - 1, Math.floor(t.length * k))] ?? 0);
    const moyenne = t.reduce((a, b) => a + b, 0) / Math.max(1, t.length);
    const lentes = t.filter((d) => d > RATEE).length;
    return `${this.nommer(P)}) : ${(1 / moyenne).toFixed(0)} images/s, médiane ${q(0.5).toFixed(1)} ms, 95 % sous ${q(0.95).toFixed(1)} ms, ${Math.round((100 * lentes) / Math.max(1, t.length))} % lentes, pire ${q(1).toFixed(0)} ms`;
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
    return `étapes en ms, ${this.nommer(PALIERS[this.palier]!)}, ${n} images) : ${dits.join(', ')} ; total ${somme.toFixed(1)}, attente ${attente.toFixed(1)}, règles du jeu ${(this.calcul / n).toFixed(1)}`;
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
