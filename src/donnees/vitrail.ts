import type { Effets } from './passifs';

/**
 * Le vitrail de Sainte-Veille : vingt-cinq verres à reposer dans la rosace, du bord vers le cœur.
 * C'est là que vont les étincelles quand l'atelier n'a plus grand-chose à apprendre.
 */
export type Teinte = 'bleu' | 'eau' | 'violet' | 'lune' | 'ambre';
export type IdDonVerre = 'fiole' | 'coffret' | 'idee' | 'lampe' | 'chasse' | 'etincelles' | 'depart' | 'niveau' | 'soleil';

export interface FicheVerre {
  /** 0 : le bord. 1 : les pétales. 2 : le cœur. */
  anneau: 0 | 1 | 2;
  teinte: Teinte;
  /** Ce que le verre raconte, une fois posé. */
  image: string;
  effet: string;
  effets?: Effets;
  don?: IdDonVerre;
}

/** Force de chaque don. */
export const DONS_VERRE = { lampe: 10, chasse: 0.1, etincelles: 0.15, niveau: 4, soleil: 0.04 } as const;

const pc = (v: number): string => `${String(Math.round(v * 1000) / 10).replace('.', ',')} %`;
const bord = (teinte: Teinte, image: string, effet: string, effets: Effets): FicheVerre => ({ anneau: 0, teinte, image, effet, effets });
const petale = (teinte: Teinte, image: string, effet: string, don: IdDonVerre): FicheVerre => ({ anneau: 1, teinte, image, effet, don });

const vie = (i: string): FicheVerre => bord('eau', i, '8 de vie en plus', { vieMax: 8 });
const force = (i: string): FicheVerre => bord('violet', i, `Tes armes frappent ${pc(0.03)} plus fort`, { degats: 0.03 });
const cercle = (i: string): FicheVerre => bord('bleu', i, `Ton cercle s’agrandit de ${pc(0.02)}`, { portee: 0.02 });
const pas = (i: string): FicheVerre => bord('lune', i, `Tu marches ${pc(0.02)} plus vite`, { vitesse: 0.02 });
const mains = (i: string): FicheVerre => bord('eau', i, `Les réverbères prennent ${pc(0.04)} plus vite`, { tenue: 0.04 });
const cire = (i: string): FicheVerre => bord('lune', i, `La cire compte ${pc(0.04)} de plus`, { cire: 0.04 });
const cadence = (i: string): FicheVerre => bord('violet', i, `Tes armes frappent ${pc(0.02)} plus souvent`, { cadence: 0.02 });
const aimant = (i: string): FicheVerre => bord('bleu', i, `La cire vient de ${pc(0.1)} plus loin`, { aimant: 0.1 });

/** Dans l'ordre des aiguilles, depuis midi : seize verres au bord, huit pétales, un cœur. */
export const VERRES: readonly FicheVerre[] = [
  vie('Une femme ouvre ses volets.'),
  force('Un homme casse du bois devant sa porte.'),
  cercle('Une lampe, et personne autour.'),
  pas('Un enfant court avec un cerceau.'),
  mains('Une main sur une échelle.'),
  cire('Une ruche sous la neige.'),
  cadence('Trois forgerons, un seul marteau.'),
  aimant('Des pies volent des boutons.'),
  vie('Un pain coupé en deux.'),
  force('Un batelier contre le courant.'),
  cercle('Un chat, sur un toit, regarde plus loin que nous.'),
  pas('Des souliers neufs sur un rebord.'),
  mains('Quelqu’un tient une bougie pour quelqu’un d’autre.'),
  cire('La cirière, plus jeune, qui rit.'),
  cadence('Une couturière que l’heure n’arrête pas.'),
  aimant('Le marché, un jour de vent.'),
  petale('bleu', 'Une fiole laissée sur un seuil.', 'Une fiole d’huile t’attend au départ', 'fiole'),
  petale('violet', 'Un coffre que deux frères se disputent.', 'Un coffret de plus se cache dans chaque nuit', 'coffret'),
  petale('lune', 'Un homme change d’avis au milieu d’un pont.', 'Une fois de plus par nuit, tu peux changer les trois cartes', 'idee'),
  petale('eau', 'Un allumeur de réverbères. Il te ressemble.', `Chaque lampe rallumée te rend ${DONS_VERRE.lampe} de vie de plus`, 'lampe'),
  petale('violet', 'Le guet, au complet, avant.', `Tu frappes ${pc(DONS_VERRE.chasse)} plus fort les Anciens et les gardiens`, 'chasse'),
  petale('bleu', 'Des étincelles, et des gens qui lèvent la tête.', `Chaque nuit rapporte ${pc(DONS_VERRE.etincelles)} d’étincelles de plus`, 'etincelles'),
  petale('lune', 'Un matin où l’on part tôt.', 'La première goutte de cire te fait passer un niveau', 'depart'),
  petale('eau', 'On soigne un chien. On soigne tout le monde.', `Chaque niveau gagné te rend ${DONS_VERRE.niveau} de vie`, 'niveau'),
  { anneau: 2, teinte: 'ambre', image: 'Le soleil. Le verrier l’avait fait de mémoire.', effet: `Chaque lampe rallumée te fait frapper ${pc(DONS_VERRE.soleil)} plus fort, jusqu’à l’aube`, don: 'soleil' },
];

const BORD = 16;
const PETALES = 8;
export const COEUR = BORD + PETALES;

/** Les verres qu'il faut avoir posés avant celui-ci : la rosace se remonte du bord vers le cœur. */
export function appuis(i: number): number[] {
  if (i < BORD) return [];
  if (i < COEUR) return [2 * (i - BORD), 2 * (i - BORD) + 1];
  return Array.from({ length: PETALES }, (_, k) => BORD + k);
}

/** Tous les petits effets posés, et les dons des grands verres. */
export function effetsVitrail(poses: readonly number[]): Effets {
  const e: Effets = {};
  for (const i of poses) for (const [k, v] of Object.entries(VERRES[i]?.effets ?? {}) as [keyof Effets, number][]) e[k] = (e[k] ?? 0) + v;
  return e;
}
export const donsVitrail = (poses: readonly number[]): Set<IdDonVerre> => new Set(poses.flatMap((i) => VERRES[i]?.don ?? []));

/** Le prochain verre coûte un peu plus que le dernier. */
export const prixVerre = (poses: number): number => 90 + 25 * poses;

/** Le verrier ne vient que pour qui sait déjà travailler : rangs de talents appris. */
export const VITRAIL_OUVERT = 18;
