import { ARMES } from '../donnees/armes';
import { HABITANTS, IDS_HABITANTS, IDS_MONUMENTS, MONUMENTS, type Don, type IdHabitant, type IdMonument } from '../donnees/cite';
import { GRADES, OBJETS } from '../donnees/objets';
import type { IdPerso } from '../donnees/personnages';
import { PRESAGES, type IdPresage } from '../donnees/presages';
import { TEXTES } from '../donnees/textes';
import { avanceeDe, demandeDe, demandePrete, estRevenu, fontesPossibles, monumentAllume, monumentsPrets, persoOuvert, presagesOuverts, prochainMonument } from '../moteur/cite';
import type { Sauvegarde } from '../sauvegarde';
import { suivreLeDoigt } from './gestes';
import { COCHE, FENETRE_NOIRE, HAUSSE, ICONES, REVERBERE, LUCIOLE, PORTRAITS } from './icones';
import { vignette } from './objets';
import { el } from './outils';

export interface ActionsCite {
  /** Première visite à quelqu'un qui vient de rentrer. */
  rencontrer(id: IdHabitant): void;
  remettre(id: IdHabitant): void;
  prendrePerso(id: IdPerso): void;
  saluer(id: IdMonument): void;
  lirePresage(id: IdPresage | null): void;
}

const nomDon = (d: Don): string =>
  d.type === 'arme' ? `${ARMES[d.arme].nom}, pour ouvrir la nuit` : d.type === 'objet' ? `${OBJETS[d.objet].nom} · ${GRADES[d.grade]}` : `${d.nombre} ${TEXTES.atelier.monnaie}`;
const imageDon = (d: Don): string =>
  d.type === 'objet' ? vignette({ id: d.objet, grade: d.grade }) : `<span class="objet ${d.type === 'etincelles' ? 'poudre' : 'arme'}">${d.type === 'arme' ? ICONES[d.arme] : LUCIOLE}</span>`;

/** La ville en haut, ses gens dessous, dans une feuille qu'on tire jusqu'en haut de l'écran pour bien lire. */
export function ecranCite(s: Sauvegarde, actions: ActionsCite, malle: () => void, seuil: () => void): HTMLElement {
  const C = TEXTES.cite;
  const e = el('<section class="ecran lieux cite"></section>');
  const nouveaux = new Set(IDS_HABITANTS.filter((id) => estRevenu(s, id) && !s.habitants[id].vu));

  const monument = (id: IdMonument): string => {
    const m = MONUMENTS[id];
    return `
      <li class="monument">
        ${imageDon(m.don)}
        <div><h3>${m.nom}</h3><p class="parole">${m.texte}</p></div>
        <button class="principal" data-saluer="${id}">${C.recevoir}</button>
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
    const d = demandeDe(s, id);
    const prete = demandePrete(s, id);
    const fait = avanceeDe(s, id);
    const parole = etat.etape > 0 ? h.demandes[etat.etape - 1]!.merci : h.arrivee;
    return `
      <li class="${nouveaux.has(id) ? 'nouveau' : ''} ${prete ? 'pret' : ''}" data-habitant="${id}">
        ${PORTRAITS[id]}
        <div>
          <h3>${h.nom}, ${h.metier}</h3>
          <p class="parole">« ${d ? parole : h.paix} »</p>
        </div>
        ${d ? `
          <div class="demande">
            ${imageDon(d.don)}
            <div>
              <p>${d.texte}</p>
              ${d.but > 1 && !prete ? `<div class="avance"><span class="mesure" role="meter" aria-valuenow="${fait}" aria-valuemax="${d.but}" aria-label="${d.texte}"><i style="--p:${fait / d.but}"></i></span><span class="compte">${fait} / ${d.but}</span></div>` : ''}
              <small>${prete ? `${COCHE}${C.tenu}` : nomDon(d.don)}${etat.etape === 0 ? `<br>${C.puisPorter(h.nom)}` : ''}</small>
            </div>
            ${prete ? `<button class="principal" data-remettre="${id}">${C.recevoir}</button>` : ''}
          </div>` : ''}
          ${persoOuvert(s, id) ? `<button class="second" data-partir="${id}">${TEXTES.qui.prendre(h.nom)}</button>` : ''}
          ${id === 'fondeur' ? `<button class="second ${fontesPossibles(s).length ? 'pret' : ''}" data-malle>${C.fondre}</button>` : ''}
          ${id === 'veuve' ? presages() : ''}
      </li>`;
  };

  /** Où en est le chemin vers cette silhouette, depuis la précédente. */
  const part = (id: IdMonument): number => {
    const avant = IDS_MONUMENTS[IDS_MONUMENTS.indexOf(id) - 1];
    const depuis = avant ? MONUMENTS[avant].lampes : 0;
    return (s.lampes - depuis) / (MONUMENTS[id].lampes - depuis);
  };

  // ceux qui attendent un merci d'abord ; l'ordre ne bouge plus tant qu'on reste là
  const presents = IDS_HABITANTS.filter((id) => estRevenu(s, id)).sort((a, b) => Number(demandePrete(s, b)) - Number(demandePrete(s, a)));
  const partis = IDS_HABITANTS.filter((id) => !estRevenu(s, id)).sort((a, b) => HABITANTS[a].retour - HABITANTS[b].retour);
  const absents = (): string => (partis.length ? `
    <li class="absent">${FENETRE_NOIRE}<div><h3>${C.absent}</h3><p>${C.reviendra(HABITANTS[partis[0]!].retour - s.lampes)}${partis.length > 1 ? ` ${C.autres(partis.length - 1)}` : ''}</p></div></li>` : '');

  const peindre = (): void => {
    const suivant = prochainMonument(s);
    const allumes = IDS_MONUMENTS.filter((id) => monumentAllume(s, id)).length;
    const m = suivant && MONUMENTS[suivant];
    e.replaceChildren(
      el(`<header class="tete"><h2>${C.titre}</h2><span class="puce" aria-label="${C.lampes(s.lampes)}">${REVERBERE}${s.lampes}</span></header>`),
      el(`
        <div class="plan">
          <header class="poignee">
            <div class="horizon">
              <p>${m ? `<strong>${m.nom}</strong> ${C.dans(m.lampes - s.lampes)}` : C.tout}</p>
              <span class="frise" role="img" aria-label="${C.silhouettes(allumes, IDS_MONUMENTS.length)}">${IDS_MONUMENTS.map((id, i) => i < allumes ? '<i class="pris"></i>' : id === suivant ? `<i class="encours" style="--p:${part(id)}"></i>` : '<i></i>').join('')}</span>
            </div>
            <button class="rond" data-hausser>${HAUSSE}</button>
          </header>
          <ul class="gens">${monumentsPrets(s).map(monument).join('')}${presents.map(habitant).join('')}${absents()}</ul>
        </div>`),
      el('<i class="cran" aria-hidden="true"></i>'),
    );
    etendre(haute);
  };

  // ── la feuille : à mi-hauteur, ou jusqu'en haut

  let haute = false;
  const plan = (): HTMLElement => e.querySelector<HTMLElement>('.plan')!;
  const gens = (): HTMLElement => e.querySelector<HTMLElement>('.gens')!;
  /** Ce qui sépare les deux hauteurs, en pixels : la feuille de style le sait mieux que nous. */
  const cran = (): number => e.querySelector<HTMLElement>('.cran')!.offsetHeight;
  const etendre = (oui: boolean): void => {
    haute = oui;
    e.classList.toggle('haute', oui);
    e.classList.remove('tiree');
    plan().style.translate = '';
    if (!oui) gens().scrollTop = 0;
    const b = e.querySelector('[data-hausser]')!;
    b.setAttribute('aria-expanded', String(oui));
    b.setAttribute('aria-label', oui ? C.reduire : C.agrandir);
  };
  const enHaut = (cible: Element): boolean => !cible.closest('.gens') || gens().scrollTop <= 0;
  let depart = 0;
  suivreLeDoigt(e, {
    saisir(dx, dy, cible) {
      // en haut, la liste défile ; on ne redescend la feuille que tirée par son début
      if (Math.abs(dx) > Math.abs(dy) || (haute && (dy < 0 || !enHaut(cible)))) return false;
      depart = haute ? 0 : cran();
      e.classList.add('tiree');
      return true;
    },
    retenir: (dx, dy, cible) => haute && dy > 0 && dy > Math.abs(dx) && enHaut(cible),
    suivre(_, dy) {
      const y = depart + dy;
      const fin = cran();
      // au-delà des deux hauteurs, elle résiste
      plan().style.translate = `0 ${y < 0 ? y * 0.15 : y > fin ? fin + (y - fin) * 0.25 : y}px`;
    },
    lacher(_, dy, _vx, vy) {
      etendre(Math.abs(vy) > 0.25 ? vy < 0 : depart + dy < cran() / 2);
    },
  });
  e.addEventListener('wheel', (ev) => {
    if (!haute && ev.deltaY > 0) etendre(true);
  }, { passive: true });
  // au clavier, ce qu'on atteint doit se voir
  e.addEventListener('focusin', (ev) => {
    const x = ev.target as Element;
    if (!haute && x.closest('.gens') && x.matches(':focus-visible')) etendre(true);
  });

  const repeindre = (): void => {
    const la = gens().scrollTop;
    peindre();
    e.classList.add('sans-entree');
    gens().scrollTop = la;
  };
  e.addEventListener('click', (ev) => {
    const cible = ev.target as Element;
    const b = cible.closest<HTMLElement>('button');
    if (cible.closest('.poignee')) return etendre(!haute);
    if (!b) return;
    if ('malle' in b.dataset) return malle();
    if (b.dataset.partir) {
      actions.prendrePerso(b.dataset.partir as IdHabitant);
      return seuil();
    }
    if (b.dataset.saluer) actions.saluer(b.dataset.saluer as IdMonument);
    if (b.dataset.remettre) actions.remettre(b.dataset.remettre as IdHabitant);
    if (b.dataset.presage !== undefined) actions.lirePresage((b.dataset.presage || null) as IdPresage | null);
    repeindre();
  });
  peindre();
  for (const id of nouveaux) actions.rencontrer(id);
  return e;
}
