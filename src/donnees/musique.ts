/**
 * La boîte à musique : une valse en ré mineur, originale. Les notes sont des numéros MIDI (69 = la 440).
 * Une mesure : trois notes d'accompagnement, une par temps, et le chant en couples [temps, note].
 */
export interface Mesure {
  accord: readonly [number, number, number];
  chant: readonly (readonly [number, number])[];
}

const m = (accord: Mesure['accord'], ...chant: [number, number][]): Mesure => ({ accord, chant });

/** Le thème, celui qu'on retient. */
const A: Mesure[] = [
  m([50, 57, 62], [0, 74], [1.5, 77], [2, 76]), m([50, 57, 65], [0, 74], [2, 69]),
  m([46, 58, 62], [0, 70], [1.5, 74], [2, 72]), m([53, 57, 60], [0, 69]),
  m([50, 57, 62], [0, 74], [1, 77], [2, 81]), m([43, 58, 62], [0, 79], [1.5, 77], [2, 76]),
  m([45, 57, 61], [0, 77], [1, 76], [2, 73]), m([50, 57, 62], [0, 74], [1.5, 86]),
];
/** Le même, qui se souvient d'avoir su des ornements. */
const A2: Mesure[] = [
  m([50, 57, 62], [0, 74], [0.5, 76], [1, 77], [2, 76]), m([50, 57, 65], [0, 74], [1, 69], [2, 67]),
  m([46, 58, 62], [0, 70], [0.5, 72], [1, 74], [2, 72]), m([53, 57, 60], [0, 69], [1.5, 65], [2, 69]),
  m([50, 57, 62], [0, 74], [1, 77], [2, 81]), m([43, 58, 62], [0, 79], [0.5, 81], [1, 79], [2, 76]),
  m([45, 57, 61], [0, 77], [0.5, 76], [1, 73], [2, 76]), m([50, 57, 62], [0, 74]),
];
/** Un peu de lumière : la même ville, avant. */
const B: Mesure[] = [
  m([53, 57, 60], [0, 81], [1.5, 79], [2, 77]), m([52, 55, 60], [0, 76], [2, 72]),
  m([50, 57, 65], [0, 77], [1.5, 76], [2, 74]), m([46, 58, 62], [0, 74], [2, 70]),
  m([43, 58, 62], [0, 70], [1, 74], [2, 79]), m([53, 57, 62], [0, 77], [2, 74]),
  m([45, 55, 61], [0, 76], [1.5, 77], [2, 76]), m([45, 57, 61], [0, 73], [2, 69]),
];
/** Très haut, presque rien : les dernières dents du peigne. */
const C: Mesure[] = [
  m([46, 53, 62], [0, 86], [2, 82]), m([53, 57, 60], [0, 84], [2, 81]),
  m([43, 55, 62], [0, 82], [2, 79]), m([50, 57, 65], [0, 81], [2, 77]),
  m([46, 58, 62], [0, 74], [1, 77], [2, 82]), m([45, 53, 60], [0, 81], [2, 77]),
  m([45, 55, 61], [0, 79], [1, 77], [2, 76]), m([50, 57, 62], [0, 74]),
];

export const PHRASES = [A, A2, B, C] as const;

/** Face au gardien : le thème s'étire en notes longues, sur une ronde qui serre. */
export const COMBAT: { fond: number; ronde: readonly number[]; chant: number }[] = [
  { fond: 38, ronde: [50, 57, 62, 65, 62, 57], chant: 74 }, { fond: 38, ronde: [50, 57, 62, 65, 62, 57], chant: 77 },
  { fond: 39, ronde: [51, 58, 63, 67, 63, 58], chant: 75 }, { fond: 38, ronde: [50, 57, 62, 65, 62, 57], chant: 74 },
  { fond: 43, ronde: [55, 62, 67, 70, 67, 62], chant: 70 }, { fond: 38, ronde: [50, 57, 62, 65, 62, 57], chant: 69 },
  { fond: 39, ronde: [51, 58, 63, 67, 63, 58], chant: 70 }, { fond: 33, ronde: [49, 57, 61, 64, 61, 57], chant: 73 },
];

/** Le même air en majeur : fa, si bémol et do montent d'un demi-ton. C'est l'aube. */
export const majeur = (n: number): number => n + ([0, 5, 10].includes(n % 12) ? 1 : 0);

export const TEMPO = {
  /** Durée d'un temps (s). */
  seuil: 0.44, nuit: 0.46, tenue: 0.39, combat: 0.36, aube: 0.52,
  /** Mesures de silence entre deux phrases, selon le nombre de lampes : la ville rapprend l'air peu à peu. */
  silences: [5, 4, 3, 2, 1, 1],
} as const;
