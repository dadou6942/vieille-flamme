import { ARMES } from '../donnees/armes';
import { HABITANTS, IDS_HABITANTS, IDS_MONUMENTS, MONUMENTS, type Don, type IdHabitant, type IdMonument } from '../donnees/cite';
import { direPouvoir, direStat, EMPLACEMENTS_OBJETS, GRADE_MAX, GRADES, IDS_EMPLACEMENTS, IDS_OBJETS, OBJETS, PAR_FONTE, type Emplacement, type Grade, type Piece } from '../donnees/objets';
import { PRESAGES, type IdPresage } from '../donnees/presages';
import { TEXTES } from '../donnees/textes';
import { demandeDe, demandePrete, estPorte, estRevenu, fontesPossibles, monumentAllume, monumentsPrets, peutFondre, presagesOuverts, prixComplement, prochainMonument } from '../moteur/cite';
import type { Sauvegarde } from '../sauvegarde';
import { ETINCELLE, FENETRE_NOIRE, ICONES, ICONES_OBJETS, PORTRAITS } from './icones';
import { el, minuscule, pluriel } from './outils';

export interface ActionsCite {
  porter(p: Piece): void;
  fondre(p: Piece): Piece | null;
  toutFondre(): Piece[];
  /** Première visite à quelqu'un qui vient de rentrer. */
  rencontrer(id: IdHabitant): void;
  remettre(id: IdHabitant): void;
  saluer(id: IdMonument): void;
  lirePresage(id: IdPresage | null): void;
}

/** Quatre losanges : le grade se lit aussi sans la couleur. */
const losanges = (g: number): string => `<span class="grade" role="img" aria-label="${GRADES[g]}">${GRADES.map((_, i) => `<i class="${i <= g ? 'pris' : ''}"></i>`).join('')}</span>`;

export const vignette = (p: Piece, plus = ''): string => `<span class="objet g${p.grade}" title="${OBJETS[p.id].nom} · ${GRADES[p.grade]}">${ICONES_OBJETS[p.id]}${losanges(p.grade)}${plus}</span>`;

const nomDon = (d: Don): string =>
  d.type === 'arme' ? `${ARMES[d.arme].nom}, pour ouvrir la nuit` : d.type === 'objet' ? `${OBJETS[d.objet].nom} · ${GRADES[d.grade]}` : `${d.nombre} étincelles`;
const imageDon = (d: Don): string =>
  d.type === 'objet' ? vignette({ id: d.objet, grade: d.grade }) : `<span class="objet ${d.type === 'etincelles' ? 'poudre' : 'g2'}">${d.type === 'arme' ? ICONES[d.arme] : ETINCELLE}</span>`;

// ───────────────────────── la malle ─────────────────────────

const pareil = (a: Piece | null, b: Piece): boolean => a?.id === b.id && a.grade === b.grade;

/** Ce qu'on porte, et ce qui attend dessous, colonne par colonne. */
export function ecranMalle(s: Sauvegarde, actions: ActionsCite, retour: () => void): HTMLElement {
  const M = TEXTES.malle;
  const e = el('<section class="ecran atelier malle"></section>');
  const premier = IDS_EMPLACEMENTS.map((k) => s.portes[k]).find((p) => p !== null) ?? null;
  let choisi: Piece | null = premier ? { ...premier } : null;
  let neuf: Piece | null = null;
  let mot = '';

  const colonne = (k: Emplacement): string => {
    const piles = IDS_OBJETS.filter((id) => OBJETS[id].emplacement === k)
      .flatMap((id) => s.malle[id].map((n, grade) => ({ id, grade: grade as Grade, n })))
      .filter((p) => p.n > 0)
      .sort((a, b) => b.grade - a.grade || b.n - a.n);
    const porte = s.portes[k];
    return `
      <div>
        <small>${EMPLACEMENTS_OBJETS[k]}</small>
        ${porte ? `<button class="place" data-objet="${porte.id}" data-grade="${porte.grade}" aria-pressed="${pareil(choisi, porte)}" aria-label="${OBJETS[porte.id].nom}, ${GRADES[porte.grade]}, porté">${vignette(porte)}</button>` : `<span class="place vide" aria-label="${EMPLACEMENTS_OBJETS[k]} : rien"></span>`}
        <ul>${piles.filter((p) => !(estPorte(s, p) && p.n === 1)).map((p) => {
          const reste = p.n - (estPorte(s, p) ? 1 : 0);
          return `<li><button data-objet="${p.id}" data-grade="${p.grade}" aria-pressed="${pareil(choisi, p) && !estPorte(s, p)}" aria-label="${OBJETS[p.id].nom}, ${GRADES[p.grade]}, ${pluriel(reste, 'exemplaire')} en réserve">${vignette(p, `${reste > 1 ? `<b>×${reste}</b>` : ''}${peutFondre(s, p) ? `<span class="fonte">${PAR_FONTE}→1</span>` : ''}`)}</button></li>`;
        }).join('')}</ul>
      </div>`;
  };

  const fiche = (): string => {
    if (!choisi) return `<div class="fiche"><p class="vide">${M.rien}</p></div>`;
    const p = choisi;
    const o = OBJETS[p.id];
    const n = s.malle[p.id][p.grade];
    const porte = estPorte(s, p);
    const fondeur = estRevenu(s, 'fondeur');
    const prix = prixComplement(s, p);
    const manque = p.grade < GRADE_MAX
      ? fondeur ? M.pareils(n, PAR_FONTE, GRADES[p.grade + 1]!) : M.sansFondeur(HABITANTS.fondeur.retour - s.lampes)
      : M.sommet;
    return `
      <div class="fiche ${pareil(neuf, p) ? 'neuf' : ''}">
        ${vignette(p)}
        <div>
          <h3>${o.nom}</h3>
          <p class="rang g${p.grade}">${GRADES[p.grade]}</p>
          <p>${direStat(p.id, p.grade)}</p>
          ${p.grade > 0 ? `<p class="pouvoir">${direPouvoir(p.id, p.grade)}</p>` : `<p class="dort">${M.dort} ${minuscule(direPouvoir(p.id, 1))}</p>`}
          <p class="murmure">${o.texte}</p>
        </div>
        <div class="gestes">
          ${porte ? `<span class="acquis">${M.porte}</span>` : `<button data-porter>${M.porter}</button>`}
          ${peutFondre(s, p) ? `<button class="feu" data-fondre>${M.fondre}</button>`
            : prix !== null ? `<button class="feu" data-fondre aria-label="${M.completer}, ${prix} étincelles" ${prix > s.etincelles ? 'disabled' : ''}>${M.completer} ${ETINCELLE}${prix}</button><small class="large">${M.completerSous}</small>`
            : `<small>${manque}</small>`}
        </div>
      </div>`;
  };

  const peindre = (): void => {
    const n = fontesPossibles(s).length;
    e.replaceChildren(
      el(`<header><h2>${M.titre}</h2>${estRevenu(s, 'fondeur') ? `<span class="monnaie">${ETINCELLE}${s.etincelles}</span>` : ''}<p>${mot || M.sous}</p></header>`),
      el(fiche()),
      el(`<div class="colonnes">${IDS_EMPLACEMENTS.map(colonne).join('')}</div>`),
      el(`<div class="bas">${n > 1 ? `<button class="second pret" data-tout>${M.toutFondre}</button>` : ''}<button class="principal" data-retour>${TEXTES.cite.retour}</button></div>`),
    );
  };

  e.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    neuf = null;
    mot = '';
    if ('retour' in b.dataset) return retour();
    if (b.dataset.objet) choisi = { id: b.dataset.objet as Piece['id'], grade: Number(b.dataset.grade) as Grade };
    if ('porter' in b.dataset && choisi) actions.porter(choisi);
    if ('fondre' in b.dataset && choisi) {
      neuf = actions.fondre(choisi);
      if (neuf) choisi = neuf;
    }
    if ('tout' in b.dataset) {
      const faits = actions.toutFondre();
      neuf = faits.at(-1) ?? null;
      if (neuf) choisi = neuf;
      mot = M.fondus(faits.length);
    }
    const haut = e.scrollTop;
    peindre();
    e.classList.add('sans-entree');
    e.scrollTop = haut;
  });
  peindre();
  return e;
}

// ───────────────────────── la cité ─────────────────────────

export function ecranCite(s: Sauvegarde, actions: ActionsCite, ouvrir: { malle: () => void; seuil: () => void }): HTMLElement {
  const C = TEXTES.cite;
  const e = el('<section class="ecran cite"></section>');
  const nouveaux = new Set(IDS_HABITANTS.filter((id) => estRevenu(s, id) && !s.habitants[id].vu));

  const monument = (id: IdMonument): string => {
    const m = MONUMENTS[id];
    return `
      <li class="monument">
        ${imageDon(m.don)}
        <div><h3>${m.nom}</h3><p class="parole">${m.texte}</p></div>
        <button data-saluer="${id}">${C.recevoir}</button>
      </li>`;
  };

  const presages = (): string => {
    const ouverts = presagesOuverts(s);
    const p = s.presage ? PRESAGES[s.presage] : null;
    return `
      <div class="presages">
        <div role="group" aria-label="${C.presage}">
          <button data-presage="" aria-pressed="${!p}">${C.calme}</button>
          ${ouverts.map((id) => `<button data-presage="${id}" aria-pressed="${s.presage === id}">${PRESAGES[id].nom}</button>`).join('')}
        </div>
        <p>${p ? `${p.effet}. <em>${C.gain(Math.round((p.etincelles - 1) * 100), p.objets)}</em>` : C.calmeSous}</p>
      </div>`;
  };

  const habitant = (id: IdHabitant): string => {
    const h = HABITANTS[id];
    const etat = s.habitants[id];
    if (!estRevenu(s, id)) {
      return `<li class="absent">${FENETRE_NOIRE}<div><h3>${C.absent}</h3><p>${C.reviendra(h.retour - s.lampes)}</p></div></li>`;
    }
    const d = demandeDe(s, id);
    const prete = demandePrete(s, id);
    const parole = etat.etape > 0 ? h.demandes[etat.etape - 1]!.merci : h.arrivee;
    return `
      <li class="${nouveaux.has(id) ? 'nouveau' : ''} ${prete ? 'pret' : ''}" data-habitant="${id}">
        ${PORTRAITS[id]}
        <div>
          <h3>${h.nom}, ${h.metier}</h3>
          <p class="parole">« ${d ? parole : h.paix} »</p>
          ${d ? `
          <div class="demande">
            ${imageDon(d.don)}
            <div>
              <p>${d.texte}</p>
              ${d.but > 1 && !prete ? `<div class="avance" role="meter" aria-valuenow="${etat.progres}" aria-valuemax="${d.but}" aria-label="${d.texte}"><i style="--p:${etat.progres / d.but}"></i><b>${etat.progres} / ${d.but}</b></div>` : ''}
              <small>${prete ? C.tenu : nomDon(d.don)}</small>
            </div>
            ${prete ? `<button data-remettre="${id}">${C.recevoir}</button>` : ''}
          </div>` : ''}
          ${id === 'fondeur' ? `<button class="service ${fontesPossibles(s).length ? 'pret' : ''}" data-malle>${C.fondre}</button>` : ''}
          ${id === 'veuve' ? presages() : ''}
        </div>
      </li>`;
  };

  const peindre = (): void => {
    const suivant = prochainMonument(s);
    const allumes = IDS_MONUMENTS.filter((id) => monumentAllume(s, id)).length;
    e.replaceChildren(
      el(`<header><h2>${C.titre}</h2><p>${C.lampes(s.lampes)}</p></header>`),
      el(`<p class="horizon">${suivant ? C.prochain(MONUMENTS[suivant].nom, MONUMENTS[suivant].lampes - s.lampes) : C.tout}<small>${C.silhouettes(allumes, IDS_MONUMENTS.length)}</small></p>`),
      el(`<ul class="gens">${monumentsPrets(s).map(monument).join('')}${IDS_HABITANTS.map(habitant).join('')}</ul>`),
      el(`<button class="principal" data-retour>${C.retour}</button>`),
    );
  };

  e.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if ('retour' in b.dataset) return ouvrir.seuil();
    if ('malle' in b.dataset) return ouvrir.malle();
    if (b.dataset.saluer) actions.saluer(b.dataset.saluer as IdMonument);
    if (b.dataset.remettre) actions.remettre(b.dataset.remettre as IdHabitant);
    if (b.dataset.presage !== undefined) actions.lirePresage((b.dataset.presage || null) as IdPresage | null);
    const haut = e.scrollTop;
    peindre();
    e.classList.add('sans-entree');
    e.scrollTop = haut;
  });
  peindre();
  for (const id of nouveaux) actions.rencontrer(id);
  return e;
}
