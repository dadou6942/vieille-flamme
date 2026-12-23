import { direTotaux, EMPLACEMENTS_OBJETS, GRADES, IDS_EMPLACEMENTS, IDS_OBJETS, OBJETS, type Emplacement, type Grade, type Piece } from '../donnees/objets';
import { TEXTES } from '../donnees/textes';
import { estPorte, fontesPossibles, peutFondre, portes } from '../moteur/cite';
import type { Sauvegarde } from '../sauvegarde';
import { figure } from './figure';
import { CHEVRON, ETINCELLE, ICONES_PLACES } from './icones';
import { creux, ouvrirObjet, ouvrirPlace, placeAppelle, vignette, type ActionsObjets } from './objets';
import { el, pluriel } from './outils';

export interface ActionsMalle extends ActionsObjets {
  toutFondre(): Piece[];
}

const memePiece = (a: Piece, b: Piece): boolean => a.id === b.id && a.grade === b.grade;

/** Une place, sa vignette, son nom : la même au seuil et dans la malle. Elle ouvre tout ce qui peut y aller. */
export const boutonPlace = (s: Sauvegarde, k: Emplacement): string => {
  const p = s.portes[k];
  const [nom] = EMPLACEMENTS_OBJETS[k];
  return `
    <button data-emplacement="${k}" class="${placeAppelle(s, k) ? 'mieux' : ''}" aria-label="${nom} : ${p ? `${OBJETS[p.id].nom}, ${GRADES[p.grade]}` : TEXTES.porteRien}. Changer">
      ${p ? vignette(p) : creux(k)}<small>${nom}</small>
    </button>`;
};

/** Le Lampiste et ses quatre places ; dessous, tout ce qui attend, rangé dans quatre casiers. */
export function ecranMalle(s: Sauvegarde, actions: ActionsMalle): HTMLElement {
  const M = TEXTES.malle;
  const e = el('<section class="ecran lieux malle"></section>');
  const dessin = figure(matchMedia('(prefers-reduced-motion: reduce)').matches);
  let mot = '';

  /** Ce qui attend dans un casier : d'abord ce qui peut fondre, puis du plus beau au plus simple. */
  const casier = (k: Emplacement): string => {
    const piles = IDS_OBJETS.filter((id) => OBJETS[id].emplacement === k)
      .flatMap((id) => s.malle[id].map((n, g) => ({ id, grade: g as Grade, reste: n - (estPorte(s, { id, grade: g as Grade }) ? 1 : 0) })))
      .filter((p) => p.reste > 0)
      .map((p) => ({ ...p, fond: peutFondre(s, p) }))
      .sort((a, b) => Number(b.fond) - Number(a.fond) || b.grade - a.grade || b.reste - a.reste);
    const n = piles.reduce((t, p) => t + p.reste, 0);
    return `
      <section class="casier ${n ? '' : 'vide'}">
        <h3><button data-emplacement="${k}">${ICONES_PLACES[k]}${EMPLACEMENTS_OBJETS[k][1]} <small>${n || (s.portes[k] ? M.casierVide : M.casierRien)}</small>${CHEVRON}</button></h3>
        ${n ? `<ul class="reserve">${piles.map((p) => `
          <li><button data-objet="${p.id}" data-grade="${p.grade}" aria-label="${OBJETS[p.id].nom}, ${GRADES[p.grade]}, ${pluriel(p.reste, 'exemplaire')} en réserve">
            ${vignette(p, `${p.reste > 1 ? `<b>×${p.reste}</b>` : ''}${p.fond ? `<i class="fonte">${ETINCELLE}</i>` : ''}`)}
          </button></li>`).join('')}</ul>` : ''}
      </section>`;
  };

  const peindre = (): void => {
    const n = fontesPossibles(s).length;
    const totaux = direTotaux(portes(s));
    const possede = IDS_OBJETS.some((id) => s.malle[id].some((q) => q > 0));
    const scene = el(`
      <div class="tenue">
        <div>${boutonPlace(s, 'coiffe')}${boutonPlace(s, 'habit')}</div>
        <div class="niche"></div>
        <div>${boutonPlace(s, 'outil')}${boutonPlace(s, 'souvenir')}</div>
      </div>`);
    scene.querySelector('.niche')!.append(dessin);
    e.replaceChildren(
      el(`<header class="tete"><h2>${M.titre}</h2><span class="puce">${ETINCELLE}${s.etincelles}</span></header>`),
      scene,
      el(`<p class="totaux">${totaux.map((x) => `<span>${x}</span>`).join('')}</p>`),
      el(`<header class="rayon"><h3>${M.reserve}</h3>${n > 1 ? `<button class="pastille" data-tout>${ETINCELLE}${M.toutFondre}</button>` : ''}</header>`),
      el(`<p class="chapeau">${mot || M.sous}</p>`),
      el(possede ? `<div class="casiers">${IDS_EMPLACEMENTS.map(casier).join('')}</div>` : `<p class="rien">${M.rien}</p>`),
    );
  };

  const repeindre = (): void => {
    const haut = e.scrollTop;
    peindre();
    e.classList.add('sans-entree');
    e.scrollTop = haut;
  };
  const apres = (): void => {
    mot = '';
    repeindre();
  };

  e.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.emplacement) return ouvrirPlace(s, b.dataset.emplacement as Emplacement, actions, apres);
    if (b.dataset.objet) return ouvrirObjet(s, { id: b.dataset.objet as Piece['id'], grade: Number(b.dataset.grade) as Grade }, actions, apres);
    if (!('tout' in b.dataset)) return;
    const faits = actions.toutFondre();
    mot = M.fondus(faits.length);
    repeindre();
    for (const x of e.querySelectorAll<HTMLElement>('[data-objet]')) {
      if (faits.some((f) => memePiece(f, { id: x.dataset.objet as Piece['id'], grade: Number(x.dataset.grade) as Grade }))) x.classList.add('neuf');
    }
  });
  peindre();
  return e;
}
