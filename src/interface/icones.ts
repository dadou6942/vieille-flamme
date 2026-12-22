import type { IdAmelioration } from '../donnees/ameliorations';

const svg = (corps: string, vue = '0 0 64 64'): string =>
  `<svg viewBox="${vue}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${corps}</svg>`;

/** Gravures originales, tracées à la main. « a » : ce qui est ambre. */
export const ICONES: Record<IdAmelioration, string> = {
  eclats: svg(`
    <path d="M22 50h20M24 50l-3-22h22l-3 22M19 28l13-10 13 10M32 18v-6"/>
    <path d="M27 33v12M37 33v12" stroke-width="1.2"/>
    <g class="a"><path d="M32 45c-5-4-2-8 0-12 2 4 5 8 0 12z"/><path d="M50 24l8-6M53 32h8M14 24l-8-6M11 32H3" /></g>`),
  flambee: svg(`
    <g class="a"><path d="M32 46c-10-6-5-15 0-25 5 10 10 19 0 25z"/><path d="M32 40c-3-3-1-6 0-9 1 3 3 6 0 9z" stroke-width="1.4"/>
    <path d="M32 4v8M52 12l-5 6M12 12l5 6M60 32h-8M4 32h8"/></g>
    <path d="M10 44c6 9 14 13 22 13s16-4 22-13" /><path d="M15 50l-4 4M24 55l-2 5M40 55l2 5M49 50l4 4" stroke-width="1.3"/>`),
  huile: svg(`
    <path d="M25 8h14M27 8v10c-10 5-14 12-14 21 0 11 8 17 19 17s19-6 19-17c0-9-4-16-14-21V8"/>
    <path d="M15 36c6-4 11 3 17 0s11-4 17 0" class="a"/>
    <path d="M18 42h28M19 46h26M22 50h20" stroke-width="1.3" class="a"/>
    <path d="M20 30l4-5" stroke-width="1.4"/>`),
  verre: svg(`
    <path d="M20 54h24M23 54l-5-32h28l-5 32M16 22l16-12 16 12"/>
    <path d="M24 28l3 20M29 28l1 9" stroke-width="1.3"/>
    <g class="a"><path d="M50 32l10-3M51 40l9 3M14 32L4 29M13 40l-9 3"/><circle cx="34" cy="40" r="4"/></g>`),
  meche: svg(`
    <path d="M24 60V34c0-4 16-4 16 0v26M24 40c3 3 4-2 8 1s5-3 8 0"/>
    <path d="M32 31c-3-3 3-5 0-9" />
    <path class="a" d="M32 22c-7-5-3-11 0-18 3 7 7 13 0 18z"/>
    <path d="M28 48v8M36 46v10" stroke-width="1.3"/>`),
  manteau: svg(`
    <path d="M25 10c2 4 12 4 14 0l9 6 5 38c-6 3-9-1-13 2-3-3-13-3-16 0-4-3-7 1-13-2l5-38z"/>
    <path d="M25 10c0 8 3 14 7 18 4-4 7-10 7-18M32 28v26"/>
    <path d="M21 26l-3 22M43 26l3 22M26 34l-2 18M38 34l2 18" stroke-width="1.2"/>
    <path class="v" d="M32 46c-5-4-7-6-7-9 0-4 5-5 7-1 2-4 7-3 7 1 0 3-2 5-7 9z"/>`),
};

export const FLAMMECHE = svg('<path d="M8 15C2.500 11.500 5 7 8 1c3 6 5.500 10.500 0 14z" fill="currentColor" stroke="none"/>', '0 0 16 16');
export const COEUR = svg('<path d="M8 14.500C3 10.500 1 8 1 5.200 1 1.500 6 .8 8 4.300 10 .8 15 1.500 15 5.200c0 2.800-2 5.300-7 9.300z" fill="currentColor" stroke="none"/>', '0 0 16 16');
export const LAMPE = svg(
  '<path d="M4 7l6-5 6 5M5 7l1.500 11h7L15 7M10 18v10M7 28h6" stroke-width="1.500"/><path class="feu" d="M10 16c-3.500-2.500-1.500-5 0-8 1.500 3 3.500 5.500 0 8z" stroke="none"/>',
  '0 0 20 30',
);
export const PAUSE = svg('<path d="M9 5v14M15 5v14"/>', '0 0 24 24');
export const SON_OUI = svg('<path d="M12 4c-4 1-5.500 4-5.500 8L4.500 16h15l-2-4c0-4-1.500-7-5.500-8zM10.500 19c.8 1.300 2.200 1.300 3 0"/><path d="M2.500 8c-.8 1.500-.8 3 0 4.500M21.500 8c.8 1.500.8 3 0 4.500" stroke-width="1.500"/>', '0 0 24 24');
export const SON_NON = svg('<path d="M12 4c-4 1-5.500 4-5.500 8L4.500 16h15l-2-4c0-4-1.500-7-5.500-8zM10.500 19c.8 1.300 2.200 1.300 3 0"/><path d="M3.500 3.500l17 17"/>', '0 0 24 24');
export const FILET = svg(
  '<path d="M2 8h66M112 8h66" stroke-width="1"/><path d="M72 8l4-3 4 3-4 3zM100 8l4-3 4 3-4 3z" stroke-width="1"/><path class="a" d="M90 15c-6-4-3-8 0-14 3 6 6 10 0 14z" fill="currentColor" stroke="none"/>',
  '0 0 180 16',
);
