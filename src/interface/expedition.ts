import { ARMES } from '../donnees/armes';
import { BUTS } from '../donnees/buts';
import type { TypeEnnemi } from '../donnees/ennemis';
import { estHalte, FICHES_PRIX, HALTES, RANG_FINAL, RANGS, REPOS, type Noeud } from '../donnees/expedition';
import { LETTRES } from '../donnees/lettres';
import { direPouvoir, direStat, EMPLACEMENTS_OBJETS, GRADES, OBJETS, type Piece } from '../donnees/objets';
import { PERSONNAGES } from '../donnees/personnages';
import { PRESAGES } from '../donnees/presages';
import { QUARTIERS } from '../donnees/quartier';
import { GRANDS, TEXTES } from '../donnees/textes';
import { accessibles, etapeIci, lettresLues, objetPromis, quantite, vieDuRepos, type Expedition, type Retour } from '../moteur/expedition';
import type { Partie } from '../moteur/partie';
import type { Sauvegarde } from '../sauvegarde';
import { BUSTES, CARTE_VILLE, CHANGER, CHEVRON, COEUR, ECLAT, FILET, HORLOGE, ICONES, ICONES_BUTS, ICONES_HALTES, ICONES_PRIX, LETTRE, LUCIOLE, MEDAILLE, OMBRE, RUDE } from './icones';
import type { Gains } from './interface';
import { direNouvelles } from './nouvelles';
import { vignette } from './objets';
import { duree, el, insecable } from './outils';
import { VIGNETTES } from './vignettes';

/* L'expédition, à l'écran : la ville, le chemin tracé par-dessus, et dessous, sous le pouce, ce qu'il y a à décider maintenant. */

/** Ce que la dernière nuit a rapporté, et ce qu'elle a changé au bourg. */
export interface Passage extends Pick<Gains, 'etincelles' | 'objets' | 'etoiles' | 'pages' | 'armes' | 'quartiers' | 'buts' | 'retours'> {
  temps: number;
  ombres: number;
}

/** Où l'on en est : pas encore parti, devant la carte, chez Alice, ou au bout d'une nuit gagnée. */
export type Moment = { quoi: 'depart' } | { quoi: 'chemin' } | { quoi: 'repos' } | { quoi: 'franchie'; passage: Passage | null };

export interface ActionsExpedition {
  /** Montre l'expédition là où elle en est. */
  ouvrirExpedition(): void;
  partirEnExpedition(): void;
  /** On regarde une étape où l'on peut aller : sa rue se prépare. */
  viser(id: number): void;
  /** On y entre, ou l'on reprend celle qu'on n'avait pas finie. */
  avancer(id: number): void;
  seReposer(dormir: boolean): void;
  /** Prend ce que la nuit franchie a laissé. */
  prendre(): void;
  arreterExpedition(): void;
}

/** Ce que l'interface prête à cet écran. */
interface Prets {
  seuil(): void;
  descendre(profondeur: number): void;
  choisirArme(apres: () => void): void;
  choisirPerso(apres: () => void): void;
  montrerSac(p: Partie): void;
  portraitOmbre(toile: HTMLCanvasElement, type: TypeEnnemi, connue: boolean): void;
}

const E = TEXTES.expedition;

const gardienDe = (k: Noeud): TypeEnnemi => QUARTIERS[k.quartier!].gardien;
const nomDe = (k: Noeud): string => (estHalte(k.genre) ? HALTES[k.genre].nom : k.genre === 'gardien' ? GRANDS[gardienDe(k)]!.nom : BUTS[k.but!].nom);
const lieuDe = (k: Noeud): string => (k.quartier ? QUARTIERS[k.quartier].nom : '');
const imageDe = (k: Noeud): string => (estHalte(k.genre) ? ICONES_HALTES[k.genre] : k.genre === 'gardien' ? `<canvas data-ombre="${gardienDe(k)}"></canvas>` : ICONES_BUTS[k.but!]);

// ───────────────────────── la carte ─────────────────────────

/** Où tombe une étape dans le cadre de la carte (%) : le quai est en bas, la Nuit tout en haut. */
const place = (k: Noeud): [number, number] => [50 + k.x * 41, 100 - ((k.rang + 0.5 + k.y) * 100) / RANGS.length];
const QUAI: [number, number] = [50, 106];
const n = (v: number): number => Math.round(v * 10) / 10;
/** Un trait qui part et arrive droit : on voit d'où il vient. */
const trait = ([ax, ay]: [number, number], [bx, by]: [number, number]): string => `M${n(ax)} ${n(ay)}C${n(ax)} ${n((ay + by) / 2)} ${n(bx)} ${n((ay + by) / 2)} ${n(bx)} ${n(by)}`;

function dessinerCarte(x: Expedition): string {
  const libres = new Set(x.ici === null ? accessibles(x).map((k) => k.id) : x.prix ? [] : [x.ici]);
  const faites = new Set([...x.chemin, ...(x.prix ? [x.ici!] : [])]);
  const pas = [...x.chemin, ...(x.ici === null ? [] : [x.ici])];
  const ici = pas.at(-1);
  // ce qu'on peut encore atteindre d'ici : les étapes sont numérotées en montant, un seul passage suffit
  const encore = new Set<number>(ici === undefined ? libres : [ici]);
  for (const k of x.carte) if (encore.has(k.id)) for (const v of k.vers) encore.add(v);

  const traits: [string, string][] = [];
  const relier = (classe: string, a: [number, number], b: Noeud): void => void traits.push([classe, trait(a, place(b))]);
  for (const k of x.carte.filter((k) => k.rang === 0)) relier(pas[0] === k.id ? 'faite' : pas.length ? 'perdue' : 'libre', QUAI, k);
  for (const k of x.carte) {
    for (const v of k.vers) {
      const suivi = pas.some((id, i) => id === k.id && pas[i + 1] === v);
      relier(suivi ? 'faite' : k.id === ici ? 'libre' : encore.has(k.id) ? 'loin' : 'perdue', place(k), x.carte[v]!);
    }
  }
  const ordre = ['perdue', 'loin', 'libre', 'faite'];
  traits.sort((a, b) => ordre.indexOf(a[0]) - ordre.indexOf(b[0]));

  const etape = (k: Noeud): string => {
    const [px, py] = place(k);
    const etat = faites.has(k.id) ? 'faite' : libres.has(k.id) ? 'libre' : encore.has(k.id) ? 'loin' : 'perdue';
    const genre = estHalte(k.genre) ? 'halte' : k.genre;
    const la = k.id === ici;
    const dit = [E.etape(k.rang + 1, RANGS.length), k.genre === 'rude' ? E.rude : '', nomDe(k), lieuDe(k), k.prix ? FICHES_PRIX[k.prix].nom : '', E.etats[etat]].filter(Boolean).join(', ');
    return `
      <button class="etape ${genre} ${etat} ${la ? 'ici' : ''}" data-etape="${k.id}" style="left:${n(px)}%;top:${n(py)}%" aria-pressed="false" aria-label="${dit}">
        <span class="rondelle">${la ? `<span class="buste">${BUSTES[x.perso]}</span>` : imageDe(k)}</span>
        ${k.prix && etat !== 'faite' ? `<i>${ICONES_PRIX[k.prix]}</i>` : ''}
      </button>`;
  };
  return `
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${traits.map(([classe, d]) => `<path class="${classe}" d="${d}"/>`).join('')}</svg>
    ${x.carte.map(etape).join('')}`;
}

// ───────────────────────── ce qu'on lit d'une étape ─────────────────────────

/** Deux ou trois lignes : où l'on va, ce qu'on y fera, et ce qu'on en rapportera. */
function direEtape(k: Noeud, x: Expedition, p: Partie): string {
  if (estHalte(k.genre)) return `<p><b>${HALTES[k.genre].nom}.</b> ${HALTES[k.genre].effet}.</p>`;
  if (k.genre === 'gardien') return `<p><b>${lieuDe(k)}.</b> ${E.gardien}</p>`;
  const rude = k.presage ? PRESAGES[k.presage] : null;
  return `
    <p>${rude ? `<b class="danger">${rude.nom}, ${lieuDe(k)}.</b> ${rude.effet}.` : `<b>${lieuDe(k)}.</b> ${BUTS[k.but!].court ?? BUTS[k.but!].texte}`}</p>
    <p class="promis">${ICONES_PRIX[k.prix!]}<span>${FICHES_PRIX[k.prix!].effet(quantite(k.prix!, k, x, p.stats.vieMax))}</span></p>`;
}

/** Une étape où l'on peut aller tout de suite, en petite carte. */
const voie = (k: Noeud): string => `
  <li><button class="voie ${estHalte(k.genre) ? 'halte' : k.genre}" data-etape="${k.id}" aria-pressed="false">
    <span class="vue"><span class="gravure">${k.quartier ? VIGNETTES[k.quartier] : ''}</span><i>${imageDe(k)}</i>${k.genre === 'rude' ? `<em>${RUDE}</em>` : ''}</span>
    <strong>${nomDe(k)}</strong>
    <small>${k.prix ? `${ICONES_PRIX[k.prix]}${FICHES_PRIX[k.prix].court}` : estHalte(k.genre) ? HALTES[k.genre].court : E.dernier}</small>
  </button></li>`;

// ───────────────────────── l'écran ─────────────────────────

const profondeur = (s: Sauvegarde): string => (s.profondeurMax > 1
  ? `<div class="profondeur"><button class="rond" data-pas="-1" aria-label="${TEXTES.ou.moins}" ${s.profondeur <= 1 ? 'disabled' : ''}>−</button><span role="status">${TEXTES.profondeur(s.profondeur)}<small>${E.medaille(s.expeditions.medailles[s.perso])}</small></span><button class="rond" data-pas="1" aria-label="${TEXTES.ou.plus}" ${s.profondeur >= s.profondeurMax ? 'disabled' : ''}>+</button></div>`
  : '');

/** Avant de partir : la première fois, ce que c'est ; ensuite, ce qu'on en a déjà rapporté. Et avec qui l'on part. */
function panneauDepart(s: Sauvegarde): string {
  const { reussies, parties } = s.expeditions;
  const { nom, arme } = PERSONNAGES[s.perso];
  const mene = arme ?? s.arme;
  const images = [CARTE_VILLE, ICONES[mene], LUCIOLE];
  return `
    ${reussies
      ? `<p class="palmares"><span>${MEDAILLE}${E.reussies(reussies)}</span><span>${LETTRE}${E.lettresLues(lettresLues(s), LETTRES.length)}</span></p>`
      : parties ? `<p class="parole">${E.but}</p>`
      : `<ul class="regles">${E.regles.map((r, i) => `<li><span class="tuile">${images[i]!}</span><p><b>${r.titre}</b>${r.texte}</p></li>`).join('')}</ul>`}
    <div class="equipage">
      <button class="porteur" data-qui aria-label="${TEXTES.qui.changer(nom)}"><span class="buste">${BUSTES[s.perso]}</span><i>${CHANGER}</i></button>
      <button class="mene" ${arme ? 'data-qui' : 'data-armes'} aria-label="${arme ? TEXTES.qui.arme(ARMES[mene].nom) : TEXTES.changerArme(ARMES[mene].nom)}"><span class="tuile">${ICONES[mene]}</span><span><strong>${nom}</strong><small>${ARMES[mene].nom}</small></span>${arme ? '' : CHANGER}</button>
    </div>
    ${profondeur(s)}
    <button class="principal" data-partir>${E.partir}</button>`;
}

function panneauChemin(x: Expedition): string {
  const voies = x.ici === null ? accessibles(x) : [etapeIci(x)!];
  return `
    <ul class="voies">${voies.map(voie).join('')}</ul>
    <div class="dit" role="status"></div>
    <button class="principal" data-aller></button>`;
}

function panneauRepos(p: Partie): string {
  const { dormir, veiller } = REPOS;
  const choix = (id: string, image: string, nom: string, effet: string): string => `<button class="option" data-${id}><span class="tuile">${image}</span><span><strong>${nom}</strong><small>${effet}</small></span></button>`;
  return `
    <p class="parole">${HALTES.repos.texte}</p>
    <div class="options">
      ${choix('dormir', ICONES_HALTES.repos, dormir.nom, dormir.effet(Math.min(vieDuRepos(p), Math.ceil(p.stats.vieMax - p.vie))))}
      ${choix('veiller', ICONES_PRIX.coffre, veiller.nom, veiller.effet)}
    </div>`;
}

function panneauFranchie(x: Expedition, s: Sauvegarde, p: Partie, passage: Passage | null): string {
  const F = E.franchie;
  const k = etapeIci(x)!;
  const prix = k.prix!;
  const objet = objetPromis(x, s);
  const ligne = (image: string, nom: string, v: string | number): string => `<li aria-label="${nom} : ${v}">${image}<b>${v}</b></li>`;
  return `
    <h3>${F.titre}</h3>
    ${passage ? `
      <ul class="releve">${ligne(HORLOGE, TEXTES.bilan.temps, duree(passage.temps))}${ligne(OMBRE, TEXTES.bilan.ombres, passage.ombres)}${ligne(LUCIOLE, TEXTES.atelier.monnaie, `+${passage.etincelles}`)}</ul>
      ${direNouvelles(passage).map((t) => `<p class="nouvelle">${t}</p>`).join('')}
      ${passage.objets.length ? `<div class="seuil-laisse"><small>${TEXTES.seuilLaisse}</small><div>${passage.objets.map((o) => vignette(o)).join('')}</div></div>` : ''}`
      : `<p class="parole">${F.phrases[k.rang % F.phrases.length]}</p>`}
    <div class="laisse">${objet ? vignette(objet) : `<span class="tuile">${ICONES_PRIX[prix]}</span>`}<p><small>${E.laisse}</small><b>${objet ? OBJETS[objet.id].nom : FICHES_PRIX[prix].nom}</b>${objet ? `${GRADES[objet.grade]}. ${direStat(objet.id, objet.grade)}` : FICHES_PRIX[prix].effet(quantite(prix, k, x, p.stats.vieMax))}</p></div>
    <button class="principal" data-prendre>${prix === 'coffre' ? F.ouvrir : F.prendre}</button>`;
}

/** `p` : ce qu'on a sur soi. */
export function ecranExpedition(s: Sauvegarde, p: Partie, moment: Moment, actions: ActionsExpedition & Prets): HTMLElement {
  const x = s.expedition;
  const { quoi } = moment;
  const panneau = (): string => (!x || quoi === 'depart' ? panneauDepart(s) : quoi === 'repos' ? panneauRepos(p) : quoi === 'franchie' ? panneauFranchie(x, s, p, moment.passage) : panneauChemin(x));
  const titre = x ? E.etape(Math.min(RANG_FINAL + 1, x.chemin.length + 1), RANGS.length) : E.titre;
  const e = el(`
    <section class="ecran expedition ${quoi}">
      <header class="tete">
        <button class="rond" data-seuil aria-label="${E.retour}">${CHEVRON}</button>
        <h2>${titre}</h2>
        ${x?.bagage ? `<span class="puce sante" aria-label="${E.vie(Math.ceil(p.vie), p.stats.vieMax)}">${COEUR}${Math.ceil(p.vie)}<small>/ ${p.stats.vieMax}</small></span><button class="rond" data-sac aria-label="${E.porte}">${ICONES[p.armeDeDepart]}</button>` : ''}
      </header>
      <div class="ville">${x ? dessinerCarte(x) : ''}</div>
      <div class="pied">${panneau()}</div>
    </section>`);

  // ceux qui attendent tout en haut se montrent, même à qui ne les a jamais croisés : on choisit son chemin en sachant vers qui il mène
  for (const t of e.querySelectorAll<HTMLCanvasElement>('[data-ombre]')) actions.portraitOmbre(t, t.dataset.ombre as TypeEnnemi, true);

  /** L'étape qu'on regarde. On peut regarder plus haut, pour prévoir : on ne peut pas y aller. */
  let visee: number | null = null;
  const regarder = (id: number): void => {
    if (!x || quoi !== 'chemin') return;
    visee = id;
    const libre = id === x.ici || accessibles(x).some((k) => k.id === id);
    for (const b of e.querySelectorAll<HTMLElement>('[data-etape]')) b.setAttribute('aria-pressed', String(b.dataset.etape === String(id)));
    e.querySelector('.dit')!.innerHTML = insecable(direEtape(x.carte[id]!, x, p));
    const b = e.querySelector<HTMLButtonElement>('[data-aller]')!;
    b.disabled = !libre;
    b.textContent = !libre ? E.loin : x.ici === null ? E.aller : E.reprendre;
    if (libre) actions.viser(id);
  };
  if (x && quoi === 'chemin') {
    const voies = x.ici === null ? accessibles(x) : [etapeIci(x)!];
    if (voies.length === 1) regarder(voies[0]!.id);
    else {
      const b = e.querySelector<HTMLButtonElement>('[data-aller]')!;
      b.disabled = true;
      b.textContent = E.choisir;
      e.querySelector('.dit')!.innerHTML = insecable(`<p>${E.conseil}</p>`);
    }
  }

  const repeindre = (): void => {
    e.querySelector('.pied')!.innerHTML = insecable(panneau());
  };
  e.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    const d = b.dataset;
    if (d.etape !== undefined) regarder(Number(d.etape));
    else if ('seuil' in d) actions.seuil();
    else if ('sac' in d) actions.montrerSac(p);
    else if ('aller' in d && visee !== null) actions.avancer(visee);
    else if ('partir' in d) actions.partirEnExpedition();
    else if ('qui' in d) actions.choisirPerso(repeindre);
    else if ('armes' in d) actions.choisirArme(repeindre);
    else if (d.pas) {
      actions.descendre(s.profondeur + Number(d.pas));
      repeindre();
      e.querySelector<HTMLElement>(`[data-pas="${d.pas}"]`)?.focus({ preventScroll: true });
    } else if ('dormir' in d) actions.seReposer(true);
    else if ('veiller' in d) actions.seReposer(false);
    else if ('prendre' in d) actions.prendre();
  });
  return e;
}

// ───────────────────────── le bout du chemin ─────────────────────────

/** Trois objets tout en haut : un seul te suivra. */
export function ecranButin(pieces: readonly Piece[], garder: (i: number) => void): HTMLElement {
  const carte = (o: Piece, i: number): string => `
    <button class="carte objet-trouve g${o.grade}" data-i="${i}">
      <span class="tuile">${vignette(o)}</span>
      <span class="texte">
        <span class="ligne"><small class="famille">${GRADES[o.grade]} · ${EMPLACEMENTS_OBJETS[OBJETS[o.id].emplacement][0]}</small></span>
        <strong>${OBJETS[o.id].nom}</strong>
        <span class="effet">${direStat(o.id, o.grade)}</span>
        ${o.grade > 0 ? `<span class="effet pouvoir">${direPouvoir(o.id, o.grade)}</span>` : ''}
      </span>
    </button>`;
  const e = el(`
    <section class="ecran choix butin">
      <header><h2>${E.butin.titre}</h2><p>${E.butin.sous}</p></header>
      <div class="cartes">${pieces.map(carte).join('')}</div>
    </section>`);
  const ouvert = performance.now();
  e.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('[data-i]');
    if (b && performance.now() - ouvert > 320) garder(Number(b.dataset.i));
  }, { capture: false });
  return e;
}

/** L'expédition refermée : ce qu'elle a été, et ce qu'elle laisse. */
export interface Bout {
  x: Expedition;
  retour: Retour;
  passage: Passage | null;
  /** Rentré de lui-même, sans être tombé. */
  rentre: boolean;
}

export function ecranRetour({ x, retour, passage, rentre }: Bout, actions: { seuil(): void; ouvrirExpedition(): void }): HTMLElement {
  const F = E.fin;
  const b = x.bilan;
  const { reussie } = retour;
  const [titre, phrase] = reussie ? [F.reussie, F.reussiePhrase] : rentre ? [F.rentre, F.rentrePhrase] : [F.chute, F.chutePhrase];
  const lettre = retour.lettre === null ? null : LETTRES[retour.lettre]!;
  const nouvelles = [...(retour.profondeur ? [TEXTES.profondeurOuverte] : []), ...(passage ? direNouvelles(passage) : [])];
  const e = el(`
    <section class="ecran voile fin retour ${reussie ? 'victoire' : ''}">
      <h2>${titre}</h2>
      <div class="filet">${FILET}</div>
      <p class="phrase">${phrase}</p>
      <dl class="bilan">
        <div><dt>${F.etapes}</dt><dd>${x.chemin.length} / ${RANGS.length}</dd></div>
        <div><dt>${TEXTES.bilan.lampes}</dt><dd>${b.lampes}</dd></div>
        <div><dt>${TEXTES.bilan.temps}</dt><dd>${duree(b.temps)}</dd></div>
        <div><dt>${TEXTES.bilan.ombres}</dt><dd>${b.ombres}</dd></div>
      </dl>
      <div class="recolte">
        <p class="gain">${LUCIOLE}<strong>+${b.etincelles}</strong> ${TEXTES.bilan.etincelles(b.etincelles)}</p>
        ${b.objets.length ? `<div class="seuil-laisse"><small>${TEXTES.seuilLaisse}</small><div>${b.objets.map((o) => vignette(o)).join('')}</div></div>` : ''}
        ${retour.medaille ? `<div class="decouverte medaille-gagnee"><span class="tuile">${MEDAILLE}</span><p><b>${E.record(x.profondeur)}</b>${E.recordDe(PERSONNAGES[x.perso].nom)}</p></div>` : ''}
        ${lettre ? `<div class="decouverte lettre"><span class="tuile">${LETTRE}</span><p><small>${E.lettre}</small><b>${lettre.a}</b><span class="parole">${lettre.texte}</span><em>${lettre.de}</em></p></div>` : ''}
        ${nouvelles.map((t) => `<p class="nouvelle">${t}</p>`).join('')}
      </div>
      <div class="actions">
        <button class="principal" data-seuil>${TEXTES.retour}</button>
        <button class="second" data-repartir>${ECLAT}${F.repartir}</button>
      </div>
    </section>`);
  e.querySelector('[data-seuil]')!.addEventListener('click', () => actions.seuil());
  e.querySelector('[data-repartir]')!.addEventListener('click', () => actions.ouvrirExpedition());
  return e;
}
