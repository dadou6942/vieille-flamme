import type { IdAmelioration } from '../donnees/ameliorations';
import type { IdTalent } from '../donnees/talents';

const svg = (corps: string, vue = '0 0 64 64'): string =>
  `<svg viewBox="${vue}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${corps}</svg>`;

/** Gravures originales, tracées à la main. « a » : ce qui est ambre. */
export const ICONES: Record<IdAmelioration, string> = {
  lanterne: svg(`
    <path d="M22 50h20M24 50l-3-22h22l-3 22M19 28l13-10 13 10M32 18v-6"/>
    <path d="M27 33v12M37 33v12" stroke-width="1.2"/>
    <g class="a"><path d="M32 45c-5-4-2-8 0-12 2 4 5 8 0 12z"/><path d="M50 24l8-6M53 32h8M14 24l-8-6M11 32H3" /></g>`),
  encensoir: svg(`
    <path d="M32 6v10M32 16L18 34M32 16l14 18M32 16v18" stroke-width="1.4"/>
    <path d="M16 38c0-6 7-8 16-8s16 2 16 8M14 38h36M16 38c0 11 7 17 16 17s16-6 16-17M26 55l-3 4h18l-3-4"/>
    <g class="a"><path d="M23 43v5M29 44v6M35 44v6M41 43v5"/><path d="M50 26c5-3-1-6 4-10M56 34c4-2 0-5 4-8" stroke-width="1.5"/></g>`),
  cloche: svg(`
    <path d="M32 10c-10 1-13 9-13 20 0 7-2 11-6 15h38c-4-4-6-8-6-15 0-11-3-19-13-20zM28 10c0-5 8-5 8 0"/>
    <path d="M28 49c1 5 7 5 8 0"/><path d="M20 38h24M25 20c-1 3-1.4 6-1.4 9" stroke-width="1.3"/>
    <g class="a"><path d="M9 22c-3 5-3 11 0 16M55 22c3 5 3 11 0 16M3 18c-3 7-3 17 0 24M61 18c3 7 3 17 0 24"/></g>`),
  perche: svg(`
    <path d="M12 58L42 18M9 55l6 5" /><path d="M42 18c-2-5 2-9 6-8M38 23l5 4M45 14l4 3" stroke-width="1.5"/>
    <path class="a" d="M48 12c-3-4 0-7 3-10 1 4 4 7 0 11z"/>
    <path class="a" d="M22 12C38 14 52 27 56 46M28 20c11 2 20 11 23 24" />`),
  cierges: svg(`
    <path d="M27 54V28c0-2 10-2 10 0v26M12 54V38c0-2 8-2 8 0v16M44 54V34c0-2 8-2 8 0v20M7 54h50"/>
    <path d="M27 34c3 2 3 6 5 6M44 40c2 1 3 4 4 4M10 58h44" stroke-width="1.3"/>
    <g class="a"><path d="M32 24c-4-3-2-7 0-11 2 4 4 8 0 11zM16 34c-3-3-1-5 0-8 1 3 3 5 0 8zM48 30c-3-3-1-5 0-8 1 3 3 5 0 8z"/></g>`),
  phalenes: svg(`
    <path class="a" d="M32 26C27 12 14 8 6 12c0 10 6 18 20 18M32 26c5-14 18-18 26-14 0 10-6 18-20 18"/>
    <path class="a" d="M27 31c-8 0-13 6-12 15 8 1 14-4 16-12M37 31c8 0 13 6 12 15-8 1-14-4-16-12"/>
    <path d="M32 22v24M32 22c-1-5-4-8-7-9M32 22c1-5 4-8 7-9"/><circle cx="17" cy="19" r="2.2"/><circle cx="47" cy="19" r="2.2"/>`),
  semelles: svg(`
    <path d="M22 8c1 10 0 18-2 26-1 5 1 8 6 9l18 4c8 2 11 5 11 9H14c-3-9-1-16 0-24 1-9 0-16-1-24z"/>
    <path d="M13 50h40M20 34c5 0 9 2 12 5M28 43l3-4M34 45l3-4M40 46l3-3" stroke-width="1.4"/>
    <path class="v" d="M4 24h6M2 34h7M5 44h5"/>`),
  gant: svg(`
    <path d="M20 58V42c-5-5-9-10-11-16-1-4 4-5 6-2l6 9V12c0-5 7-5 7 0v14V8c0-5 7-5 7 0v18V11c0-5 7-5 7 0v17l1-10c0-5 7-4 7 0-1 10-1 17-6 25v15z"/>
    <path d="M20 50h24M24 38c5-3 11-3 16 0" stroke-width="1.3"/>
    <path class="v" d="M55 34c4 2 5 6 3 10M59 28c5 4 6 12 3 19" stroke-width="1.6"/>`),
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

/** L'atelier. */
export const ICONES_TALENTS: Record<IdTalent, string> = {
  coeur: svg('<path class="v" d="M32 54C18 43 9 35 9 23c0-12 16-14 23-2 7-12 23-10 23 2 0 12-9 20-23 31z"/><path class="a" d="M32 42c-5-4-2-8 0-13 2 5 5 9 0 13z"/>'),
  poigne: svg('<path d="M16 34V22c0-5 7-5 7 0v-4c0-5 8-5 8 0v-1c0-5 8-5 8 0v4c0-5 8-5 8 0v17c0 9-5 13-6 20H22c-1-7-6-10-6-16z"/><path d="M23 22v11M31 18v15M39 20v13M16 34c7-3 13-2 18 3" stroke-width="1.4"/><path class="a" d="M10 12L5 7M54 12l5-5M32 8V2"/>'),
  optique: ICONES.verre,
  jambes: ICONES.semelles,
  patience: svg('<path d="M20 26l12-9 12 9M23 26l3 18h12l3-18M32 17v-5M32 44v14M24 58h16"/><path class="a" d="M32 40c-5-4-2-7 0-11 2 4 5 7 0 11zM10 22a26 26 0 0 0 0 26M54 22a26 26 0 0 1 0 26"/>'),
  flair: ICONES.gant,
  relance: svg('<path d="M12 14h20v30H12zM38 20l14 4-8 28-16-5"/><path class="a" d="M22 34c-5-4-2-7 0-11 2 4 5 7 0 11z"/><path d="M44 8c6 0 11 3 13 8M57 8v8h-8" stroke-width="1.6"/>'),
  souffle: ICONES.meche,
};

export const ETINCELLE = svg('<path d="M8 .8c.7 4.2 2.9 6.5 7.2 7.200-4.300.7-6.5 3-7.2 7.2C7.300 11 5.100 8.700.8 8 5.100 7.300 7.300 5 8 .8z" fill="currentColor" stroke="none"/>', '0 0 16 16');
export const CADENAS = svg('<path d="M5 11h14v10H5zM8 11V8c0-5 8-5 8 0v3M12 15v2.5"/>', '0 0 24 24');
export const FLAMMECHE = svg('<path d="M8 15C2.500 11.500 5 7 8 1c3 6 5.500 10.500 0 14z" fill="currentColor" stroke="none"/>', '0 0 16 16');
export const COEUR = svg('<path d="M8 14.500C3 10.500 1 8 1 5.200 1 1.500 6 .8 8 4.300 10 .8 15 1.500 15 5.200c0 2.800-2 5.300-7 9.300z" fill="currentColor" stroke="none"/>', '0 0 16 16');
export const LAMPE = svg(
  '<path d="M4 7l6-5 6 5M5 7l1.500 11h7L15 7M10 18v10M7 28h6" stroke-width="1.500"/><path class="feu" d="M10 16c-3.500-2.500-1.500-5 0-8 1.500 3 3.500 5.500 0 8z" stroke="none"/>',
  '0 0 20 30',
);
export const PAUSE = svg('<path d="M9 5v14M15 5v14"/>', '0 0 24 24');
export const SON_OUI = svg('<path d="M12 4c-4 1-5.500 4-5.500 8L4.500 16h15l-2-4c0-4-1.500-7-5.500-8zM10.500 19c.8 1.300 2.2 1.300 3 0"/><path d="M2.500 8c-.8 1.500-.8 3 0 4.500M21.500 8c.8 1.500.8 3 0 4.500" stroke-width="1.500"/>', '0 0 24 24');
export const SON_NON = svg('<path d="M12 4c-4 1-5.500 4-5.500 8L4.500 16h15l-2-4c0-4-1.500-7-5.500-8zM10.500 19c.8 1.300 2.2 1.300 3 0"/><path d="M3.500 3.500l17 17"/>', '0 0 24 24');
export const FILET = svg(
  '<path d="M2 8h66M112 8h66" stroke-width="1"/><path d="M72 8l4-3 4 3-4 3zM100 8l4-3 4 3-4 3z" stroke-width="1"/><path class="a" d="M90 15c-6-4-3-8 0-14 3 6 6 10 0 14z" fill="currentColor" stroke="none"/>',
  '0 0 180 16',
);
