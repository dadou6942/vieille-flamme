import { TEXTES } from '../donnees/textes';
import { ecrireCode, lireCode, partieDAvant, type Reglages, type Sauvegarde } from '../sauvegarde';
import { ouvrirFeuille, repeindreFeuille } from './feuille';
import { CHEVRON, COCHE } from './icones';
import { el } from './outils';

export interface ActionsReglages {
  /** Un réglage vient de changer : l'appliquer tout de suite. */
  regler(): void;
  /** Remplace la partie en cours, et revient au seuil. */
  reprendrePartie(s: Sauvegarde): void;
  /** Lance l'essai de fluidité. Absent pendant une nuit. */
  mesurer?(): void;
}

const R = TEXTES.reglages;

/** Copie un texte, y compris là où le presse-papiers moderne est refusé. */
export async function copier(texte: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texte);
    return true;
  } catch {
    const z = document.createElement('textarea');
    z.value = texte;
    z.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px';
    document.body.append(z);
    z.select();
    z.setSelectionRange(0, texte.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      // le texte reste affiché : on peut le copier à la main
    }
    z.remove();
    return ok;
  }
}

/** Un bouton qui copie, et le dit. */
export async function copierDepuis(b: HTMLElement, texte: string): Promise<void> {
  const avant = b.innerHTML;
  const ok = await copier(texte);
  b.innerHTML = ok ? `${COCHE}${R.copie}` : R.copieRefusee;
  setTimeout(() => { if (b.isConnected) b.innerHTML = avant; }, 2400);
}

type Bascule = 'grandsTextes' | 'calme' | 'contours' | 'leger';

const curseur = (cle: 'musique' | 'effets', r: Reglages): string => `
  <label class="curseur"><span>${R[cle]}</span><input type="range" min="0" max="100" step="5" value="${Math.round(r[cle] * 100)}" data-volume="${cle}" style="--v:${r[cle]}"></label>`;

const bascule = (cle: Bascule, r: Reglages): string => `
  <li><button class="bascule" role="switch" aria-checked="${r[cle]}" data-bascule="${cle}"><span><b>${R[cle].nom}</b><small>${R[cle].effet}</small></span><i></i></button></li>`;

const resume = (s: Sauvegarde): string => R.resume(s.nuits, s.lampes, s.victoires);

export function ouvrirReglages(s: Sauvegarde, actions: ActionsReglages): void {
  const r = s.reglages;
  const corps = (): string => `
    <h2>${R.titre}</h2>
    <div class="curseurs">${curseur('musique', r)}${curseur('effets', r)}</div>
    <ul class="bascules">${bascule('grandsTextes', r)}${bascule('calme', r)}${bascule('contours', r)}${bascule('leger', r)}</ul>
    <h3>${R.partie.titre}</h3>
    <p class="note">${R.partie.sous}</p>
    <div class="gestes"><button class="second" data-copier>${R.partie.copier}</button><button class="second" data-coller>${R.partie.coller}</button></div>
    ${actions.mesurer ? `<button class="ligne-reglage" data-mesurer><span><b>${R.mesure.titre}</b><small>${R.mesure.sous}</small></span>${CHEVRON}</button>` : ''}
    <p class="version">${R.version(__VERSION__)}</p>`;

  /** Coller un code : on montre d'abord ce qu'il contient, et rien ne se perd. */
  const coller = (): string => `
    <h2>${R.partie.coller}</h2>
    <p class="note">${R.partie.collerSous}</p>
    <textarea data-code rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="LAMPE…" aria-label="${R.partie.coller}"></textarea>
    <div class="trouve" role="status"></div>
    <div class="gestes"><button class="second" data-retour>${R.retour}</button></div>
    ${(() => { const p = partieDAvant(); return p ? `<button class="ligne-reglage" data-avant><span><b>${R.partie.avant}</b><small>${resume(p)}</small></span>${CHEVRON}</button>` : ''; })()}`;

  const f = ouvrirFeuille(R.titre, 'reglages', corps());
  let lue: Sauvegarde | null = null;
  f.addEventListener('input', (ev) => {
    const e = ev.target as HTMLInputElement;
    if (e.dataset.volume) {
      const v = Number(e.value) / 100;
      r[e.dataset.volume as 'musique' | 'effets'] = v;
      e.style.setProperty('--v', String(v));
      actions.regler();
    }
    if ('code' in e.dataset) {
      void lireCode(e.value).then((p) => {
        lue = p;
        const zone = f.querySelector('.trouve');
        if (!zone) return;
        zone.replaceChildren(...(p
          ? [el(`<p><b>${R.partie.trouvee}</b>${resume(p)}</p>`), el(`<button class="principal" data-remplacer>${R.partie.remplacer}</button>`)]
          : e.value.trim() ? [el(`<p class="refus">${R.partie.illisible}</p>`)] : []));
      });
    }
  });
  f.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    const d = b.dataset;
    if (d.bascule) {
      const cle = d.bascule as Bascule;
      r[cle] = !r[cle];
      b.setAttribute('aria-checked', String(r[cle]));
      actions.regler();
    }
    // le code se prépare d'avance : Safari refuse de copier si l'on attend entre le toucher et la copie
    if ('copier' in d) void copierDepuis(b, code);
    if ('coller' in d) repeindreFeuille(coller());
    if ('retour' in d) repeindreFeuille(corps());
    if ('remplacer' in d && lue) actions.reprendrePartie(lue);
    if ('avant' in d) {
      const p = partieDAvant();
      if (p) actions.reprendrePartie(p);
    }
    if ('mesurer' in d) actions.mesurer?.();
  });
  let code = '';
  void ecrireCode(s).then((c) => { code = c; });
}
