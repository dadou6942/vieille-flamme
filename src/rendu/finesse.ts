/** Un cran de finesse : pixels peints par point d'écran, et effets (2 : tout ; 1 : halos courts ; 0 : ni brume ni halos). */
export interface Cran { definition: number; effets: 0 | 1 | 2 }

/** Du plus beau au plus léger. Le dernier est l'image allégée des réglages. */
export const CRANS: Record<'carte' | 'canevas', readonly Cran[]> = {
  carte: [{ definition: 2.2, effets: 2 }, { definition: 1.9, effets: 2 }, { definition: 1.65, effets: 2 }, { definition: 1.4, effets: 1 }, { definition: 1.2, effets: 0 }],
  canevas: [{ definition: 2, effets: 2 }, { definition: 1.6, effets: 1 }, { definition: 1.2, effets: 0 }],
};

/** Images regardées avant de juger, après en avoir laissé passer quelques-unes. */
const REGARD = 40;
const REPOS = 14;
/** Au-delà, l'image traîne (s) ; et le temps qu'on vise en baissant (s). */
const LENTE = 0.0187;
const VISEE = 0.0152;
/** Une baisse qui ne gagne pas au moins cela n'a servi à rien : la lenteur vient d'ailleurs. */
const GAIN = 0.94;
/** Images avant de réessayer après une baisse inutile. Le délai double à chaque fois. */
const RANCUNE = 2700;

/**
 * Veille sur la fluidité : si l'image traîne, elle descend d'un ou plusieurs crans, puis vérifie que cela a servi.
 * Si rien n'a changé (téléphone en économie d'énergie, qui plafonne à 30 images), elle rend sa finesse à l'image.
 */
export class Allure {
  private images: number[] = [];
  private repos = REPOS;
  private essai: { depuis: number; temps: number } | null = null;
  private echecs = 0;

  /** `retenir` : appelé quand un cran a fait ses preuves. */
  constructor(readonly crans: readonly Cran[], public cran = 0, private readonly retenir: (cran: number) => void = () => undefined) {}

  /** On change d'écran : ce qu'on a vu ne compte plus. */
  reprendre(): void {
    this.images = [];
    this.repos = Math.max(this.repos, REPOS);
  }

  /** Une image de plus, en secondes. Vrai si le cran vient de changer. */
  suivre(dt: number): boolean {
    if (dt > 0.25) this.reprendre(); // un retour d'une autre application, pas une lenteur
    else if (this.repos > 0) this.repos--;
    else this.images.push(dt);
    if (this.images.length < REGARD) return false;
    // la moyenne, sans les quelques pires : un accroc isolé ne compte pas
    const vues = this.images.sort((a, b) => a - b).slice(0, Math.floor(REGARD * 0.9));
    const temps = vues.reduce((s, x) => s + x, 0) / vues.length;
    this.images = [];
    const { essai } = this;
    this.essai = null;
    if (essai && temps > essai.temps * GAIN) {
      this.repos = RANCUNE * 2 ** this.echecs++;
      this.cran = essai.depuis;
      return true;
    }
    if (essai) this.retenir(this.cran);
    if (temps < LENTE || this.cran >= this.crans.length - 1) return false;
    // le coût suit le nombre de pixels : on va droit au cran qu'il faut
    const vise = this.crans[this.cran]!.definition ** 2 * (VISEE / temps);
    let c = this.cran + 1;
    while (c < this.crans.length - 1 && this.crans[c]!.definition ** 2 > vise) c++;
    this.essai = { depuis: this.cran, temps };
    this.cran = c;
    this.repos = REPOS;
    return true;
  }
}

const CLE = 'noctambre-finesse';

/** Le cran de la dernière fois. Un autre jour, on en regagne un : le téléphone était peut-être chaud. Une nouvelle version repart du plus beau. */
export function finesseRetenue(jour = new Date().toDateString()): number {
  try {
    const [version, cran, quand] = (localStorage.getItem(CLE) ?? '').split('|');
    const c = version === __VERSION__ ? Math.max(0, Math.floor(Number(cran)) || 0) : 0;
    return quand === jour ? c : Math.max(0, c - 1);
  } catch {
    return 0;
  }
}

export function retenirFinesse(cran: number, jour = new Date().toDateString()): void {
  try {
    localStorage.setItem(CLE, `${__VERSION__}|${cran}|${jour}`);
  } catch {
    // pas de mémoire ici : on jugera de nouveau la prochaine fois
  }
}
