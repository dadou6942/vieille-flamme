import { CARNET } from '../donnees/carnet';
import { CONSTELLATIONS, NOMBRE_ETOILES } from '../donnees/etoiles';
import { EXPEDITION } from '../donnees/expedition';
import { LETTRES } from '../donnees/lettres';
import { IDS_QUARTIERS, QUARTIERS } from '../donnees/quartier';
import { TEXTES } from '../donnees/textes';
import { VERRES, VITRAIL_OUVERT } from '../donnees/vitrail';
import { peutPoser, rangsAppris, verrePosable, vitrailOuvert } from '../moteur/cite';
import { expeditionOuverte, lettresLues } from '../moteur/expedition';
import type { Sauvegarde } from '../sauvegarde';
import { CADENAS, CHEVRON, LETTRE } from './icones';
import { duree, el } from './outils';
import { ouvrirCarnet, ouvrirCiel, ouvrirLettres, ouvrirVitrail, type ActionsPages } from './pages';
import { rosace } from './rosace';

/** Où tombe chaque constellation dans le petit ciel. */
const COINS: readonly [number, number, number][] = [[6, 2, 0.34], [64, 1, 0.34], [5, 29, 0.34], [5, 56, 0.35], [63, 55, 0.35], [64, 28, 0.34], [6, 83, 0.33], [62, 82, 0.34]];
const CARNET_VU = 2;

type Page = 'ciel' | 'carnet' | 'vitrail' | 'lettres';

/** Ce que les nuits laissent derrière elles, en quatre images qu'on ouvre. */
export function ecranRecueil(s: Sauvegarde, actions: ActionsPages): HTMLElement {
  const R = TEXTES.recueil;
  const e = el('<section class="ecran lieux recueil"></section>');

  const ciel = (): string => `
    <svg viewBox="0 0 104 108" aria-hidden="true">${CONSTELLATIONS.map(({ places, traits }, c) => {
      const [x, y, k] = COINS[c]!;
      const la = (i: number): boolean => s.etoiles.includes(c * 6 + i);
      return `<g transform="translate(${x} ${y}) scale(${k})">
        ${traits.map(([a, b]) => (la(a) && la(b) ? `<path d="M${places[a]!.join(' ')}L${places[b]!.join(' ')}"/>` : '')).join('')}
        ${places.map(([px, py], i) => `<circle class="${la(i) ? 'la' : ''}" cx="${px}" cy="${py}" r="${la(i) ? 5 : 3}"/>`).join('')}
      </g>`;
    }).join('')}</svg>`;

  /** Les dernières ombres apprises, l'une devant l'autre. */
  const ombres = (): string => {
    const connues = CARNET.filter((p) => s.carnet[p.type]).map((p) => p.type);
    const vues = [...connues.slice(-CARNET_VU), ...CARNET.map((p) => p.type).filter((t) => !s.carnet[t])].slice(0, CARNET_VU);
    return vues.map((t) => `<canvas data-ombre="${t}"></canvas>`).join('');
  };
  // la même rosace que dans sa feuille, mais ici on ne la touche pas
  const vitrail = (): string => rosace(s.vitrail, (i) => vitrailOuvert(s) && verrePosable(s, i), -1, () => '').replace(/ (?:data-verre|role|tabindex|aria-[a-z]+)="[^"]*"/g, '');

  const page = (k: Page, image: string, n: number, sur: number, appelle: boolean, ferme = ''): string => `
    <button class="oeuvre o-${k} ${appelle ? 'appelle' : ''} ${ferme ? 'ferme' : ''}" data-page="${k}" aria-label="${TEXTES[k].titre}, ${n} sur ${sur}${appelle ? `, ${TEXTES.onglets.appelle}` : ''}">
      <span class="image" aria-hidden="true">${image}</span>
      <span class="legende">
        <strong>${TEXTES[k].titre}</strong>
        <small>${ferme || R[k](n, sur)}</small>
        ${ferme ? '' : `<span class="mesure"><i style="--p:${n / sur}"></i></span>`}
      </span>
      ${ferme ? CADENAS : CHEVRON}
    </button>`;

  const peindre = (): void => {
    const nuits: [string, string | number][] = [
      [R.nuits, s.nuits], [R.aubes, s.victoires], [R.lampes, s.lampes], s.blanche ? [R.blanche, duree(s.blanche)] : [R.meilleur, s.meilleurTemps === null ? '–' : duree(s.meilleurTemps)],
    ];
    e.replaceChildren(
      el(`<header class="tete"><h2>${R.titre}</h2></header>`),
      el(`<p class="chapeau">${R.sous}</p>`),
      el(`
        <div class="oeuvres">
          ${page('ciel', ciel(), s.etoiles.length, NOMBRE_ETOILES, s.etoiles.length > s.etoilesVues)}
          ${page('carnet', ombres(), Object.keys(s.carnet).length, CARNET.length, false)}
          ${page('vitrail', vitrail(), s.vitrail.length, VERRES.length, peutPoser(s), vitrailOuvert(s) ? '' : TEXTES.vitrail.ferme(VITRAIL_OUVERT - rangsAppris(s)))}
          ${page('lettres', LETTRE, lettresLues(s), LETTRES.length, false, expeditionOuverte(s) ? '' : TEXTES.lettres.ferme(QUARTIERS[IDS_QUARTIERS[EXPEDITION.ouverture - 1]!].nom))}
        </div>`),
      el(`<dl class="bilan">${nuits.map(([nom, n]) => `<div><dt>${nom}</dt><dd>${n}</dd></div>`).join('')}</dl>`),
    );
    for (const t of e.querySelectorAll<HTMLCanvasElement>('[data-ombre]')) {
      const type = t.dataset.ombre as (typeof CARNET)[number]['type'];
      actions.portraitOmbre(t, type, (s.carnet[type] ?? 0) > 0);
    }
  };
  const repeindre = (): void => {
    const haut = e.scrollTop;
    peindre();
    e.classList.add('sans-entree');
    e.scrollTop = haut;
  };
  e.addEventListener('click', (ev) => {
    const k = (ev.target as Element).closest<HTMLElement>('[data-page]')?.dataset.page as Page | undefined;
    if (!k) return;
    ({ ciel: () => ouvrirCiel(s, actions), carnet: () => ouvrirCarnet(s, actions), vitrail: () => ouvrirVitrail(s, actions, repeindre), lettres: () => expeditionOuverte(s) && ouvrirLettres(s) })[k]();
    repeindre();
  });
  peindre();
  return e;
}
