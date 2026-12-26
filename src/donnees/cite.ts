import type { Sauvegarde } from '../sauvegarde';
import type { IdArme } from './armes';
import type { TypeEnnemi } from './ennemis';
import type { Grade, IdObjet } from './objets';
import type { IdPerso } from './personnages';
import type { IdBut } from './buts';
import type { IdLieu } from './quartier';

/** Ce que retient une nuit : c'est là-dessus que se comptent les demandes des habitants. */
export interface BilanNuit {
  ombres: number;
  veuves: number;
  anciens: number;
  fioles: number;
  coffrets: number;
  evolutions: number;
  cire: number;
  lampes: number;
  /** Part de vie la plus basse de la nuit (0 à 1). */
  vieMin: number;
  aube: boolean;
  profondeur: number;
  presage: boolean;
  /** Où l'on était. */
  quartier: IdLieu;
  /** Durée de la nuit (s). */
  temps: number;
  /** Ce qu'elle demandait, et si la flamme qu'on gardait ne s'est jamais éteinte. */
  but: IdBut;
  intacte: boolean;
  /** Armes différentes en main, accords réveillés, cartes fêlées prises. */
  armes: number;
  accords: number;
  felees: number;
  /** Qui portait la lampe, et ses savoir-faire en main. */
  perso: IdPerso;
  savoirs: number;
  /** Ombres dissipées par la rue elle-même, et coups qu'elle a portés au Lampiste. */
  rue: number;
  coupsDeRue: number;
  tues: Partial<Record<TypeEnnemi, number>>;
}

export type IdHabitant = 'ciriere' | 'fondeur' | 'veuve' | 'actrice' | 'astronome';

export type Don =
  | { type: 'arme'; arme: IdArme }
  | { type: 'objet'; objet: IdObjet; grade: Grade }
  | { type: 'etincelles'; nombre: number };

export interface FicheDemande {
  /** Ce qu'il faut faire, en une phrase. */
  texte: string;
  but: number;
  /** Ce qu'une nuit y ajoute. Une demande « en une nuit » renvoie 0 ou le but entier. */
  compter: (n: BilanNuit) => number;
  /** Ce que l'habitant dit en remerciant. */
  merci: string;
  don: Don;
  /** Se compte en fondant des objets, pas en jouant une nuit. */
  fontes?: boolean;
  /** Se lit dans l'état de la cité, pas dans une nuit. */
  etat?: (s: Sauvegarde) => number;
  /** Il faut voir l'aube au bourg : en expédition, rien n'y avance. */
  aube?: true;
}

export interface FicheHabitant {
  nom: string;
  metier: string;
  /** Lampes à rallumer, toutes nuits comptées, pour qu'il revienne. */
  retour: number;
  /** Dit à son retour. */
  arrivee: string;
  demandes: FicheDemande[];
  /** Dit quand il n'a plus rien à demander. */
  paix: string;
}

/** Une aube, sous condition. */
const alAube = (si: (n: BilanNuit) => boolean): Pick<FicheDemande, 'compter' | 'aube'> => ({ compter: (n) => (n.aube && si(n) ? 1 : 0), aube: true });

export const HABITANTS: Record<IdHabitant, FicheHabitant> = {
  ciriere: {
    nom: 'Alice', metier: 'la marchande de bougies', retour: 2,
    arrivee: 'J’ai vu ta lampe. J’ai cru que c’était le matin, alors je me suis coiffée.',
    demandes: [
      {
        texte: 'Rapporte-lui 700 gouttes', but: 700, compter: (n) => Math.round(n.cire),
        merci: 'De quoi en couler cent. Prends les premières. Elles ont mes doigts dessus.',
        don: { type: 'arme', arme: 'cierges' },
      },
      {
        texte: 'Brise 25 fioles d’huile', but: 25, compter: (n) => n.fioles,
        merci: 'On voyait les flammes d’ici. Mets ça, tu vas finir par brûler avec.',
        don: { type: 'objet', objet: 'tablier', grade: 1 },
      },
      {
        texte: 'Rallume 3 lampes dans une nuit sans descendre sous un quart de ta vie', but: 1, compter: (n) => (n.lampes >= 3 && n.vieMin >= 0.25 ? 1 : 0),
        merci: 'Tu es rentré entier. Je n’avais plus l’habitude.',
        don: { type: 'etincelles', nombre: 60 },
      },
      {
        texte: 'Fais évoluer 2 armes dans la même nuit', but: 1, compter: (n) => (n.evolutions >= 2 ? 1 : 0),
        merci: 'Le miel a une odeur, ce matin. Je n’ose pas le dire aux autres.',
        don: { type: 'objet', objet: 'tablier', grade: 2 },
      },
    ],
    paix: 'Je laisse une bougie à la fenêtre. Ce n’est plus pour attendre. C’est pour faire joli.',
  },
  fondeur: {
    nom: 'Hugo', metier: 'le forgeron', retour: 6,
    arrivee: 'Trois pareils, j’en fais un bon. C’est tout ce que je sais faire. Avant, c’étaient des cloches.',
    demandes: [
      {
        texte: 'Fais-lui fondre 2 fois trois objets pareils', but: 2, compter: () => 0, fontes: true,
        merci: 'Il ouvre toutes les lampes. Je l’avais forgé pour ton maître.',
        don: { type: 'objet', objet: 'cle', grade: 1 },
      },
      {
        texte: 'Dissipe 8 Géants', but: 8, compter: (n) => n.anciens,
        merci: 'J’en connaissais un. Il me devait de l’argent. Garde-le.',
        don: { type: 'etincelles', nombre: 60 },
      },
      {
        texte: 'Ouvre 8 coffres', but: 8, compter: (n) => n.coffrets,
        merci: 'Le bois est mangé, mais le métal tient. Comme nous.',
        don: { type: 'objet', objet: 'medaillon', grade: 1 },
      },
      {
        texte: 'Vois l’aube en difficulté 2 ou plus', but: 1, ...alAube((n) => n.profondeur >= 2),
        merci: 'J’ai rallumé le grand four. Si un jour il faut une cloche, on saura faire.',
        don: { type: 'objet', objet: 'cle', grade: 2 },
      },
    ],
    paix: 'J’ai commencé une cloche. Je ne sais pas encore ce qu’elle dira.',
  },
  veuve: {
    nom: 'Rose', metier: 'la voyante', retour: 12,
    arrivee: 'Mon mari gardait la ville. Il n’est pas rentré. Toi, tu rentres. Dis-moi ce que tu vois, je te dirai ce qui vient.',
    demandes: [
      {
        texte: 'Dissipe 100 Pleureuses', but: 100, compter: (n) => n.veuves,
        merci: 'Elles pleuraient à ma place. Je peux le faire toute seule, maintenant.',
        don: { type: 'arme', arme: 'phalenes' },
      },
      {
        texte: 'Vaincs Cœur-Creux, à Cendrefond', but: 1, compter: (n) => (n.quartier === 'cendres' && n.tues.veilleur ? 1 : 0),
        merci: 'De quelle main tenait-il sa lanterne ? La gauche. Alors c’était bien lui.',
        don: { type: 'objet', objet: 'alliance', grade: 1 },
      },
      {
        texte: 'Vois l’aube malgré une épreuve', but: 1, ...alAube((n) => n.presage),
        merci: 'Il revient chaque nuit, tu sais. Il fait sa ronde. Il a toujours été consciencieux.',
        don: { type: 'objet', objet: 'capuche', grade: 1 },
      },
      {
        texte: 'Vois l’aube en difficulté 3 ou plus', but: 1, ...alAube((n) => n.profondeur >= 3),
        merci: 'Cette fois, il a levé la tête avant de partir. Tu l’as vu, toi aussi ?',
        don: { type: 'objet', objet: 'alliance', grade: 2 },
      },
    ],
    paix: 'Quand tu le croiseras, dis-lui que la porte n’est pas fermée à clé.',
  },
  actrice: {
    nom: 'Lila', metier: 'l’actrice', retour: 38,
    arrivee: 'On m’avait dit : salle vide. J’ai joué quand même, onze hivers. Assieds-toi, tu es au premier rang.',
    demandes: [
      {
        texte: 'Dissipe 20 Fausses lampes', but: 20, compter: (n) => n.tues.mime ?? 0,
        merci: 'Des lampes de décor. Elles se prenaient pour des vraies. Garde la recette de la soirée.',
        don: { type: 'etincelles', nombre: 90 },
      },
      {
        texte: 'Réussis une combinaison entre deux armes évoluées', but: 1, compter: (n) => (n.accords ? 1 : 0),
        merci: 'Deux voix qui se répondent. J’avais oublié comme ça tient chaud.',
        don: { type: 'objet', objet: 'miroir', grade: 2 },
      },
      {
        texte: 'Vois l’aube 3 fois ailleurs qu’à Cendrefond', but: 3, ...alAube((n) => n.quartier !== 'cendres'),
        merci: 'Tu m’as raconté trois décors. Je les ferai peindre. En couleurs, s’il en reste.',
        don: { type: 'etincelles', nombre: 180 },
      },
      {
        texte: 'Vois l’aube après avoir accepté deux pactes', but: 1, ...alAube((n) => n.felees >= 2),
        merci: 'Un rôle pareil, et tu es revenu saluer. Garde le casque. C’était la lune, au dernier acte.',
        don: { type: 'objet', objet: 'miroir', grade: 3 },
      },
    ],
    paix: 'Ce soir, relâche. La salle est pleine, mais ils dorment.',
  },
  astronome: {
    nom: 'Jules', metier: 'l’astronome', retour: 90,
    arrivee: 'Je note l’heure à laquelle il ne se lève pas. Chaque jour. Il faut bien que quelqu’un soit exact.',
    demandes: [
      {
        texte: 'Rends-lui 10 étoiles : une par défi réussi', but: 10, compter: () => 0, etat: (s) => s.etoiles.length,
        merci: 'Dix. J’en avais compté quatre mille, avant. On y arrivera.',
        don: { type: 'etincelles', nombre: 150 },
      },
      {
        texte: 'Vois l’aube d’une ronde en moins de sept minutes', but: 1, ...alAube((n) => n.but === 'ronde' && n.temps < 420),
        merci: 'Six minutes et des poussières. J’ai noté les poussières.',
        don: { type: 'objet', objet: 'montre', grade: 2 },
      },
      {
        texte: 'Vois l’aube en difficulté 4 ou plus', but: 1, ...alAube((n) => n.profondeur >= 4),
        merci: 'Plus il fait noir, mieux on voit ce qui brille. C’est tout mon métier.',
        don: { type: 'etincelles', nombre: 200 },
      },
      {
        texte: 'Vois l’aube dans les cinq quartiers', but: 5, compter: () => 0, etat: (s) => Object.values(s.rues).filter((r) => r.aubes > 0).length, aube: true,
        merci: 'Cinq aubes, cinq endroits. J’ai tracé la ligne. Il remonte. Ne le dis pas encore aux autres.',
        don: { type: 'objet', objet: 'gabardine', grade: 3 },
      },
    ],
    paix: 'Ma dernière note : demain, six heures douze. Je me suis permis de l’écrire à l’encre.',
  },
};

export const IDS_HABITANTS = Object.keys(HABITANTS) as IdHabitant[];

export type IdMonument = 'pont' | 'horloge' | 'theatre' | 'moulin' | 'phare' | 'observatoire' | 'eglise';

export interface FicheMonument {
  nom: string;
  /** Lampes rallumées, toutes nuits comptées. */
  lampes: number;
  texte: string;
  don: Don;
}

/** Les grandes silhouettes de la ville, qui se rallument l'une après l'autre. */
export const MONUMENTS: Record<IdMonument, FicheMonument> = {
  pont: { nom: 'Le pont des Soupirants', lampes: 16, texte: 'Quelqu’un l’a traversé. Dans les deux sens.', don: { type: 'objet', objet: 'chapeau', grade: 1 } },
  horloge: { nom: 'L’horloge de la Halle', lampes: 26, texte: 'Elle marque cinq heures dix. On la laisse faire.', don: { type: 'objet', objet: 'montre', grade: 1 } },
  theatre: { nom: 'Le petit théâtre', lampes: 38, texte: 'On a levé le rideau, pour voir. La salle a toussé.', don: { type: 'objet', objet: 'miroir', grade: 1 } },
  moulin: { nom: 'Le moulin haut', lampes: 52, texte: 'Il n’y a rien à moudre. Mais il tourne.', don: { type: 'objet', objet: 'burette', grade: 1 } },
  phare: { nom: 'Le vieux phare', lampes: 70, texte: 'La mer est partie depuis longtemps. Il lui fait signe.', don: { type: 'objet', objet: 'gabardine', grade: 2 } },
  observatoire: { nom: 'L’observatoire', lampes: 90, texte: 'Un homme regarde l’endroit où était le soleil. Il prend des notes.', don: { type: 'objet', objet: 'redingote', grade: 2 } },
  eglise: { nom: 'L’église Sainte-Veille', lampes: 115, texte: 'La cloche a sonné. Pas pour les morts, cette fois. Pour midi.', don: { type: 'objet', objet: 'montre', grade: 3 } },
};
export const IDS_MONUMENTS = Object.keys(MONUMENTS) as IdMonument[];
