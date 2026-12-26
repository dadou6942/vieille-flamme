import './interface/style.css';
import './interface/expedition.css';
import { accordDe } from './donnees/accords';
import { IDS_AMELIORATIONS, lireCarte, nouvelles, peutEvoluer, type IdCarte } from './donnees/ameliorations';
import { IDS_ARMES, NIVEAU_EVOLUE, type IdArme } from './donnees/armes';
import { BUTS } from './donnees/buts';
import { estHalte } from './donnees/expedition';
import { COFFRET } from './donnees/lampiste';
import { QUARTIERS, REVERBERE, type IdLieu } from './donnees/quartier';
import { prixTalent } from './donnees/talents';
import { GRANDS, TEXTES } from './donnees/textes';
import { Ecran } from './ecran';
import { Commandes } from './entree';
import { fermerFeuille, feuilleOuverte } from './interface/feuille';
import type { Bout, Passage } from './interface/expedition';
import { leverRideau } from './interface/rideau';
import { Interface, type Gains, type Restee, type Vue } from './interface/interface';
import { arrivee, entrer, escaleDe, etapeIci, expeditionOuverte, garderDuButin, nuitDe, partir, profiterDeLaHalte, rangerSac, rapporter, recevoirPrix, rentrer, repartir } from './moteur/expedition';
import { graver, reprendre as rouvrir } from './moteur/memoire';
import { Chasse } from './moteur/chasse';
import { PAS, Partie } from './moteur/partie';
import type { Evenement } from './moteur/types';
import { JAUGES, Rendu } from './rendu/rendu';
import { armeOuverte, butDe, butOuvert, butsOuverts, decouvertes, poserVerre, releverEtoiles, remplirCarnet, compterNuit, estRevenu, fondre, fontesPossibles, gagesDe, monumentAllume, ajouter, persoOuvert, porter, porteurDe, lieuOuvert, etatDesLieux, nouveautes, quartiersOuverts, remettre, saluer, tournerBut, trouvailles } from './moteur/cite';
import { Alea } from './moteur/alea';
import { IDS_HABITANTS, IDS_MONUMENTS } from './donnees/cite';
import type { Piece } from './donnees/objets';
import { VueCite } from './rendu/cite';
import { Allure, finesseRetenue, Journal, retenirFinesse } from './rendu/finesse';
import { CARTE } from './rendu/gl/matiere';
import { MoteurGL } from './rendu/gl/moteur';
import { carteSure } from './rendu/gl/prudence';
import { chargerPieces } from './rendu/planche';
import { portraitOmbre } from './rendu/portraits';
import coffreBas from './interface/coffreBas.webp';
import coffreHaut from './interface/coffreHaut.webp';
import grandHeros from './interface/heros.webp';
import illustrations from './interface/illustrations.webp';
import { Mesure } from './mesure';
import { charger, ecrireCode, enregistrer, noterChute, nuitRangee, oublierNuit, rangerNuit, remplacer } from './sauvegarde';
import type { Air } from './son/musique';
import { Son } from './son/son';

/**
 * `carte`, `escale` : en expédition, entre deux nuits. On regarde le chemin, ou l'on choisit ce qu'une halte ou une nuit franchie propose.
 * `mesure` : l'essai de fluidité des réglages.
 */
type Etat = 'seuil' | 'carte' | 'escale' | 'jeu' | 'pause' | 'choix' | 'fin' | 'finale' | 'mesure';

const params = new URLSearchParams(location.search);
const essai = params.has('essai');
const nouvelleGraine = (): number => Number(params.get('graine')) || Math.floor(Math.random() * 2 ** 31);

/** Les images de l'interface, demandées tout de suite plutôt qu'à l'ouverture de l'écran qui les montre. */
const PREMIERES = [illustrations, grandHeros, coffreBas, coffreHaut];
const gardees: HTMLImageElement[] = [];
async function peindreDAvance(url: string): Promise<void> {
  const im = new Image();
  im.src = url;
  gardees.push(im);
  await im.decode();
}

const save = charger();
const toile = document.querySelector<HTMLCanvasElement>('#scene')!;
const ecran = new Ecran(toile);
// la carte graphique peint le jeu ; sans elle, ou si elle peine, le canevas s'en charge (?rendu=gl ou ?rendu=2d pour choisir)
const choix = params.get('rendu');
const moteur = choix === '2d' || (!choix && !carteSure()) ? null : MoteurGL.ouvrir(toile, choix === 'gl');
CARTE.active = !!moteur;
const rendu = new Rendu(toile, moteur, QUARTIERS[save.quartier]);
const son = new Son(save.son, save.reglages);
const commandes = new Commandes(toile);

/** Entre deux nuits, on regarde la ville depuis l'autre rive. */
const cite = new VueCite();
/** Où tombe l'eau à l'écran, et la place laissée au-dessus des flèches (pixels). */
const CADRES: Record<Vue, { eau: number; haut: number }> = {
  premier: { eau: 0.67, haut: 196 }, seuil: { eau: 0.5, haut: 112 }, cite: { eau: 0.325, haut: 66 }, expedition: { eau: 0.62, haut: 74 }, finale: { eau: 0.62, haut: 216 },
};
/** En expédition, la ville est le chemin : on s'en approche. */
const SERRE = 1.7;
let vue: Vue = 'premier';

/** Où se tenait la ville la dernière fois qu'on a vu la carte : elle ne bouge pas derrière les cartes à choisir. */
const rive = { eau: 0, milieu: 0.5 };

/** Au seuil, la rive s'arrête au-dessus du panneau, quelle que soit la hauteur du téléphone. */
function cadre(l: number, h: number): { eau: number; haut: number; milieu?: number } {
  const c = CADRES[vue];
  const haut = c.haut + ecran.haut;
  const eau = c.eau + ecran.haut / 2 / h;
  if (vue === 'finale') {
    // la ville tient entre les mots et les comptes, et l'on voit encore celui qui la regarde
    const mots = document.querySelector<HTMLElement>('.dernier');
    const comptes = document.querySelector<HTMLElement>('.chemin');
    if (h <= 500) return { eau: 0.62, haut: 40 };
    if (mots && comptes) return { eau: (comptes.offsetTop - (h > 700 ? 98 : 64)) / h, haut: mots.offsetTop + mots.offsetHeight + 26 };
  }
  if (vue === 'expedition') {
    const pied = document.querySelector<HTMLElement>('.expedition .pied');
    const carte = document.querySelector<HTMLElement>('.expedition .ville');
    const couche = h <= 500 && l > h; // le panneau est à côté : la ville se range derrière le chemin
    if (pied) rive.eau = couche ? 0.86 : (pied.offsetTop - 12) / h;
    if (carte) rive.milieu = couche ? (carte.offsetLeft + carte.offsetWidth / 2) / l : 0.5;
    return { eau: Math.max(0.3, rive.eau || eau), haut, milieu: rive.milieu };
  }
  const panneau = vue === 'seuil' ? document.querySelector<HTMLElement>('.seuil .pied')?.offsetTop : undefined;
  if (!panneau) return { eau, haut };
  if (panneau < 200) return { eau: 0.62, haut: 40 }; // téléphone couché : la ville passe derrière le panneau
  const petit = h <= 700; // la feuille de style y retire le titre
  return { eau: Math.min(eau, (panneau - (petit ? 46 : 88)) / h), haut: petit ? 62 + ecran.haut : haut };
}

let partie = new Partie(nouvelleGraine());
let etat: Etat = 'seuil';
let accumulateur = 0;
let dernier = performance.now();
/** Arrêt sur image (s), pour la chute d’un gardien et la renaissance seulement : à chaque coup reçu, on croyait le téléphone à la peine. */
let gel = 0;
/** Reprise en douceur après un choix, le temps de reposer le pouce : la vitesse remonte de là à 1, en un tiers de seconde. */
const REPRISE = 0.5;
let elan = 1;
/** Quand une rue n'est pas prête, le jeu l'attend un peu avant de partir, au plus ce temps (s) : c'est court, et l'œil est au rideau. */
const RETENUE = 0.7;
let retenue = 0;
let finDans = 0;
let gains: Gains = { etincelles: 0, armes: [], profondeur: false, objets: [], gages: [], chemin: [], avances: [], retours: [], quartiers: [], buts: [], expedition: false, etoiles: [], pages: [] };
let restee: Restee | null = null;
/** Ce que la dernière étape a rapporté, et l'expédition refermée, s'il ne reste qu'à en faire le bilan. */
let passage: Passage | null = null;
let bout: Bout | null = null;
/** Entre deux nuits, avec la ville sous les yeux. */
const auBourg = (): boolean => etat === 'seuil' || etat === 'carte' || etat === 'escale';
/** Clarté du ciel au-dessus de la cité, de 0 à 1. Une fois la lampe posée, il en reste toujours un peu. */
let jour = 0;
const AUBE_GARDEE = 0.4;

/** Un niveau gagné éclaire la rue un court instant, puis viennent les cartes (s). */
let attenteChoix = 0;
let mesure: Mesure | null = null;

/** L'image allégée des réglages, telle qu'appliquée. */
let allege = false;
/** La finesse voulue : `?qualite=2` la plus belle, `1` au milieu, `0` allégée. Sinon, celle qui tenait la dernière fois. */
rendu.regler(params.has('qualite') ? Math.round((rendu.crans.length - 1) * (1 - Number(params.get('qualite')) / 2)) : finesseRetenue());
const nouvelleAllure = (): Allure => new Allure(rendu.crans, rendu.cran, retenirFinesse);
let allure = nouvelleAllure();
const journal = new Journal();
const mouvement = matchMedia('(prefers-reduced-motion: reduce)');
const calme = (): boolean => save.reglages.calme || mouvement.matches;
/** Applique les réglages, et ce que le téléphone demande de son côté. */
const accorder = (): void => {
  const { contours, grandsTextes, leger } = save.reglages;
  const doux = calme();
  rendu.apaiser(doux);
  rendu.contours = contours;
  if (!params.has('qualite') && allege !== leger) {
    allege = leger;
    rendu.regler(leger ? rendu.crans.length - 1 : finesseRetenue());
    allure = nouvelleAllure();
  }
  cite.mouvementReduit = doux;
  document.documentElement.toggleAttribute('data-calme', doux);
  document.documentElement.toggleAttribute('data-grand', grandsTextes);
  son.regler(save.reglages);
};
mouvement.addEventListener('change', accorder);
accorder();

const ui = new Interface(document.querySelector('#interface')!, {
  jouer() {
    son.reveiller();
    oublierNuit();
    partie = new Partie(nouvelleGraine(), {
      arme: save.arme, perso: porteurDe(save), talents: save.talents, profondeur: save.profondeur, presage: save.presage, vitrail: save.vitrail, nuits: save.nuits, decouvertes: decouvertes(save), quartier: save.quartier, but: butDe(save), veilles: save.fin ? 0 : save.veilles,
      pieces: Object.values(save.portes).filter((p): p is Piece => p !== null),
    });
    sortir();
    if (partie.but) {
      const { id } = partie.but;
      ui.nommer(BUTS[id].nom, BUTS[id].texte);
      ui.indiquer(CONSEILS[id]);
    } else if (save.nuits > 0) {
      ui.nommer(partie.quartier.nom, partie.derniere && save.veilles && !save.fin ? TEXTES.derniere.huile : partie.quartier.phrase);
      if (!partie.derniere) ui.indiquer('ailleurs');
    }
  },
  pause: suspendre,
  reprendre() {
    son.reveiller();
    ui.fermer();
    etat = partie.phase === 'choix' ? 'choix' : 'jeu';
    if (etat === 'choix') ui.montrerChoix(partie);
    elan = REPRISE;
    retenue = RETENUE;
    noter('reprise');
  },
  // souffler la mèche ne fait rien perdre : la nuit compte comme une autre
  abandonner: () => (partie.etape ? finirEtape(0.01, true) : partie.blanche === null ? conclure(false, 0.01) : conclureBlanche(0.01)),
  rester() {
    if (!partie.rester()) return;
    son.reveiller();
    for (const e of partie.relever()) recevoir(e);
    accumulateur = 0;
    gel = 0;
    elan = REPRISE;
    etat = 'jeu';
    ui.entrerEnJeu();
    ui.nommer(TEXTES.blanche.lieu, TEXTES.blanche.phrase);
  },
  seuil() {
    const deLaVille = auBourg();
    revenirAuSeuil();
    if (!calme() && !deLaVille) leverRideau('noir');
  },
  ouvrirExpedition() {
    const deLaVille = auBourg();
    ouvrirExpedition();
    if (!calme() && !deLaVille) leverRideau('noir');
  },
  partirEnExpedition() {
    son.reveiller();
    partir(save, nouvelleGraine());
    enregistrer(save);
    ouvrirExpedition();
  },
  viser(id) {
    const { quartier } = save.expedition!.carte[id]!;
    if (quartier) emmenager(250, quartier);
  },
  avancer(id) {
    const x = save.expedition;
    if (!x || (x.ici === null && !entrer(x, id))) return;
    son.reveiller();
    enregistrer(save);
    if (estHalte(etapeIci(x)!.genre)) ouvrirExpedition();
    else sortirEnRoute();
  },
  seReposer(dormir) {
    profiter(dormir);
  },
  prendre() {
    recevoirPrix(save.expedition!, save, partie);
    if (partie.phase === 'choix') return montrerCartes();
    son.recevoirDon();
    continuer();
  },
  arreterExpedition() {
    const x = save.expedition!;
    bout = { x, retour: rentrer(save), passage: null, rentre: true };
    enregistrer(save);
    ui.montrerRetour(bout);
  },
  choisir(id: IdCarte) {
    const { genre, murmure } = lireCarte(id, partie.niveaux);
    const connus = partie.accords.length;
    partie.choisir(id);
    if (genre === 'offre') son.acheter();
    const suite = (): void => {
      if (partie.phase === 'choix') return ui.montrerChoix(partie); // le coffret avait une flamme de plus
      if (etat === 'escale') return continuer();
      ui.fermer();
      if (genre !== 'evolution' && murmure) ui.dire(murmure);
      etat = 'jeu';
      elan = REPRISE;
      noter('carte');
    };
    if (genre !== 'evolution') return suite();
    const accords = partie.accords.slice(connus);
    const reveiller = (): void => {
      const accord = accords.shift();
      if (!accord) return suite();
      const autre = IDS_ARMES.find((k) => k !== id && partie.niveaux[k] >= NIVEAU_EVOLUE && accordDe(k, id as IdArme) === accord)!;
      son.evoluer();
      ui.montrerAccord(accord, autre, id as IdArme, reveiller);
    };
    son.evoluer();
    ui.montrerEvolution(id as IdArme, reveiller);
  },
  refuser() {
    partie.refuser();
    if (etat === 'escale') return continuer();
    ui.fermer();
    etat = 'jeu';
    elan = REPRISE;
    noter('carte');
  },
  relancer() {
    if (partie.relancer()) ui.montrerChoix(partie);
  },
  prendreArme(id) {
    save.arme = id;
    enregistrer(save);
  },
  prendrePerso(id) {
    if (!persoOuvert(save, id)) return;
    save.perso = id;
    if (save.quartier === 'place' && id !== 'noctambre') save.quartier = 'cendres'; // la dernière nuit n'est qu'à lui
    son.enfiler();
    enregistrer(save);
  },
  descendre(profondeur) {
    save.profondeur = Math.min(save.profondeurMax, Math.max(1, profondeur));
    enregistrer(save);
  },
  allerA(id) {
    if (!lieuOuvert(save, id)) return;
    save.quartier = id;
    enregistrer(save);
    emmenager(300);
  },
  prendreBut(id) {
    if (!butOuvert(save, id)) return;
    save.but = id;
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
  regarder(v) {
    vue = v;
  },
  porter(p) {
    if (porter(save, p)) son.enfiler();
    lever();
  },
  fondre(p) {
    const neuf = fondre(save, p);
    if (neuf) son.fondre();
    lever();
    return neuf;
  },
  toutFondre() {
    // une fonte peut en permettre une autre
    const faits: Piece[] = [];
    for (let p = fontesPossibles(save)[0]; p; p = fontesPossibles(save)[0]) faits.push(fondre(save, p)!);
    if (faits.length) son.fondre();
    lever();
    return faits;
  },
  rencontrer(id) {
    save.habitants[id].vu = true;
    enregistrer(save);
  },
  remettre(id) {
    if (remettre(save, id)) son.recevoirDon();
    lever();
  },
  poserVerre(i) {
    if (!poserVerre(save, i)) return false;
    son.poserVerre();
    lever();
    return true;
  },
  leverLaTete() {
    save.etoilesVues = save.etoiles.length;
    enregistrer(save);
  },
  portraitOmbre: (t, type, connue) => portraitOmbre(t, rendu.sil, type, connue),
  saluer(id) {
    if (saluer(save, id)) son.recevoirDon();
    enregistrer(save);
  },
  lirePresage(id) {
    save.presage = id;
    enregistrer(save);
  },
  regler() {
    accorder();
    enregistrer(save);
  },
  reprendrePartie(neuve) {
    oublierNuit(); // elle appartenait à l'autre partie
    remplacer(save, neuve);
    son.basculer(save.son);
    accorder();
    fermerFeuille(false);
    revenirAuSeuil();
  },
  mesurer() {
    fermerFeuille(false);
    mesure = new Mesure(rendu, journal.texte);
    etat = 'mesure';
    ui.montrerMesure();
  },
  arreterMesure: finirMesure,
  basculerSon() {
    save.son = !save.son;
    son.reveiller();
    son.basculer(save.son);
    enregistrer(save);
    return save.son;
  },
}, save);

/** Ce qu'on vient de faire a peut-être remis une étoile dans le ciel. */
function lever(): void {
  releverEtoiles(save, null);
  enregistrer(save);
}

/** Range la nuit en cours : un téléphone ferme un jeu sans prévenir dès qu'on regarde ailleurs. */
function garder(): void {
  if (!(etat === 'jeu' || etat === 'pause' || etat === 'choix') || !(partie.phase === 'jeu' || partie.phase === 'choix')) return;
  try {
    rangerNuit(save, graver(partie));
  } catch {
    // ne pas pouvoir la ranger n'empêche ni la pause ni la suite ; et une copie dépassée ne vaut rien
    oublierNuit();
  }
}

/** Le jeu s'ouvre sur la nuit laissée en plan, en pause. Vrai s'il y en avait une. */
function retrouver(): boolean {
  const nuit = nuitRangee(save);
  if (!nuit) return false;
  try {
    partie = rouvrir(nuit);
  } catch {
    oublierNuit();
    return false;
  }
  rendu.recommencer(partie);
  etat = 'pause';
  ui.entrerEnJeu();
  ui.suivre(partie);
  ui.montrerPause(partie, true);
  return true;
}

function suspendre(): void {
  if (etat !== 'jeu') return;
  garder();
  etat = 'pause';
  commandes.lacher();
  ui.montrerPause(partie);
}

function finirMesure(): void {
  if (!mesure) return;
  const { texte, fini } = mesure;
  if (!fini) mesure.arreter();
  mesure = null;
  revenirAuSeuil();
  if (fini) ui.montrerResultat(texte);
}

function revenirAuSeuil(): void {
  etat = 'seuil';
  ui.montrerSeuil();
  emmenager();
}

let demenagement = 0;
/** La rue où l'on descendra se prépare depuis la ville. `delai` : le temps de choisir (ms), pour ne pas bâtir tous les quartiers qu'on fait défiler. */
function emmenager(delai = 0, ou: IdLieu = save.quartier): void {
  clearTimeout(demenagement);
  demenagement = window.setTimeout(() => {
    if (auBourg()) rendu.habiter(QUARTIERS[ou]);
  }, delai);
}

/** Le conseil de chaque but, la première fois qu'on le vit. */
const CONSEILS = { escorte: 'lou', siege: 'siege', chasse: 'pie' } as const;

/** Une nuit commence, depuis le bourg ou en route : de la précédente, il ne reste rien. */
function sortir(): void {
  if (!params.has('qualite') && !allege && allure.recommencer()) {
    rendu.regler(allure.cran);
    journal.changer(allure.cran, 0);
  }
  rendu.recommencer(partie);
  accumulateur = 0;
  gel = 0;
  elan = 1;
  retenue = RETENUE;
  finDans = 0;
  attenteChoix = 0;
  etat = 'jeu';
  ui.entrerEnJeu();
  if (!calme()) leverRideau('lampe');
  ui.indiquer('marcher');
  ui.indiquer('lueur');
}

// ───────── l'expédition ─────────

/** Montre l'expédition là où elle en est : avant le départ, devant la carte, ou dans une étape qu'on n'a pas finie. */
function ouvrirExpedition(): void {
  const x = save.expedition;
  etat = 'carte';
  if (!x) {
    if (save.expeditions.butin.length) return choisirButin(ouvrirExpedition);
    return ui.montrerExpedition(partie, { quoi: 'depart' });
  }
  partie = escaleDe(x, save);
  const k = etapeIci(x);
  if (x.prix || (k && estHalte(k.genre))) {
    etat = 'escale';
    if (x.prix) ui.montrerExpedition(partie, { quoi: 'franchie', passage });
    else if (k!.genre === 'repos') ui.montrerExpedition(partie, { quoi: 'repos' });
    else profiter(false);
  } else if (!k && x.bagage && partie.solder()) {
    // ses dernières gouttes valaient un niveau
    etat = 'escale';
    montrerCartes();
  } else ui.montrerExpedition(partie, { quoi: 'chemin' });
}

/** La nuit d'une étape. */
function sortirEnRoute(): void {
  oublierNuit();
  partie = nuitDe(save.expedition!, save);
  sortir();
  const { but, etape, quartier } = partie;
  const id = but?.id ?? 'ronde';
  if (etape!.gardien) ui.nommer(quartier.nom, TEXTES.expedition.haut);
  else ui.nommer(BUTS[id].nom, BUTS[id].court ?? BUTS[id].texte);
  if (but) ui.indiquer(CONSEILS[but.id]);
}

/** Des cartes à choisir loin de la nuit : ici, rien ne tourne, et ce qu'elles déclenchent ne regarde personne. */
function montrerCartes(): void {
  partie.relever();
  if (partie.offrande !== 'coffret') return ui.montrerChoix(partie);
  son.ouvrirCoffret(partie.flammes + 1);
  ui.montrerCoffret(partie.flammes + 1, () => ui.montrerChoix(partie));
}

/** Prend ce que propose la halte. */
function profiter(dormir: boolean): void {
  if (profiterDeLaHalte(save.expedition!, partie, dormir)) return montrerCartes();
  son.recevoirDon();
  continuer();
}

/** Plus rien à choisir ici : on range ce qu'on a, et l'on regarde la carte. */
function continuer(): void {
  const x = save.expedition!;
  if (x.ici === null) rangerSac(x, partie);
  else repartir(x, partie);
  passage = null;
  enregistrer(save);
  ouvrirExpedition();
}

/** La nuit d'une étape vient de finir : franchie, gagnée tout en haut, ou perdue. `rentre` : il a choisi de s'arrêter là. */
function finirEtape(attente: number, rentre = false): void {
  oublierNuit();
  etat = 'fin';
  finDans = attente;
  commandes.lacher();
  ui.quitterLeJeu();
  const x = save.expedition!;
  const { bilan } = x;
  const avant = { lieux: etatDesLieux(save), objets: bilan.objets.length, pages: bilan.pages.length, etoiles: bilan.etoiles.length };
  rapporter(x, save, partie);
  const k = etapeIci(x)!;
  const gagnee = x.prix;
  if (gagnee && k.genre === 'gardien') repartir(x, partie);
  bout = !gagnee || arrivee(x) ? { x, retour: rentrer(save), passage: null, rentre } : null;
  passage = {
    temps: partie.temps, ombres: partie.bilan.ombres, etincelles: partie.etincelles,
    objets: bilan.objets.slice(avant.objets), pages: bilan.pages.slice(avant.pages), etoiles: bilan.etoiles.slice(avant.etoiles), ...nouveautes(avant.lieux, save),
  };
  if (bout) bout.passage = passage;
  else {
    const { titre, phrases } = TEXTES.expedition.franchie;
    ui.nommer(titre, phrases[k.rang % phrases.length]!);
  }
  enregistrer(save);
}

/** La scène s'est tue : ce que l'étape a laissé, ou le bilan si l'expédition s'arrête là. */
function apresEtape(): void {
  if (!bout) {
    ouvrirExpedition();
    if (!calme()) leverRideau('noir');
  } else if (save.expeditions.butin.length) choisirButin(() => ui.montrerRetour(bout!));
  else ui.montrerRetour(bout);
}

function choisirButin(apres: () => void): void {
  ui.montrerButin(save.expeditions.butin, (i) => {
    garderDuButin(save, i);
    son.recevoirDon();
    lever();
    apres();
  });
}

function conclure(victoire: boolean, attente = victoire ? (partie.derniere ? 7 : 5.6) : 1.9): void {
  oublierNuit();
  etat = 'fin';
  finDans = attente;
  commandes.lacher();
  ui.quitterLeJeu();
  const possibles = butsOuverts(save).length;
  const enRoute = expeditionOuverte(save);
  save.nuits++;
  save.record = Math.max(save.record, partie.nbAllumes);
  const nuit = partie.nuit;
  const ouvertes = IDS_ARMES.filter((id) => armeOuverte(id, save));
  const rouverts = quartiersOuverts(save);
  const presents = IDS_HABITANTS.filter((id) => estRevenu(save, id));
  const avances = compterNuit(save, nuit); // d'abord ceux qui étaient déjà là
  const gages = gagesDe(nuit, save).map((o) => o.id);
  const objets = trouvailles(new Alea(nouvelleGraine()), nuit, save, partie.presage.objets);
  save.lampes += partie.nbAllumes;
  const { id: ou } = partie.quartier;
  const rue = ou === 'place' ? { nuits: 0, aubes: 0 } : save.rues[ou];
  rue.nuits++;
  if (partie.derniere) save[victoire ? 'fin' : 'veilles']++;
  else tournerBut(save, nuit.but, victoire);
  if (victoire) {
    rue.aubes++;
    save.victoires++;
    if (!partie.derniere && !partie.but) save.meilleurTemps = Math.min(save.meilleurTemps ?? Infinity, partie.temps); // les autres nuits sont plus courtes
    save.aubesDe[partie.perso.id]++;
    if (!save.armesAube.includes(partie.armeDeDepart)) save.armesAube.push(partie.armeDeDepart);
  }
  const pages = remplirCarnet(save, partie.bilan.tues);
  gains = {
    etincelles: partie.etincelles,
    armes: IDS_ARMES.filter((id) => armeOuverte(id, save) && !ouvertes.includes(id)),
    profondeur: victoire && !partie.derniere && partie.profondeur === save.profondeurMax,
    objets, gages, avances,
    chemin: nouvelles(decouvertes(save)),
    quartiers: quartiersOuverts(save).filter((id) => !rouverts.includes(id)),
    buts: butsOuverts(save).slice(possibles),
    expedition: !enRoute && expeditionOuverte(save),
    retours: IDS_HABITANTS.filter((id) => estRevenu(save, id) && !presents.includes(id)),
    pages, etoiles: [],
  };
  save.etincelles += gains.etincelles;
  for (const o of objets) ajouter(save, o);
  if (gains.profondeur) save.profondeurMax++;
  gains.etoiles = releverEtoiles(save, nuit);
  if (partie.derniere && victoire) {
    save.quartier = 'cendres'; // demain, on ira où l'on voudra
    jour = 0;
    ui.nommer('', TEXTES.derniere.pose);
  }
  enregistrer(save);
}

/** La nuit blanche finit toujours pareil. On retient combien de temps on a tenu. */
function conclureBlanche(attente = 1.9): void {
  oublierNuit();
  etat = 'fin';
  finDans = attente;
  commandes.lacher();
  ui.quitterLeJeu();
  const temps = partie.blanche!;
  const avant = save.blanche;
  save.blanche = Math.max(avant, temps);
  const pages = remplirCarnet(save, partie.bilan.tues);
  save.etincelles += partie.etincellesBlanches;
  restee = { temps, record: save.blanche, neuf: temps > avant && avant > 0, etincelles: partie.etincellesBlanches, pages, etoiles: releverEtoiles(save, null) };
  enregistrer(save);
}

function recevoir(e: Evenement): void {
  recents.push({ type: e.type, quand: dernier });
  rendu.recevoir(e, partie);
  son.recevoir(e);
  switch (e.type) {
    case 'touche':
      ui.indiquer('coup');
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
      if (!partie.but || partie.but.id === 'chasse') ui.indiquer('reverbere', true);
      break;
    case 'allume': {
      const r = partie.reverberes[e.indice]!;
      const reste = partie.reverberes.length - partie.nbAllumes;
      const { but } = partie;
      // la Nuit se tait quand un gardien va venir ; chez Lou, la dernière lampe est celle de sa porte
      ui.nommer(r.nom, partie.silence ? TEXTES.silence : but?.id === 'escorte' && !reste ? TEXTES.escorte.porte : r.murmure);
      if (but?.id === 'siege') break;
      ui.indiquer('refuge');
      if (reste === 1 && but?.id !== 'escorte' && partie.etape?.gardien !== false) ui.indiquer('derniere');
      break;
    }
    case 'eteint':
      if (partie.but?.id === 'siege' && partie.blanche === null) ui.dire(TEXTES.siege.perdue);
      break;
    case 'mord':
      ui.indiquer(partie.but?.id === 'siege' ? 'branche' : 'lanterne');
      break;
    case 'soufflee':
      ui.indiquer('soufflee', true);
      break;
    case 'reveilLou':
      ui.nommer(TEXTES.escorte.reveil.titre, TEXTES.escorte.reveil.phrase);
      break;
    case 'jarre':
      ui.indiquer('jarre', true);
      break;
    case 'envol':
      ui.indiquer('envol', true);
      break;
    case 'piePrise':
      ui.indiquer('prise', true);
      break;
    case 'gardien':
      ui.nommer('', (partie.derniere && TEXTES.derniere.echos[e.ennemi]) || GRANDS[e.ennemi]!.entree); // son nom est déjà sur sa jauge
      ui.indiquer(e.ennemi === 'mere' ? 'mere' : 'brulure');
      break;
    case 'deuxAs':
      ui.dire(TEXTES.qui.double);
      break;
    case 'ruee':
      ui.nommer(TEXTES.ruee.titre, TEXTES.ruee.phrase);
      break;
    case 'rueeRompue':
      ui.dire(TEXTES.ruee.rompue);
      break;
    case 'mortGardien':
      if (e.ennemi === 'mere') ui.dire(TEXTES.mereVaincue);
      gel = 0.12;
      break;
    case 'mimeAllume':
      if (partie.derniere?.lueurs.length === 1) ui.dire(TEXTES.derniere.mime);
      break;
    case 'adieu':
      ui.nommer('', TEXTES.derniere.adieu);
      ui.dire(TEXTES.derniere.chacun);
      ui.dire(TEXTES.derniere.poteau);
      break;
    case 'glas':
      ui.indiquer('sonneur', true);
      break;
    case 'tend':
      ui.indiquer('jumelles', true);
      break;
    case 'procession':
      ui.indiquer('procession');
      break;
    case 'offrande':
      ui.dire(TEXTES.offrande);
      break;
    case 'profanation':
      ui.dire(TEXTES.profanation);
      break;
    case 'marchand':
      ui.indiquer('marchand');
      break;
    case 'etal':
      etat = 'choix';
      commandes.lacher();
      ui.montrerChoix(partie);
      break;
    case 'geste':
      ui.indiquer('geste', true);
      break;
    case 'larme':
      ui.indiquer('veuve', true);
      break;
    case 'maree':
      ui.indiquer('maree', true);
      break;
    case 'sifflet':
      ui.indiquer('train', true);
      break;
    case 'frisson':
      ui.indiquer('cloches', true);
      break;
    case 'pierre':
      if (e.frappe) ui.indiquer('statues', true);
      break;
    case 'main':
      ui.indiquer('mains', true);
      break;
    case 'plongeon':
      ui.indiquer('plongeon', true);
      break;
    case 'renaissance':
      gel = 0.12;
      break;
    case 'niveau':
      etat = 'choix';
      commandes.lacher();
      if (e.flammes) {
        son.ouvrirCoffret(e.flammes);
        ui.montrerCoffret(e.flammes, () => ui.montrerChoix(partie));
      } else attenteChoix = 0.38;
      break;
    case 'defaite':
      if (partie.etape) finirEtape(1.9);
      else if (partie.blanche === null) conclure(false);
      else conclureBlanche();
      break;
    case 'franchie':
      finirEtape(2.3);
      break;
    case 'victoire':
      if (partie.etape) finirEtape(5.6);
      else conclure(true);
      break;
    default:
  }
}

/** Les indices qui tiennent à une situation, pas à un événement. */
function observer(): void {
  const { joueur: j } = partie;
  if (partie.fioles.some((f) => Math.hypot(f.x - j.x, f.y - j.y) < 170)) ui.indiquer('fiole');
  if (partie.but?.id !== 'escorte' && partie.reverberes.some((r) => !r.allume && !r.enCours && r.progres > 0.05)) ui.indiquer('revenir');
  if (partie.but instanceof Chasse && partie.but.pies.some((q) => q.etat === 'lasse' && Math.hypot(q.x - j.x, q.y - j.y) < 360)) ui.indiquer('lasse', true);
  if (partie.coffrets.some((k) => !k.pris && Math.hypot(k.x - j.x, k.y - j.y) < COFFRET.lueur)) ui.indiquer('coffret');
  if (partie.ennemis.some((e) => e.type === 'ancien' && Math.hypot(e.x - j.x, e.y - j.y) < 260)) ui.indiquer('ancien');
  if (partie.ennemis.some((e) => e.type === 'porteur' && Math.hypot(e.x - j.x, e.y - j.y) < 260)) ui.indiquer('porteur');
  if (IDS_AMELIORATIONS.some((id) => peutEvoluer(id, partie.niveaux))) ui.indiquer('evolution');
  if (partie.stagnation > 0.1) ui.indiquer('afflux', true);
}

// ───────── performances : on baisse la définition plutôt que la fluidité ─────────

let etatVu: Etat = 'seuil';
/** Ce qui vient de se passer, et quand : une image qui accroche a presque toujours sa cause dans la précédente. */
let recents: { type: string; quand: number }[] = [];

/** Ce que l'interface vient de faire compte aussi : fermer une feuille de cartes, c'est de la mise en page. */
function noter(type: string): void {
  recents.push({ type, quand: performance.now() });
}
/** Durée de notre propre travail dans l'image précédente (ms) : le reste d'un accroc vient de la carte graphique, du navigateur ou du téléphone. */
let calcul = 0;

/** « Noyelune 2:31, 48 ombres, 3 lampes, gardien, calcul 3 ms, après allume mort » */
function raconter(): string {
  const p = partie;
  const grand = p.gardien ? ', gardien' : p.mere ? ', mère' : '';
  const apres = [...new Set(recents.map((f) => f.type))].slice(0, 6).join(' ');
  return `${p.quartier.nom}${p.but ? ` (${p.but.id})` : ''} ${Math.floor(p.temps / 60)}:${String(Math.floor(p.temps % 60)).padStart(2, '0')}, ${p.ennemis.length} ombres, ${p.nbAllumes} lampes${grand}${rendu.prepare ? '' : ', en préparation'}, calcul ${calcul.toFixed(0)} ms${apres ? `, après ${apres}` : ''}`;
}

function surveiller(dt: number): void {
  if (etat === 'jeu') {
    recents = recents.filter((f) => dernier - f.quand < 60 + dt * 1000);
    journal.noter(dt, raconter);
  }
  if (params.has('qualite') || allege) return;
  if (allure.crans !== rendu.crans) allure = nouvelleAllure(); // la carte graphique a renoncé en route
  if (etat !== etatVu) allure.reprendre();
  etatVu = etat;
  if ((etat !== 'jeu' && !auBourg()) || !allure.suivre(dt)) return;
  rendu.regler(allure.cran);
  journal.changer(allure.cran, etat === 'jeu' ? partie.temps : 0);
}

/** Images passées depuis que tout est à l'arrêt. */
let figees = 0;

/** L'air du moment. La boîte se tait quand la Nuit gagne, et entre la dernière lampe et le gardien. */
function air(): Air {
  if (auBourg()) return 'seuil';
  if (etat === 'finale' || partie.apaisee) return 'aube';
  if (etat === 'mesure') return 'rien';
  if (partie.phase === 'victoire') return partie.etape && !partie.etape.gardien ? 'rien' : 'aube'; // une étape franchie n'est pas encore l'aube
  if (partie.phase === 'defaite' || etat === 'fin') return 'rien';
  if (partie.gardien || partie.mere) return 'combat';
  if (partie.silence) return 'rien';
  // Lou est devant sa porte : plus personne ne viendra
  return partie.but?.id === 'escorte' && partie.nbAllumes === partie.reverberes.length && partie.blanche === null ? 'aube' : 'nuit';
}

function image(maintenant: number): void {
  const reel = Math.max(0, (maintenant - dernier) / 1000);
  const dt = Math.min(0.1, reel);
  dernier = maintenant;
  const retaille = ecran.mesurer();
  if (retaille) rendu.redimensionner();
  rendu.hautLibre = JAUGES + ecran.haut;
  surveiller(reel);

  if (etat === 'jeu') {
    if (gel > 0) gel -= dt;
    else if (retenue > 0 && !rendu.prepare) retenue -= dt;
    else {
      retenue = 0;
      elan = Math.min(1, elan + dt * 1.6);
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
  } else if (etat === 'choix' && attenteChoix > 0) {
    attenteChoix -= dt;
    if (attenteChoix <= 0) {
      ui.montrerChoix(partie);
      garder(); // le jeu s'arrête pour choisir : le bon moment, personne ne sent rien
    }
  } else if (etat === 'fin' && finDans > 0) {
    finDans -= dt;
    if (partie.derniere || partie.etape) ui.animer(dt);
    if (finDans <= 0) {
      if (partie.etape) apresEtape();
      else if (partie.derniere?.posee) {
        etat = 'finale';
        ui.montrerFinale(gains.etincelles);
      } else if (partie.blanche !== null && restee) ui.montrerFinBlanche(restee);
      else ui.montrerFin(partie, partie.phase === 'victoire', gains);
    }
  }

  const fige = etat === 'pause' || (etat === 'choix' && attenteChoix <= 0);
  // ce qui reste à préparer avance plus vite quand rien ne bouge
  rendu.hate = fige || etat === 'mesure' || (etat === 'jeu' && retenue > 0) ? 3 : 1;
  if (auBourg() || etat === 'finale') {
    jour = etat === 'finale' ? Math.min(1, jour + dt / 9) : save.fin ? Math.max(AUBE_GARDEE, jour - dt / 2) : 0;
    rendu.peindre((c, l, h, dpr, refleter) => {
      const { eau, haut, milieu } = cadre(l, h);
      cite.dessiner(c, l, h, dpr, dt, {
        lampes: save.lampes, aubes: save.victoires, etoiles: save.etoiles,
        habitants: IDS_HABITANTS.filter((id) => estRevenu(save, id)),
        monuments: IDS_MONUMENTS.filter((id) => monumentAllume(save, id)),
        jour, libre: etat === 'finale', qui: etat === 'finale' ? 'noctambre' : porteurDe(save),
      }, eau, haut, refleter, vue === 'expedition' ? SERRE : 1, milieu);
    });
  } else if (mesure) {
    mesure.avancer(reel);
    ui.suivreMesure(mesure.ombres, mesure.reste);
    if (mesure.fini) finirMesure();
  } else {
    // à l'arrêt, la même image reste à l'écran : la repeindre soixante fois par seconde ne ferait que chauffer le téléphone
    figees = fige ? figees + 1 : 0;
    if (figees < 10 || figees % 30 === 0 || retaille || !rendu.prepare) rendu.dessiner(partie, Math.min(1, accumulateur / PAS), fige ? 0 : dt, etat === 'jeu' ? commandes.pouce : null, dt);
  }
  son.suivre(partie.vie / partie.stats.vieMax, etat === 'jeu', air(), {
    lampes: partie.nbAllumes, tenue: partie.reverberes.some((r) => r.enCours), phase: (partie.gardien ?? partie.mere)?.phase ?? 1, loin: etat === 'pause' || etat === 'choix',
  });
}

/** Images ratées d'affilée. */
let ratees = 0;
/** Une erreur ne doit jamais figer l'écran : on passe à l'image suivante, et si rien ne revient, on le dit. */
function tourner(maintenant: number): void {
  try {
    const debut = performance.now();
    image(maintenant);
    calcul = performance.now() - debut;
    ratees = 0;
  } catch (e) {
    if (ratees++ === 0) reportError(e);
    figees = 0; // même à l'arrêt, on réessaie aussitôt
    if (ratees > 40) {
      const enNuit = etat === 'jeu' || etat === 'pause' || etat === 'choix';
      etat = 'fin'; // quitter la page ne doit pas ranger de nouveau la nuit qui vient de tomber
      noterChute();
      ui.montrerPanne(enNuit && nuitRangee(save) !== null);
      return;
    }
  }
  requestAnimationFrame(tourner);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && feuilleOuverte()) fermerFeuille();
  else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (etat === 'jeu') suspendre();
    else if (etat === 'pause') document.querySelector<HTMLElement>('[data-reprendre]')?.click();
  }
  if (e.code === 'KeyM') ui.changerSon();
  if ((etat === 'choix' || etat === 'escale') && /^Digit[1234]$/.test(e.code)) {
    document.querySelectorAll<HTMLElement>('.carte')[Number(e.code.slice(5)) - 1]?.click();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    suspendre();
    garder();
    son.endormir();
  } else {
    dernier = performance.now();
    noter('retour');
    figees = 0; // au retour, l'écran peut avoir été vidé
    son.reprendre();
  }
});

// les navigateurs n'ouvrent le son qu'après un geste : le premier toucher, où qu'il tombe
document.addEventListener('click', () => son.reveiller(), { once: true });
cite.surFenetre = () => son.fenetre();
if (save.nuits > 0) lever(); // une partie d'avant les étoiles en a déjà gagné quelques-unes
if (!retrouver()) revenirAuSeuil();

// tout ce qu'on voit en premier est là avant qu'on le montre : ni texte qui change de forme, ni image qui arrive en retard
const attente = document.querySelector<HTMLElement>('#attente');
const aCharger = [
  chargerPieces(), ...PREMIERES.map(peindreDAvance),
  ...['400 20px "IM Fell English SC"', 'italic 400 20px "IM Fell English"', '500 16px "Bricolage Grotesque"', '700 16px "Bricolage Grotesque"'].map((f) => document.fonts.load(f)),
];
son.apprendre();
let faits = 0;
for (const p of aCharger) void p.catch(() => undefined).then(() => attente?.style.setProperty('--fait', String(++faits / aCharger.length)));
void Promise.race([Promise.allSettled(aCharger), new Promise((r) => setTimeout(r, 8000))]).then(() => {
  dernier = performance.now();
  requestAnimationFrame(tourner);
  requestAnimationFrame(() => {
    attente?.classList.add('parti');
    setTimeout(() => attente?.remove(), 600);
  });
});

// Hors ligne : seulement dans la version construite.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}

// Prise de mesure pour les tests et les essais automatiques (?essai).
if (essai) {
  Object.assign(window, {
    lampiste: {
      code: () => ecrireCode(save),
      get partie() { return partie; },
      get etat() { return etat; },
      rendu, save, REVERBERE,
    },
  });
}
