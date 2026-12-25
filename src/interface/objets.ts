import { HABITANTS } from '../donnees/cite';
import { direPouvoir, direStat, EMPLACEMENTS_OBJETS, GAGES, GRADE_MAX, GRADES, IDS_OBJETS, OBJETS, OBJETS_CONFIES, OU_SE_PORTE, PAR_FONTE, type Emplacement, type Grade, type IdObjet, type Piece } from '../donnees/objets';
import { TEXTES } from '../donnees/textes';
import { estPorte, estRevenu, peutFondre, prixComplement } from '../moteur/cite';
import type { Sauvegarde } from '../sauvegarde';
import { feuilleOuverte, ouvrirFeuille, repeindreFeuille } from './feuille';
import { CADENAS, CHEVRON, COCHE, ECLAT, FLECHE, ICONES_OBJETS, ICONES_PLACES, LUCIOLE } from './icones';
import { minuscule } from './outils';

/* Un objet, et la place où il va. Les deux feuilles s'ouvrent aussi bien depuis la malle que depuis le seuil. */

export interface ActionsObjets {
  porter(p: Piece): void;
  fondre(p: Piece): Piece | null;
}

/** Quatre losanges : le grade se lit aussi sans la couleur. */
const losanges = (g: number): string => `<span class="grade" role="img" aria-label="${GRADES[g]}">${GRADES.map((_, i) => `<i class="${i <= g ? 'pris' : ''}"></i>`).join('')}</span>`;

export const vignette = (p: Piece, plus = ''): string => `<span class="objet g${p.grade}" title="${OBJETS[p.id].nom} · ${GRADES[p.grade]}">${ICONES_OBJETS[p.id]}${losanges(p.grade)}${plus}</span>`;

/** Une place libre garde en creux la forme de ce qui y va. */
export const creux = (k: Emplacement): string => `<span class="objet vide">${ICONES_PLACES[k]}</span>`;

/** Tout ce qu'on possède pour une place, du porté au plus simple. */
const piecesDe = (s: Sauvegarde, k: Emplacement): Piece[] =>
  IDS_OBJETS.filter((id) => OBJETS[id].emplacement === k)
    .flatMap((id) => s.malle[id].flatMap((n, g) => (n > 0 ? [{ id, grade: g as Grade }] : [])))
    .sort((a, b) => Number(estPorte(s, b)) - Number(estPorte(s, a)) || b.grade - a.grade);

/** Rien de mieux porté ici que ce qui attend ? Sinon, la place le signale. */
export const placeAppelle = (s: Sauvegarde, k: Emplacement): boolean => {
  const porte = s.portes[k];
  return piecesDe(s, k).some((p) => !porte || p.grade > porte.grade);
};

// ───────────────────────── une place ─────────────────────────

/** Toutes les coiffes, ou tous les habits : ce qu'on a, puis ce qu'on n'a pas encore vu. */
export function ouvrirPlace(s: Sauvegarde, k: Emplacement, actions: ActionsObjets, apres: () => void): void {
  const M = TEXTES.malle;
  const [, plusieurs] = EMPLACEMENTS_OBJETS[k];

  const ligne = (p: Piece): string => {
    const o = OBJETS[p.id];
    const porte = estPorte(s, p);
    const n = s.malle[p.id][p.grade];
    return `
      <li class="g${p.grade} ${porte ? 'porte-ici' : ''}">
        <button class="piece" data-objet="${p.id}" data-grade="${p.grade}" aria-label="${o.nom}, ${GRADES[p.grade]} : ${M.regarder}">
          ${vignette(p, `${n > 1 ? `<b>×${n}</b>` : ''}${peutFondre(s, p) ? `<i class="fonte">${ECLAT}</i>` : ''}`)}
          <span><strong>${o.nom}</strong><b class="rang">${GRADES[p.grade]}</b><small>${direStat(p.id, p.grade)}</small></span>
        </button>
        ${porte ? `<span class="acquis">${COCHE}${M.porte}</span>` : `<button class="second" data-porter="${p.id}" data-grade="${p.grade}" aria-label="${M.porter} : ${o.nom}, ${GRADES[p.grade]}">${M.porter}</button>`}
        ${p.grade > 0 ? `<p>${direPouvoir(p.id, p.grade)}</p>` : ''}
      </li>`;
  };
  const inconnu = (id: IdObjet): string => `
    <li class="inconnu"><span class="objet vide">${ICONES_OBJETS[id]}</span><span><strong>${OBJETS[id].nom}</strong><small>${GAGES[id]?.ou ?? (OBJETS_CONFIES.includes(id) ? M.confie : M.aTrouver)}</small></span></li>`;

  const corps = (): string => {
    const pieces = piecesDe(s, k);
    const jamais = IDS_OBJETS.filter((id) => OBJETS[id].emplacement === k && !pieces.some((p) => p.id === id));
    return `
      <header class="titre-place">${ICONES_PLACES[k]}<div><h2>${plusieurs}</h2><p>${OU_SE_PORTE[k]}</p></div></header>
      <ul>${pieces.map(ligne).join('')}${jamais.map(inconnu).join('')}</ul>`;
  };

  const f = ouvrirFeuille(plusieurs, 'place-ouverte', corps());
  f.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('button');
    if (!b || !feuilleOuverte()) return;
    const grade = Number(b.dataset.grade) as Grade;
    if (b.dataset.objet) return ouvrirObjet(s, { id: b.dataset.objet as IdObjet, grade }, actions, apres);
    if (!b.dataset.porter) return;
    actions.porter({ id: b.dataset.porter as IdObjet, grade });
    apres();
    repeindreFeuille(corps());
    f.querySelector('.panneau')!.scrollTo({ top: 0 });
    f.querySelector('.porte-ici')?.classList.add('neuf');
  });
}

// ───────────────────────── un objet ─────────────────────────

/** Trois places, une flèche, ce que ça donnera : la fonte se comprend sans la lire. */
function fonte(s: Sauvegarde, p: Piece): string {
  const M = TEXTES.malle;
  if (p.grade === GRADE_MAX) return `<p class="note">${M.sommet}</p>`;
  const n = Math.min(PAR_FONTE, s.malle[p.id][p.grade]);
  const suite = { id: p.id, grade: (p.grade + 1) as Grade };
  const la = estRevenu(s, 'fondeur');
  return `
    <div class="fusion ${la ? '' : 'fermee'}">
      ${Array.from({ length: PAR_FONTE }, (_, i) => (i < n ? vignette(p) : `<span class="objet vide g${p.grade}">${ICONES_OBJETS[p.id]}</span>`)).join('')}
      ${la ? FLECHE : CADENAS}
      ${vignette(suite)}
      <small>${la ? M.pareils(s.malle[p.id][p.grade], PAR_FONTE, GRADES[suite.grade]!) : M.sansFondeur(HABITANTS.fondeur.retour - s.lampes)}</small>
    </div>`;
}

function fiche(s: Sauvegarde, p: Piece, neuf: boolean): string {
  const M = TEXTES.malle;
  const o = OBJETS[p.id];
  const prix = prixComplement(s, p);
  const geste = peutFondre(s, p) ? `<button class="principal" data-fondre>${M.fondre}</button>`
    : prix !== null ? `<button class="principal" data-fondre aria-label="${M.completer}, ${prix} ${TEXTES.atelier.monnaie}" ${prix > s.etincelles ? 'disabled' : ''}>${M.completer} ${LUCIOLE}${prix}</button>`
    : '';
  const [un, plusieurs] = EMPLACEMENTS_OBJETS[o.emplacement];
  return `
    <button class="categorie" data-emplacement="${o.emplacement}" aria-label="${un}. ${M.voirTous(minuscule(plusieurs))}">${ICONES_PLACES[o.emplacement]}<b>${un}</b><span>${M.voirTous(minuscule(plusieurs))}</span>${CHEVRON}</button>
    <div class="fiche g${p.grade} ${neuf ? 'neuf' : ''}">
      ${vignette(p)}
      <div><h2>${o.nom}</h2><p class="rang">${GRADES[p.grade]}</p></div>
    </div>
    <ul class="effets">
      <li>${direStat(p.id, p.grade)}</li>
      <li class="${p.grade > 0 ? 'pouvoir' : 'dort'}">${p.grade > 0 ? direPouvoir(p.id, p.grade) : `${M.dort} ${minuscule(direPouvoir(p.id, 1))}`}</li>
    </ul>
    <p class="murmure">${o.texte}</p>
    ${fonte(s, p)}
    ${prix !== null && !peutFondre(s, p) ? `<p class="note">${M.completerSous}</p>` : ''}
    <div class="gestes">
      ${estPorte(s, p) ? `<span class="acquis">${COCHE}${M.porte}</span>` : `<button class="second" data-porter>${M.porter}</button>`}
      ${geste}
    </div>`;
}

export function ouvrirObjet(s: Sauvegarde, depart: Piece, actions: ActionsObjets, apres: () => void): void {
  let p = depart;
  const f = ouvrirFeuille(OBJETS[p.id].nom, 'objet-ouvert', fiche(s, p, false));
  f.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('button');
    if (!b || !feuilleOuverte()) return;
    if (b.dataset.emplacement) return ouvrirPlace(s, b.dataset.emplacement as Emplacement, actions, apres);
    let fait: Piece | null = null;
    if ('porter' in b.dataset) actions.porter(p);
    else if ('fondre' in b.dataset) fait = actions.fondre(p);
    else return;
    if (fait) p = fait;
    apres();
    repeindreFeuille(fiche(s, p, fait !== null));
  });
}
