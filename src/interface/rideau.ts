import { el } from './outils';

/**
 * Le passage d'un lieu à l'autre. Le jeu change tout de suite, sous le rideau : un toucher n'attend jamais.
 * `lampe` : une lumière s'ouvre dans le noir, là où se tient le héros. `noir` : le noir se dissipe.
 */
export function leverRideau(genre: 'lampe' | 'noir'): void {
  document.querySelectorAll('.rideau').forEach((r) => r.remove());
  const e = el(`<div class="rideau ${genre}" aria-hidden="true"></div>`);
  const fini = (): void => e.remove();
  e.addEventListener('animationend', fini);
  setTimeout(fini, 1500); // un navigateur sans animation ne doit pas rester dans le noir
  document.body.append(e);
}
