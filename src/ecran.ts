/*
  La taille de l'écran se relit à chaque image. Safari annonce une rotation avant d'en connaître le résultat :
  un jeu qui ne mesure qu'à ce signal garde l'ancienne taille, et tout s'étire.
*/

/**
 * Sur un iPhone, jeu installé et tenu debout, la page est parfois mesurée trop courte,
 * exactement de la hauteur de la barre d'état : il reste une bande vide en bas.
 */
export function manque(installe: boolean, l: number, h: number, ecran: number, barreEtat: number): number {
  const reste = ecran - h;
  return installe && h > l && barreEtat > 0 && Math.abs(reste - barreEtat) <= 3 ? reste : 0;
}

export class Ecran {
  /** Place prise en haut par la barre d'état ou l'encoche (pixels). */
  haut = 0;
  private readonly racine = document.documentElement;
  private readonly sonde = document.createElement('div');
  private readonly installe = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  private court = 0;
  private l = 0;
  private h = 0;
  private densite = 0;

  constructor(private readonly toile: HTMLElement) {
    this.sonde.className = 'sonde';
    document.body.append(this.sonde);
    this.racine.toggleAttribute('data-installe', this.installe);
  }

  /** Vrai si quelque chose a changé depuis la dernière mesure. */
  mesurer(): boolean {
    this.haut = this.sonde.offsetHeight;
    const encoche = this.sonde.clientHeight;
    const court = manque(this.installe, this.racine.clientWidth, this.racine.clientHeight, screen.height, encoche);
    if (court !== this.court) {
      this.court = court;
      this.racine.style.setProperty('--manque', `${court}px`);
      this.racine.toggleAttribute('data-court', court > 0);
    }
    const { clientWidth: l, clientHeight: h } = this.toile;
    if (!l || !h || (l === this.l && h === this.h && devicePixelRatio === this.densite)) return false;
    this.l = l;
    this.h = h;
    this.densite = devicePixelRatio;
    return true;
  }
}
