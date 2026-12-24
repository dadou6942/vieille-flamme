import type { IdArme } from './armes';
import type { IdHabitant } from './cite';
import type { Effets } from './passifs';

/** Qui porte la lampe, cette nuit. */
export type IdPerso = 'noctambre' | IdHabitant;

/** Les savoir-faire : trois cartes par personnage, que nul autre ne peut prendre. Elles changent sa règle, pas seulement ses chiffres. */
export type IdSavoir =
  | 'tour' | 'guet' | 'geste'
  | 'fonte' | 'veillee' | 'miel'
  | 'enclume' | 'cuir' | 'rouge'
  | 'marc' | 'deuxAs' | 'pressentiment'
  | 'rappel' | 'salut' | 'coulisses'
  | 'carteDuCiel' | 'terreBrulee' | 'longueVue';

export interface FicheSavoir {
  nom: string;
  texte: string;
  effet: string;
}

export interface FichePerso {
  nom: string;
  /** L'arme avec laquelle il part. Absente : il la choisit. */
  arme?: IdArme;
  /** Ce qu'il est, avant toute carte. */
  effets: Effets;
  /** Cartes proposées à chaque choix. */
  cartes: number;
  /** Sa règle à lui, en un nom et une phrase. */
  regle: { nom: string; effet: string };
  atout: string;
  defaut: string;
  /** Dit quand on lui confie la lampe. */
  parole: string;
  savoirs: readonly [IdSavoir, IdSavoir, IdSavoir];
}

export const PERSONNAGES: Record<IdPerso, FichePerso> = {
  noctambre: {
    nom: 'Noctambre', effets: {}, cartes: 3,
    regle: { nom: 'Le métier', effet: 'Tu choisis l’arme avec laquelle tu pars' },
    atout: 'Aucun point faible', defaut: 'Aucun point fort',
    parole: 'C’est ton tour. C’est toujours ton tour.',
    savoirs: ['tour', 'guet', 'geste'],
  },
  ciriere: {
    nom: 'Alice', arme: 'cierges', effets: { aimant: 1.1, degats: -0.15 }, cartes: 3,
    regle: { nom: 'Rien ne se perd', effet: 'Toutes les 20 gouttes, une bougie de plus s’allume sous tes pas' },
    atout: 'Les gouttes viennent de très loin', defaut: 'Tes armes frappent 15 % moins fort',
    parole: 'Je connais le chemin des gouttes. Elles vont toutes vers le bas, comme nous.',
    savoirs: ['fonte', 'veillee', 'miel'],
  },
  fondeur: {
    nom: 'Hugo', arme: 'soufflet', effets: { degats: 0.2, vieMax: 40, vitesse: -0.1 }, cartes: 3,
    regle: { nom: 'Contrecoup', effet: 'Quand on te touche, un choc brûle et repousse tout autour de toi' },
    atout: 'Tes armes frappent 20 % plus fort, et tu as 40 de vie en plus', defaut: 'Tu marches 10 % moins vite',
    parole: 'Je ne cours pas. Qu’elles viennent.',
    savoirs: ['enclume', 'cuir', 'rouge'],
  },
  veuve: {
    nom: 'Rose', arme: 'phalenes', effets: { portee: -0.12 }, cartes: 4,
    regle: { nom: 'Elle voit venir', effet: 'Quatre cartes à chaque choix, au lieu de trois' },
    atout: 'Tu trouves plus vite ce que tu cherches', defaut: 'Ton cercle est 12 % plus petit',
    parole: 'J’ai tiré les cartes. Elles disaient : vas-y toi-même.',
    savoirs: ['marc', 'deuxAs', 'pressentiment'],
  },
  actrice: {
    nom: 'Lila', arme: 'encensoir', effets: { vitesse: 0.1, vieMax: -15 }, cartes: 3,
    regle: { nom: 'La doublure', effet: 'Toutes les 12 secondes, une doublure entre en scène : les ombres courent à elle, s’y brûlent, puis elle éclate. Une Fausse lampe en devient une' },
    atout: 'Tu marches 10 % plus vite', defaut: '15 de vie en moins',
    parole: 'Elles me regardent toutes. J’ai attendu ça onze hivers.',
    savoirs: ['rappel', 'salut', 'coulisses'],
  },
  astronome: {
    nom: 'Jules', arme: 'perche', effets: { portee: 0.22, cadence: -0.15 }, cartes: 3,
    regle: { nom: 'Étoiles filantes', effet: 'Toutes les 2 secondes, une étoile tombe sur l’ombre la plus solide de ton cercle' },
    atout: 'Ton cercle et tes armes sont 22 % plus grands', defaut: 'Tes armes frappent 15 % moins souvent',
    parole: 'D’ici, on ne voit rien. Il faut donc sortir. C’est logique.',
    savoirs: ['carteDuCiel', 'terreBrulee', 'longueVue'],
  },
};
export const IDS_PERSOS = Object.keys(PERSONNAGES) as IdPerso[];

export const SAVOIRS: Record<IdSavoir, FicheSavoir> = {
  tour: { nom: 'Le tour du quartier', texte: 'Tu connais le chemin. Le chemin te connaît aussi.', effet: 'Chaque lampe allumée renforce tes armes de 7 %' },
  guet: { nom: 'Œil ouvert', texte: 'On dort mieux quand quelqu’un veille. Quelqu’un, c’est toi.', effet: 'Sous la moitié de ta vie, tes armes frappent 35 % plus souvent' },
  geste: { nom: 'Geste sûr', texte: 'Dix mille lampes. La main sait, maintenant.', effet: 'Les lampes prennent 40 % plus vite, et te soignent moitié plus' },

  fonte: { nom: 'Cire douce', texte: 'Elle fond avant qu’on la touche. Par politesse.', effet: 'Une bougie toutes les 12 gouttes, au lieu de 20' },
  veillee: { nom: 'Veillée', texte: 'On s’assoit autour. On ne dit rien. Ça va mieux.', effet: 'Près d’une bougie, tu reprends des forces peu à peu' },
  miel: { nom: 'Goût de miel', texte: 'Personne ne résiste. Pas même elles.', effet: 'Une ombre qui tombe près d’une bougie laisse une goutte de plus' },

  enclume: { nom: 'L’enclume', texte: 'Frappe dessus. Vas-y. Encore.', effet: 'Ton contrecoup frappe deux fois plus fort, et plus loin' },
  cuir: { nom: 'Cuir épais', texte: 'Trente ans de forge. Ça ne sent plus grand-chose.', effet: 'Chaque coup te coûte 30 % de moins' },
  rouge: { nom: 'Chauffé au rouge', texte: 'C’est à ce moment-là qu’on peut le plier. Ou pas.', effet: 'Touché, tu frappes 40 % plus fort pendant 5 secondes' },

  marc: { nom: 'Marc de café', texte: 'Au fond de la tasse, il y avait une autre tasse.', effet: 'Change les cartes trois fois de plus' },
  deuxAs: { nom: 'Deux as', texte: 'Le deuxième était dans la manche. Personne n’a demandé.', effet: 'Une fois sur trois, ta carte te donne deux niveaux' },
  pressentiment: { nom: 'Pressentiment', texte: 'Un pas de côté, sans savoir pourquoi. Tu sauras après.', effet: 'Toutes les 12 secondes, un coup passe sans te toucher' },

  rappel: { nom: 'Rappel', texte: 'On applaudit. Il faut bien revenir.', effet: 'Ta doublure entre toutes les 7 secondes, au lieu de 12' },
  salut: { nom: 'Dernier salut', texte: 'Le rideau tombe. Il est très lourd.', effet: 'Ta doublure éclate deux fois plus fort, et fige ce qui reste' },
  coulisses: { nom: 'Par les coulisses', texte: 'Pendant qu’on la regarde, tu es déjà dehors.', effet: 'Tant que ta doublure joue, tu cours 30 % plus vite' },

  carteDuCiel: { nom: 'Carte du ciel', texte: 'Il en manque. Tu les replaces une à une.', effet: 'Deux étoiles tombent au lieu d’une' },
  terreBrulee: { nom: 'Terre brûlée', texte: 'Elle a mis mille ans à venir. Elle reste un peu.', effet: 'Là où tombe une étoile, le sol brûle' },
  longueVue: { nom: 'Longue-vue', texte: 'De près, elles ont presque l’air de quelqu’un.', effet: 'Tes étoiles tombent aussi hors du cercle, moitié plus fort' },
};
export const IDS_SAVOIRS = Object.keys(SAVOIRS) as IdSavoir[];

/** Les niveaux où l'une de ses cartes à lui prend la dernière place. Refusée, elle peut revenir à la suivante. */
export const TIRAGE_SAVOIRS = [4, 9, 14] as const;

/** Leurs règles, en chiffres. */
export const REGLES = {
  /** Ce qui ne vient pas d'une arme grandit avec les lampes : part en plus, par lampe allumée. */
  elan: 0.35,
  tour: 0.07,
  guet: { seuil: 0.5, cadence: 0.35 },
  geste: { tenue: 0.4, soin: 1.5 },
  alice: { gouttes: 20, fonte: 12, veillee: 0.9, pres: 60 },
  hugo: { rayon: 118, degats: 34, recul: 250, repos: 0.9, enclume: { rayon: 1.35, degats: 2 }, cuir: 0.3, rouge: { degats: 0.4, duree: 5 } },
  rose: { relances: 3, deuxAs: 1 / 3, pressentiment: 12 },
  lila: {
    delai: 12, rappel: 7, duree: 4, appel: 300, mime: 105,
    /** À combien de pas elle entre, du plus loin au plus près. */
    pas: [140, 100, 60],
    /** Les feux de la rampe, à ses pieds. */
    rampe: { rayon: 88, brulure: 30 },
    eclat: { rayon: 140, degats: 60, recul: 260 }, salut: { degats: 2, fige: 1.2 }, coulisses: 0.3,
  },
  jules: { delai: 2, rayon: 46, degats: 30, loin: 420, longueVue: 1.5, sol: { duree: 2.6, rayon: 46, brulure: 24 } },
} as const;
