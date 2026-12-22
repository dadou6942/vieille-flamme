import type { Entree } from './moteur/types';
import type { Pouce } from './rendu/rendu';

const PORTEE = 46;
const ZONE_MORTE = 7;

const TOUCHES: Record<string, [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
};

/** Un pouce n'importe où sur l'écran, ou le clavier. Lever le pouce (ou la dernière touche, ou Espace) embrase. */
export class Commandes {
  readonly pouce: Pouce = { actif: false, x0: 0, y0: 0, x: 0, y: 0 };
  private doigt: number | null = null;
  private readonly enfoncees = new Set<string>();
  /** Levé pour de bon, et pas encore lu par la partie. */
  private lache = false;

  constructor(cible: HTMLElement) {
    cible.addEventListener('pointerdown', (e) => {
      if (this.doigt !== null) return;
      this.doigt = e.pointerId;
      cible.setPointerCapture?.(e.pointerId);
      Object.assign(this.pouce, { actif: true, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
      e.preventDefault();
    });
    cible.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.doigt) return;
      const p = this.pouce;
      p.x = e.clientX;
      p.y = e.clientY;
      // l'ancre suit le pouce : on peut changer de cap sans revenir au point de départ
      const dx = p.x - p.x0;
      const dy = p.y - p.y0;
      const d = Math.hypot(dx, dy);
      if (d > PORTEE) {
        p.x0 = p.x - (dx / d) * PORTEE;
        p.y0 = p.y - (dy / d) * PORTEE;
      }
    });
    cible.addEventListener('pointerup', (e) => {
      if (e.pointerId !== this.doigt) return;
      this.oublier();
      this.lache = true;
    });
    // un geste interrompu par le téléphone n'est pas un choix : il ne dépense rien
    const interrompre = (e: PointerEvent): void => {
      if (e.pointerId === this.doigt) this.oublier();
    };
    cible.addEventListener('pointercancel', interrompre);
    cible.addEventListener('lostpointercapture', interrompre);
    cible.addEventListener('contextmenu', (e) => e.preventDefault());
    // Safari iOS : pas de zoom, pas de rebond
    for (const t of ['touchstart', 'touchmove'] as const) cible.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.code in TOUCHES) {
        this.enfoncees.add(e.code);
        e.preventDefault();
      } else if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) this.lache = true;
    });
    window.addEventListener('keyup', (e) => {
      if (this.enfoncees.delete(e.code) && this.enfoncees.size === 0) this.lache = true;
    });
    window.addEventListener('blur', () => {
      this.enfoncees.clear();
      this.oublier();
    });
  }

  /** Oublie le geste en cours sans rien déclencher (pause, choix, fin). */
  oublier(): void {
    this.doigt = null;
    this.pouce.actif = false;
    this.lache = false;
  }

  /** À lire une fois par pas de jeu : « lâche » n'est vrai qu'une seule fois. */
  lire(): Entree {
    const lache = this.lache;
    this.lache = false;
    const p = this.pouce;
    if (p.actif) {
      const dx = p.x - p.x0;
      const dy = p.y - p.y0;
      const d = Math.hypot(dx, dy);
      if (d < ZONE_MORTE) return { x: 0, y: 0, lache };
      // pleine vitesse dès un geste moyen : le pouce ne doit pas travailler
      const f = Math.min(1, d / (PORTEE * 0.6)) / d;
      return { x: dx * f, y: dy * f, lache };
    }
    let x = 0;
    let y = 0;
    for (const t of this.enfoncees) {
      x += TOUCHES[t]![0];
      y += TOUCHES[t]![1];
    }
    const n = Math.hypot(x, y) || 1;
    return { x: x / n, y: y / n, lache };
  }
}
