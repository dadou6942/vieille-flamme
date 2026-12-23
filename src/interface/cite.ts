import { ARMES } from '../donnees/armes';
import { HABITANTS, IDS_HABITANTS, IDS_MONUMENTS, MONUMENTS, type Don, type IdHabitant, type IdMonument } from '../donnees/cite';
import { direPouvoir, direStat, direTotaux, EMPLACEMENTS_OBJETS, GRADE_MAX, GRADES, IDS_OBJETS, OBJETS, PAR_FONTE, type Emplacement, type Grade, type Piece } from '../donnees/objets';
import { CARNET } from '../donnees/carnet';
import { NOMBRE_ETOILES } from '../donnees/etoiles';
import { PRESAGES, type IdPresage } from '../donnees/presages';
import { TEXTES } from '../donnees/textes';
import { VERRES } from '../donnees/vitrail';
import { avanceeDe, demandeDe, demandePrete, estPorte, estRevenu, fontesPossibles, monumentAllume, monumentsPrets, peutFondre, peutPoser, portes, presagesOuverts, prixComplement, prochainMonument, vitrailOuvert } from '../moteur/cite';
import type { Sauvegarde } from '../sauvegarde';
import { feuilleOuverte, ouvrirFeuille, repeindreFeuille } from './feuille';
import { figure } from './figure';
import { CADENAS, COCHE, ETINCELLE, FENETRE_NOIRE, FLECHE, ICONES, ICONES_OBJETS, LAMPE, PAGES, PORTRAITS } from './icones';
import { el, minuscule, pluriel } from './outils';
import { ouvrirCarnet, ouvrirCiel, ouvrirVitrail, type ActionsPages } from './pages';

export interface ActionsCite extends ActionsPages {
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

const memePiece = (a: Piece | null, b: Piece): boolean => a?.id === b.id && a.grade === b.grade;

/** Le Lampiste et ses quatre places ; dessous, tout ce qui attend. Un objet touché s'ouvre dans une feuille. */
export function ecranMalle(s: Sauvegarde, actions: ActionsCite): HTMLElement {
  const M = TEXTES.malle;
  const e = el('<section class="ecran lieux malle"></section>');
  const dessin = figure(matchMedia('(prefers-reduced-motion: reduce)').matches);
  let mot = '';

  const place = (k: Emplacement): string => {
    const p = s.portes[k];
    return `
      <div class="place">
        ${p ? `<button data-objet="${p.id}" data-grade="${p.grade}" aria-label="${OBJETS[p.id].nom}, ${GRADES[p.grade]}, porté">${vignette(p)}</button>` : `<span class="objet vide" role="img" aria-label="${EMPLACEMENTS_OBJETS[k]} : rien"></span>`}
        <small>${EMPLACEMENTS_OBJETS[k]}</small>
      </div>`;
  };

  /** Ce qui attend : d'abord ce qui peut fondre, puis du plus beau au plus simple. */
  const reserve = (): string => {
    const piles = IDS_OBJETS.flatMap((id) => s.malle[id].map((n, grade) => ({ id, grade: grade as Grade, reste: n - (estPorte(s, { id, grade: grade as Grade }) ? 1 : 0) })))
      .filter((p) => p.reste > 0)
      .map((p) => ({ ...p, fond: peutFondre(s, p) }))
      .sort((a, b) => Number(b.fond) - Number(a.fond) || b.grade - a.grade || b.reste - a.reste);
    if (!piles.length) return `<p class="rien">${portes(s).length ? M.reserveVide : M.rien}</p>`;
    return `<ul class="reserve">${piles.map((p) => `
      <li><button data-objet="${p.id}" data-grade="${p.grade}" aria-label="${OBJETS[p.id].nom}, ${GRADES[p.grade]}, ${pluriel(p.reste, 'exemplaire')} en réserve">
        ${vignette(p, `${p.reste > 1 ? `<b>×${p.reste}</b>` : ''}${p.fond ? `<i class="fonte">${ETINCELLE}</i>` : ''}`)}
      </button></li>`).join('')}</ul>`;
  };

  const peindre = (): void => {
    const n = fontesPossibles(s).length;
    const totaux = direTotaux(portes(s));
    const scene = el(`
      <div class="tenue">
        <div>${place('coiffe')}${place('habit')}</div>
        <div class="niche"></div>
        <div>${place('outil')}${place('souvenir')}</div>
      </div>`);
    scene.querySelector('.niche')!.append(dessin);
    e.replaceChildren(
      el(`<header class="tete"><h2>${M.titre}</h2><span class="puce">${ETINCELLE}${s.etincelles}</span></header>`),
      scene,
      el(`<p class="totaux">${totaux.map((x) => `<span>${x}</span>`).join('')}</p>`),
      el(`<header class="rayon"><h3>${M.reserve}</h3>${n > 1 ? `<button class="pastille" data-tout>${ETINCELLE}${M.toutFondre}</button>` : ''}</header>`),
      el(`<p class="chapeau">${mot || M.sous}</p>`),
      el(reserve()),
    );
  };

  /** Trois places, une flèche, ce que ça donnera : la fonte se comprend sans la lire. */
  const fonte = (p: Piece): string => {
    if (p.grade === GRADE_MAX) return `<p class="note">${M.sommet}</p>`;
    const n = Math.min(PAR_FONTE, s.malle[p.id][p.grade]);
    const suite = { id: p.id, grade: (p.grade + 1) as Grade };
    const legende = estRevenu(s, 'fondeur') ? M.pareils(s.malle[p.id][p.grade], PAR_FONTE, GRADES[suite.grade]!) : M.sansFondeur(HABITANTS.fondeur.retour - s.lampes);
    return `
      <div class="fusion ${estRevenu(s, 'fondeur') ? '' : 'fermee'}">
        ${Array.from({ length: PAR_FONTE }, (_, i) => (i < n ? vignette(p) : `<span class="objet vide g${p.grade}">${ICONES_OBJETS[p.id]}</span>`)).join('')}
        ${estRevenu(s, 'fondeur') ? FLECHE : CADENAS}
        ${vignette(suite)}
        <small>${legende}</small>
      </div>`;
  };

  const fiche = (p: Piece, neuf: boolean): string => {
    const o = OBJETS[p.id];
    const prix = prixComplement(s, p);
    const geste = peutFondre(s, p) ? `<button class="principal" data-fondre>${M.fondre}</button>`
      : prix !== null ? `<button class="principal" data-fondre aria-label="${M.completer}, ${prix} étincelles" ${prix > s.etincelles ? 'disabled' : ''}>${M.completer} ${ETINCELLE}${prix}</button>`
      : '';
    return `
      <div class="fiche g${p.grade} ${neuf ? 'neuf' : ''}">
        ${vignette(p)}
        <div><h2>${o.nom}</h2><p class="rang">${EMPLACEMENTS_OBJETS[o.emplacement]} · ${GRADES[p.grade]}</p></div>
      </div>
      <ul class="effets">
        <li>${direStat(p.id, p.grade)}</li>
        <li class="${p.grade > 0 ? 'pouvoir' : 'dort'}">${p.grade > 0 ? direPouvoir(p.id, p.grade) : `${M.dort} ${minuscule(direPouvoir(p.id, 1))}`}</li>
      </ul>
      <p class="murmure">${o.texte}</p>
      ${fonte(p)}
      ${prix !== null && !peutFondre(s, p) ? `<p class="note">${M.completerSous}</p>` : ''}
      <div class="gestes">
        ${estPorte(s, p) ? `<span class="acquis">${COCHE}${M.porte}</span>` : `<button class="second" data-porter>${M.porter}</button>`}
        ${geste}
      </div>`;
  };

  const ouvrir = (depart: Piece, neuf = false): void => {
    let p = depart;
    const f = ouvrirFeuille(OBJETS[p.id].nom, 'objet-ouvert', fiche(p, neuf));
    f.addEventListener('click', (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('button');
      if (!b || !feuilleOuverte()) return;
      let fait: Piece | null = null;
      if ('porter' in b.dataset) actions.porter(p);
      else if ('fondre' in b.dataset) fait = actions.fondre(p);
      else return;
      if (fait) p = fait;
      mot = '';
      peindre();
      e.classList.add('sans-entree');
      repeindreFeuille(fiche(p, fait !== null));
    });
  };

  e.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.objet) return ouvrir({ id: b.dataset.objet as Piece['id'], grade: Number(b.dataset.grade) as Grade });
    if (!('tout' in b.dataset)) return;
    const faits = actions.toutFondre();
    mot = M.fondus(faits.length);
    const haut = e.scrollTop;
    peindre();
    e.classList.add('sans-entree');
    e.scrollTop = haut;
    for (const x of e.querySelectorAll<HTMLElement>('[data-objet]')) {
      if (faits.some((f) => memePiece(f, { id: x.dataset.objet as Piece['id'], grade: Number(x.dataset.grade) as Grade }))) x.classList.add('neuf');
    }
  });
  peindre();
  return e;
}

// ───────────────────────── la cité ─────────────────────────

export function ecranCite(s: Sauvegarde, actions: ActionsCite, malle: () => void): HTMLElement {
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
    if (!estRevenu(s, id)) {
      return `<li class="absent">${FENETRE_NOIRE}<div><h3>${C.absent}</h3><p>${C.reviendra(h.retour - s.lampes)}</p></div></li>`;
    }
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
          ${d ? `
          <div class="demande">
            ${imageDon(d.don)}
            <div>
              <p>${d.texte}</p>
              ${d.but > 1 && !prete ? `<div class="avance"><span class="mesure" role="meter" aria-valuenow="${fait}" aria-valuemax="${d.but}" aria-label="${d.texte}"><i style="--p:${fait / d.but}"></i></span><span class="compte">${fait} / ${d.but}</span></div>` : ''}
              <small>${prete ? `${COCHE}${C.tenu}` : nomDon(d.don)}</small>
            </div>
            ${prete ? `<button class="principal" data-remettre="${id}">${C.recevoir}</button>` : ''}
          </div>` : ''}
          ${id === 'fondeur' ? `<button class="second ${fontesPossibles(s).length ? 'pret' : ''}" data-malle>${C.fondre}</button>` : ''}
          ${id === 'veuve' ? presages() : ''}
        </div>
      </li>`;
  };

  /** Où en est le chemin vers cette silhouette, depuis la précédente. */
  const part = (id: IdMonument): number => {
    const avant = IDS_MONUMENTS[IDS_MONUMENTS.indexOf(id) - 1];
    const depuis = avant ? MONUMENTS[avant].lampes : 0;
    return (s.lampes - depuis) / (MONUMENTS[id].lampes - depuis);
  };

  /** Trois choses à regarder de près : le ciel, le carnet, le vitrail. */
  const pages = (): string => {
    const page = (k: keyof typeof PAGES, n: number, sur: number, appelle: boolean, fermee = false): string => `
      <li><button class="page ${appelle ? 'appelle' : ''}" data-page="${k}" aria-label="${TEXTES[k].titre}, ${n} sur ${sur}${appelle ? `, ${TEXTES.onglets.appelle}` : ''}">
        ${PAGES[k]}<b>${TEXTES[k].court}</b><small>${fermee ? CADENAS : `${n} / ${sur}`}</small>
      </button></li>`;
    return `<ul class="pages">
      ${page('ciel', s.etoiles.length, NOMBRE_ETOILES, s.etoiles.length > s.etoilesVues)}
      ${page('carnet', Object.keys(s.carnet).length, CARNET.length, false)}
      ${page('vitrail', s.vitrail.length, VERRES.length, peutPoser(s), !vitrailOuvert(s))}
    </ul>`;
  };

  const peindre = (): void => {
    const suivant = prochainMonument(s);
    const allumes = IDS_MONUMENTS.filter((id) => monumentAllume(s, id)).length;
    const m = suivant && MONUMENTS[suivant];
    e.replaceChildren(
      el(`<header class="tete"><h2>${C.titre}</h2><span class="puce" aria-label="${C.lampes(s.lampes)}">${LAMPE}${s.lampes}</span></header>`),
      el(`
        <div class="plan">
          <div class="horizon">
            <p>${m ? `<strong>${m.nom}</strong> ${C.dans(m.lampes - s.lampes)}` : C.tout}</p>
            <span class="frise" role="img" aria-label="${C.silhouettes(allumes, IDS_MONUMENTS.length)}">${IDS_MONUMENTS.map((id, i) => i < allumes ? '<i class="pris"></i>' : id === suivant ? `<i class="encours" style="--p:${part(id)}"></i>` : '<i></i>').join('')}</span>
          </div>
          <ul class="gens"><li class="rang-pages">${pages()}</li>${monumentsPrets(s).map(monument).join('')}${IDS_HABITANTS.map(habitant).join('')}</ul>
        </div>`),
    );
  };

  const repeindre = (): void => {
    const haut = e.querySelector('.gens')!.scrollTop;
    peindre();
    e.classList.add('sans-entree');
    e.querySelector('.gens')!.scrollTop = haut;
  };
  e.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if ('malle' in b.dataset) return malle();
    if (b.dataset.page) {
      ({ ciel: () => ouvrirCiel(s, actions), carnet: () => ouvrirCarnet(s, actions), vitrail: () => ouvrirVitrail(s, actions, repeindre) })[b.dataset.page as keyof typeof PAGES]();
      return repeindre();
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
