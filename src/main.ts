import './interface/style.css';
import { IDS_AMELIORATIONS, lireCarte, peutEvoluer, type IdAmelioration } from './donnees/ameliorations';
import { IDS_ARMES } from './donnees/armes';
import { COFFRET } from './donnees/lampiste';
import { REVERBERE } from './donnees/quartier';
import { prixTalent } from './donnees/talents';
import { TEXTES } from './donnees/textes';
import { Commandes } from './entree';
import { Interface, type Gains } from './interface/interface';
import { PAS, Partie } from './moteur/partie';
import type { Evenement } from './moteur/types';
import { Rendu } from './rendu/rendu';
import { armeOuverte, charger, enregistrer } from './sauvegarde';
import { Son } from './son/son';

type Etat = 'seuil' | 'jeu' | 'pause' | 'choix' | 'fin';

const params = new URLSearchParams(location.search);
const essai = params.has('essai');
const nouvelleGraine = (): number => Number(params.get('graine')) || Math.floor(Math.random() * 2 ** 31);

const save = charger();
const toile = document.querySelector<HTMLCanvasElement>('#scene')!;
const rendu = new Rendu(toile);
const son = new Son(save.son);
const commandes = new Commandes(toile);

/** Le seuil : le Lampiste attend sur le parvis, près d'un réverbère éteint. */
function sceneDuSeuil(): Partie {
  const p = new Partie(nouvelleGraine());
  Object.assign(p.joueur, { x: 944, y: 474, ox: 944, oy: 474 });
  p.ennemis = [];
  return p;
}

let partie = sceneDuSeuil();
let etat: Etat = 'seuil';
let accumulateur = 0;
let dernier = performance.now();
/** Arrêt sur image après un coup (s). */
let gel = 0;
/** Reprise en douceur après un choix : la vitesse remonte de 0,25 à 1. */
let elan = 1;
let finDans = 0;
let gains: Gains = { etincelles: 0, armes: [], profondeur: false };

const mouvement = matchMedia('(prefers-reduced-motion: reduce)');
const accorderMouvement = (): void => {
  rendu.mouvementReduit = mouvement.matches;
  rendu.particules.densite = mouvement.matches ? 0.4 : 1;
};
mouvement.addEventListener('change', accorderMouvement);
accorderMouvement();

const ui = new Interface(document.querySelector('#interface')!, {
  jouer() {
    son.reveiller();
    partie = new Partie(nouvelleGraine(), { arme: save.arme, talents: save.talents, profondeur: save.profondeur });
    rendu.cadrage = 0.045;
    rendu.presages = true;
    rendu.recommencer(partie);
    accumulateur = 0;
    gel = 0;
    elan = 1;
    finDans = 0;
    etat = 'jeu';
    ui.entrerEnJeu();
    ui.indiquer('marcher');
    ui.indiquer('lueur');
  },
  pause: suspendre,
  reprendre() {
    son.reveiller();
    ui.fermer();
    etat = partie.phase === 'choix' ? 'choix' : 'jeu';
    if (etat === 'choix') ui.montrerChoix(partie);
    elan = 0.25;
  },
  // souffler la mèche ne fait rien perdre : la nuit compte comme une autre
  abandonner: () => conclure(false, 0.01),
  seuil: revenirAuSeuil,
  choisir(id: IdAmelioration) {
    const { genre, nom, murmure } = lireCarte(id, partie.niveaux);
    partie.choisir(id);
    ui.fermer();
    if (genre === 'evolution') ui.nommer(nom, murmure!);
    else if (murmure) ui.dire(murmure);
    etat = 'jeu';
    elan = 0.25;
  },
  relancer() {
    if (partie.relancer()) ui.montrerChoix(partie);
  },
  prendreArme(id) {
    save.arme = id;
    enregistrer(save);
  },
  descendre(profondeur) {
    save.profondeur = Math.min(save.profondeurMax, Math.max(1, profondeur));
    enregistrer(save);
  },
  apprendre(id) {
    const prix = prixTalent(id, save.talents);
    if (prix === null || prix > save.etincelles) return false;
    save.etincelles -= prix;
    save.talents[id]++;
    enregistrer(save);
    son.acheter();
    return true;
  },
  basculerSon() {
    save.son = !save.son;
    son.reveiller();
    son.basculer(save.son);
    enregistrer(save);
    return save.son;
  },
}, save);

function suspendre(): void {
  if (etat !== 'jeu') return;
  etat = 'pause';
  commandes.lacher();
  ui.montrerPause(partie);
}

function revenirAuSeuil(): void {
  partie = sceneDuSeuil();
  rendu.cadrage = save.nuits > 0 ? -0.03 : -0.1; // plus haut quand le bas de l'écran sert à se préparer
  rendu.presages = false;
  rendu.recommencer(partie);
  etat = 'seuil';
  ui.montrerSeuil();
}

function conclure(victoire: boolean, attente = victoire ? 5.6 : 1.9): void {
  etat = 'fin';
  finDans = attente;
  commandes.lacher();
  ui.quitterLeJeu();
  save.nuits++;
  save.record = Math.max(save.record, partie.nbAllumes);
  const avant = save.lampes;
  save.lampes += partie.nbAllumes;
  gains = {
    etincelles: partie.etincelles,
    armes: IDS_ARMES.filter((id) => armeOuverte(id, save.lampes) && !armeOuverte(id, avant)),
    profondeur: victoire && partie.profondeur === save.profondeurMax,
  };
  save.etincelles += gains.etincelles;
  if (victoire) {
    save.victoires++;
    save.meilleurTemps = Math.min(save.meilleurTemps ?? Infinity, partie.temps);
    if (gains.profondeur) save.profondeurMax++;
  }
  enregistrer(save);
}

function recevoir(e: Evenement): void {
  rendu.recevoir(e, partie);
  son.recevoir(e);
  switch (e.type) {
    case 'touche':
      gel = e.souffle ? 0.09 : 0.045;
      ui.indiquer('coup');
      break;
    case 'embrasement':
      gel = 0.05;
      break;
    case 'cire':
      ui.indiquer('cire');
      break;
    case 'inspire':
      ui.indiquer('moucheur', true);
      break;
    case 'reveilMime':
      ui.indiquer('mime', true);
      break;
    case 'debutTenue':
      ui.indiquer('reverbere', true);
      break;
    case 'allume': {
      const r = partie.reverberes[e.indice]!;
      const reste = partie.reverberes.length - partie.nbAllumes;
      ui.nommer(r.nom, reste ? r.murmure : TEXTES.silence);
      ui.indiquer('refuge');
      if (reste === 1) ui.indiquer('derniere');
      break;
    }
    case 'veilleur':
      ui.nommer('', TEXTES.veilleur.entree); // son nom est déjà sur sa jauge
      ui.indiquer('brulure');
      break;
    case 'geste':
      ui.indiquer('geste', true);
      break;
    case 'larme':
      ui.indiquer('veuve', true);
      break;
    case 'renaissance':
      gel = 0.12;
      break;
    case 'niveau':
      etat = 'choix';
      commandes.lacher();
      ui.montrerChoix(partie);
      break;
    case 'defaite':
      conclure(false);
      break;
    case 'victoire':
      conclure(true);
      break;
    default:
  }
}

/** Les indices qui tiennent à une situation, pas à un événement. */
function observer(): void {
  const { joueur: j } = partie;
  if (partie.fioles.some((f) => Math.hypot(f.x - j.x, f.y - j.y) < 170)) ui.indiquer('fiole');
  if (partie.reverberes.some((r) => !r.allume && !r.enCours && r.progres > 0.05)) ui.indiquer('revenir');
  if (partie.coffrets.some((k) => !k.pris && Math.hypot(k.x - j.x, k.y - j.y) < COFFRET.lueur)) ui.indiquer('coffret');
  if (partie.ennemis.some((e) => e.type === 'ancien' && Math.hypot(e.x - j.x, e.y - j.y) < 260)) ui.indiquer('ancien');
  if (IDS_AMELIORATIONS.some((id) => peutEvoluer(id, partie.niveaux))) ui.indiquer('evolution');
  if (partie.stagnation > 0.1) ui.indiquer('afflux', true);
}

// ───────── performances : on baisse la définition plutôt que la fluidité ─────────

let lenteur = 0;
function surveiller(dt: number): void {
  if (etat !== 'jeu' || params.has('qualite')) return;
  lenteur = Math.max(0, lenteur + (dt > 0.0215 ? dt : -dt * 1.5));
  if (lenteur > 1.6 && rendu.qualite > 0) {
    rendu.qualite--;
    rendu.redimensionner();
    lenteur = 0;
  }
}

function image(maintenant: number): void {
  const dt = Math.min(0.1, Math.max(0, (maintenant - dernier) / 1000));
  dernier = maintenant;
  surveiller(dt);

  if (etat === 'jeu') {
    if (gel > 0) gel -= dt;
    else {
      elan = Math.min(1, elan + dt * 1.1);
      accumulateur += dt * elan;
      let n = 0;
      while (accumulateur >= PAS && n < 6) {
        partie.avancer(PAS, commandes.lire());
        accumulateur -= PAS;
        n++;
        if (partie.phase !== 'jeu') break;
      }
      if (n === 6) accumulateur = 0;
      for (const e of partie.relever()) recevoir(e);
      observer();
    }
    ui.suivre(partie);
    ui.animer(dt);
  } else if (etat === 'fin' && finDans > 0) {
    finDans -= dt;
    if (finDans <= 0) ui.montrerFin(partie, partie.phase === 'victoire', gains);
  }

  const fige = etat === 'pause' || etat === 'choix';
  rendu.dessiner(partie, Math.min(1, accumulateur / PAS), fige ? 0 : dt, etat === 'jeu' ? commandes.pouce : null);
  son.suivre(partie.vie / partie.stats.vieMax, etat === 'jeu');
  requestAnimationFrame(image);
}

window.addEventListener('resize', () => rendu.redimensionner());
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (etat === 'jeu') suspendre();
    else if (etat === 'pause') document.querySelector<HTMLElement>('[data-reprendre]')?.click();
  }
  if (e.code === 'KeyM') document.querySelector<HTMLElement>('.ecran [data-son], .hud [data-son]')?.click();
  if (etat === 'choix' && /^Digit[123]$/.test(e.code)) {
    document.querySelectorAll<HTMLElement>('.carte')[Number(e.code.slice(5)) - 1]?.click();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    suspendre();
    son.endormir();
  } else {
    dernier = performance.now();
    if (etat !== 'seuil') son.reveiller();
  }
});

if (params.has('qualite')) {
  rendu.qualite = Number(params.get('qualite'));
  rendu.redimensionner();
}

revenirAuSeuil();
requestAnimationFrame(image);

// Hors ligne : seulement dans la version construite.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}

// Prise de mesure pour les tests et les essais automatiques (?essai).
if (essai) {
  Object.assign(window, {
    lampiste: {
      get partie() { return partie; },
      get etat() { return etat; },
      rendu, save, REVERBERE,
    },
  });
}
