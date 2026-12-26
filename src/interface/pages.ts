import { CARNET } from '../donnees/carnet';
import type { TypeEnnemi } from '../donnees/ennemis';
import { CONSTELLATIONS, NOMBRE_ETOILES, PRIX_ETOILE } from '../donnees/etoiles';
import { direEffets } from '../donnees/objets';
import { LETTRES } from '../donnees/lettres';
import { IDS_QUARTIERS, QUARTIERS } from '../donnees/quartier';
import { TEXTES } from '../donnees/textes';
import { COEUR, effetsVitrail, prixVerre, VERRES, VITRAIL_OUVERT } from '../donnees/vitrail';
import { constellationPleine, rangsAppris, verrePosable, vitrailOuvert } from '../moteur/cite';
import { lettresLues } from '../moteur/expedition';
import type { Sauvegarde } from '../sauvegarde';
import { feuilleOuverte, ouvrirFeuille, repeindreFeuille } from './feuille';
import { COCHE, LETTRE, LUCIOLE } from './icones';
import { duree } from './outils';
import { rosace } from './rosace';

export interface ActionsPages {
  poserVerre(i: number): boolean;
  /** On a levé la tête : les étoiles neuves ne le sont plus. */
  leverLaTete(): void;
  /** Dessine une ombre dans une toile. */
  portraitOmbre(toile: HTMLCanvasElement, type: TypeEnnemi, connue: boolean): void;
}

// ───────────────────────── le ciel ─────────────────────────

const POINTE = 'M0-6C.8-1.500 1.500-.8 6 0 1.500.8.800 1.500 0 6-.8 1.500-1.500.8-6 0-1.500-.8-.800-1.500 0-6z';

export function ouvrirCiel(s: Sauvegarde, actions: ActionsPages): void {
  const C = TEXTES.ciel;
  const vues = s.etoilesVues;
  const constellation = (c: number): string => {
    const { nom, legende, places, traits, etoiles } = CONSTELLATIONS[c]!;
    const la = (k: number): boolean => s.etoiles.includes(c * 6 + k);
    const pleine = constellationPleine(s, c);
    const n = etoiles.filter((_, k) => la(k)).length;
    return `
      <section class="constellation ${pleine ? 'pleine' : ''}">
        <header>
          <svg viewBox="-8 -6 116 82" role="img" aria-label="${nom}, ${C.compte(n, 6)}">
            ${traits.map(([a, b]) => `<path class="${la(a) && la(b) ? 'relie' : ''}" d="M${places[a]!.join(' ')}L${places[b]!.join(' ')}"/>`).join('')}
            ${places.map(([x, y], k) => (la(k) ? `<path class="etoile" d="${POINTE}" transform="translate(${x} ${y})"/>` : `<circle cx="${x}" cy="${y}" r="2.2"/>`)).join('')}
          </svg>
          <div><h3>${nom}</h3><p>${pleine ? legende : C.prime(PRIX_ETOILE.constellation)}</p></div>
        </header>
        <ul>${etoiles.map((e, k) => {
          const i = c * 6 + k;
          const compte = !la(k) && e.compte ? e.compte(s) : null;
          return `
          <li class="${la(k) ? 'faite' : ''} ${s.etoiles.indexOf(i) >= vues ? 'nouvelle-etoile' : ''}">
            <i>${la(k) ? COCHE : ''}</i>
            <p><b>${e.nom}</b>${e.texte}</p>
            ${compte && compte[1] > 1 ? `<span class="compte">${e.duree ? `${duree(compte[0])} / ${duree(compte[1])}` : `${compte[0]} / ${compte[1]}`}</span>` : ''}
          </li>`;
        }).join('')}</ul>
      </section>`;
  };
  ouvrirFeuille(C.titre, 'ciel', `
    <h2>${C.titre}</h2>
    <p class="chapeau">${s.etoiles.length === NOMBRE_ETOILES ? C.plein : C.sous(PRIX_ETOILE.une)}</p>
    ${CONSTELLATIONS.map((_, c) => constellation(c)).join('')}`);
  actions.leverLaTete();
}

// ───────────────────────── le carnet ─────────────────────────

export function ouvrirCarnet(s: Sauvegarde, actions: ActionsPages): void {
  const C = TEXTES.carnet;
  const page = (type: TypeEnnemi, i: number): string => {
    const { nom, mots, faible } = CARNET[i]!;
    const n = s.carnet[type] ?? 0;
    const chez = IDS_QUARTIERS.find((id) => QUARTIERS[id].gardien === type);
    return n
      ? `<li><canvas data-ombre="${type}"></canvas><div><h3>${nom}</h3><small>${C.dissipees(n)}</small><p class="parole">${mots}</p><p class="faible"><b>${C.faible}</b> ${faible}</p></div></li>`
      : `<li class="blanche"><canvas data-ombre="${type}"></canvas><div><h3>${C.blanche}</h3><p>${chez ? C.chez(QUARTIERS[chez].ou) : C.inconnue}</p></div></li>`;
  };
  const f = ouvrirFeuille(C.titre, 'carnet', `<h2>${C.titre}</h2><p class="chapeau">${C.sous}</p><ul>${CARNET.map((p, i) => page(p.type, i)).join('')}</ul>`);
  for (const t of f.querySelectorAll<HTMLCanvasElement>('[data-ombre]')) {
    const type = t.dataset.ombre as TypeEnnemi;
    actions.portraitOmbre(t, type, (s.carnet[type] ?? 0) > 0);
  }
}

// ───────────────────────── les lettres ─────────────────────────

/** Le courrier que personne n'avait distribué. Une place vide dit qu'il en reste. */
export function ouvrirLettres(s: Sauvegarde): void {
  const L = TEXTES.lettres;
  const lues = lettresLues(s);
  ouvrirFeuille(L.titre, 'lettres', `
    <h2>${L.titre}</h2>
    <p class="chapeau">${lues === LETTRES.length ? L.toutes : L.sous}</p>
    <ul>${LETTRES.map(({ a, texte, de }, i) => (i < lues
      ? `<li><span class="tuile">${LETTRE}</span><div><h3>${a}</h3><p class="parole">${texte}</p><em>${de}</em></div></li>`
      : `<li class="blanche"><span class="tuile">${LETTRE}</span><div><h3>${L.blanche}</h3></div></li>`)).join('')}</ul>`);
}

// ───────────────────────── le vitrail ─────────────────────────

export function ouvrirVitrail(s: Sauvegarde, actions: ActionsPages, apres: () => void): void {
  const V = TEXTES.vitrail;
  const posable = (i: number): boolean => verrePosable(s, i);
  const premier = (): number => Math.max(0, VERRES.findIndex((_, i) => posable(i)));
  let choisi = vitrailOuvert(s) ? premier() : COEUR;

  const fiche = (): string => {
    const v = VERRES[choisi]!;
    const pose = s.vitrail.includes(choisi);
    const prix = prixVerre(s.vitrail.length);
    const bas = !vitrailOuvert(s) ? `<p class="note">${V.ferme(VITRAIL_OUVERT - rangsAppris(s))}</p>`
      : pose ? `<span class="acquis">${COCHE}${V.pose}</span>`
      : posable(choisi) ? `<button class="principal" data-poser aria-label="${V.poser}, ${prix} ${TEXTES.atelier.monnaie}" ${prix > s.etincelles ? 'disabled' : ''}>${V.poser} ${LUCIOLE}${prix}</button>`
      : `<p class="note">${v.anneau === 2 ? V.portentTous : V.portent}</p>`;
    return `
      <div class="dit" role="status">
        <p class="parole">${pose ? v.image : V.verre[v.anneau]}</p>
        <p class="effet">${v.effet}.</p>
      </div>
      ${bas}`;
  };
  const dire = (i: number): string => `${VERRES[i]!.effet}. ${s.vitrail.includes(i) ? V.pose : posable(i) ? V.attend : V.pasEncore}`;
  const corps = (): string => {
    const total = direEffets(effetsVitrail(s.vitrail));
    return `
      <h2>${V.titre}</h2>
      <p class="chapeau"><span class="puce">${LUCIOLE}${s.etincelles}</span>${s.vitrail.length === VERRES.length ? V.fini : V.compte(s.vitrail.length, VERRES.length)}</p>
      ${rosace(s.vitrail, posable, choisi, dire)}
      ${fiche()}
      ${total.length ? `<p class="totaux">${total.map((x) => `<span>${x}</span>`).join('')}</p>` : ''}`;
  };

  const f = ouvrirFeuille(V.titre, 'vitrail', corps());
  const toucher = (cible: Element): void => {
    if (!feuilleOuverte()) return;
    const verre = cible.closest<SVGGElement>('[data-verre]');
    let neuf = -1;
    if (verre) choisi = Number(verre.dataset.verre);
    else if (cible.closest('[data-poser]')) {
      if (!actions.poserVerre(choisi)) return;
      neuf = choisi;
      apres();
    } else return;
    const { scrollTop } = f.querySelector('.panneau')!;
    repeindreFeuille(corps());
    f.querySelector('.panneau')!.scrollTop = scrollTop;
    if (neuf >= 0) f.querySelector(`[data-verre="${neuf}"]`)!.classList.add('neuf');
    f.querySelector<SVGElement>(`[data-verre="${choisi}"]`)?.focus({ preventScroll: true });
  };
  f.addEventListener('click', (ev) => toucher(ev.target as Element));
  f.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    if (!(ev.target as Element).matches('[data-verre]')) return;
    ev.preventDefault();
    toucher(ev.target as Element);
  });
}
