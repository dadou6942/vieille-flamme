import type { Sauvegarde } from '../sauvegarde';
import { CARNET } from './carnet';
import { HABITANTS, IDS_HABITANTS, type BilanNuit } from './cite';
import type { IdExploit } from './expedition';
import { IDS_PERSOS, type IdPerso } from './personnages';
import type { IdQuartier } from './quartier';

/** Des défis. Chacun remet une étoile dans le ciel ; six étoiles font une constellation. */
export interface FicheEtoile {
  nom: string;
  texte: string;
  /** Est-ce fait ? `n` est la nuit qui vient de finir, ou null quand on regarde seulement où l'on en est. */
  faite: (s: Sauvegarde, n: BilanNuit | null) => boolean;
  /** Où l'on en est, quand cela se compte : [fait, à faire]. */
  compte?: (s: Sauvegarde) => [number, number];
  /** Ce compte est en secondes. */
  duree?: true;
}

const dansLaNuit = (nom: string, texte: string, si: (n: BilanNuit) => boolean): FicheEtoile => ({ nom, texte, faite: (_, n) => n !== null && si(n) });
const alAube = (nom: string, texte: string, si: (n: BilanNuit) => boolean): FicheEtoile => dansLaNuit(nom, texte, (n) => n.aube && si(n));
const auLong = (nom: string, texte: string, but: number, compter: (s: Sauvegarde) => number): FicheEtoile => ({
  nom, texte, faite: (s) => compter(s) >= but, compte: (s) => [Math.min(but, Math.floor(compter(s))), but],
});
const ailleurs = (nom: string, texte: string, id: IdQuartier): FicheEtoile => ({ nom, texte, faite: (s) => s.rues[id].aubes > 0 });
const avec = (nom: string, texte: string, id: IdPerso): FicheEtoile => ({ nom, texte, faite: (s) => s.aubesDe[id] > 0 });
const enRoute = (nom: string, texte: string, id: IdExploit): FicheEtoile => ({ nom, texte, faite: (s) => s.expeditions.exploits.includes(id) });

export interface Constellation {
  nom: string;
  /** Dit quand les six étoiles y sont. */
  legende: string;
  /** Six places, dans un carré de 100 sur 70, et les traits qui les relient. */
  places: readonly [number, number][];
  traits: readonly [number, number][];
  etoiles: readonly FicheEtoile[];
}

export const CONSTELLATIONS: readonly Constellation[] = [
  {
    nom: 'La Lanterne', legende: 'Elle se lève la première. Les marins s’y fiaient plus qu’au phare.',
    places: [[50, 4], [27, 26], [73, 26], [50, 44], [33, 66], [67, 66]], traits: [[0, 1], [0, 2], [1, 4], [2, 5], [4, 5]],
    etoiles: [
      auLong('Premier matin', 'Vois l’aube', 1, (s) => s.victoires),
      auLong('Rue par rue', 'Rallume 60 lampes, toutes nuits comptées', 60, (s) => s.lampes),
      alAube('D’un bon pas', 'Vois l’aube d’une ronde en moins de six minutes', (n) => n.but === 'ronde' && n.temps < 360),
      alAube('De justesse', 'Vois l’aube après être descendu sous un dixième de ta vie', (n) => n.vieMin < 0.1),
      alAube('Presque sans trembler', 'Vois l’aube sans jamais descendre sous la moitié de ta vie', (n) => n.vieMin >= 0.5),
      alAube('Au fond de la Nuit', 'Vois l’aube en difficulté 5 ou plus', (n) => n.profondeur >= 5),
    ],
  },
  {
    nom: 'La Clé', legende: 'Elle ouvre une porte, mais personne ne sait laquelle. On la garde quand même.',
    places: [[8, 24], [26, 8], [26, 40], [46, 24], [90, 24], [80, 46]], traits: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5]],
    etoiles: [
      dansLaNuit('Le métier rentre', 'Fais évoluer une arme', (n) => n.evolutions >= 1),
      dansLaNuit('À deux voix', 'Réussis une combinaison entre deux armes évoluées', (n) => n.accords >= 1),
      alAube('Un seul outil', 'Vois l’aube sans jamais prendre une deuxième arme', (n) => n.armes === 1),
      alAube('Vaille que vaille', 'Vois l’aube après avoir accepté un pacte', (n) => n.felees >= 1),
      dansLaNuit('Cinq serrures', 'Ouvre 5 coffres dans la même nuit', (n) => n.coffrets >= 5),
      auLong('Tous les métiers', 'Vois l’aube en partant avec 5 armes différentes', 5, (s) => s.armesAube.length),
    ],
  },
  {
    nom: 'La Cloche', legende: 'Certains soirs, on jurerait qu’elle penche. C’est le vent, là-haut.',
    places: [[50, 4], [35, 27], [65, 27], [20, 54], [80, 54], [50, 67]], traits: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 5]],
    etoiles: [
      dansLaNuit('Un grand ménage', 'Dissipe 8 000 ombres dans la même nuit', (n) => n.ombres >= 8000),
      auLong('Chut', 'Fais taire 10 Crieurs', 10, (s) => s.carnet.sonneur ?? 0),
      auLong('Le fil rompu', 'Dissipe 10 Sœurs', 10, (s) => s.carnet.jumelle ?? 0),
      auLong('Consolée', 'Vaincs la Grande Pleureuse', 1, (s) => s.carnet.mere ?? 0),
      auLong('À hauteur d’homme', 'Dissipe 60 Géants', 60, (s) => s.carnet.ancien ?? 0),
      auLong('Bestiaire complet', 'Rencontre toutes les ombres', CARNET.length, (s) => Object.keys(s.carnet).length),
    ],
  },
  {
    nom: 'Le Pont', legende: 'D’une rive à l’autre du ciel. On ne sait pas encore ce qu’il y a en face.',
    places: [[5, 52], [24, 26], [50, 14], [76, 26], [95, 52], [50, 42]], traits: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 4]],
    etoiles: [
      ailleurs('L’autre rive', 'Vois l’aube à Noyelune', 'canaux'),
      ailleurs('Correspondance', 'Vois l’aube à Sifflenoir', 'gare'),
      ailleurs('À toute volée', 'Vois l’aube à Tombeglas', 'cloches'),
      ailleurs('Sous les tilleuls', 'Vois l’aube à Hauteronce', 'jardins'),
      dansLaNuit('La rue s’en charge', 'Laisse la rue dissiper 40 ombres dans une nuit : trains, cloches, mains ou statues', (n) => n.rue >= 40),
      alAube('Pied sûr', 'Vois l’aube hors de Cendrefond sans que la rue te blesse', (n) => n.quartier !== 'cendres' && n.quartier !== 'place' && n.coupsDeRue === 0),
    ],
  },
  {
    nom: 'Le Chien', legende: 'Il court après la Lanterne depuis toujours. Il ne veut pas l’attraper.',
    places: [[6, 30], [27, 12], [58, 26], [92, 6], [32, 62], [70, 62]], traits: [[0, 1], [1, 2], [2, 3], [1, 4], [2, 5]],
    etoiles: [
      auLong('Soleil de poche', 'Possède un objet Légendaire', 1, (s) => Object.values(s.malle).filter((g) => g[3] > 0).length),
      auLong('Tiré à quatre épingles', 'Porte quatre objets Épiques ou mieux', 4, (s) => Object.values(s.portes).filter((p) => p && p.grade >= 2).length),
      auLong('Quelqu’un de content', 'Satisfais toutes les demandes d’un habitant', 1, (s) => IDS_HABITANTS.filter((id) => s.habitants[id].etape >= HABITANTS[id].demandes.length).length),
      auLong('Maître verrier', 'Pose 12 verres au vitrail', 12, (s) => s.vitrail.length),
      { ...auLong('Sans dormir', 'Tiens trois minutes en mode sans fin', 180, (s) => s.blanche), duree: true },
      auLong('Tout le monde dehors', 'Fais revenir les cinq habitants', IDS_HABITANTS.length, (s) => IDS_HABITANTS.filter((id) => s.lampes >= HABITANTS[id].retour).length),
    ],
  },
  {
    nom: 'La Ronde', legende: 'Six étoiles qui se tiennent la main. On les croyait très loin les unes des autres.',
    places: [[50, 4], [88, 18], [88, 52], [50, 66], [12, 52], [12, 18]], traits: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
    etoiles: [
      avec('Les mains pleines', 'Vois l’aube avec Alice', 'ciriere'),
      avec('Le pas lourd', 'Vois l’aube avec Hugo', 'fondeur'),
      avec('C’était écrit', 'Vois l’aube avec Rose', 'veuve'),
      avec('Sous les bravos', 'Vois l’aube avec Lila', 'actrice'),
      avec('Vu d’en bas', 'Vois l’aube avec Jules', 'astronome'),
      dansLaNuit('Maître de son art', 'Réunis les trois savoir-faire d’un même personnage', (n) => n.savoirs >= 3),
    ],
  },
  {
    nom: 'La Pie', legende: 'Elle en a une septième au bec. On la voit certains soirs, si l’on ne dit rien.',
    places: [[95, 25], [73, 15], [45, 34], [5, 63], [27, 8], [60, 51]], traits: [[0, 1], [1, 2], [2, 3], [2, 4], [1, 5], [5, 2]],
    etoiles: [
      auLong('Bonne nuit, Lou', 'Ramène Lou chez elle', 1, (s) => s.buts.escorte.aubes),
      alAube('Sans un souffle', 'Ramène Lou sans que sa lanterne s’éteigne', (n) => n.but === 'escorte' && n.intacte),
      auLong('Tenir la place', 'Vois l’aube d’un siège', 1, (s) => s.buts.siege.aubes),
      alAube('Toutes ses branches', 'Vois l’aube d’un siège sans perdre une seule branche', (n) => n.but === 'siege' && n.intacte),
      auLong('Rendez-moi ça', 'Vois l’aube d’une chasse', 1, (s) => s.buts.chasse.aubes),
      alAube('À vol d’oiseau', 'Vois l’aube d’une chasse en moins de trois minutes et demie', (n) => n.but === 'chasse' && n.temps < 210),
    ],
  },
  {
    nom: 'L’Échelle', legende: 'Six barreaux, puis plus rien. Celui qui l’a posée là devait monter très haut.',
    places: [[16, 66], [50, 66], [32, 35], [66, 35], [48, 4], [82, 4]], traits: [[0, 2], [2, 4], [1, 3], [3, 5], [0, 1], [2, 3], [4, 5]],
    etoiles: [
      auLong('Tout en haut', 'Réussis une expédition', 1, (s) => s.expeditions.reussies),
      enRoute('D’une traite', 'Réussis une expédition sans t’arrêter chez Alice', 'sansRepos'),
      enRoute('Le grand tour', 'Réussis une expédition en passant par les cinq quartiers', 'cinqQuartiers'),
      enRoute('La tête dure', 'Réussis une expédition en franchissant deux nuits rudes', 'deuxRudes'),
      enRoute('Trois flammes', 'Réussis une expédition avec trois armes évoluées', 'troisFlammes'),
      auLong('Chacun son tour', 'Réussis une expédition avec les six personnages', IDS_PERSOS.length, (s) => IDS_PERSOS.filter((id) => s.expeditions.medailles[id] > 0).length),
    ],
  },
];

export const NOMBRE_ETOILES = CONSTELLATIONS.reduce((n, c) => n + c.etoiles.length, 0);
/** Ce que vaut une étoile, et ce que vaut la sixième d'une constellation, en lucioles. */
export const PRIX_ETOILE = { une: 20, constellation: 120 } as const;
/** Une étoile se nomme par sa place : constellation × 6 + rang. */
export const etoile = (i: number): FicheEtoile => CONSTELLATIONS[Math.floor(i / 6)]!.etoiles[i % 6]!;
