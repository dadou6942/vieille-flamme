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
/** Quand on change d'écran, la carte graphique somnolait : elle met un moment à reprendre son allure. */
const REVEIL = 90;
/** Au-delà, l'image traîne (s) ; et le temps qu'on vise en baissant (s). */
const LENTE = 0.0187;
const VISEE = 0.0152;
/** Au-delà, on baisse tout de suite. En deçà, il faut que cela dure plusieurs regards : un passage chargé n'est pas une lenteur. */
const FRANCHE = 0.024;
const PERSISTANCE = 3;
/** Une baisse qui ne gagne pas au moins cela n'a servi à rien : la lenteur vient d'ailleurs. */
const GAIN = 0.94;
/** Images avant de réessayer après une baisse inutile. Le délai double à chaque fois. */
const RANCUNE = 2700;
/** Regards sans une lenteur (vingt secondes environ) avant de croire qu'un cran tient. */
const PREUVE = 30;

/**
 * Veille sur la fluidité : si l'image traîne, elle descend d'un ou plusieurs crans, puis vérifie que cela a servi.
 * Si rien n'a changé (téléphone en économie d'énergie, qui plafonne à 30 images), elle rend sa finesse à l'image.
 * Et quand tout va bien, elle regagne un cran d'une nuit à l'autre : un téléphone chaud finit par refroidir.
 */
export class Allure {
  private images: number[] = [];
  private repos = REPOS;
  private essai: { depuis: number; temps: number } | null = null;
  private echecs = 0;
  private lentes = 0;
  private absent = false;
  /** Regards fluides d'affilée au cran présent. */
  private fluides = 0;
  /** On vient de regagner un cran, à l'essai. Une rechute double le nombre de nuits à attendre avant d'y revenir. */
  private regagne = false;
  private nuits = 0;
  private patience = 1;

  /** `retenir` : appelé quand un cran a fait ses preuves. */
  constructor(readonly crans: readonly Cran[], public cran = 0, private readonly retenir: (cran: number) => void = () => undefined) {}

  /** On change d'écran : ce qu'on a vu ne compte plus. */
  reprendre(): void {
    this.images = [];
    this.lentes = 0;
    this.repos = Math.max(this.repos, REVEIL);
  }

  /** Une nuit commence : le bon moment pour regagner un cran sans que rien ne se voie. Vrai si le cran vient de changer. */
  recommencer(): boolean {
    this.reprendre();
    if (this.cran === 0 || this.essai || this.fluides < PREUVE || ++this.nuits < this.patience) return false;
    this.cran--;
    this.nuits = this.fluides = 0;
    this.regagne = true;
    return true;
  }

  /** Une image de plus, en secondes. Vrai si le cran vient de changer. */
  suivre(dt: number): boolean {
    // une image très longue, seule : on revient d'une autre application. Plusieurs de suite : le téléphone n'en peut plus
    const retour = dt > 0.25 && !this.absent;
    this.absent = dt > 0.25;
    if (retour) this.reprendre();
    else if (this.repos > 0) this.repos--;
    else this.images.push(dt);
    if (this.images.length < REGARD) return false;
    // la moyenne, sans les quelques pires : un accroc isolé ne compte pas
    const vues = this.images.sort((a, b) => a - b).slice(0, Math.floor(REGARD * 0.9));
    const temps = vues.reduce((s, x) => s + x, 0) / vues.length;
    this.images = [];
    const { essai } = this;
    this.essai = null;
    const lente = temps >= LENTE;
    if (essai && lente && temps > essai.temps * GAIN) {
      this.repos = RANCUNE * 2 ** this.echecs++;
      this.cran = essai.depuis;
      this.lentes = this.fluides = 0;
      return true;
    }
    if (essai) this.retenir(this.cran);
    this.lentes = lente ? this.lentes + 1 : 0;
    this.fluides = lente ? 0 : this.fluides + 1;
    if (this.regagne && this.fluides >= PREUVE) {
      this.regagne = false;
      this.patience = 1;
      this.retenir(this.cran);
    }
    if (!lente || (temps < FRANCHE && this.lentes < PERSISTANCE) || this.cran >= this.crans.length - 1) return false;
    // le coût suit le nombre de pixels : on va droit au cran qu'il faut
    const vise = this.crans[this.cran]!.definition ** 2 * (VISEE / temps);
    let c = this.cran + 1;
    // après une remontée ratée, on revient au cran qui tenait, pas plus bas
    if (!this.regagne) while (c < this.crans.length - 1 && this.crans[c]!.definition ** 2 > vise) c++;
    this.essai = { depuis: this.cran, temps };
    this.cran = c;
    this.repos = REPOS;
    this.lentes = this.fluides = 0;
    if (this.regagne) {
      this.regagne = false;
      this.patience = Math.min(8, this.patience * 2);
    }
    return true;
  }
}

/** Au-delà, une image a manqué son tour (s). */
export const RATEE = 1 / 45;
/** Au-delà, elle accroche l'œil (s). */
const ACCROC = 0.034;
/** En dessous, une seconde entière traîne (images/s). */
const ALLURE_LOURDE = 50;
const SOUVENIRS = 6;

interface Souvenir { quand: number; mal: number; dit: string }

/** Garde les pires, sans raconter deux fois le même moment. */
function retenir(liste: Souvenir[], { quand, mal, scene }: { quand: number; mal: number; scene: () => string }, pire: (a: Souvenir, b: Souvenir) => number): void {
  const n: Souvenir = { quand, mal, dit: '' };
  const proche = liste.findIndex((s) => quand - s.quand < 1.5);
  if (proche >= 0) {
    if (pire(n, liste[proche]!) >= 0) return;
    liste.splice(proche, 1);
  } else if (liste.length >= SOUVENIRS && pire(n, liste.at(-1)!) >= 0) return;
  n.dit = scene();
  liste.push(n);
  liste.sort(pire);
  if (liste.length > SOUVENIRS) liste.pop();
}

/** Ce qui s'est vraiment passé en jeu depuis le lancement : la mesure le raconte, car trente secondes d'essai ne disent pas tout. */
export class Journal {
  private images = 0;
  private temps = 0;
  private lentes = 0;
  private readonly crans: string[] = [];
  /** Les images qui ont accroché, la pire de chaque seconde. */
  private accrocs: Souvenir[] = [];
  /** Les secondes où le jeu n'a pas tenu l'allure. */
  private lourdes: Souvenir[] = [];
  private seconde = { t: 0, n: 0 };

  /** `scene` : ce qu'on avait sous les yeux, demandé seulement si l'image vaut d'être racontée. */
  noter(dt: number, scene: () => string = () => ''): void {
    if (dt > 1) return; // on était ailleurs
    this.temps += dt;
    this.images++;
    if (dt > RATEE) this.lentes++;
    if (dt > ACCROC) retenir(this.accrocs, { quand: this.temps, mal: dt, scene }, (a, b) => b.mal - a.mal);
    const s = this.seconde;
    s.t += dt;
    s.n++;
    if (s.t < 1) return;
    const allure = s.n / s.t;
    this.seconde = { t: 0, n: 0 };
    if (allure < ALLURE_LOURDE) retenir(this.lourdes, { quand: this.temps, mal: allure, scene }, (a, b) => a.mal - b.mal);
  }

  /** La finesse passe à ce cran, tant de secondes après le début de la nuit. */
  changer(cran: number, quand: number): void {
    this.crans.push(`cran ${cran + 1} à ${Math.floor(quand / 60)}:${String(Math.floor(quand % 60)).padStart(2, '0')}`);
  }

  get texte(): string {
    if (this.images < 60) return 'en jeu depuis le lancement : pas encore joué';
    const dire = (l: readonly Souvenir[], mal: (v: number) => string): string => l.map((s) => `${mal(s.mal)}${s.dit ? ` (${s.dit})` : ''}`).join(' ; ') || 'aucun';
    return [
      `en jeu depuis le lancement : ${Math.round(this.temps)} s, ${(this.images / this.temps).toFixed(0)} images/s, ${Math.round((100 * this.lentes) / this.images)} % lentes ; finesse : ${this.crans.length ? this.crans.slice(-8).join(', ') : 'inchangée'}`,
      `pires accrocs en jeu : ${dire(this.accrocs, (v) => `${(v * 1000).toFixed(0)} ms`)}`,
      `moments les plus lents : ${dire(this.lourdes, (v) => `${v.toFixed(0)} images/s`)}`,
    ].join('\n');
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
