import type { Entree } from './moteur/types';
import type { Pouce } from './rendu/rendu';

const PORTEE = 46;
const ZONE_MORTE = 7;

const TOUCHES: Record<string, [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
};

/** Un pouce n'importe où sur l'écran, ou le clavier. Lever le pouce arrête la marche, et rien d'autre. */
export class Commandes {
  readonly pouce: Pouce = { actif: false, x0: 0, y0: 0, x: 0, y: 0 };
  private doigt: number | null = null;
  private readonly enfoncees = new Set<string>();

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
    const lever = (e: PointerEvent): void => {
      if (e.pointerId === this.doigt) this.lacher();
    };
    cible.addEventListener('pointerup', lever);
    cible.addEventListener('pointercancel', lever);
    cible.addEventListener('lostpointercapture', lever);
    cible.addEventListener('contextmenu', (e) => e.preventDefault());
    // Safari iOS : pas de zoom, pas de rebond
    for (const t of ['touchstart', 'touchmove'] as const) cible.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.code in TOUCHES) {
        this.enfoncees.add(e.code);
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => this.enfoncees.delete(e.code));
    window.addEventListener('blur', () => {
      this.enfoncees.clear();
      this.lacher();
    });
  }

  lacher(): void {
    this.doigt = null;
    this.pouce.actif = false;
  }

  lire(): Entree {
    const p = this.pouce;
    if (p.actif) {
      const dx = p.x - p.x0;
      const dy = p.y - p.y0;
      const d = Math.hypot(dx, dy);
      if (d < ZONE_MORTE) return { x: 0, y: 0 };
      // pleine vitesse dès un geste moyen : le pouce ne doit pas travailler
      const f = Math.min(1, d / (PORTEE * 0.6)) / d;
      return { x: dx * f, y: dy * f };
    }
    let x = 0;
    let y = 0;
    for (const t of this.enfoncees) {
      x += TOUCHES[t]![0];
      y += TOUCHES[t]![1];
    }
    const n = Math.hypot(x, y) || 1;
    return { x: x / n, y: y / n };
  }
}
