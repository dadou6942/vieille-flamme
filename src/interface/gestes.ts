/* Un doigt qui glisse sur les menus. La page défile toute seule ; on ne prend que ce qu'elle ne sait pas faire. */

export interface Geste {
  /** Premier mouvement franc : prendre ce geste, ou le laisser à la page ? */
  saisir(dx: number, dy: number, cible: Element): boolean;
  suivre(dx: number, dy: number): void;
  /** `vx`, `vy` : l'élan du doigt, en pixels par milliseconde. Zéro si le geste a été interrompu. */
  lacher(dx: number, dy: number, vx: number, vy: number): void;
  /** Retenir la page dès le premier pixel : passé ce moment, un téléphone ne la rend plus. */
  retenir?(dx: number, dy: number, cible: Element): boolean;
}

const FRANC = 8;

export function suivreLeDoigt(e: HTMLElement, g: Geste): void {
  let id: number | null = null;
  let cible: Element;
  let x0 = 0;
  let y0 = 0;
  /** null : on ne sait pas encore à qui est ce geste. */
  let pris: boolean | null = null;
  let traces: [number, number, number][] = [];
  const doigt = (ev: TouchEvent): Touch | undefined => [...ev.changedTouches].find((t) => t.identifier === id);

  e.addEventListener('touchstart', (ev) => {
    if (id !== null) return;
    const t = ev.changedTouches[0]!;
    id = t.identifier;
    cible = ev.target as Element;
    [x0, y0, pris, traces] = [t.clientX, t.clientY, null, []];
  }, { passive: true });

  e.addEventListener('touchmove', (ev) => {
    const t = doigt(ev);
    if (!t || pris === false) return;
    const dx = t.clientX - x0;
    const dy = t.clientY - y0;
    if (pris === null) {
      if (Math.hypot(dx, dy) < FRANC) {
        if (g.retenir?.(dx, dy, cible) && ev.cancelable) ev.preventDefault();
        return;
      }
      pris = g.saisir(dx, dy, cible);
      if (!pris) return;
    }
    if (ev.cancelable) ev.preventDefault();
    traces.push([ev.timeStamp, dx, dy]);
    traces = traces.filter(([quand]) => ev.timeStamp - quand < 90);
    g.suivre(dx, dy);
  }, { passive: false });

  const finir = (ev: TouchEvent, entier: boolean): void => {
    const t = doigt(ev);
    if (!t) return;
    id = null;
    if (!pris) return;
    pris = null;
    const dx = t.clientX - x0;
    const dy = t.clientY - y0;
    const [quand, x, y] = traces[0] ?? [ev.timeStamp, dx, dy];
    const duree = Math.max(16, ev.timeStamp - quand);
    // un doigt arrêté avant de se lever n'a plus d'élan
    const vif = entier && ev.timeStamp - (traces.at(-1)?.[0] ?? 0) < 90;
    g.lacher(dx, dy, vif ? (dx - x) / duree : 0, vif ? (dy - y) / duree : 0);
  };
  e.addEventListener('touchend', (ev) => finir(ev, true));
  e.addEventListener('touchcancel', (ev) => finir(ev, false));
}
