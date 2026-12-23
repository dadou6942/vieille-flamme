import { ARMES, type IdArme } from '../donnees/armes';
import { TEXTES } from '../donnees/textes';
import { COFFRE, FLAMMECHE, ICONES, ICONES_EVOLUES } from './icones';
import { el } from './outils';

const RAYONS = `<svg class="rayons" viewBox="-100 -100 200 200" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<path d="M0-${i % 2 ? 58 : 52}L${i % 2 ? 2.4 : 5}-${i % 2 ? 84 : 98}H-${i % 2 ? 2.4 : 5}z" transform="rotate(${i * 22.5})" fill="currentColor"/>`).join('')}</svg>`;

/** `attente` : le temps avant qu'un toucher compte (s). `seule` : la scène passe toute seule au bout de ce temps. */
function jouer(e: HTMLElement, attente: number, seule: number | null, suite: () => void): HTMLElement {
  const debut = performance.now();
  let fait = false;
  const finir = (): void => {
    if (fait || !e.isConnected) return;
    fait = true;
    suite();
  };
  e.addEventListener('click', () => { if (performance.now() - debut > attente * 1000) finir(); });
  if (seule !== null) setTimeout(finir, seule * 1000);
  return e;
}

/** L'arme et l'objet qui lui répond se rejoignent. Ce qui en sort a un autre nom. */
export function sceneEvolution(id: IdArme, calme: boolean, suite: () => void): HTMLElement {
  const v = ARMES[id].evolution;
  return jouer(el(`
    <button class="ecran scene evolution">
      <span class="foyer">
        ${RAYONS}
        <span class="onde"></span>
        <span class="tuile de">${ICONES[id]}</span>
        <span class="tuile avec">${ICONES[v.avec]}</span>
        <span class="tuile vers">${ICONES_EVOLUES[id]}</span>
      </span>
      <small>${TEXTES.evolue}</small>
      <strong>${v.nom}</strong>
      <span class="effet">${v.effet}</span>
      <em>${v.texte}</em>
      <span class="suite">${TEXTES.toucher}</span>
    </button>`), calme ? 0.4 : 1.3, null, suite);
}

/** Le coffret tremble, s'ouvre, et compte ses flammes. */
export function sceneCoffret(n: number, calme: boolean, suite: () => void): HTMLElement {
  return jouer(el(`
    <button class="ecran scene coffre n${n}">
      <span class="foyer">
        ${RAYONS}
        <span class="coffre-dessin">${COFFRE}</span>
        <span class="flammes">${Array.from({ length: n }, (_, i) => `<i style="--i:${i - (n - 1) / 2};--k:${i}">${FLAMMECHE}</i>`).join('')}</span>
      </span>
      <strong>${TEXTES.flammes[n - 1]}</strong>
    </button>`), calme ? 0.3 : 0.5, calme ? 1 : 1.75 + n * 0.3, suite);
}
