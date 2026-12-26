import { HALTES, RANGS } from '../donnees/expedition';
import { ACCORDS, type IdAccord } from '../donnees/accords';
import { aVenir, estAmelioration, estArme, estFelee, estOffre, estSavoir, lireCarte, nomPorte, placesDArmes, type IdAmelioration, type IdCarte } from '../donnees/ameliorations';
import { ARMES, EMPLACEMENTS, IDS_ARMES, NIVEAU_EVOLUE, NIVEAU_MAX_ARME, type IdArme } from '../donnees/armes';
import { BUTS, IDS_BUTS, type IdBut } from '../donnees/buts';
import type { TypeEnnemi } from '../donnees/ennemis';
import { FELEES } from '../donnees/felees';
import { JOUEUR } from '../donnees/lampiste';
import { IDS_PASSIFS, PASSIFS } from '../donnees/passifs';
import { IDS_TALENTS, prixTalent, TALENTS, type IdTalent } from '../donnees/talents';
import { HABITANTS, IDS_HABITANTS, IDS_MONUMENTS, MONUMENTS, type IdHabitant } from '../donnees/cite';
import { IDS_EMPLACEMENTS, type Emplacement, type IdObjet, type Piece } from '../donnees/objets';
import { IDS_PERSOS, PERSONNAGES, SAVOIRS, type IdPerso } from '../donnees/personnages';
import { PRESAGES } from '../donnees/presages';
import { IDS_QUARTIERS, QUARTIERS, type IdLieu, type IdQuartier } from '../donnees/quartier';
import { GRANDS, INDICES, TEXTES, type IdIndice } from '../donnees/textes';
import { VERRES } from '../donnees/vitrail';
import { armeOuverte, avanceeDe, butNeuf, butOuvert, butsOuverts, citeAppelle, decouvertes, demandeDe, demandePrete, derniereOuverte, estRevenu, lampesManquantes, lieuOuvert, malleAppelle, monumentsPrets, persoOuvert, persosOuverts, peutPoser, porteurDe, prochainMonument, quartierAvant, quartierNeuf, quartierOuvert, quartiersOuverts, quiConfie, recueilAppelle, sansAube, vitrailOuvert } from '../moteur/cite';
import { expeditionOuverte } from '../moteur/expedition';
import type { Partie } from '../moteur/partie';
import type { Sauvegarde } from '../sauvegarde';
import { ouvrirVitrail, type ActionsPages } from './pages';
import { ecranCite, type ActionsCite } from './cite';
import { ecranButin, ecranExpedition, ecranRetour, type ActionsExpedition, type Bout, type Moment } from './expedition';
import { suivreLeDoigt } from './gestes';
import { boutonPlace, ecranMalle, type ActionsMalle } from './malle';
import { direNouvelles, direTrouvailles } from './nouvelles';
import { ouvrirPlace, vignette } from './objets';
import { ecranRecueil } from './recueil';
import { fermerFeuille, ouvrirFeuille, repeindreFeuille } from './feuille';
import { copierDepuis, ouvrirReglages, type ActionsReglages } from './reglages';
import { sceneAccord, sceneCoffret, sceneEvolution } from './scenes';
import { CADENAS, CARTE_VILLE, CHANGER, CHEVRON, COCHE, COEUR, ECHELON, ECLAT, FILET, HAUSSE, HORLOGE, ICONES, ICONES_ACCORDS, ICONES_BUTS, ICONES_EVOLUES, ICONES_FELEES, ICONES_OFFRES, ICONES_SAVOIRS, ICONES_TALENTS, BUSTES, REVERBERE, LUCIOLE, LUNE, OMBRE, ONGLETS, PAUSE, REGLAGES, SON_NON, SON_OUI, VITRAIL } from './icones';
import { duree, el, insecable, minuscule } from './outils';
import { VIGNETTES } from './vignettes';

/** Les armes que des lampes rallumées ouvrent, dans l'ordre. */
const PAR_LAMPES = IDS_ARMES.filter((id) => ARMES[id].depart !== undefined);

/** Où en est ce qu'un habitant demande : une phrase, une jauge, un compte. */
export const suivi = (id: IdHabitant, progres: number, but: number, texte: string): string => `
  <li>
    <p><b>${HABITANTS[id].nom}</b>\u00a0: ${minuscule(texte)}</p>
    ${but > 1 ? `<span class="compte">${progres} / ${but}</span><span class="mesure" role="meter" aria-valuenow="${progres}" aria-valuemax="${but}" aria-label="${texte}"><i style="--p:${progres / but}"></i></span>` : ''}
  </li>`;

/** Les quartiers qui attendent encore leur première aube, en une phrase. */
const manqueAubes = (s: Sauvegarde): string => TEXTES.derniere.aubes(sansAube(s).map((id) => minuscule(QUARTIERS[id].nom)));

/** Ce qu'on regarde entre deux nuits : cela décide du cadrage de la ville. */
export type Vue = 'premier' | 'seuil' | 'cite' | 'expedition' | 'finale';

/** Les cinq lieux entre deux nuits, de gauche à droite. Le départ est au milieu ; on passe de l'un à l'autre en glissant. */
const LIEUX = ['atelier', 'malle', 'seuil', 'cite', 'recueil'] as const;
export type Lieu = (typeof LIEUX)[number];

/** Ce qu'une nuit vient de changer pour les suivantes. */
export interface Gains {
  etincelles: number;
  armes: IdArme[];
  profondeur: boolean;
  /** Les quartiers que cette nuit a rouverts, et les nuits qu'on peut maintenant choisir. */
  quartiers: IdQuartier[];
  buts: IdBut[];
  /** On peut désormais partir en expédition. */
  expedition: boolean;
  objets: Piece[];
  /** Parmi eux, ceux que cette aube donne pour la première fois. */
  gages: IdObjet[];
  /** Les armes et les objets qu'on pourra désormais trouver en chemin. */
  chemin: IdAmelioration[];
  /** Habitants dont la demande a avancé, et ce qui vient de changer dans la ville. */
  avances: IdHabitant[];
  retours: IdHabitant[];
  /** Étoiles remises dans le ciel, pages ouvertes au carnet. */
  etoiles: number[];
  pages: TypeEnnemi[];
}

/** Ce que laisse une nuit blanche. */
export interface Restee extends Pick<Gains, 'etincelles' | 'etoiles' | 'pages'> {
  temps: number;
  record: number;
  neuf: boolean;
}

export interface Actions extends ActionsCite, ActionsMalle, ActionsPages, ActionsExpedition, Pick<ActionsReglages, 'regler' | 'reprendrePartie'> {
  mesurer(): void;
  arreterMesure(): void;
  regarder(vue: Vue): void;
  jouer(): void;
  pause(): void;
  reprendre(): void;
  abandonner(): void;
  /** Après l'aube, la nuit blanche. */
  rester(): void;
  seuil(): void;
  choisir(id: IdCarte): void;
  /** Passer son chemin devant le marchand. */
  refuser(): void;
  relancer(): void;
  /** Ce qu'on prépare au seuil. */
  prendreArme(id: IdArme): void;
  descendre(profondeur: number): void;
  allerA(id: IdLieu): void;
  prendreBut(id: IdBut): void;
  apprendre(id: IdTalent): boolean;
  basculerSon(): boolean;
}

/** Fait monter le gain sous les yeux, une étincelle après l'autre. */
function compter(e: HTMLElement, n: number): void {
  const debut = performance.now() + 450;
  const pas = (): void => {
    const t = Math.min(1, Math.max(0, (performance.now() - debut) / 900));
    e.textContent = `+${Math.round(n * (1 - (1 - t) ** 2))}`;
    if (t < 1 && e.isConnected) requestAnimationFrame(pas);
  };
  pas();
}

export class Interface {
  private readonly hud: HTMLElement;
  private readonly vie: HTMLElement;
  private readonly cire: HTMLElement;
  private readonly lampes: HTMLElement;
  private readonly minuteur: HTMLElement;
  private readonly gardien: HTMLElement;
  private readonly indice: HTMLElement;
  private readonly lieu: HTMLElement;
  private readonly onglets: HTMLElement;
  private readonly medaille: HTMLElement;
  private ecran: HTMLElement | null = null;
  private ici: Lieu | null = null;
  /** Où le doigt a laissé l'écran quand il a tourné la page (px). */
  private laisse = 0;
  private dernier = { v: -1, c: -1, n: -1, l: -1, t: -1, g: -1, basse: false, ferme: false };
  private finIndice = 0;
  private finLieu = 0;
  private file: { texte: string; conseil: boolean }[] = [];
  /** Cartes déjà prises dans le coffret ouvert. */
  private flammesPrises = 0;
  /** Horloge propre : elle s'arrête pendant les pauses et les choix. */
  private horloge = 0;

  constructor(private readonly racine: HTMLElement, private readonly actions: Actions, private readonly save: Sauvegarde) {
    this.hud = el(`
      <div class="hud" hidden>
        <div class="medaille" role="status"><b></b></div>
        <div class="jauges">
          <div class="jauge vie" role="meter" aria-label="Vie" aria-valuemin="0"><div><i></i></div>${COEUR}<b></b></div>
          <div class="jauge cire" role="meter" aria-label="Gouttes avant le prochain niveau, en pour cent" aria-valuemin="0" aria-valuemax="100"><div><i></i></div></div>
          <div class="sous"><span class="lampes"></span><span class="minuteur"></span></div>
        </div>
        <button class="rond" data-pause aria-label="Pause">${PAUSE}</button>
        <div class="gardien" role="meter" aria-valuemin="0" aria-valuemax="100" hidden><b></b><div><i></i></div></div>
      </div>`);
    this.medaille = this.hud.querySelector('.medaille')!;
    this.vie = this.hud.querySelector('.vie')!;
    this.cire = this.hud.querySelector('.cire')!;
    this.lampes = this.hud.querySelector('.lampes')!;
    this.minuteur = this.hud.querySelector('.minuteur')!;
    this.gardien = this.hud.querySelector('.gardien')!;
    this.indice = el('<p class="indice" role="status"></p>');
    this.lieu = el('<div class="lieu" role="status"></div>');
    this.onglets = el(`
      <nav class="onglets" aria-label="${TEXTES.onglets.nom}" hidden>
        ${LIEUX.map((k) => `<button data-onglet="${k}">${ONGLETS[k]}<span>${TEXTES.onglets[k]}</span></button>`).join('')}
      </nav>`);
    racine.append(this.hud, this.lieu, this.indice, this.onglets);
    this.onglets.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-onglet]');
      if (b && !b.hasAttribute('aria-current')) this.aller(b.dataset.onglet as Lieu);
    });
    this.hud.querySelector('[data-pause]')!.addEventListener('click', () => actions.pause());
    racine.addEventListener('click', (e) => {
      if ((e.target as Element).closest('[data-son]')) this.changerSon();
      if ((e.target as Element).closest('[data-reglages]')) {
        const { regler, reprendrePartie, mesurer } = this.actions;
        ouvrirReglages(this.save, { regler, reprendrePartie, mesurer: this.hud.hidden ? mesurer : undefined });
      }
      this.signaler(); // un achat, une fonte ou un merci peut éteindre un signal
    });
  }

  /** Coupe ou remet le son, et repeint les boutons qui le montrent. */
  changerSon(): void {
    const actif = this.actions.basculerSon();
    document.querySelectorAll<HTMLElement>('[data-son]').forEach((b) => this.peindreSon(b, actif));
  }

  private boutonSon(): string {
    const s = this.save.son;
    return `<span class="ronds"><button class="rond" data-son aria-label="${s ? TEXTES.son.actif : TEXTES.son.coupe}">${s ? SON_OUI : SON_NON}</button><button class="rond" data-reglages aria-label="${TEXTES.reglages.titre}">${REGLAGES}</button></span>`;
  }

  private peindreSon(b: HTMLElement, actif: boolean): void {
    b.innerHTML = actif ? SON_OUI : SON_NON;
    b.setAttribute('aria-label', actif ? TEXTES.son.actif : TEXTES.son.coupe);
  }

  private montrer(e: HTMLElement, lieu?: Lieu): void {
    const avant = this.ecran;
    const sens = lieu && this.ici ? Math.sign(LIEUX.indexOf(lieu) - LIEUX.indexOf(this.ici)) : 0;
    const tourne = avant !== null && sens !== 0 && !document.documentElement.hasAttribute('data-calme');
    if (tourne) this.ecran = null; // il part tout seul
    this.fermer();
    if (tourne) this.tourner(avant, e, sens);
    this.laisse = 0;
    this.ecran = e;
    this.ici = lieu ?? null;
    this.racine.dataset.ecran = '';
    this.onglets.hidden = !lieu;
    if (lieu) {
      for (const b of this.onglets.querySelectorAll<HTMLElement>('[data-onglet]')) {
        if (b.dataset.onglet === lieu) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      }
      this.signaler();
      this.feuilleter(e, lieu);
    }
    this.racine.insertBefore(e, this.onglets);
  }

  /** L'écran quitté s'en va d'un côté pendant que l'autre arrive, à partir de là où le doigt l'a laissé. */
  private tourner(avant: HTMLElement, e: HTMLElement, sens: number): void {
    avant.inert = true;
    avant.setAttribute('aria-hidden', 'true');
    avant.classList.remove('arrive', 'glisse');
    avant.classList.add('part');
    void avant.offsetWidth; // la transition part de la position actuelle
    avant.style.translate = `${-100 * sens}% 0`;
    e.style.setProperty('--de', `calc(${100 * sens}% + ${this.laisse}px)`);
    e.classList.add('arrive');
    setTimeout(() => avant.remove(), 300);
  }

  /** Glisser de côté mène au lieu voisin. */
  private feuilleter(e: HTMLElement, lieu: Lieu): void {
    const i = LIEUX.indexOf(lieu);
    const voisin = (dx: number): Lieu | undefined => LIEUX[i - Math.sign(dx)];
    suivreLeDoigt(e, {
      saisir: (dx, dy) => {
        if (Math.abs(dx) < Math.abs(dy) * 1.2) return false;
        e.classList.add('glisse');
        return true;
      },
      suivre: (dx) => {
        // au bout de la rangée, rien à tourner : l'écran résiste
        this.laisse = voisin(dx) ? dx : dx * 0.18;
        e.style.translate = `${this.laisse}px 0`;
      },
      lacher: (dx, _, vx) => {
        const vers = voisin(dx);
        const elan = Math.abs(vx) > 0.3 && Math.sign(vx) === Math.sign(dx);
        if (vers && (elan || (Math.abs(dx) > e.clientWidth * 0.3 && vx * dx >= 0))) return this.aller(vers);
        this.laisse = 0;
        e.classList.remove('glisse');
        e.style.translate = '';
      },
    });
  }

  /** Le jeu est tombé. On le dit, et on propose la seule chose utile. */
  montrerPanne(nuit: boolean): void {
    const P = TEXTES.panne;
    const e = el(`
      <section class="ecran voile">
        <div class="panneau">
          <header class="tete"><h2>${P.titre}</h2></header>
          <p class="note">${nuit ? P.nuit : P.phrase}</p>
          <div class="actions"><button class="principal" data-relancer>${P.relancer}</button></div>
        </div>
      </section>`);
    e.querySelector('[data-relancer]')!.addEventListener('click', () => location.reload());
    this.hud.hidden = true;
    this.effacerIndices();
    this.montrer(e);
  }

  fermer(): void {
    fermerFeuille(false);
    this.ecran?.remove();
    this.ecran = null;
    this.ici = null;
    this.onglets.hidden = true;
    delete this.racine.dataset.ecran;
  }

  aller(lieu: Lieu): void {
    ({ seuil: () => this.montrerSeuil(), atelier: () => this.montrerAtelier(), malle: () => this.montrerMalle(), cite: () => this.montrerCite(), recueil: () => this.montrerRecueil() })[lieu]();
  }

  /** Une braise sur l'onglet où quelque chose attend. */
  private signaler(): void {
    if (this.onglets.hidden) return;
    const s = this.save;
    const appelle: Record<Lieu, boolean> = {
      seuil: false,
      atelier: IDS_TALENTS.some((id) => (prixTalent(id, s.talents) ?? Infinity) <= s.etincelles),
      malle: malleAppelle(s),
      cite: citeAppelle(s),
      recueil: recueilAppelle(s),
    };
    for (const b of this.onglets.querySelectorAll<HTMLElement>('[data-onglet]')) {
      const k = b.dataset.onglet as Lieu;
      b.classList.toggle('appelle', appelle[k]);
      b.setAttribute('aria-label', appelle[k] ? `${TEXTES.onglets[k]}, ${TEXTES.onglets.appelle}` : TEXTES.onglets[k]);
    }
  }

  // ───────── écrans ─────────

  montrerSeuil(): void {
    const s = this.save;
    const premier = s.nuits === 0;
    const e = el(premier
      ? `
      <section class="ecran seuil premier">
        <header class="tete">${this.boutonSon()}</header>
        <h1 aria-label="${TEXTES.titre}">Noct<em>ambre</em></h1>
        <div class="pied">
          <p class="accroche">${TEXTES.accroche.join('<br>')}</p>
          <button class="principal" data-jouer>${TEXTES.jouer}</button>
        </div>
      </section>`
      : `
      <section class="ecran seuil">
        <header class="tete">
          <span class="puce" role="status" aria-label="${s.etincelles} ${TEXTES.atelier.monnaie}">${LUCIOLE}${s.etincelles}</span>
          <span class="puce" aria-label="${TEXTES.cite.lampes(s.lampes)}">${REVERBERE}${s.lampes}</span>
          ${this.boutonSon()}
        </header>
        <h1>${TEXTES.titre}</h1>
        <div class="pied">
          ${this.objectif()}
          <div class="preparatifs">${this.preparatifs()}</div>
          ${expeditionOuverte(s) ? `<div class="departs"><button class="principal" data-jouer>${TEXTES.jouer}</button>${this.versExpedition()}</div>` : `<button class="principal" data-jouer>${TEXTES.jouer}</button>`}
        </div>
      </section>`);
    e.addEventListener('click', (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('button');
      if (!b) return;
      if ('jouer' in b.dataset) this.actions.jouer();
      if ('expedition' in b.dataset) this.actions.ouvrirExpedition();
      if ('armes' in b.dataset) this.montrerArmes(() => this.rafraichirPreparatifs(e));
      if ('qui' in b.dataset) this.montrerPersos(() => this.rafraichirPreparatifs(e));
      if (b.dataset.emplacement) ouvrirPlace(s, b.dataset.emplacement as Emplacement, this.actions, () => this.rafraichirPreparatifs(e));
      if ('cite' in b.dataset) this.montrerCite();
      if ('ou' in b.dataset) this.montrerQuartiers(e);
      if ('place' in b.dataset) {
        this.actions.allerA('place');
        b.outerHTML = insecable(this.objectif());
        this.rafraichirPreparatifs(e);
        e.querySelector('.destination')!.classList.add('choisie');
      }
    });
    this.hud.hidden = true;
    this.effacerIndices();
    this.actions.regarder(premier ? 'premier' : 'seuil');
    this.montrer(e, premier ? undefined : 'seuil');
  }

  /** L'autre départ : la carte. En route, il dit où l'on en est. */
  private versExpedition(): string {
    const { expedition: x, expeditions } = this.save;
    const E = TEXTES.expedition;
    const pas = x ? `${x.chemin.length + (x.prix ? 1 : 0)}/${RANGS.length}` : '';
    const appelle = x !== null || expeditions.parties === 0 || expeditions.butin.length > 0;
    return `<button class="vers-expedition ${appelle ? 'neuf' : ''}" data-expedition aria-label="${E.titre}${x ? `, ${E.enRoute(x.chemin.length, RANGS.length)}` : ''}">${CARTE_VILLE}<span>${pas || E.bouton}</span></button>`;
  }

  /** Avec quoi ouvrir la nuit. Une arme fermée dit comment l'ouvrir. */
  private montrerArmes(apres: () => void): void {
    const s = this.save;
    const ligne = (id: IdArme): string => {
      const ouverte = armeOuverte(id, s);
      return `
        <li><button class="arme" data-arme="${id}" aria-pressed="${s.arme === id}" ${ouverte ? '' : 'aria-disabled="true"'}>
          <span class="tuile">${ICONES[id]}</span>
          <span><strong>${ARMES[id].nom}</strong><small>${ouverte ? ARMES[id].effet : this.verrou(id)}</small></span>
          ${ouverte ? `<i class="choix-fait">${COCHE}</i>` : `<i class="cadenas">${CADENAS}</i>`}
        </button></li>`;
    };
    const f = ouvrirFeuille(TEXTES.depart, 'armes', `<h2>${TEXTES.depart}</h2><ul>${IDS_ARMES.map(ligne).join('')}</ul>`);
    f.addEventListener('click', (ev) => {
      const id = (ev.target as Element).closest<HTMLElement>('[data-arme]')?.dataset.arme as IdArme | undefined;
      if (!id || !armeOuverte(id, s)) return;
      this.actions.prendreArme(id);
      apres();
      fermerFeuille();
    });
  }

  /** Qui portera la lampe. On regarde quelqu'un, on lit ce qui le distingue, puis on part avec. `route` : c'est pour une expédition. */
  private montrerPersos(apres: () => void, route = false): void {
    const s = this.save;
    const Q = TEXTES.qui;
    let vu = route ? s.perso : porteurDe(s);
    const verrouille = (id: IdPerso): string => {
      if (id === 'noctambre' || persoOuvert(s, id)) return '';
      return estRevenu(s, id) ? Q.ferme(HABITANTS[id].nom) : Q.absent(HABITANTS[id].retour - s.lampes);
    };
    const tuile = (id: IdPerso): string =>
      `<li><button data-voir="${id}" aria-pressed="${vu === id}" aria-label="${PERSONNAGES[id].nom}" class="${verrouille(id) ? 'ferme' : id !== 'noctambre' && !s.aubesDe[id] ? 'neuf' : ''}"><span class="buste">${BUSTES[id]}</span>${verrouille(id) ? CADENAS : ''}</button></li>`;
    const corps = (): string => {
      const f = PERSONNAGES[vu];
      const ferme = verrouille(vu);
      const elle = vu === 'ciriere' || vu === 'veuve' || vu === 'actrice';
      const arme = f.arme ?? s.arme;
      const ici = !route && s.quartier === 'place' && vu !== 'noctambre';
      return `
        <h2>${Q.titre}</h2>
        <ul class="gens-de-nuit">${IDS_PERSOS.map(tuile).join('')}</ul>
        <div class="fiche ${ferme ? 'ferme' : ''}">
          <span class="buste">${BUSTES[vu]}</span>
          <div><h3>${f.nom}</h3><p class="parole">${f.parole}</p>${s.aubesDe[vu] ? `<b>${TEXTES.ou.aubes(s.aubesDe[vu])}</b>` : ''}</div>
          <p class="regle"><b>${f.regle.nom}</b>${f.regle.effet}</p>
          <ul class="traits"><li class="plus">${HAUSSE}${f.atout}</li><li class="moins">${HAUSSE}${f.defaut}</li></ul>
          <p class="son-arme"><span class="tuile">${ICONES[arme]}</span>${f.arme ? Q.arme(ARMES[arme].nom) : Q.armeLibre}</p>
        </div>
        <h4>${elle ? Q.savoirsElle : Q.savoirs}</h4>
        <ul class="eveils">${f.savoirs.map((k) => `<li class="savoir"><span class="tuile">${ICONES_SAVOIRS[k]}</span><p><b>${SAVOIRS[k].nom}</b>${SAVOIRS[k].effet}</p></li>`).join('')}</ul>
        <div class="partir">${ferme ? `<p class="verrou">${CADENAS}${ferme}</p>` : ici ? `<p class="verrou">${Q.dernier}</p>` : `<button class="principal" data-prendre="${vu}">${Q.prendre(f.nom)}</button>`}</div>`;
    };
    const f = ouvrirFeuille(Q.titre, 'personnages', corps());
    // la feuille prend la hauteur de la plus longue fiche : les visages ne bougent pas sous le pouce quand on passe de l'un à l'autre
    const e = f.querySelector<HTMLElement>('.corps')!;
    const ouvert = vu;
    const hauteurs = IDS_PERSOS.map((id) => {
      vu = id;
      repeindreFeuille(corps());
      return e.offsetHeight;
    });
    vu = ouvert;
    repeindreFeuille(corps());
    e.style.minHeight = `${Math.max(...hauteurs)}px`;
    f.addEventListener('click', (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-voir], [data-prendre]');
      if (!b) return;
      if (b.dataset.voir) {
        vu = b.dataset.voir as IdPerso;
        repeindreFeuille(corps());
        f.querySelector<HTMLElement>(`[data-voir="${vu}"]`)?.focus({ preventScroll: true });
        return;
      }
      this.actions.prendrePerso(b.dataset.prendre as IdPerso);
      apres();
      fermerFeuille();
    });
  }

  /** Ce que demande la nuit, les quartiers et leur danger, et la profondeur si une aube en a ouvert une. */
  private montrerQuartiers(seuil: HTMLElement): void {
    const s = this.save;
    const O = TEXTES.ou;
    const Q = TEXTES.quoi;
    const plusieurs = butsOuverts(s).length > 1;
    const tuile = (id: IdBut): string => {
      const ouvert = butOuvert(s, id);
      return `
        <li><button data-but="${id}" class="${butNeuf(s, id) ? 'neuf' : ''}" aria-pressed="${s.quartier !== 'place' && s.but === id}" ${ouvert ? '' : 'aria-disabled="true"'} ${ouvert ? '' : `aria-label="${BUTS[id].nom}, ${minuscule(Q.ferme(BUTS[id].ouverture - decouvertes(s)))}"`}>
          <span class="tuile">${ICONES_BUTS[id]}${ouvert ? '' : CADENAS}</span><b>${ouvert ? BUTS[id].nom : Q.ferme(BUTS[id].ouverture - decouvertes(s))}</b>
        </button></li>`;
    };
    const quoi = (): string => {
      const { aubes, nuits } = s.buts[s.but];
      return `<ul class="nuits">${IDS_BUTS.map(tuile).join('')}</ul>
        <p class="enjeu" role="status">${s.quartier === 'place' ? Q.derniere : `${BUTS[s.but].texte}${nuits ? ` <b>${O.aubes(aubes)}</b>` : ''}`}</p>`;
    };
    const ligne = (id: IdQuartier): string => {
      const q = QUARTIERS[id];
      const ouvert = quartierOuvert(s, id);
      const avant = quartierAvant(id);
      const ferme = avant && s.rues[avant].aubes === 0 ? O.ferme(q.ouverture - s.lampes, QUARTIERS[avant].ou, q.apresAube - s.lampes) : O.ferme(q.apresAube - s.lampes);
      const etat = ouvert ? (quartierNeuf(s, id) ? `<b class="nouveau">${O.neuf}</b>` : `<b>${O.aubes(s.rues[id].aubes)}</b>`) : '';
      return `
        <li><button class="lieu-dit" data-quartier="${id}" aria-pressed="${s.quartier === id}" ${ouvert ? '' : 'aria-disabled="true"'}>
          <span class="gravure">${VIGNETTES[id]}</span>
          <span><strong>${q.nom}</strong><small>${ouvert ? q.danger : ferme}</small>${etat}</span>
          ${ouvert ? `<i class="choix-fait">${COCHE}</i>` : `<i class="cadenas">${CADENAS}</i>`}
        </button></li>`;
    };
    const profondeur = (): string => (s.profondeurMax > 1
      ? `<div class="profondeur"><button class="rond" data-pas="-1" aria-label="${O.moins}" ${s.profondeur <= 1 ? 'disabled' : ''}>−</button><span role="status">${TEXTES.profondeur(s.profondeur)}</span><button class="rond" data-pas="1" aria-label="${O.plus}" ${s.profondeur >= s.profondeurMax ? 'disabled' : ''}>+</button></div><p class="note">${O.profondeur}</p>`
      : '');
    const D = TEXTES.derniere;
    const place = (): string => {
      const ouverte = derniereOuverte(s);
      const manque = lampesManquantes(s);
      const reste = manque > 0 ? D.lampes(manque) : manqueAubes(s);
      return `
        <li><button class="lieu-dit grande ${ouverte ? '' : 'close'}" data-quartier="place" aria-pressed="${s.quartier === 'place'}" ${ouverte ? '' : 'aria-disabled="true"'}>
          <span class="gravure">${VIGNETTES.place}</span>
          <span><strong>${QUARTIERS.place.nom}</strong><small>${ouverte ? D.nuit : D.promesse}</small>${ouverte ? (s.fin ? `<b>${D.faite(s.fin)}</b>` : `<b class="nouveau">${O.neuf}</b>`) : `<b>${reste}</b>`}</span>
          ${ouverte ? `<i class="choix-fait">${COCHE}</i>` : `<i class="cadenas">${CADENAS}</i>`}
        </button></li>`;
    };
    // on n'en parle que quand la ville a commencé à s'ouvrir
    const corps = (): string => `${plusieurs ? `<h2>${Q.titre}</h2>${quoi()}<h3>${O.titre}</h3>` : `<h2>${O.titre}</h2>`}<ul>${IDS_QUARTIERS.map(ligne).join('')}${quartiersOuverts(s).length > 2 ? place() : ''}</ul>${profondeur()}`;
    const f = ouvrirFeuille(plusieurs ? Q.titre : O.titre, 'quartiers', corps());
    f.addEventListener('click', (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-but], [data-quartier], [data-pas]');
      if (!b) return;
      const { pas, but } = b.dataset;
      if (but) {
        // on choisit ce qu'on fera, puis où : la feuille reste
        if (b.hasAttribute('aria-disabled') || s.quartier === 'place') return;
        this.actions.prendreBut(but as IdBut);
        repeindreFeuille(corps());
        f.querySelector<HTMLElement>(`[data-but="${but}"]`)?.focus({ preventScroll: true });
      } else if (pas) {
        this.actions.descendre(s.profondeur + Number(pas));
        repeindreFeuille(corps());
        f.querySelector<HTMLElement>(`[data-pas="${pas}"]`)?.focus({ preventScroll: true });
      } else {
        const id = b.dataset.quartier as IdLieu;
        if (!lieuOuvert(s, id)) return;
        this.actions.allerA(id);
        fermerFeuille();
      }
      this.rafraichirPreparatifs(seuil);
    });
  }

  /** Comment ouvrir cette arme. */
  private verrou(id: IdArme): string {
    const s = this.save;
    const seuil = ARMES[id].depart;
    if (seuil !== undefined) return TEXTES.encore(seuil - s.lampes);
    const h = HABITANTS[quiConfie(id)!];
    return estRevenu(s, quiConfie(id)!) ? TEXTES.confiee(`${h.nom}, ${h.metier},`) : TEXTES.encore(h.retour - s.lampes);
  }

  /** Ce que la ville a de neuf, sinon ce que les prochaines lampes y rallumeront. */
  private objectif(): string {
    const s = this.save;
    const C = TEXTES.cite;
    const ligne = (classe: string, texte: string, reste = ''): string =>
      `<button class="objectif ${classe}" data-cite><span class="tuile">${ONGLETS.cite}</span><span class="dit">${texte}</span>${CHEVRON}${reste}</button>`;
    const nouveau = IDS_HABITANTS.find((id) => estRevenu(s, id) && !s.habitants[id].vu);
    if (nouveau) return ligne('neuf', C.rentre(HABITANTS[nouveau].nom, HABITANTS[nouveau].metier));
    const monument = monumentsPrets(s)[0];
    if (monument) return ligne('neuf', C.rallume(MONUMENTS[monument].nom));
    const pret = IDS_HABITANTS.find((id) => demandePrete(s, id));
    if (pret) return ligne('neuf', C.attend(HABITANTS[pret].nom));
    const suivant = prochainMonument(s);
    if (derniereOuverte(s) && !s.fin && s.quartier !== 'place') return `<button class="objectif neuf appel" data-place><span class="tuile">${REVERBERE}</span><span class="dit">${TEXTES.derniere.appel}</span>${CHEVRON}</button>`;
    if (!suivant) return ligne('', s.fin ? TEXTES.derniere.apres : sansAube(s).length ? manqueAubes(s) : C.tout);
    const m = MONUMENTS[suivant];
    const avant = IDS_MONUMENTS[IDS_MONUMENTS.indexOf(suivant) - 1];
    const depuis = avant ? MONUMENTS[avant].lampes : 0;
    return ligne('', `<strong>${m.nom}</strong> ${C.dans(m.lampes - s.lampes)}`, `<span class="mesure"><i style="--p:${(s.lampes - depuis) / (m.lampes - depuis)}"></i></span>`);
  }

  montrerMalle(): void {
    this.actions.regarder('seuil');
    this.montrer(ecranMalle(this.save, this.actions), 'malle');
  }

  montrerCite(): void {
    this.actions.regarder('cite');
    this.montrer(ecranCite(this.save, this.actions, () => this.montrerMalle(), () => this.montrerSeuil()), 'cite');
  }

  montrerRecueil(): void {
    this.actions.regarder('seuil');
    this.montrer(ecranRecueil(this.save, this.actions), 'recueil');
  }

  /** Ce qu'on emporte et où l'on va, d'un coup d'œil. */
  private preparatifs(): string {
    const s = this.save;
    const q = QUARTIERS[s.quartier];
    // on ne parle de but que quand il y en a plusieurs
    const but = s.quartier !== 'place' && butsOuverts(s).length > 1 ? s.but : null;
    const nuit = s.quartier === 'place' ? TEXTES.derniere.nuit : [...(but ? [BUTS[but].nom] : []), TEXTES.profondeur(s.profondeur), ...(s.presage ? [PRESAGES[s.presage].nom] : [])].join(' · ');
    const id = porteurDe(s);
    const { nom, arme } = PERSONNAGES[id];
    const mene = arme ?? s.arme;
    // on n'en parle qu'une fois quelqu'un revenu : avant, il n'y a que lui
    const qui = IDS_HABITANTS.some((k) => estRevenu(s, k))
      ? `<button class="porteur ${id === 'noctambre' && persosOuverts(s).length > 1 && IDS_HABITANTS.every((k) => !s.aubesDe[k]) ? 'neuf' : ''}" data-qui aria-label="${TEXTES.qui.changer(nom)}"><span class="buste">${BUSTES[id]}</span><i>${CHANGER}</i></button>` : '';
    const neuf = IDS_QUARTIERS.some((id) => quartierNeuf(s, id)) || IDS_BUTS.some((id) => butNeuf(s, id)) || (derniereOuverte(s) && !s.fin && s.quartier !== 'place');
    return `
      <div class="bagage">
        <button class="depart" ${arme ? 'data-qui' : 'data-armes'} aria-label="${arme ? `${TEXTES.qui.arme(ARMES[mene].nom)}` : TEXTES.changerArme(ARMES[mene].nom)}"><span class="objet arme">${ICONES[mene]}${arme ? '' : `<i>${CHANGER}</i>`}</span><small>${ARMES[mene].nom}</small></button>
        ${IDS_EMPLACEMENTS.map((k) => boutonPlace(s, k)).join('')}
      </div>
      <div class="sortie">${qui}<button class="destination ${neuf ? 'neuf' : ''}" data-ou aria-label="${but ? TEXTES.quoi.changer(BUTS[but].nom, q.ou) : TEXTES.ou.changer(q.nom)}"><span class="vue"><span class="gravure">${VIGNETTES[s.quartier]}</span>${but ? `<i>${ICONES_BUTS[but]}</i>` : ''}</span><span><strong>${q.nom}</strong><small>${nuit}</small></span>${CHEVRON}</button></div>`;
  }

  private rafraichirPreparatifs(e: HTMLElement): void {
    e.querySelector('.preparatifs')!.innerHTML = insecable(this.preparatifs());
  }

  /** Ce qu'on garde d'une nuit à l'autre. */
  montrerAtelier(): void {
    const s = this.save;
    const A = TEXTES.atelier;
    const ligne = (id: IdTalent): string => {
      const t = TALENTS[id];
      const prix = prixTalent(id, s.talents);
      const rangs = t.prix.map((_, i) => `<i class="${i < s.talents[id] ? 'pris' : ''}"></i>`).join('');
      return `
        <li class="${prix === null ? 'plein' : ''}">
          <span class="tuile">${ICONES_TALENTS[id]}</span>
          <div><h3>${t.nom}</h3><span class="rangs" role="img" aria-label="rang ${s.talents[id]} sur ${t.prix.length}">${rangs}</span></div>
          <p>${t.effet}</p>
          ${prix === null ? `<span class="acquis">${COCHE}${A.complet}</span>` : `<button class="prix" data-talent="${id}" aria-label="${t.nom} : ${prix} ${A.monnaie}" ${prix > s.etincelles ? 'disabled' : ''}>${LUCIOLE}${prix}</button>`}
        </li>`;
    };
    const e = el(`
      <section class="ecran lieux atelier">
        <header class="tete"><h2>${A.titre}</h2><span class="puce" role="status" aria-label="${s.etincelles} ${A.monnaie}">${LUCIOLE}${s.etincelles}</span></header>
        <p class="chapeau">${A.sous}</p>
        ${vitrailOuvert(s) ? `<button class="vers-vitrail ${peutPoser(s) ? 'pret' : ''}" data-vitrail>${VITRAIL}<span><b>${TEXTES.vitrail.titre}</b><small>${TEXTES.vitrail.compte(s.vitrail.length, VERRES.length)}</small></span>${CHEVRON}</button>` : ''}
        <ul class="talents">${IDS_TALENTS.map(ligne).join('')}</ul>
      </section>`);
    e.querySelector('[data-vitrail]')?.addEventListener('click', () => ouvrirVitrail(s, this.actions, () => {
      e.querySelector('.puce')!.innerHTML = `${LUCIOLE}${s.etincelles}`;
      e.querySelector('[data-vitrail] small')!.textContent = TEXTES.vitrail.compte(s.vitrail.length, VERRES.length);
    }));
    e.addEventListener('click', (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-talent]');
      if (!b || !this.actions.apprendre(b.dataset.talent as IdTalent)) return;
      const haut = e.scrollTop;
      this.montrerAtelier();
      this.ecran!.classList.add('sans-entree');
      this.ecran!.scrollTop = haut;
      this.ecran!.querySelector(`[data-talent="${b.dataset.talent}"]`)?.closest('li')?.classList.add('appris');
    });
    this.actions.regarder('seuil');
    this.montrer(e, 'atelier');
  }

  /** Ce que porte le Lampiste : trois armes, ou quatre, et trois objets. */
  private porte(p: Partie): string {
    const armes = placesDArmes(p.niveaux);
    const rangee = (ids: readonly IdAmelioration[], places: number, nom: string): string => {
      const pris = ids.filter((id) => p.niveaux[id] > 0);
      const cases = pris.map((id) => {
        const evoluee = estArme(id) && p.niveaux[id] >= NIVEAU_EVOLUE;
        return `<li class="${estArme(id) ? 'arme' : PASSIFS[id].famille} ${evoluee ? 'evoluee' : ''}" title="${nomPorte(id, p.niveaux[id])}">${evoluee ? ICONES_EVOLUES[id as IdArme] : ICONES[id]}<b>${evoluee ? ECLAT : p.niveaux[id]}</b></li>`;
      });
      while (cases.length < places) cases.push(`<li class="vide" aria-label="${TEXTES.porteRien}"></li>`);
      return `<div><small>${nom}</small><ul>${cases.join('')}</ul></div>`;
    };
    return `<div class="porte ${armes > EMPLACEMENTS.armes ? 'large' : ''}">${rangee(IDS_ARMES, armes, TEXTES.porte.armes)}${rangee(IDS_PASSIFS, EMPLACEMENTS.passifs, TEXTES.porte.objets)}</div>`;
  }

  /** Avec quoi chaque arme portée évoluera. */
  private recettes(p: Partie): string {
    const lignes = IDS_ARMES.filter((id) => p.niveaux[id] > 0 && p.niveaux[id] < NIVEAU_EVOLUE).map((id) => {
      const { avec } = ARMES[id].evolution;
      const la = p.niveaux[avec] > 0;
      return `<li class="${la ? 'la' : ''}"><span class="tuile">${ICONES[id]}</span><p><b>${ARMES[id].nom}</b>${TEXTES.evolueAvec} ${PASSIFS[avec].nom}</p><span class="tuile ${PASSIFS[avec].famille}">${ICONES[avec]}${la ? `<i>${COCHE}</i>` : ''}</span></li>`;
    });
    return lignes.length ? `<ul class="recettes">${lignes.join('')}</ul>` : '';
  }

  /** Les savoir-faire, les accords réveillés et les cartes fêlées acceptées : ce qui ne tient pas dans une case. */
  private eveils(p: Partie): string {
    const ligne = (classe: string, icone: string, nom: string, effet: string): string =>
      `<li class="${classe}"><span class="tuile">${icone}</span><p><b>${nom}</b>${effet}</p></li>`;
    const lignes = [
      ...p.perso.savoirs.map((id) => ligne('savoir', ICONES_SAVOIRS[id], SAVOIRS[id].nom, SAVOIRS[id].effet)),
      ...p.accords.map((id) => ligne('accord', ICONES_ACCORDS[id], ACCORDS[id].nom, ACCORDS[id].effet)),
      ...p.felees.map((id) => ligne('felee', ICONES_FELEES[id], FELEES[id].nom, `${FELEES[id].gain}. ${FELEES[id].prix}.`)),
    ];
    return lignes.length ? `<ul class="eveils">${lignes.join('')}</ul>` : '';
  }

  /** Ce que les habitants attendent, à relire pendant une pause : seulement ce qui peut avancer cette nuit. */
  private demandesEnCours(p: Partie): string {
    const lignes = IDS_HABITANTS.flatMap((id) => {
      const d = demandeDe(this.save, id);
      if (!d || (p.etape && d.aube) || !estRevenu(this.save, id) || demandePrete(this.save, id)) return [];
      return [suivi(id, avanceeDe(this.save, id), d.but, d.texte)];
    });
    return lignes.length ? `<ul class="attentes">${lignes.join('')}</ul>` : '';
  }

  /** `retour` : le jeu avait été fermé au milieu de la nuit. */
  montrerPause(p: Partie, retour = false): void {
    const e = el(`
      <section class="ecran voile">
        <div class="panneau">
          <header class="tete"><h2>${retour ? TEXTES.nuitGardee.titre : TEXTES.pause}</h2>${this.boutonSon()}</header>
          ${retour ? `<p class="note">${TEXTES.nuitGardee.phrase(p.quartier.nom, p.nbAllumes, p.reverberes.length)}</p>` : ''}
          ${this.rappel(p)}
          ${this.porte(p)}
          ${this.recettes(p)}
          ${this.eveils(p)}
          ${this.demandesEnCours(p)}
          <div class="actions">
            <button class="principal" data-reprendre>${TEXTES.reprendre}</button>
            <button class="discret" data-abandonner>${p.etape ? TEXTES.expedition.pause : TEXTES.abandonner}</button>
          </div>
        </div>
      </section>`);
    e.querySelector('[data-reprendre]')!.addEventListener('click', () => this.actions.reprendre());
    const b = e.querySelector<HTMLElement>('[data-abandonner]')!;
    if (p.etape) this.surPourSortir(b, () => this.actions.abandonner());
    else b.addEventListener('click', () => this.actions.abandonner());
    this.montrer(e);
  }

  /** Ce que la nuit demande, à relire pendant une pause. */
  private rappel(p: Partie): string {
    const ligne = (image: string, nom: string, texte: string): string => `<p class="rappel"><span class="tuile">${image}</span><span><b>${nom}</b>${texte}</span></p>`;
    if (p.etape) return p.etape.gardien ? ligne(CARTE_VILLE, TEXTES.expedition.dernier, TEXTES.expedition.gardien) : ligne(ICONES_BUTS[p.but?.id ?? 'ronde'], BUTS[p.but?.id ?? 'ronde'].nom, BUTS[p.but?.id ?? 'ronde'].court ?? BUTS[p.but?.id ?? 'ronde'].texte);
    return p.but && p.blanche === null ? ligne(ICONES_BUTS[p.but.id], BUTS[p.but.id].nom, BUTS[p.but.id].texte) : '';
  }

  /** Arrêter une expédition ne se fait pas d'un doigt distrait : le bouton demande une fois si c'est bien ça. */
  private surPourSortir(b: HTMLElement, sortir: () => void): void {
    const E = TEXTES.expedition;
    b.addEventListener('click', () => {
      if (b.classList.contains('second')) return sortir();
      b.className = 'second sortir';
      b.innerHTML = insecable(`<span>${E.arreterSur}<small>${E.arreterNote}</small></span>`);
      b.scrollIntoView({ block: 'nearest' });
    });
  }

  // ───────── l'expédition ─────────

  /** La carte, et dessous ce qu'il y a à décider. `p` : ce qu'on a sur soi. */
  montrerExpedition(p: Partie, moment: Moment): void {
    const { actions } = this;
    const e = ecranExpedition(this.save, p, moment, {
      ...actions,
      choisirArme: (apres) => this.montrerArmes(apres),
      choisirPerso: (apres) => this.montrerPersos(apres, true),
      montrerSac: (sac) => this.montrerSac(sac),
    });
    this.hud.hidden = true;
    this.effacerIndices();
    actions.regarder('expedition');
    this.montrer(e);
  }

  /** Tout ce qui te suit d'une nuit à l'autre, et de quoi s'arrêter là. */
  private montrerSac(p: Partie): void {
    const E = TEXTES.expedition;
    const reserves = [...(p.relances ? [`${CHANGER}${E.reserves.relances(p.relances)}`] : []), ...(p.souffles ? [`${ICONES_OFFRES.souffle}${E.reserves.souffles(p.souffles)}`] : [])];
    const f = ouvrirFeuille(E.porte, 'sac', `
      <h2>${E.porte}</h2>
      ${reserves.length ? `<p class="reserves">${reserves.map((x) => `<span>${x}</span>`).join('')}</p>` : ''}
      ${this.porte(p)}
      ${this.recettes(p)}
      ${this.eveils(p)}
      <div class="actions"><button class="discret" data-arreter>${E.arreter}</button></div>`);
    this.surPourSortir(f.querySelector('[data-arreter]')!, () => this.actions.arreterExpedition());
  }

  montrerButin(pieces: readonly Piece[], garder: (i: number) => void): void {
    this.hud.hidden = true;
    this.montrer(ecranButin(pieces, garder));
  }

  montrerRetour(bout: Bout): void {
    const e = ecranRetour(bout, this.actions);
    this.hud.hidden = true;
    this.effacerIndices();
    this.montrer(e);
    if (!document.documentElement.hasAttribute('data-calme')) compter(e.querySelector('.gain strong')!, bout.x.bilan.etincelles);
  }

  private carte(id: IdCarte, p: Partie): string {
    const a = lireCarte(id, p.niveaux, p.etape);
    const icone = estSavoir(id) ? ICONES_SAVOIRS[id] : estFelee(id) ? ICONES_FELEES[id] : estOffre(id) ? ICONES_OFFRES[id] : a.genre === 'evolution' ? ICONES_EVOLUES[id as IdArme] : ICONES[id];
    const max = estArme(id) ? NIVEAU_MAX_ARME : estAmelioration(id) ? PASSIFS[id].niveauMax : 0;
    const rang = !max || a.genre === 'evolution' ? ''
      : `<span class="rangs" role="img" aria-label="${TEXTES.rang(a.niveau, max)}">${Array.from({ length: max }, (_, i) => `<i class="${i + 1 < a.niveau ? 'pris' : i + 1 === a.niveau ? 'gagne' : ''}"></i>`).join('')}</span>`;
    const trop = estOffre(id) && !p.peutPayer(id);
    return `
      <button class="carte ${a.genre}" data-id="${id}" ${trop ? 'aria-disabled="true"' : ''}>
        <span class="tuile">${icone}</span>
        <span class="texte">
          ${TEXTES.genres[a.genre] ? `<span class="ligne"><small class="famille">${TEXTES.genres[a.genre]}</small>${a.nouvelle ? `<small class="nouveau">${TEXTES.nouveau}</small>` : ''}${rang}</span>` : ''}
          <strong>${a.nom}</strong>
          <span class="effet">${a.effet}</span>
          ${a.prix ? `<span class="prix-vie">${COEUR}${trop ? TEXTES.marchand.trop : a.prix}</span>` : ''}
          ${a.promesse ? `<span class="promesse ${a.complice && !a.complice.porte && a.niveau < NIVEAU_MAX_ARME ? 'loin' : ''}">${a.complice ? ICONES[a.complice.id] : ECLAT}${a.promesse}${a.complice?.porte ? COCHE : ''}</span>` : ''}
        </span>
      </button>`;
  }

  montrerChoix(p: Partie): void {
    const { offrande } = p;
    const escale = p.etape?.escale === true;
    if (offrande !== 'coffret') this.flammesPrises = 0;
    const [titre, sous] = {
      niveau: [`${TEXTES.niveau} <span class="chiffre">${p.niveau}</span>`, TEXTES.niveauSous],
      coffret: [TEXTES.coffret, p.flammes > 0 || this.flammesPrises > 0 ? TEXTES.flammesReste(p.flammes) : escale ? TEXTES.expedition.coffre : TEXTES.coffretSous],
      marchand: [TEXTES.marchand.titre, TEXTES.marchand.sous],
      flamme: [TEXTES.flamme, TEXTES.flammeSous],
      pacte: [HALTES.pacte.nom, HALTES.pacte.texte],
    }[offrande] as [string, string];
    const e = el(`
      <section class="ecran choix">
        <header><h2>${titre}</h2><p>${sous}</p>${escale ? `<span class="puce sante" aria-label="${TEXTES.expedition.vie(Math.ceil(p.vie), p.stats.vieMax)}">${COEUR}${Math.ceil(p.vie)}<small>/ ${p.stats.vieMax}</small></span>` : ''}</header>
        <div class="cartes ${p.choix.length > 3 ? 'quatre' : ''}">${p.choix.map((id) => this.carte(id, p)).join('')}</div>
        ${offrande === 'marchand' || offrande === 'pacte' ? `<button class="second refuser" data-refuser>${TEXTES.marchand.refuser}</button>`
          : p.relances > 0 ? `<button class="second relancer" data-relancer>${CHANGER}${TEXTES.relancer}<b>${p.relances}</b></button>` : ''}
        ${this.porte(p)}
      </section>`);
    // le pouce était en train de jouer : on n'accepte rien pendant un battement
    const ouvert = performance.now();
    e.addEventListener('click', (ev) => {
      const carte = (ev.target as Element).closest<HTMLElement>('.carte');
      if (performance.now() - ouvert < 320) return;
      if (carte) {
        if (carte.hasAttribute('aria-disabled')) return;
        this.flammesPrises++;
        this.actions.choisir(carte.dataset.id as IdCarte);
      } else if ((ev.target as Element).closest('[data-relancer]')) this.actions.relancer();
      else if ((ev.target as Element).closest('[data-refuser]')) this.actions.refuser();
    });
    this.montrer(e);
  }

  /** Un coffret s'ouvre : `n` flammes, donc `n` cartes à prendre. */
  montrerCoffret(n: number, suite: () => void): void {
    this.flammesPrises = 0;
    this.montrer(sceneCoffret(n, this.save.reglages.calme, suite));
  }

  montrerEvolution(id: IdArme, suite: () => void): void {
    this.montrer(sceneEvolution(id, this.save.reglages.calme, suite));
  }

  /** Deux armes évoluées en ont réveillé une troisième. */
  montrerAccord(id: IdAccord, a: IdArme, b: IdArme, suite: () => void): void {
    this.montrer(sceneAccord(id, a, b, this.save.reglages.calme, suite));
  }

  // ───────── la mesure ─────────

  montrerMesure(): void {
    this.hud.hidden = true;
    this.effacerIndices();
    const e = el(`<section class="ecran mesurage"><div class="pied"><p><b></b><span></span></p><button class="second" data-arreter>${TEXTES.reglages.mesure.arreter}</button></div></section>`);
    e.querySelector('[data-arreter]')!.addEventListener('click', () => this.actions.arreterMesure());
    this.montrer(e);
  }

  suivreMesure(ombres: number, reste: number): void {
    const [b, s] = this.ecran?.querySelectorAll('.mesurage b, .mesurage span') ?? [];
    if (!b || !s) return;
    if (b.textContent !== `${reste}`) b.textContent = `${reste}`;
    const dit = TEXTES.reglages.mesure.encours(ombres);
    if (s.textContent !== dit) s.textContent = dit;
  }

  montrerResultat(texte: string): void {
    const M = TEXTES.reglages.mesure;
    const f = ouvrirFeuille(M.fini, 'reglages resultat', `<h2>${M.fini}</h2><p class="note">${M.finiSous}</p><pre></pre><div class="gestes"><button class="principal" data-copier>${M.copier}</button></div>`);
    f.querySelector('pre')!.textContent = texte;
    f.querySelector<HTMLElement>('[data-copier]')!.addEventListener('click', (ev) => void copierDepuis(ev.currentTarget as HTMLElement, texte));
  }

  montrerFin(p: Partie, victoire: boolean, gains: Gains): void {
    const t = victoire ? TEXTES.victoire : TEXTES.defaite;
    const texte = victoire
      ? `${p.but?.id === 'escorte' ? TEXTES.escorte.fin : GRANDS[p.quartier.gardien]!.fin}<br>${TEXTES.victoire.phrase}`
      : p.derniere ? TEXTES.derniere.defaite : p.but ? TEXTES[p.but.id].defaite : TEXTES.defaite.phrases[Math.floor(Math.random() * TEXTES.defaite.phrases.length)]!;
    const b = TEXTES.bilan;
    const s = this.save;
    const C = TEXTES.cite;
    const nouvelles = direNouvelles(gains);
    const suivis = gains.avances.map((id) => {
      const d = demandeDe(s, id)!;
      return demandePrete(s, id)
        ? `<li class="fait">${COCHE}<p>${C.attend(HABITANTS[id].nom)}</p></li>`
        : suivi(id, avanceeDe(s, id), d.but, d.texte);
    });
    // toujours dire ce que la prochaine nuit peut apporter
    const suivante = PAR_LAMPES.find((id) => !armeOuverte(id, s));
    const promesse = gains.chemin.length ? null : aVenir(decouvertes(s));
    const but = !nouvelles.length && !suivis.length && suivante ? TEXTES.verrou(ARMES[suivante].nom, ARMES[suivante].depart! - s.lampes) : '';
    const e = el(`
      <section class="ecran voile fin ${victoire ? 'victoire' : ''}">
        <h2>${t.titre}</h2>
        <div class="filet">${FILET}</div>
        <p class="phrase">${texte}</p>
        <dl class="bilan">
          <div><dt>${REVERBERE}${b.lampes}</dt><dd>${p.nbAllumes} / ${p.reverberes.length}</dd></div>
          <div><dt>${HORLOGE}${b.temps}</dt><dd>${duree(p.temps)}</dd></div>
          <div><dt>${OMBRE}${b.ombres}</dt><dd>${p.bilan.ombres}</dd></div>
          <div><dt>${ECHELON}${b.niveau}</dt><dd>${p.niveau}</dd></div>
        </dl>
        <div class="recolte">
          <p class="gain">${LUCIOLE}<strong>+${gains.etincelles}</strong> ${b.etincelles(gains.etincelles)}</p>
          ${gains.objets.length ? `<div class="seuil-laisse"><small>${TEXTES.seuilLaisse}</small><div>${gains.objets.map((o) => vignette(o)).join('')}</div></div>` : ''}
          ${gains.expedition ? `<div class="decouverte vers-carte"><span class="tuile">${CARTE_VILLE}</span><p><b>${TEXTES.expedition.ouverte}</b>${TEXTES.expedition.ouverteSous}</p></div>` : ''}
          ${suivis.length ? `<ul class="attentes">${suivis.join('')}</ul>` : ''}
          ${nouvelles.map((n) => `<p class="nouvelle">${n}</p>`).join('')}
          ${gains.chemin.map((id) => `<div class="decouverte ${estArme(id) ? 'arme' : PASSIFS[id].famille}"><span class="tuile">${ICONES[id]}</span><p><small>${TEXTES.enChemin}</small><b>${nomPorte(id, 1)}</b>${(estArme(id) ? ARMES[id] : PASSIFS[id]).effet}</p></div>`).join('')}
          ${promesse ? `<div class="decouverte a-venir"><span class="tuile">${ICONES[promesse.id]}</span><p>${TEXTES.aVenir(estArme(promesse.id), promesse.dans)}</p></div>` : ''}
          ${but ? `<p class="but">${but}</p>` : ''}
        </div>
        <div class="actions">
          <button class="principal" data-seuil>${TEXTES.retour}</button>
          <button class="second" data-jouer><span>${t.bouton}${butsOuverts(s).length > 1 && s.quartier !== 'place' ? `<small>${TEXTES.quoi.suivante(BUTS[s.but].nom)}</small>` : ''}</span></button>
          ${victoire ? `<button class="rester" data-rester>${LUNE}<span><b>${TEXTES.blanche.bouton}</b><small>${TEXTES.blanche.sous(s.blanche ? duree(s.blanche) : '')}</small></span>${CHEVRON}</button>` : ''}
        </div>
      </section>`);
    e.querySelector('[data-jouer]')!.addEventListener('click', () => this.actions.jouer());
    e.querySelector('[data-seuil]')!.addEventListener('click', () => this.actions.seuil());
    e.querySelector('[data-rester]')?.addEventListener('click', () => this.actions.rester());
    this.hud.hidden = true;
    this.effacerIndices();
    this.montrer(e);
    if (!document.documentElement.hasAttribute('data-calme')) compter(e.querySelector('.gain strong')!, gains.etincelles);
  }

  /** Après la dernière lampe : le titre, l'heure, puis le chemin parcouru. */
  montrerFinale(etincelles: number): void {
    const D = TEXTES.derniere;
    const s = this.save;
    const compte = (n: number, nom: string): string => `<div><dt>${nom}</dt><dd>${n.toLocaleString('fr-FR')}</dd></div>`;
    const ombres = Object.values(s.carnet).reduce((a, n) => a + (n ?? 0), 0);
    const e = el(`
      <section class="ecran finale">
        <div class="dernier">
          <h2>${D.titre}</h2>
          <p class="heure">${D.heure}</p>
        </div>
        <div class="chemin">
          <dl class="bilan" aria-label="${D.chemin}">${compte(s.nuits, D.nuits(s.nuits))}${compte(s.victoires, D.aubesVues(s.victoires))}${compte(s.lampes, D.reverberes)}${compte(ombres, D.ombres)}</dl>
          <p class="gain">${LUCIOLE}<strong>+${etincelles}</strong> ${TEXTES.bilan.etincelles(etincelles)}</p>
          <p class="note">${D.reste}</p>
          <button class="principal" data-seuil>${D.rentrer}</button>
        </div>
      </section>`);
    e.querySelector('[data-seuil]')!.addEventListener('click', () => this.actions.seuil());
    // un toucher avance le reste
    e.addEventListener('click', () => e.classList.add('vite'), { once: true });
    this.hud.hidden = true;
    this.effacerIndices();
    this.actions.regarder('finale');
    this.montrer(e);
  }

  montrerFinBlanche(r: Restee): void {
    const B = TEXTES.blanche;
    const e = el(`
      <section class="ecran voile fin blanche">
        <h2>${B.titre}</h2>
        <div class="filet">${FILET}</div>
        <p class="phrase">${B.fin}</p>
        <p class="tenu ${r.neuf ? 'neuf' : ''}"><small>${r.neuf ? B.neuf : B.tenu}</small><strong>${duree(r.temps)}</strong>${r.record > r.temps ? `<small>${B.record} : ${duree(r.record)}</small>` : ''}</p>
        <div class="recolte">
          <p class="gain">${LUCIOLE}<strong>+${r.etincelles}</strong> ${TEXTES.bilan.etincelles(r.etincelles)}</p>
          ${direTrouvailles(r).map((n) => `<p class="nouvelle">${n}</p>`).join('')}
        </div>
        <div class="actions">
          <button class="principal" data-seuil>${B.retour}</button>
          <button class="second" data-jouer>${TEXTES.victoire.bouton}</button>
        </div>
      </section>`);
    e.querySelector('[data-jouer]')!.addEventListener('click', () => this.actions.jouer());
    e.querySelector('[data-seuil]')!.addEventListener('click', () => this.actions.seuil());
    this.hud.hidden = true;
    this.effacerIndices();
    this.montrer(e);
  }

  // ───────── en jeu ─────────

  entrerEnJeu(): void {
    this.fermer();
    this.hud.hidden = false;
    this.dernier = { v: -1, c: -1, n: -1, l: -1, t: -1, g: -1, basse: false, ferme: false };
    this.vie.classList.remove('basse');
    this.gardien.hidden = true;
    this.gardien.classList.remove('ferme');
  }

  /** La nuit est finie : on laisse voir la scène avant le bilan. */
  quitterLeJeu(): void {
    this.fermer();
    this.hud.hidden = true;
    this.effacerIndices();
  }

  suivre(p: Partie): void {
    const v = Math.ceil(p.vie);
    const c = Math.round(p.progresNiveau * 100) / 100;
    const t = Math.floor(p.blanche ?? p.temps);
    const d = this.dernier;
    if (v !== d.v) {
      d.v = v;
      this.vie.style.setProperty('--p', String(Math.min(1, v / p.stats.vieMax)));
      this.vie.setAttribute('aria-valuenow', String(v));
      this.vie.setAttribute('aria-valuemax', String(p.stats.vieMax));
      this.vie.querySelector('b')!.textContent = String(v);
      const basse = v < p.stats.vieMax * JOUEUR.seuilAlerte;
      if (basse !== d.basse) this.vie.classList.toggle('basse', (d.basse = basse));
    }
    if (c !== d.c) {
      d.c = c;
      this.cire.style.setProperty('--p', String(c));
      this.cire.setAttribute('aria-valuenow', String(Math.round(c * 100)));
    }
    if (p.niveau !== d.n) {
      if (d.n > 0) {
        this.medaille.classList.remove('monte');
        void this.medaille.offsetWidth; // relance l'éclat
        this.medaille.classList.add('monte');
      }
      this.medaille.firstElementChild!.textContent = String((d.n = p.niveau));
      this.medaille.setAttribute('aria-label', `${TEXTES.niveau} ${p.niveau}`);
    }
    if (t !== d.t) {
      d.t = t;
      this.minuteur.textContent = duree(t);
      this.minuteur.classList.toggle('blanche', p.blanche !== null);
    }
    const grand = p.gardien ?? p.mere;
    const g = grand ? Math.max(0, Math.ceil((100 * grand.e.vie) / grand.e.vieMax)) : -1;
    if (d.ferme !== (grand?.geste === 'releve')) this.gardien.classList.toggle('ferme', (d.ferme = grand?.geste === 'releve'));
    if (g !== d.g) {
      if (grand && d.g < 0) {
        const { nom } = GRANDS[grand.e.type]!;
        this.gardien.querySelector('b')!.textContent = nom;
        this.gardien.setAttribute('aria-label', `Vie restante : ${nom}, en pour cent`);
      }
      d.g = g;
      this.gardien.hidden = g < 0;
      this.gardien.style.setProperty('--p', String(g / 100));
      this.gardien.setAttribute('aria-valuenow', String(g));
    }
    if (p.nbAllumes !== d.l) {
      d.l = p.nbAllumes;
      this.lampes.innerHTML = p.reverberes.map((r) => `<span class="${r.allume ? 'vive' : ''}">${REVERBERE}</span>`).join('');
      this.lampes.setAttribute('aria-label', `${p.nbAllumes} lampes allumées sur ${p.reverberes.length}`);
    }
  }

  /** Montre un indice, une seule fois dans la vie de la sauvegarde. */
  indiquer(id: IdIndice, urgent = false): void {
    if (this.save.indicesVus.includes(id)) return;
    this.save.indicesVus.push(id);
    this.annoncer({ texte: INDICES[id], conseil: true }, urgent);
  }

  /** Une phrase du récit, en gravure. Les conseils, eux, ont leur étiquette. */
  dire(texte: string): void {
    this.annoncer({ texte, conseil: false });
  }

  /** À son tour, en haut de l'écran : jamais sous le pouce. */
  private annoncer(mot: { texte: string; conseil: boolean }, urgent = false): void {
    if (urgent) {
      this.file.unshift(mot);
      this.finIndice = Math.min(this.finIndice, this.horloge);
      this.lieu.classList.remove('la');
      this.finLieu = 0;
    } else this.file.push(mot);
  }

  nommer(nom: string, murmure: string): void {
    this.lieu.innerHTML = `${nom && `<strong>${nom}</strong>`}<span>${insecable(murmure)}</span>`;
    this.lieu.classList.add('la');
    this.finLieu = this.horloge + 5.2;
    this.indice.classList.remove('la');
    this.indice.textContent = '';
    this.finIndice = this.finLieu + 0.4;
  }

  /** Fait défiler indices et noms de lieux. */
  animer(dt: number): void {
    const maintenant = (this.horloge += dt);
    if (this.finLieu && maintenant > this.finLieu) {
      this.lieu.classList.remove('la');
      this.finLieu = 0;
    }
    if (maintenant < this.finIndice) return;
    if (this.indice.classList.contains('la')) {
      this.indice.classList.remove('la');
      this.finIndice = maintenant + 0.45;
      return;
    }
    const mot = this.file.shift();
    if (!mot) return;
    const { texte, conseil } = mot;
    this.indice.innerHTML = `<span>${insecable(texte)}</span>`;
    this.indice.classList.toggle('conseil', conseil);
    this.indice.classList.add('la');
    this.finIndice = maintenant + 2 + texte.length * 0.042;
  }

  private effacerIndices(): void {
    this.file = [];
    this.finIndice = 0;
    this.finLieu = 0;
    this.indice.classList.remove('la');
    this.lieu.classList.remove('la');
  }
}
