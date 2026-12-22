import { AMELIORATIONS, type IdAmelioration } from '../donnees/ameliorations';
import { FLAMME } from '../donnees/flamme';
import { INDICES, TEXTES, type IdIndice } from '../donnees/textes';
import type { Partie } from '../moteur/partie';
import type { Sauvegarde } from '../sauvegarde';
import { FILET, FLAMMECHE, ICONES, LAMPE, PAUSE, SON_NON, SON_OUI } from './icones';

const ROMAINS = ['', 'I', 'II', 'III', 'IV', 'V'];

export const duree = (s: number): string => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')}`;

function el(html: string): HTMLElement {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
}

export interface Actions {
  jouer(): void;
  pause(): void;
  reprendre(): void;
  abandonner(): void;
  seuil(): void;
  choisir(id: IdAmelioration): void;
  basculerSon(): boolean;
}

export class Interface {
  private readonly hud: HTMLElement;
  private readonly chandelle: HTMLElement;
  private readonly cire: HTMLElement;
  private readonly lampes: HTMLElement;
  private readonly minuteur: HTMLElement;
  private readonly indice: HTMLElement;
  private readonly lieu: HTMLElement;
  private ecran: HTMLElement | null = null;
  private dernier = { f: -1, c: -1, l: -1, t: -1, basse: false };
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
          <div class="chandelle" role="meter" aria-label="Flamme" aria-valuemin="0" aria-valuemax="100"><i></i><b>${FLAMMECHE}</b></div>
          <div class="cire" aria-hidden="true"><i></i></div>
          <div class="sous"><span class="lampes"></span><span class="minuteur"></span></div>
        </div>
        ${this.boutonSon()}
      </div>`);
    this.chandelle = this.hud.querySelector('.chandelle')!;
    this.cire = this.hud.querySelector('.cire')!;
    this.lampes = this.hud.querySelector('.lampes')!;
    this.minuteur = this.hud.querySelector('.minuteur')!;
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
    const souvenir = s.victoires > 0 && s.meilleurTemps
      ? `Nuits tenues : ${s.victoires}. La plus courte : ${duree(s.meilleurTemps)}.`
      : s.nuits > 0
        ? `Nuits traversées : ${s.nuits}. Réverbères tenus : ${s.record} sur 3.`
        : '';
    const e = el(`
      <section class="ecran seuil">
        ${this.boutonSon('coin')}
        <h1>Le Dernier <em>Lampiste</em></h1>
        <div class="filet">${FILET}</div>
        <p class="accroche">${TEXTES.accroche.join('<br>')}</p>
        <div class="pied">
          <p class="souvenir">${souvenir}</p>
          <button class="principal" data-jouer>${TEXTES.jouer}</button>
        </div>
      </section>`);
    e.querySelector('[data-jouer]')!.addEventListener('click', () => this.actions.jouer());
    this.hud.hidden = true;
    this.effacerIndices();
    this.montrer(e);
  }

  montrerPause(): void {
    const e = el(`
      <section class="ecran voile">
        ${this.boutonSon('coin')}
        <h2>${TEXTES.pause}</h2>
        <div class="filet" style="width:180px;color:var(--trait)">${FILET}</div>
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
      const a = AMELIORATIONS[id];
      return `
        <button class="carte" data-id="${id}">
          ${ICONES[id]}
          <div>
            <h3>${a.nom}<small>${ROMAINS[p.niveaux[id] + 1]}</small></h3>
            <dl>
              <div class="gain"><dt>${TEXTES.puissance}</dt><dd>${a.gain}</dd></div>
              <div class="prix"><dt>${TEXTES.lumiere}</dt><dd>${a.prix}</dd></div>
            </dl>
          </div>
        </button>`;
    });
    const e = el(`
      <section class="ecran choix">
        <header><h2>${TEXTES.niveau}</h2><p>${TEXTES.niveauSous}</p></header>
        <div class="cartes">${cartes.join('')}</div>
      </section>`);
    // le pouce était en train de jouer : on n'accepte rien pendant un battement
    const ouvert = performance.now();
    e.addEventListener('click', (ev) => {
      const carte = (ev.target as Element).closest<HTMLElement>('.carte');
      if (carte && performance.now() - ouvert > 320) this.actions.choisir(carte.dataset.id as IdAmelioration);
    });
    this.montrer(e);
  }

  montrerFin(p: Partie, victoire: boolean): void {
    const t = victoire ? TEXTES.victoire : TEXTES.defaite;
    const texte = victoire
      ? TEXTES.victoire.phrases.join('<br>')
      : TEXTES.defaite.phrases[Math.floor(Math.random() * TEXTES.defaite.phrases.length)]!;
    const b = TEXTES.bilan;
    const e = el(`
      <section class="ecran voile fin ${victoire ? 'victoire' : ''}">
        <h2>${t.titre}</h2>
        <p>${texte}</p>
        <dl class="bilan">
          <dt>${b.lampes}</dt><dd>${p.nbAllumes} sur ${p.reverberes.length}</dd>
          <dt>${b.temps}</dt><dd>${duree(p.temps)}</dd>
          <dt>${b.ombres}</dt><dd>${p.bilan.ombres}</dd>
          ${victoire ? `<dt>${b.basse}</dt><dd>${Math.round(p.bilan.flammeBasse)}</dd>` : ''}
        </dl>
        <div class="actions">
          <button class="principal" data-jouer>${t.bouton}</button>
          <button class="discret" data-seuil>${TEXTES.retour}</button>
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
    this.dernier = { f: -1, c: -1, l: -1, t: -1, basse: false };
  }

  suivre(p: Partie): void {
    const f = Math.round((p.flamme / p.stats.flammeMax) * 200) / 200;
    const c = Math.round(p.progresNiveau * 100) / 100;
    const t = Math.floor(p.temps);
    const d = this.dernier;
    if (f !== d.f) {
      this.chandelle.style.setProperty('--f', String(f));
      this.chandelle.setAttribute('aria-valuenow', String(Math.round(f * 100)));
      d.f = f;
    }
    const basse = p.flamme < FLAMME.seuilAlerte;
    if (basse !== d.basse) this.chandelle.classList.toggle('basse', (d.basse = basse));
    if (c !== d.c) this.cire.style.setProperty('--c', String((d.c = c)));
    if (t !== d.t) {
      d.t = t;
      this.minuteur.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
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
    } else this.file.push(texte);
  }

  nommer(nom: string, murmure: string): void {
    this.lieu.innerHTML = `<strong>${nom}</strong><span>${murmure}</span>`;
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
    this.indice.textContent = texte;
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
