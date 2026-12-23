import { el } from './outils';

/** Le Noctambre en grand, dans l'armoire : il respire, et sa lampe se balance tant qu'on le regarde. */
export const figure = (immobile: boolean): HTMLElement =>
  el(`<span class="figure ${immobile ? 'immobile' : ''}" aria-hidden="true"><i class="lueur"></i><i class="corps"></i><i class="lampe"></i></span>`);
