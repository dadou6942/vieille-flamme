import { TEXTES } from '../donnees/textes';
import { suivreLeDoigt } from './gestes';
import { CROIX } from './icones';
import { el, insecable } from './outils';

let ouverte: HTMLElement | null = null;
let rendreA: HTMLElement | null = null;

const ENDORMIS = '.ecran, .onglets';

/** Un panneau qui monte du bas de l'écran, au-dessus de ce qu'on regardait. Toucher à côté, ou le tirer vers le bas, le referme. */
export function ouvrirFeuille(nom: string, classe: string, corps: string): HTMLElement {
  fermerFeuille(false);
  const racine = document.querySelector<HTMLElement>('#interface')!;
  const e = el(`
    <div class="feuille ${classe}" role="dialog" aria-modal="true" aria-label="${nom}">
      <button class="fond" data-fermer tabindex="-1" aria-hidden="true"></button>
      <div class="panneau">
        <button class="rond fermer" data-fermer aria-label="${TEXTES.fermer}">${CROIX}</button>
        <div class="corps">${corps}</div>
      </div>
    </div>`);
  const panneau = e.querySelector<HTMLElement>('.panneau')!;
  const tirable = (dx: number, dy: number, cible: Element): boolean => dy > Math.abs(dx) && panneau.scrollTop <= 0 && !cible.closest('textarea, input');
  suivreLeDoigt(panneau, {
    saisir: tirable,
    retenir: tirable,
    suivre(_, dy) {
      panneau.style.transition = 'none';
      panneau.style.translate = `0 ${Math.max(0, dy)}px`;
    },
    lacher(_, dy, _vx, vy) {
      panneau.style.transition = '';
      if (dy > 40 && (vy > 0.35 || (dy > 130 && vy > -0.1))) fermerFeuille();
      panneau.style.translate = '';
    },
  });
  rendreA = document.activeElement as HTMLElement | null;
  e.addEventListener('click', (ev) => {
    if ((ev.target as Element).closest('[data-fermer]')) fermerFeuille();
  });
  racine.querySelectorAll<HTMLElement>(ENDORMIS).forEach((x) => { x.inert = true; });
  racine.append(e);
  ouverte = e;
  e.querySelector<HTMLElement>('.fermer')!.focus({ preventScroll: true });
  return e;
}

/** Change ce que montre la feuille, sans la faire remonter. */
export function repeindreFeuille(corps: string): void {
  if (ouverte) ouverte.querySelector('.corps')!.innerHTML = insecable(corps);
}

export const feuilleOuverte = (): boolean => ouverte !== null;

export function fermerFeuille(doucement = true): void {
  const e = ouverte;
  if (!e) return;
  ouverte = null;
  document.querySelectorAll<HTMLElement>(ENDORMIS).forEach((x) => { x.inert = false; });
  if (!doucement) return e.remove();
  e.classList.add('part');
  setTimeout(() => e.remove(), 180);
  if (rendreA?.isConnected) rendreA.focus({ preventScroll: true });
}
