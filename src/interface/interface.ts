import { lireCarte, nomPorte, type IdAmelioration } from '../donnees/ameliorations';
import { ARMES, EMPLACEMENTS, IDS_ARMES, NIVEAU_EVOLUE, type IdArme } from '../donnees/armes';
import { JOUEUR } from '../donnees/lampiste';
import { IDS_PASSIFS } from '../donnees/passifs';
import { IDS_TALENTS, prixTalent, TALENTS, type IdTalent } from '../donnees/talents';
import { HABITANTS, IDS_HABITANTS, MONUMENTS, type FicheDemande, type IdHabitant } from '../donnees/cite';
import type { Piece } from '../donnees/objets';
import { PRESAGES } from '../donnees/presages';
import { INDICES, TEXTES, type IdIndice } from '../donnees/textes';
import { armeOuverte, citeAppelle, demandeDe, demandePrete, estRevenu, malleAppelle, monumentsPrets, quiConfie } from '../moteur/cite';
import type { Partie } from '../moteur/partie';
import type { Sauvegarde } from '../sauvegarde';
import { ecranCite, ecranMalle, vignette, type ActionsCite } from './cite';
import { CADENAS, CITE, COEUR, ETINCELLE, FILET, FLAMMECHE, ICONES, ICONES_TALENTS, LAMPE, MALLE, OUTILS, PAUSE, SON_NON, SON_OUI } from './icones';
import { duree, el, insecable, minuscule } from './outils';

const ROMAINS = ['', 'I', 'II', 'III', 'IV', 'V'];
/** Les armes que des lampes rallumées ouvrent, dans l'ordre. */
const PAR_LAMPES = IDS_ARMES.filter((id) => ARMES[id].depart !== undefined);

const ligneDemande = (id: IdHabitant, d: FicheDemande, progres: number): string =>
  `<li><b>${HABITANTS[id].nom} :</b> ${minuscule(d.texte)}${d.but > 1 ? ` <i>${progres} / ${d.but}</i>` : ''}</li>`;

/** Ce qu'on regarde entre deux nuits : cela décide du cadrage de la ville. */
export type Vue = 'premier' | 'seuil' | 'cite';

/** Ce qu'une nuit vient de changer pour les suivantes. */
export interface Gains {
  etincelles: number;
  armes: IdArme[];
  profondeur: boolean;
  objets: Piece[];
  /** Habitants dont la demande a avancé, et ce qui vient de changer dans la ville. */
  avances: IdHabitant[];
  retours: IdHabitant[];
}

export interface Actions extends ActionsCite {
  regarder(vue: Vue): void;
  jouer(): void;
  pause(): void;
  reprendre(): void;
  abandonner(): void;
  seuil(): void;
  choisir(id: IdAmelioration): void;
  relancer(): void;
  /** Ce qu'on prépare au seuil. */
  prendreArme(id: IdArme): void;
  descendre(profondeur: number): void;
  apprendre(id: IdTalent): boolean;
  basculerSon(): boolean;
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
  private ecran: HTMLElement | null = null;
  private dernier = { v: -1, c: -1, n: -1, l: -1, t: -1, g: -1, basse: false };
  private finIndice = 0;
  private finLieu = 0;
  private file: string[] = [];
  /** Horloge propre : elle s'arrête pendant les pauses et les choix. */
  private horloge = 0;

  constructor(private readonly racine: HTMLElement, private readonly actions: Actions, private readonly save: Sauvegarde) {
    this.hud = el(`
      <div class="hud" hidden>
        <button class="rond" data-pause aria-label="Pause">${PAUSE}</button>
        <div class="jauges">
          <div class="jauge vie" role="meter" aria-label="Vie" aria-valuemin="0">${COEUR}<div><i></i></div><b></b></div>
          <div class="jauge cire" role="meter" aria-label="Cire avant le prochain niveau, en pour cent" aria-valuemin="0" aria-valuemax="100">${FLAMMECHE}<div><i></i></div><b></b></div>
          <div class="sous"><span class="lampes"></span><span class="minuteur"></span></div>
          <div class="gardien" role="meter" aria-label="Vie du Veilleur Creux, en pour cent" aria-valuemin="0" aria-valuemax="100" hidden><b>${TEXTES.veilleur.nom}</b><div><i></i></div></div>
        </div>
        ${this.boutonSon()}
      </div>`);
    this.vie = this.hud.querySelector('.vie')!;
    this.cire = this.hud.querySelector('.cire')!;
    this.lampes = this.hud.querySelector('.lampes')!;
    this.minuteur = this.hud.querySelector('.minuteur')!;
    this.gardien = this.hud.querySelector('.gardien')!;
    this.indice = el('<p class="indice" role="status"></p>');
    this.lieu = el('<div class="lieu" role="status"></div>');
    racine.append(this.hud, this.lieu, this.indice);
    this.hud.querySelector('[data-pause]')!.addEventListener('click', () => actions.pause());
    racine.addEventListener('click', (e) => {
      if ((e.target as Element).closest('[data-son]')) {
        const actif = actions.basculerSon();
        racine.querySelectorAll('[data-son]').forEach((b) => this.peindreSon(b as HTMLElement, actif));
      }
    });
  }

  private boutonSon(classe = ''): string {
    const s = this.save.son;
    return `<button class="rond ${classe}" data-son aria-label="${s ? TEXTES.son.actif : TEXTES.son.coupe}">${s ? SON_OUI : SON_NON}</button>`;
  }

  private peindreSon(b: HTMLElement, actif: boolean): void {
    b.innerHTML = actif ? SON_OUI : SON_NON;
    b.setAttribute('aria-label', actif ? TEXTES.son.actif : TEXTES.son.coupe);
  }

  private montrer(e: HTMLElement): void {
    this.fermer();
    this.ecran = e;
    this.racine.dataset.ecran = '';
    this.racine.append(e);
  }

  fermer(): void {
    this.ecran?.remove();
    this.ecran = null;
    delete this.racine.dataset.ecran;
  }

  // ───────── écrans ─────────

  montrerSeuil(): void {
    const s = this.save;
    const premier = s.nuits === 0;
    const e = el(premier
      ? `
      <section class="ecran seuil premier">
        ${this.boutonSon('coin')}
        <h1>Le Dernier <em>Lampiste</em></h1>
        <div class="pied">
          <p class="accroche">${TEXTES.accroche.join('<br>')}</p>
          <button class="principal" data-jouer>${TEXTES.jouer}</button>
        </div>
      </section>`
      : `
      <section class="ecran seuil">
        ${this.boutonSon('coin')}
        <h1>Le Dernier Lampiste</h1>
        <p class="nouvelles ${citeAppelle(s) ? 'la' : ''}">${this.nouvelles()}</p>
        <div class="pied">
          ${this.preparatifs()}
          <button class="principal" data-jouer>${TEXTES.jouer}</button>
          <nav>${this.lieux()}</nav>
        </div>
      </section>`);
    e.addEventListener('click', (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('button');
      if (!b) return;
      if ('jouer' in b.dataset) this.actions.jouer();
      if ('atelier' in b.dataset) this.montrerAtelier();
      if ('malle' in b.dataset) this.montrerMalle();
      if ('cite' in b.dataset) this.montrerCite();
      if (b.dataset.pas) {
        this.actions.descendre(s.profondeur + Number(b.dataset.pas));
        this.rafraichirPreparatifs(e);
      }
      const arme = b.dataset.arme as IdArme | undefined;
      if (!arme) return;
      if (armeOuverte(arme, s)) {
        this.actions.prendreArme(arme);
        this.rafraichirPreparatifs(e);
      } else e.querySelector('.avec')!.textContent = insecable(this.verrou(arme));
    });
    this.hud.hidden = true;
    this.effacerIndices();
    this.actions.regarder(premier ? 'premier' : 'seuil');
    this.montrer(e);
  }

  /** Comment ouvrir cette arme. */
  private verrou(id: IdArme): string {
    const s = this.save;
    const seuil = ARMES[id].depart;
    if (seuil !== undefined) return TEXTES.verrou(ARMES[id].nom, seuil - s.lampes);
    const h = HABITANTS[quiConfie(id)!];
    return estRevenu(s, quiConfie(id)!) ? TEXTES.confiee(ARMES[id].nom, `${h.nom}, ${h.metier},`) : TEXTES.verrou(ARMES[id].nom, h.retour - s.lampes);
  }

  /** Une ligne sous le titre : ce qui a changé dans la ville, sinon où l'on en est. */
  private nouvelles(): string {
    const s = this.save;
    const C = TEXTES.cite;
    const nouveau = IDS_HABITANTS.find((id) => estRevenu(s, id) && !s.habitants[id].vu);
    if (nouveau) return C.rentre(HABITANTS[nouveau].nom, HABITANTS[nouveau].metier);
    const monument = monumentsPrets(s)[0];
    if (monument) return C.rallume(MONUMENTS[monument].nom);
    const pret = IDS_HABITANTS.find((id) => demandePrete(s, id));
    if (pret) return C.attend(HABITANTS[pret].nom);
    return C.lampes(s.lampes);
  }

  /** Les trois endroits où l'on va entre deux nuits. */
  private lieux(): string {
    const s = this.save;
    const atelier = IDS_TALENTS.some((id) => (prixTalent(id, s.talents) ?? Infinity) <= s.etincelles);
    const lieu = (cle: string, icone: string, nom: string, appelle: boolean, sous: string): string =>
      `<button class="${appelle ? 'appelle' : ''}" data-${cle}>${icone}<span>${nom}</span><small>${sous}</small></button>`;
    const portes = Object.values(s.portes).filter((p) => p !== null).length;
    return [
      lieu('atelier', OUTILS, TEXTES.atelier.ouvrir, atelier, `${ETINCELLE}${s.etincelles}`),
      lieu('malle', MALLE, TEXTES.malle.ouvrir, malleAppelle(s), `${portes} sur 4`),
      lieu('cite', CITE, TEXTES.cite.ouvrir, citeAppelle(s), `${LAMPE}${s.lampes}`),
    ].join('');
  }

  montrerMalle(): void {
    this.montrer(ecranMalle(this.save, this.actions, () => this.montrerSeuil()));
  }

  montrerCite(): void {
    this.actions.regarder('cite');
    this.montrer(ecranCite(this.save, this.actions, { malle: () => this.montrerMalle(), seuil: () => this.montrerSeuil() }));
  }

  /** L'arme de départ, et la profondeur de la nuit si une aube en a ouvert une. */
  private preparatifs(): string {
    const s = this.save;
    const armes = IDS_ARMES.map((id) => {
      const ouverte = armeOuverte(id, s);
      return `<button class="arme ${ouverte ? '' : 'close'}" data-arme="${id}" aria-pressed="${s.arme === id}" aria-label="${ARMES[id].nom}${ouverte ? '' : ', pas encore ouverte'}">${ICONES[id]}${ouverte ? '' : `<span class="cadenas">${CADENAS}</span>`}</button>`;
    });
    const presage = s.presage ? `<small>${PRESAGES[s.presage].nom}</small>` : '';
    const profondeur = s.profondeurMax > 1 || presage
      ? `<div class="profondeur"><button class="rond" data-pas="-1" aria-label="Moins profonde" ${s.profondeur <= 1 ? 'disabled' : ''}>−</button><span>${TEXTES.profondeur(s.profondeur)}${presage}</span><button class="rond" data-pas="1" aria-label="Plus profonde" ${s.profondeur >= s.profondeurMax ? 'disabled' : ''}>+</button></div>`
      : '';
    return `
      <div class="preparatifs">
        <p class="avec">${TEXTES.depart} : <strong>${ARMES[s.arme].nom}</strong><small>${ARMES[s.arme].effet}</small></p>
        <div class="armes">${armes.join('')}</div>
        ${profondeur}
      </div>`;
  }

  private rafraichirPreparatifs(e: HTMLElement): void {
    e.querySelector('.preparatifs')?.replaceWith(el(this.preparatifs()));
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
        <li>
          ${ICONES_TALENTS[id]}
          <div><h3>${t.nom}<span class="rangs" role="img" aria-label="rang ${s.talents[id]} sur ${t.prix.length}">${rangs}</span></h3><p>${t.effet}</p></div>
          ${prix === null ? `<span class="acquis">${A.complet}</span>` : `<button data-talent="${id}" aria-label="${t.nom} : ${prix} ${A.monnaie}" ${prix > s.etincelles ? 'disabled' : ''}>${ETINCELLE}${prix}</button>`}
        </li>`;
    };
    const e = el(`
      <section class="ecran atelier">
        <header><h2>${A.titre}</h2><span class="monnaie" role="status" aria-label="${s.etincelles} ${A.monnaie}">${ETINCELLE}${s.etincelles}</span><p>${A.sous}</p></header>
        <ul>${IDS_TALENTS.map(ligne).join('')}</ul>
        <button class="principal" data-seuil>${A.retour}</button>
      </section>`);
    e.addEventListener('click', (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('button');
      if (!b) return;
      if ('seuil' in b.dataset) this.montrerSeuil();
      if (b.dataset.talent && this.actions.apprendre(b.dataset.talent as IdTalent)) {
        const haut = e.scrollTop;
        this.montrerAtelier();
        this.ecran!.classList.add('sans-entree');
        this.ecran!.scrollTop = haut;
      }
    });
    this.montrer(e);
  }

  /** Ce que porte le Lampiste : trois armes, trois objets. */
  private porte(p: Partie): string {
    const rangee = (ids: readonly IdAmelioration[], places: number, nom: string): string => {
      const pris = ids.filter((id) => p.niveaux[id] > 0);
      const cases = pris.map((id) => `<li class="${p.niveaux[id] >= NIVEAU_EVOLUE ? 'evoluee' : ''}" title="${nomPorte(id, p.niveaux[id])}">${ICONES[id]}<b>${p.niveaux[id] >= NIVEAU_EVOLUE ? '✦' : ROMAINS[p.niveaux[id]]}</b></li>`);
      while (cases.length < places) cases.push(`<li class="vide" aria-label="${TEXTES.porteRien}"></li>`);
      return `<div><small>${nom}</small><ul>${cases.join('')}</ul></div>`;
    };
    return `<div class="porte">${rangee(IDS_ARMES, EMPLACEMENTS.armes, TEXTES.porte.armes)}${rangee(IDS_PASSIFS, EMPLACEMENTS.passifs, TEXTES.porte.objets)}</div>`;
  }

  /** Ce que les habitants attendent, à relire pendant une pause. */
  private demandesEnCours(): string {
    const lignes = IDS_HABITANTS.flatMap((id) => {
      const d = demandeDe(this.save, id);
      if (!d || !estRevenu(this.save, id) || demandePrete(this.save, id)) return [];
      return [ligneDemande(id, d, this.save.habitants[id].progres)];
    });
    return lignes.length ? `<ul class="attentes">${lignes.join('')}</ul>` : '';
  }

  montrerPause(p: Partie): void {
    const e = el(`
      <section class="ecran voile">
        ${this.boutonSon('coin')}
        <h2>${TEXTES.pause}</h2>
        <div class="filet" style="width:180px;color:var(--trait)">${FILET}</div>
        ${this.porte(p)}
        ${this.demandesEnCours()}
        <div class="actions">
          <button class="principal" data-reprendre>${TEXTES.reprendre}</button>
          <button class="discret" data-abandonner>${TEXTES.abandonner}</button>
        </div>
      </section>`);
    e.querySelector('[data-reprendre]')!.addEventListener('click', () => this.actions.reprendre());
    e.querySelector('[data-abandonner]')!.addEventListener('click', () => this.actions.abandonner());
    this.montrer(e);
  }

  montrerChoix(p: Partie): void {
    const cartes = p.choix.map((id) => {
      const a = lireCarte(id, p.niveaux);
      return `
        <button class="carte ${a.genre}" data-id="${id}">
          ${ICONES[id]}
          <div>
            <small class="famille">${TEXTES.genres[a.genre]}</small>
            <h3>${a.nom}<small>${a.genre === 'evolution' ? '✦' : a.nouvelle ? TEXTES.nouveau : ROMAINS[a.niveau]}</small></h3>
            <p>${a.effet}</p>
            ${a.promesse ? `<p class="promesse">${a.promesse}</p>` : ''}
          </div>
        </button>`;
    });
    const coffret = p.offrande === 'coffret';
    const e = el(`
      <section class="ecran choix">
        <header><h2>${coffret ? TEXTES.coffret : `${TEXTES.niveau} ${p.niveau}`}</h2><p>${coffret ? TEXTES.coffretSous : TEXTES.niveauSous}</p></header>
        <div class="cartes">${cartes.join('')}</div>
        ${p.relances > 0 ? `<button class="discret" data-relancer>${TEXTES.relancer} (${p.relances})</button>` : ''}
        ${this.porte(p)}
      </section>`);
    // le pouce était en train de jouer : on n'accepte rien pendant un battement
    const ouvert = performance.now();
    e.addEventListener('click', (ev) => {
      const carte = (ev.target as Element).closest<HTMLElement>('.carte');
      if (performance.now() - ouvert < 320) return;
      if (carte) this.actions.choisir(carte.dataset.id as IdAmelioration);
      else if ((ev.target as Element).closest('[data-relancer]')) this.actions.relancer();
    });
    this.montrer(e);
  }

  montrerFin(p: Partie, victoire: boolean, gains: Gains): void {
    const t = victoire ? TEXTES.victoire : TEXTES.defaite;
    const texte = victoire
      ? TEXTES.victoire.phrases.join('<br>')
      : TEXTES.defaite.phrases[Math.floor(Math.random() * TEXTES.defaite.phrases.length)]!;
    const b = TEXTES.bilan;
    const s = this.save;
    const C = TEXTES.cite;
    const nouvelles = [
      ...gains.retours.map((id) => C.rentre(HABITANTS[id].nom, HABITANTS[id].metier)),
      ...gains.armes.map((id) => TEXTES.debloquee(ARMES[id].nom)),
      ...(gains.profondeur ? [TEXTES.profondeurOuverte] : []),
    ];
    const suivis = gains.avances.map((id) => {
      const d = demandeDe(s, id)!;
      return demandePrete(s, id)
        ? `<li class="fait">${C.attend(HABITANTS[id].nom)}</li>`
        : ligneDemande(id, d, s.habitants[id].progres);
    });
    // toujours dire ce que la prochaine nuit peut apporter
    const suivante = PAR_LAMPES.find((id) => !armeOuverte(id, s));
    const but = !nouvelles.length && !suivis.length && suivante ? TEXTES.verrou(ARMES[suivante].nom, ARMES[suivante].depart! - s.lampes) : '';
    const e = el(`
      <section class="ecran voile fin ${victoire ? 'victoire' : ''}">
        <h2>${t.titre}</h2>
        <p>${texte}</p>
        <dl class="bilan">
          <div><dt>${b.lampes}</dt><dd>${p.nbAllumes} sur ${p.reverberes.length}</dd></div>
          <div><dt>${b.temps}</dt><dd>${duree(p.temps)}</dd></div>
          <div><dt>${b.ombres}</dt><dd>${p.bilan.ombres}</dd></div>
          <div><dt>${b.niveau}</dt><dd>${p.niveau}</dd></div>
        </dl>
        <p class="gain">${ETINCELLE}<strong>${gains.etincelles}</strong> ${b.etincelles(gains.etincelles)}</p>
        ${gains.objets.length ? `<div class="seuil-laisse"><small>${TEXTES.seuilLaisse}</small><div>${gains.objets.map((o) => vignette(o)).join('')}</div></div>` : ''}
        ${suivis.length ? `<ul class="attentes">${suivis.join('')}</ul>` : ''}
        ${nouvelles.map((n) => `<p class="nouvelle">${n}</p>`).join('')}
        ${but ? `<p class="but">${but}</p>` : ''}
        <div class="actions">
          <button class="principal" data-seuil>${TEXTES.retour}</button>
          <button class="second" data-jouer>${t.bouton}</button>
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
    this.dernier = { v: -1, c: -1, n: -1, l: -1, t: -1, g: -1, basse: false };
    this.vie.classList.remove('basse');
    this.gardien.hidden = true;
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
    const t = Math.floor(p.temps);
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
    if (p.niveau !== d.n) this.cire.querySelector('b')!.textContent = `${TEXTES.niveau} ${(d.n = p.niveau)}`;
    if (t !== d.t) {
      d.t = t;
      this.minuteur.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    }
    const g = p.veilleur ? Math.max(0, Math.ceil((100 * p.veilleur.e.vie) / p.veilleur.e.vieMax)) : -1;
    if (g !== d.g) {
      d.g = g;
      this.gardien.hidden = g < 0;
      this.gardien.style.setProperty('--p', String(g / 100));
      this.gardien.setAttribute('aria-valuenow', String(g));
    }
    if (p.nbAllumes !== d.l) {
      d.l = p.nbAllumes;
      this.lampes.innerHTML = p.reverberes.map((r) => `<span class="${r.allume ? 'vive' : ''}">${LAMPE}</span>`).join('');
      this.lampes.setAttribute('aria-label', `${p.nbAllumes} réverbères allumés sur ${p.reverberes.length}`);
    }
  }

  /** Montre un indice, une seule fois dans la vie de la sauvegarde. */
  indiquer(id: IdIndice, urgent = false): void {
    if (this.save.indicesVus.includes(id)) return;
    this.save.indicesVus.push(id);
    this.dire(INDICES[id], urgent);
  }

  /** Une phrase, à son tour, en haut de l'écran : jamais sous le pouce. */
  dire(texte: string, urgent = false): void {
    if (urgent) {
      this.file.unshift(texte);
      this.finIndice = Math.min(this.finIndice, this.horloge);
      this.lieu.classList.remove('la');
      this.finLieu = 0;
    } else this.file.push(texte);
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
    const texte = this.file.shift();
    if (!texte) return;
    this.indice.textContent = insecable(texte);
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
