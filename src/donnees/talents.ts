import type { Effets } from './passifs';

/** Ce qu'on garde d'une nuit à l'autre. Se paie en étincelles, jamais autrement. */
export type IdTalent = 'coeur' | 'poigne' | 'optique' | 'jambes' | 'patience' | 'flair' | 'relance' | 'souffle';

export interface FicheTalent {
  nom: string;
  effet: string;
  /** Prix de chaque rang. Leur nombre donne le rang maximal. */
  prix: number[];
  effets?: Effets;
}

const pc = (v: number): string => `${Math.round(v * 100)} %`;
const E = {
  coeur: { vieMax: 10 },
  poigne: { degats: 0.06 },
  optique: { portee: 0.03 },
  jambes: { vitesse: 0.03 },
  patience: { tenue: 0.06 },
  flair: { cire: 0.06 },
} satisfies Partial<Record<IdTalent, Effets>>;

/** Les premiers rangs se prennent dès la première nuit ; les derniers demandent plusieurs nuits chacun, jusqu'à la fin de l'histoire. */
const RANGS = [12, 22, 50, 150, 400];

export const TALENTS: Record<IdTalent, FicheTalent> = {
  coeur: { nom: 'Vie', effet: `${E.coeur.vieMax} de vie en plus`, prix: RANGS, effets: E.coeur },
  poigne: { nom: 'Force', effet: `Tes armes frappent ${pc(E.poigne.degats)} plus fort`, prix: RANGS, effets: E.poigne },
  optique: { nom: 'Portée', effet: `Ton cercle s’agrandit de ${pc(E.optique.portee)}`, prix: RANGS, effets: E.optique },
  jambes: { nom: 'Vitesse', effet: `Tu marches ${pc(E.jambes.vitesse)} plus vite`, prix: RANGS, effets: E.jambes },
  patience: { nom: 'Allumage', effet: `Les lampes prennent ${pc(E.patience.tenue)} plus vite`, prix: RANGS, effets: E.patience },
  flair: { nom: 'Récolte', effet: `Les gouttes comptent ${pc(E.flair.cire)} de plus`, prix: RANGS, effets: E.flair },
  relance: { nom: 'Relance', effet: 'Une fois de plus par nuit, tu peux changer les trois cartes', prix: [18, 70, 250] },
  souffle: { nom: 'Seconde chance', effet: 'Une fois par nuit, tu te relèves avec la moitié de ta vie', prix: [150] },
};

export const IDS_TALENTS = Object.keys(TALENTS) as IdTalent[];
export type RangsTalents = Record<IdTalent, number>;
export const talentsVides = (): RangsTalents => Object.fromEntries(IDS_TALENTS.map((id) => [id, 0])) as RangsTalents;

/** Prix du prochain rang, ou null si tout est pris. */
export const prixTalent = (id: IdTalent, r: RangsTalents): number | null => TALENTS[id].prix[r[id]] ?? null;

/** Étincelles rapportées par une nuit, gagnée ou perdue. */
export const ETINCELLES = { parLampe: 7, ombresPourUne: 100, parNiveau: 1, aube: 45, parProfondeur: 0.5 } as const;

/** Chaque aube ouvre une nuit plus profonde, plus dure et mieux payée. */
export const PROFONDEUR = { vie: 0.3, debit: 0.12, degats: 0.15, raideur: 0.35 } as const;

/** Combien de fois appliquer PROFONDEUR : 0, 1, puis de plus en plus vite. L'équipement complet doit garder un adversaire. */
export const durete = (profondeur: number): number => (profondeur - 1) * (1 + (PROFONDEUR.raideur * Math.max(0, profondeur - 2)) / 2);

export const etincellesGagnees = (n: { lampes: number; ombres: number; niveau: number; aube: boolean; profondeur: number; enPlus?: number }): number =>
  Math.round(
    (n.lampes * ETINCELLES.parLampe + n.ombres / ETINCELLES.ombresPourUne + (n.niveau - 1) * ETINCELLES.parNiveau + (n.aube ? ETINCELLES.aube : 0) + (n.enPlus ?? 0)) *
    (1 + ETINCELLES.parProfondeur * (n.profondeur - 1)),
  );
