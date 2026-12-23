import type { IdAccord } from '../donnees/accords';
import type { IdAmelioration } from '../donnees/ameliorations';
import type { IdArme } from '../donnees/armes';
import type { IdHabitant } from '../donnees/cite';
import type { IdFelee } from '../donnees/felees';
import type { Emplacement, IdObjet } from '../donnees/objets';
import type { IdOffre } from '../donnees/rencontres';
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
    <path d="M32 4v5M8 24C12 13 21 9 32 9s20 4 24 15z"/><path d="M8 24c0 4 8 4 8 0 0 4 8 4 8 0 0 4 8 4 8 0 0 4 8 4 8 0 0 4 8 4 8 0 0 4 8 4 8 0" stroke-width="1.6"/>
    <path d="M32 29v27M22 58h20"/><path d="M14 29v11M50 29v11" stroke-width="1.4"/>
    <g class="a"><path d="M8 40h12c0 7-2 9-6 9s-6-2-6-9zM44 40h12c0 7-2 9-6 9s-6-2-6-9z"/></g>`),
  cloche: svg(`
    <path d="M32 10c-10 1-13 9-13 20 0 7-2 11-6 15h38c-4-4-6-8-6-15 0-11-3-19-13-20zM28 10c0-5 8-5 8 0"/>
    <path d="M28 49c1 5 7 5 8 0"/><path d="M20 38h24M25 20c-1 3-1.4 6-1.4 9" stroke-width="1.3"/>
    <g class="a"><path d="M9 22c-3 5-3 11 0 16M55 22c3 5 3 11 0 16M3 18c-3 7-3 17 0 24M61 18c3 7 3 17 0 24"/></g>`),
  perche: svg(`
    <path d="M12 58L42 18M9 55l6 5" /><path d="M42 18l3-4M38 23l5 4" stroke-width="1.8"/>
    <path class="a" d="M50 1c.9 5 2.600 6.700 7.600 7.600-5 .9-6.700 2.600-7.600 7.600-.9-5-2.600-6.700-7.600-7.600 5-.9 6.700-2.600 7.600-7.600z"/>
    <path class="a" d="M22 12C38 14 52 27 56 46M28 20c11 2 20 11 23 24" />`),
  cierges: svg(`
    <path d="M27 54V28c0-2 10-2 10 0v26M12 54V38c0-2 8-2 8 0v16M44 54V34c0-2 8-2 8 0v20M7 54h50"/>
    <path d="M27 34c3 2 3 6 5 6M44 40c2 1 3 4 4 4M10 58h44" stroke-width="1.3"/>
    <g class="a"><path d="M32 24c-4-3-2-7 0-11 2 4 4 8 0 11zM16 34c-3-3-1-5 0-8 1 3 3 5 0 8zM48 30c-3-3-1-5 0-8 1 3 3 5 0 8z"/></g>`),
  phalenes: svg(`
    <path class="a" d="M32 26C27 12 14 8 6 12c0 10 6 18 20 18M32 26c5-14 18-18 26-14 0 10-6 18-20 18"/>
    <path class="a" d="M27 31c-8 0-13 6-12 15 8 1 14-4 16-12M37 31c8 0 13 6 12 15-8 1-14-4-16-12"/>
    <path d="M32 22v24M32 22c-1-5-4-8-7-9M32 22c1-5 4-8 7-9"/><circle cx="17" cy="19" r="2.2"/><circle cx="47" cy="19" r="2.2"/>`),
  chien: svg(`
    <path d="M22 56c-3-9-1-17 5-23l-3-15 8 6 9-1 6-8 3 11 9 5-2 7-10 1c0 7 3 11 2 17z"/>
    <path d="M30 56c-1-6 1-10 5-12M44 29v.1" stroke-width="1.6"/><path d="M22 52c-7 1-12-2-12-10M37 42v5M42 40v4" stroke-width="1.6"/>
    <path class="a" d="M10 38c-6-4-3-9 0-15 3 5 6 11 0 15z"/>`),
  soufflet: svg(`
    <path d="M6 34c0-9 8-14 17-14 8 0 13 6 19 11v6c-6 5-11 11-19 11-9 0-17-5-17-14zM42 31l8 1v4l-8 1"/>
    <path d="M10 25L4 14M10 43L4 54"/><path d="M18 21v26M25 20v28M32 23.500v21" stroke-width="1.4"/>
    <path class="a" d="M52 34c5-1 7-6 5-13 6 5 6 21 0 26 2-7 0-12-5-13z"/>`),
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
    <path d="M23.500 28l2 14" stroke-width="1.3"/>
    <g class="a"><path d="M50 32l10-3M51 40l9 3M14 32L4 29M13 40l-9 3"/><path d="M33 30a8 8 0 1 0 7.500 10.500A7 7 0 0 1 33 30z"/></g>`),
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

/** Une arme évoluée a sa propre gravure : on ne la confond plus avec ce qu'elle était. */
export const ICONES_EVOLUES: Record<IdArme, string> = {
  lanterne: svg(`
    <path d="M25 58l3-33h8l3 33zM21 58h22M26 25h12v-9H26zM32 16v-6M27 10h10"/><path d="M27.500 36h9M26.500 47h11" stroke-width="1.4"/>
    <g class="a"><path d="M22 19L5 11M22 21L4 23M22 24L7 35M42 19l17-8M42 21l18 2M42 24l15 11"/><path d="M32 23c-3-2-1-4 0-6 1 2 3 4 0 6z"/></g>`),
  encensoir: svg(`
    <path d="M32 2v5M4 21C9 11 20 7 32 7s23 4 28 14z"/><path d="M4 21c0 4 8 4 8 0 0 4 8 4 8 0 0 4 8 4 8 0 0 4 8 4 8 0 0 4 8 4 8 0 0 4 8 4 8 0 0 4 8 4 8 0" stroke-width="1.6"/>
    <path d="M32 26v30M21 58h22"/><path d="M9 26v11M21 26v7M43 26v7M55 26v11" stroke-width="1.4"/>
    <g class="a"><path d="M4 37h10c0 6-2 8-5 8s-5-2-5-8zM17 33h8c0 5-1 7-4 7s-4-2-4-7zM39 33h8c0 5-1 7-4 7s-4-2-4-7zM50 37h10c0 6-2 8-5 8s-5-2-5-8z"/><path d="M8 51c4 3 7 4 11 5M56 51c-4 3-7 4-11 5" stroke-width="1.8"/></g>`),
  cloche: svg(`
    <path d="M14 8h36M20 8v5M44 8v5M32 8v5"/><path d="M32 13c-11 1-14 9-14 19 0 7-2 11-6 15h40c-4-4-6-8-6-15 0-10-3-18-14-19z"/><path d="M27 47c1 7 9 7 10 0M19 36h26M18 40h28" stroke-width="1.5"/>
    <g class="a"><path d="M9 24c-3 5-3 11 0 15M55 24c3 5 3 11 0 15M4 20c-4 7-4 16 0 23M60 20c4 7 4 16 0 23"/><path d="M32 30c-3-2-1-5 0-8 1 3 3 6 0 8z"/></g>`),
  perche: svg(`
    <path d="M9 60L30 34M6 57l6 5"/>
    <g class="a"><path d="M37 7a17 17 0 1 0 20 21A14 14 0 0 1 37 7z"/><path d="M53 6v6M50 9h6M60 17v4M58 19h4" stroke-width="1.8"/><path d="M6 40c2-6 6-11 12-15M12 44c1-3 3-6 6-8" stroke-width="1.8"/></g>`),
  cierges: svg(`
    <path d="M10 58V30C10 16 32 5 32 5s22 11 22 25v28zM6 58h52"/><path d="M29 54V36c0-2 6-2 6 0v18M18 54V42c0-2 5-2 5 0v12M41 54V42c0-2 5-2 5 0v12"/>
    <g class="a"><path d="M32 32c-4-3-2-7 0-11 2 4 4 8 0 11zM20.500 38c-3-2-1-5 0-8 1 3 3 6 0 8zM43.500 38c-3-2-1-5 0-8 1 3 3 6 0 8z"/><path d="M32 14v-1M22 20l1 1M42 20l-1 1" stroke-width="2.600"/></g>`),
  phalenes: svg(`
    <g class="a"><path d="M32 30c-3-8-11-10-15-7 0 6 5 10 15 7zM32 30c3-8 11-10 15-7 0 6-5 10-15 7zM32 31c-6 0-9 4-8 9 5 0 9-3 8-9zM32 31c6 0 9 4 8 9-5 0-9-3-8-9z"/>
    <path d="M12 14c-1-4-5-5-7-3 0 3 3 5 7 3zM12 14c1-4 5-5 7-3 0 3-3 5-7 3zM52 12c-1-4-5-5-7-3 0 3 3 5 7 3zM52 12c1-4 5-5 7-3 0 3-3 5-7 3zM13 50c-1-4-5-5-7-3 0 3 3 5 7 3zM13 50c1-4 5-5 7-3 0 3-3 5-7 3zM51 52c-1-4-5-5-7-3 0 3 3 5 7 3zM51 52c1-4 5-5 7-3 0 3-3 5-7 3z"/></g>
    <path d="M32 27v14M32 53v6M32 5v6"/>`),
  chien: svg(`
    <path d="M18 30L9 21l3 16c1 13 9 22 20 22s19-9 20-22l3-16-9 9c-8-5-20-5-28 0z"/><path d="M27 52c3 3 7 3 10 0M32 47v5" stroke-width="1.5"/><path d="M28 45h8l-4 4z" fill="currentColor"/>
    <path class="a" d="M22 38l6 2M42 38l-6 2" stroke-width="3"/>
    <g class="a"><path d="M32 22c-5-4-3-10 0-17 3 7 5 13 0 17zM19 20c-4-3-2-7 0-12 2 5 4 9 0 12zM45 20c-4-3-2-7 0-12 2 5 4 9 0 12z"/></g>`),
  soufflet: svg(`
    <path d="M4 27h15l9 4v7l-9 4H4zM9 42L6 54h8l3-12"/><path d="M13 27v15" stroke-width="1.5"/>
    <g class="a"><path d="M30 34C34 23 42 15 55 9c-3 5-3 8 0 11 2 0 4-1 7-2-4 4-5 7-4 11l5 5-5 5c-1 4 0 7 4 11-3-1-5-2-7-2-3 3-3 6 0 11C42 53 34 45 30 34z"/><path d="M38 34c3-4 6-6 10-7M38 34c3 4 6 6 10 7M40 34h11" stroke-width="1.6"/></g>`),
};

/** Les cartes fêlées. */
export const ICONES_FELEES: Record<IdFelee, string> = {
  coeur: svg('<path d="M32 58C17 46 8 37 8 25 8 12 24 9 32 21 40 9 56 12 56 25c0 12-9 21-24 33z"/><path d="M33 21l-5 9 8 6-6 9 3 6" stroke-width="1.6"/><path class="a" d="M46 41c-4-3-2-7 0-11 2 4 4 8 0 11zM17 37c-3-3-2-6 0-9 2 3 3 6 0 9z"/>'),
  folle: svg('<path d="M25 60V44c0-3 14-3 14 0v16M25 50c3 2 5-1 7 1"/><path d="M32 42c-5-3 4-6-1-10s6-4 2-9" /><path class="a" d="M33 24c-9-2-12-9-9-15-3 0-5-1-7-4 6 1 8-1 12-3 0 3 1 5 3 7 3-2 4-4 5-7 2 4 6 5 11 4-3 2-4 4-4 7 1 6-4 11-11 11z"/><path class="a" d="M33 24c-3-3-1-5 0-8 2 3 3 5 0 8zM15 21l-6 1M14 30l-5 4M51 21l6 1M51 30l5 4" stroke-width="1.6"/>'),
  loupe: svg('<circle cx="27" cy="26" r="18"/><path d="M40 39l17 18"/><path d="M30 8l-5 11 8 6-9 8 4 11M33 25l11 2M24 33l-10 4" stroke-width="1.5"/><path class="a" d="M50 12l6-5M54 20l7-1M45 6l2-5"/>'),
  percee: svg('<path d="M20 58V42c-5-5-9-10-11-16-1-4 4-5 6-2l6 9V12c0-5 7-5 7 0v12V8c0-5 7-5 7 0v16V11c0-5 7-5 7 0v17l1-10c0-5 7-4 7 0-1 10-1 17-6 25v15z"/><circle class="a" cx="32" cy="37" r="5.500"/><path class="a" d="M32 47v3M32 54v3M32 61v1" stroke-width="2.6"/>'),
  pendu: svg('<path d="M32 2v14M32 16c-6 4-10 8-11 13M32 16c6 4 10 8 11 13" stroke-width="1.6"/><path d="M14 30h12c1 7-1 11-2 15l2 6c0 4-2 6-7 6H8c-3-6 2-8 4-13 2-5 2-9 2-14zM38 30h12c0 5 0 9 2 14 2 5 7 7 4 13H45c-5 0-7-2-7-6l2-6c-1-4-3-8-2-15z"/><path class="v" d="M3 24h7M1 34h6M54 24h7M57 34h6"/>'),
  dette: svg('<path d="M12 6h30l10 10v42H12z"/><path d="M42 6v10h10M20 20h14M20 28h24M20 36h20" stroke-width="1.5"/><path d="M20 47c4-5 6 4 10 0s5 2 8 0" stroke-width="1.6"/><path class="v" d="M47 38c7 0 11 5 11 10s-4 9-10 9-10-4-10-9 3-8 9-10z" fill="#12182f"/><path class="a" d="M48 53c-4-3-2-6 0-9 2 3 4 6 0 9z"/>'),
};

/** Ce que vend le marchand. */
export const ICONES_OFFRES: Record<IdOffre, string> = {
  flamme: svg('<path class="a" d="M32 58C12 46 22 28 31 4c3 14 19 20 17 36-1 9-7 14-16 18z"/><path class="a" d="M32 51c-7-5-4-11 0-19 4 8 7 14 0 19z" stroke-width="1.6"/>'),
  souffle: svg('<path d="M24 60V34c0-4 16-4 16 0v26M24 40c3 3 4-2 8 1s5-3 8 0M32 31v-6"/><path class="a" d="M32 24c-7-5-3-11 0-18 3 7 7 13 0 18z"/><path class="v" d="M12 30a21 21 0 0 0 4 24M52 30a21 21 0 0 1-4 24M8 33l4-4 5 3M56 33l-4-4-5 3" stroke-width="1.8"/>'),
  veille: svg('<path d="M14 6h36M14 58h36M19 6c0 14 13 18 13 26S19 44 19 58M45 6c0 14-13 18-13 26s13 12 13 26"/><path class="a" d="M25 16h14c-2 5-5 7-7 10-2-3-5-5-7-10zM32 34v8M24 55c2-5 5-8 8-10 3 2 6 5 8 10z"/>'),
  plan: svg('<path d="M8 14l16-6 16 6 14-5-1 12 3 5-4 6 4 7-3 5 2 8-15 5-16-6-16 6z"/><path d="M24 8v43M40 14v43" stroke-width="1.4"/><path class="a" d="M14 26c5 1 5 6 10 7s7-5 12-3" stroke-dasharray="3 4"/><path class="a" d="M42 26l7 7M49 26l-7 7"/>'),
  fioles: svg('<path d="M10 14h8M11 14v10c-9 6-6 22 3 22s12-16 3-22V14M46 14h8M47 14v10c-9 6-6 22 3 22s12-16 3-22V14M27 24h10M28 24v10c-11 7-8 25 4 25s15-18 4-25V24"/><path class="a" d="M7 36c4-3 8 3 14 0M43 36c4-3 8 3 14 0M23 46c5-3 10 3 18 0"/>'),
};

/** Ce que réveillent deux armes évoluées. */
export const ICONES_ACCORDS: Record<IdAccord, string> = {
  midi: svg('<circle cx="32" cy="32" r="11"/><path class="a" d="M32 14V3M32 61V50M14 32H3M61 32H50M19 19l-8-8M53 53l-8-8M45 19l8-8M11 53l8-8M24.500 15l-4-9M39.500 15l4-9M24.500 49l-4 9M39.500 49l4 9M15 24.500l-9-4M15 39.500l-9 4M49 24.500l9-4M49 39.500l9 4"/><path d="M32 25v7l4 3" stroke-width="1.6"/>'),
  moisson: svg('<path d="M14 60L40 12M12 44l9 5"/><path class="a" d="M40 12C24 2 9 8 3 22c13-7 25-6 33-1z"/><path class="a" d="M30 58c-5-4-2-9 0-13 2 4 5 9 0 13zM43 58c-6-5-3-12 0-18 3 6 6 13 0 18zM55 58c-5-4-2-9 0-13 2 4 5 9 0 13z"/>'),
  lactee: svg('<path class="a" d="M44 30l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1zM20 14l2 5 5 1-4 3 1 5-4-3-5 3 1-5-3-3 5-1z"/><path d="M51 26l8-20M47 24l5-13M25 9l3-7M10 52c10-1 16 4 20 8" stroke-width="1.6"/><path class="a" d="M12 38v.1M20 46v.1M8 46v.1M58 52v.1" stroke-width="3"/>'),
  tocsin: svg('<path d="M32 8c-11 1-14 10-14 21 0 8-2 12-6 16h40c-4-4-6-8-6-16C46 18 43 9 32 8z"/><path d="M27 45c0 8 10 8 10 0"/><path class="a" d="M32 31l-5 6M32 31l5 6M32 22v9" /><path class="a" d="M8 18c-4 8-4 16 0 24M56 18c4 8 4 16 0 24M2 12c-2 6-2 10-2 18M62 12c2 6 2 10 2 18M14 58h36"/>'),
  vepres: svg('<ellipse cx="32" cy="40" rx="24" ry="13" stroke-width="1.4" stroke-dasharray="3 4"/><path d="M8 40v-9M56 40v-9M32 53v-9M32 27v-8M15 49v-8M49 49v-8"/><g class="a"><path d="M8 27c-3-2-1-5 0-8 1 3 3 6 0 8zM56 27c-3-2-1-5 0-8 1 3 3 6 0 8zM32 40c-3-2-1-5 0-8 1 3 3 6 0 8zM32 15c-3-2-1-5 0-8 1 3 3 6 0 8zM15 37c-3-2-1-5 0-8 1 3 3 6 0 8zM49 37c-3-2-1-5 0-8 1 3 3 6 0 8z"/></g>'),
  follets: svg('<g class="a"><path d="M22 34c-13-3-11-16-6-26 1 8 12 9 11 19 0 4-2 6-5 7zM44 28c-9-2-8-12-4-19 1 6 9 7 8 14 0 3-2 4-4 5zM42 58c-12-3-10-15-5-24 1 7 11 9 10 17 0 4-2 6-5 7z"/></g><path d="M20 24v3M24 24v3M42 20v2M45 20v2M39 48v3M43 48v3" stroke-width="2.4"/><path d="M12 48c4-4 8-4 12-1M52 40c3-3 6-3 9-1" stroke-width="1.5"/>'),
  unisson: svg('<path d="M20 6v22c0 14 24 14 24 0V6M32 39v21M26 60h12"/><path class="a" d="M12 10c-4 6-4 13 0 19M52 10c4 6 4 13 0 19M5 6c-5 9-5 18 0 27M59 6c5 9 5 18 0 27"/><path d="M27 6v21c0 5 10 5 10 0V6" stroke-width="1.4"/>'),
};

/** Le coffret de la scène d'ouverture : le couvercle se lève à part. */
export const COFFRE = `<svg viewBox="0 0 200 170" aria-hidden="true">
  <g class="dedans"><path d="M34 78h132v14H34z" fill="#ffb347"/></g>
  <g class="couvercle"><path d="M26 80V58C26 30 60 18 100 18s74 12 74 40v22z" fill="#2a1f33"/><path d="M26 80V58C26 30 60 18 100 18s74 12 74 40v22zM26 66h148M60 24v56M140 24v56" fill="none" stroke="#e8b06a" stroke-width="4" stroke-linejoin="round"/><path d="M40 52c6-14 16-20 28-23" fill="none" stroke="#ffe2ab" stroke-width="3" stroke-linecap="round" opacity=".6"/></g>
  <path d="M30 80h140l-6 72H36z" fill="#1d1730"/><path d="M30 80h140l-6 72H36zM61 80l3 72M139 80l-3 72M33 112h134" fill="none" stroke="#e8b06a" stroke-width="4" stroke-linejoin="round"/>
  <path d="M86 74h28v26c0 9-28 9-28 0z" fill="#e8b06a"/><path d="M100 84c-5 4-2 9 0 13 2-4 5-9 0-13z" fill="#1d1730"/></svg>`;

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

/** Ce que le Lampiste porte d'une nuit à l'autre. */
export const ICONES_OBJETS: Record<IdObjet, string> = {
  chapeau: svg(`
    <path d="M4 44c6-5 14-7 19-8 1-10 0-17-1-24 6-4 15-4 21-1-2 8-2 16-1 25 6 1 13 4 18 8-9 5-19 7-28 7S12 49 4 44z"/>
    <path d="M23 34c7 3 13 3 19 0M23 29c7 3 13 3 19 0" class="a"/><path d="M12 45c12 3 28 3 40 0M27 14l1 10" stroke-width="1.3"/>`),
  miroir: svg(`
    <path d="M10 40c0-17 9-27 22-27s22 10 22 27c-14 5-30 5-44 0zM10 40l-4 7c16 6 36 6 52 0l-4-7"/>
    <circle cx="32" cy="29" r="8"/><path class="a" d="M32 24.500a5 5 0 1 0 4.700 6.300 4.300 4.300 0 0 1-4.700-6.300zM32 8V3M17 13l-4-4M47 13l4-4"/>
    <path d="M14 45h36" stroke-width="1.3"/>`),
  capuche: svg(`
    <path d="M32 6c-13 6-19 17-20 30-1 9-4 15-7 20 17 5 37 5 54 0-3-5-6-11-7-20C51 23 45 12 32 6z"/>
    <path d="M32 18c-8 5-11 12-11 20 0 7 5 11 11 11s11-4 11-11c0-8-3-15-11-20z"/>
    <path d="M14 38c-1 6-3 11-5 15M50 38c1 6 3 11 5 15M18 26c2-6 5-10 9-13" stroke-width="1.3"/><path class="a" d="M27 36h3M35 36h3"/>`),
  gabardine: svg(`
    <path d="M24 8l8 6 8-6 10 6 4 20-8 2 3 21c-11 3-23 3-34 0l3-21-8-2 4-20z"/><path d="M32 14v44M24 8c1 7 4 10 8 13 4-3 7-6 8-13"/>
    <path d="M37 28v.1M37 37v.1M37 46v.1" stroke-width="3"/><path class="a" d="M8 44l-3 6M57 42l3 6M10 54l-2 5M54 53l2 5" stroke-width="1.6"/>`),
  redingote: svg(`
    <path d="M23 7l9 7 9-7 9 5 3 22-7 2-2 6 7 16-13-4-6-14-6 14-13 4 7-16-2-6-7-2 3-22z"/><path d="M23 7l4 18 5 5 5-5 4-18M20 42h24"/>
    <path d="M27 34v.1M27 39v.1M37 39v.1" stroke-width="3"/><circle class="a" cx="37" cy="34" r="2.4" stroke-dasharray="2 2" stroke-width="1.3"/>`),
  tablier: svg(`
    <path d="M23 6v12M41 6v12M21 18h22l2 12 6 4c1 9 1 17-1 24-12 2-24 2-36 0-2-7-2-15-1-24l6-4z"/><path d="M13 34l-7 3M51 34l7 3M22 40h20v9c-6 3-14 3-20 0z"/>
    <path class="a" d="M32 33c-4-3-2-6 0-9 2 3 4 6 0 9z"/><path class="a" d="M27 44c0 3 1 4 1 6M36 44c0 4 1 5 1 7" stroke-width="1.5"/>`),
  burette: svg(`
    <path d="M10 56c-2-9 0-19 7-23V25h11v8c7 4 9 14 7 23zM19 25l3-9 4 9"/><path d="M34 42c8-2 9-12 14-19l8-9M35 48c12-2 13-14 17-22l7-9M56 14l3 3"/>
    <path class="a" d="M58 25c-4 5-4 9 0 9s4-4 0-9z"/><path d="M13 44c6 3 13 3 20 0" stroke-width="1.3"/>`),
  mouchettes: svg(`
    <circle cx="15" cy="50" r="7"/><circle cx="38" cy="54" r="7"/><path d="M19 44l19-24M36 47L29 14M38 20l9-13M29 14l-2-9"/><path d="M33 10h15v10H34z"/>
    <path class="a" d="M54 30c-5-4-2-8 0-12 2 4 5 8 0 12z"/><path d="M33 31v.1" stroke-width="3"/>`),
  cle: svg(`
    <circle cx="19" cy="19" r="12"/><circle cx="19" cy="19" r="5"/><path d="M27 28l26 26M44 45l7-7M50 51l7-7"/>
    <path class="a" d="M42 20c-5-4-2-8 0-12 2 4 5 8 0 12z"/><path d="M12 12c2-2 4-3 7-3" stroke-width="1.3"/>`),
  montre: svg(`
    <circle cx="32" cy="39" r="19"/><circle cx="32" cy="39" r="15" stroke-width="1.2"/><path d="M29 20v-5h6v5M32 15c-6 0-6-9 0-9s6 9 0 9M38 8c8 0 14 3 17 8"/>
    <path class="a" d="M32 39l-4 9M32 39l9-7" stroke-width="2.6"/><path d="M32 26v2M45 39h-2M32 52v-2M19 39h2" stroke-width="1.4"/>`),
  medaillon: svg(`
    <path d="M8 6c4 13 12 18 24 18S52 19 56 6"/><path d="M32 24v5"/><path d="M32 29c-10 0-15 7-15 15s5 15 15 15 15-7 15-15-5-15-15-15z"/>
    <path d="M32 34c-6 0-10 4-10 10s4 10 10 10 10-4 10-10-4-10-10-10z" class="a" stroke-dasharray="3 3"/>`),
  alliance: svg(`
    <ellipse cx="32" cy="40" rx="18" ry="17"/><ellipse cx="32" cy="40" rx="12.5" ry="11.5"/><path d="M18 30l-3-3M46 30l3-3" stroke-width="1.3"/>
    <path class="a" d="M32 20c-6-4-3-10 0-15 3 5 6 11 0 15zM19 13l-3-4M45 13l3-4"/><path d="M22 52c6 4 14 4 20 0" stroke-width="1.3"/>`),
};

/** Une fenêtre, et quelqu'un derrière. Éteinte, elle attend. */
const fenetre = (corps: string, feu: string): string =>
  `<svg viewBox="0 0 72 92" aria-hidden="true"><defs><radialGradient id="${feu}" cx="0.5" cy="0.62" r="0.75"><stop offset="0" stop-color="#ffe6b4"/><stop offset="0.45" stop-color="#ffb257"/><stop offset="1" stop-color="#a34f1d"/></radialGradient></defs>
  <path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="url(#${feu})"/>${corps}
  <path d="M36 3v85M6 46h60" stroke="#120d14" stroke-width="2" opacity="0.8"/><path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="none" stroke="#0a0d1a" stroke-width="5"/>
  <path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="none" stroke="#5f77b8" stroke-width="1.4"/><path d="M1 89h70" stroke="#5f77b8" stroke-width="3"/></svg>`;
const N = 'fill="#0d0b14"';
export const PORTRAITS: Record<IdHabitant, string> = {
  // un bonnet, un chignon, et un cierge qu'elle protège de la main
  ciriere: fenetre(`<path ${N} d="M12 88c1-17 7-25 17-28-6-4-9-10-8-18 1-9 8-14 16-13 9 1 14 8 13 16 0 7-3 12-8 15 10 3 16 11 17 28z"/><path ${N} d="M19 40c0-13 9-19 19-18 10 1 16 8 15 18-6-4-13-5-18-4-6 0-12 1-16 4zM49 26c5-4 11 0 9 6-1 4-6 5-9 2z"/>
    <path d="M20 88V68h7v20z" fill="#f7e3bd"/><path d="M23.5 66c-5-4-2-9 0-13 2 4 5 9 0 13z" fill="#fff6dc"/><path ${N} d="M28 72c5-3 9 0 9 4l-3 12h-8z"/>`, 'feu-ciriere'),
  // large d'épaules, une barbe, un marteau sur l'épaule
  fondeur: fenetre(`<path ${N} d="M6 88c0-16 8-24 20-27-3-3-5-7-5-12h30c0 5-2 9-5 12 12 3 20 11 20 27z"/><path ${N} d="M22 40c0-10 6-16 14-16s14 6 14 16c1 8-1 17-6 23-3 4-5 6-8 6s-5-2-8-6c-5-6-7-15-6-23z"/>
    <path d="M27 38c3-2 5-2 7 0M38 38c2-2 4-2 7 0" stroke="#e08a3a" stroke-width="1.4" fill="none"/><path ${N} d="M50 88l8-46 4 1-7 45zM49 34l17 4-2 9-17-4z"/>`, 'feu-fondeur'),
  // un voile, un visage qu'on devine, une lanterne éteinte contre elle
  veuve: fenetre(`<path ${N} d="M10 88c0-22 6-32 12-42 1-15 6-23 14-23s13 8 14 23c6 10 12 20 12 42z"/><path d="M30 42c0-6 3-9 6-9s6 3 6 9-3 11-6 11-6-5-6-11z" fill="#7a4a2a" opacity="0.750"/>
    <path d="M22 46c3 14 2 28-2 42M50 46c-3 14-2 28 2 42M36 56v32" stroke="#6b4128" stroke-width="1.1" fill="none"/><path d="M31 70h10l2 12H29zM33 70c0-5 6-5 6 0" fill="#0d0b14" stroke="#e0a25a" stroke-width="1.4"/>`, 'feu-veuve'),
  // une main levée, une plume au chapeau, un masque qu'elle vient d'ôter
  actrice: fenetre(`<path ${N} d="M9 88c1-15 7-23 17-27-7-3-10-9-9-18h29c1 8-2 14-8 18 11 4 17 12 18 27z"/><path ${N} d="M20 43c-1-10 5-17 12-17s13 6 13 17c-2 3-1 9-5 13-2 3-5 4-8 4s-6-2-8-5c-3-4-3-9-4-12z"/><path ${N} d="M9 34c10 2 38 2 46-5-2-3-8-4-12-4-2-6-8-9-14-8-6 0-10 5-11 11-4 1-8 3-9 6z"/>
    <path d="M42 20c7-9 15-9 20-5-7 0-12 5-17 11" fill="none" stroke="#0d0b14" stroke-width="3.4"/><path ${N} d="M49 88c-1-10 2-20 9-29l4 3c-4 8-5 17-4 26z"/><path d="M53 45c6-3 13-1 15 1 1 9-3 15-8 15s-8-7-7-16z" fill="#f7e3bd" stroke="#0d0b14" stroke-width="1.4"/><path d="M56 50l3 1M62 51l3-1M57 56c2 2 4 2 6 0" stroke="#0d0b14" stroke-width="1.4" fill="none"/>`, 'feu-actrice'),
  // penché sur sa lunette, le col relevé
  astronome: fenetre(`<path ${N} d="M7 88c0-18 7-27 20-31l22 1c9 5 13 14 14 30z"/><path ${N} d="M19 40c-1-13 6-19 15-19s15 6 14 18c0 8-3 14-7 17-3 3-9 3-13 0-5-3-8-9-9-16z"/><path ${N} d="M19 56c5-6 22-8 31 1l-5 8H24z"/><path d="M20 32c4-9 20-12 27-1M22 26l-5 4M45 24l4 4" stroke="#0d0b14" stroke-width="3" fill="none"/>
    <path ${N} d="M39 41l25-18 5 7-26 17z"/><path d="M62 24l5 7M47 36l4 7" stroke="#e08a3a" stroke-width="1.4"/><circle cx="38" cy="42" r="4.600" fill="#ffd894" stroke="#0d0b14" stroke-width="2"/><path d="M27 42a3.500 3.500 0 1 0 .1 0" fill="none" stroke="#e08a3a" stroke-width="1.3"/>`, 'feu-astronome'),
};
export const FENETRE_NOIRE = `<svg viewBox="0 0 72 92" aria-hidden="true"><path d="M6 88V36C6 16 20 5 36 3c16 2 30 13 30 33v52z" fill="#0a0f22" stroke="#3d4f82" stroke-width="1.4"/><path d="M36 3v85M6 46h60M1 89h70" stroke="#3d4f82" stroke-width="1.6"/><path d="M12 80l16-22M44 34l14-18M44 82l10-13" stroke="#1b2543" stroke-width="1.4"/></svg>`;

/** Les onglets : des formes pleines, qu'on reconnaît du coin de l'œil. */
const plein = (corps: string): string => `<svg viewBox="0 0 28 28" fill="currentColor" stroke="none" aria-hidden="true">${corps}</svg>`;
/** La rosace, pour l'atelier qui y mène aussi. */
export const VITRAIL = plein('<path fill-rule="evenodd" d="M14 1a13 13 0 1 0 .01 0zM14 10a4 4 0 1 0 .01 0zM14 3.300l2 4.200a7 7 0 0 0-4 0zM22 7l-1.800 4.300a7 7 0 0 0-2.700-2.700zM24.700 14l-4.300 2a7 7 0 0 0 0-4zM22 21l-4.500-1.600a7 7 0 0 0 2.700-2.700zM14 24.700l-2-4.200a7 7 0 0 0 4 0zM6 21l1.800-4.300a7 7 0 0 0 2.700 2.700zM3.300 14l4.300-2a7 7 0 0 0 0 4zM6 7l4.500 1.600a7 7 0 0 0-2.700 2.700z"/>');
/** Une forme par place : ce qu'on y met se reconnaît sans lire. */
export const ICONES_PLACES: Record<Emplacement, string> = {
  coiffe: plein('<path d="M8.700 4.700c3.400-1.200 7.200-1.200 10.600 0l-.7 8.800c-3 .9-6.200.9-9.200 0z"/><path d="M9.200 15.300c3.200.9 6.400.9 9.600 0l.1 1.800c1.900.4 4.100.2 6.600-.6-1.700 4.200-6.200 6.300-11.500 6.300S4.200 20.700 2.500 16.500c2.500.8 4.700 1 6.600.6z"/>'),
  habit: plein('<path d="M10.200 2.500L14 6.800l3.800-4.300 5.300 2.700c1 .5 1.500 1.300 1.700 2.400l1.200 8.200-3.900.7-.9-4.600.8 13.600h-7.100V9.700h-1.800v15.800H6l.8-13.600-.9 4.600-3.900-.7 1.200-8.200c.2-1.100.7-1.900 1.700-2.400z"/>'),
  outil: plein('<path fill-rule="evenodd" d="M9.200 2.500a6.700 6.700 0 0 1 6.100 9.500l10 9.200-3.200 3.500-2.200-2-1.900 2-2.500-2.300 1.900-2-4.900-4.500A6.700 6.700 0 1 1 9.200 2.500zM9.200 6.200a3 3 0 1 0 .01 0z"/>'),
  souvenir: plein('<path fill-rule="evenodd" d="M4.500 2h2.700c1 3.800 3.500 6.200 6.800 6.200S19.800 5.800 20.800 2h2.700c-.9 4.700-3.900 7.900-7.900 8.700v1.100a7.300 7.300 0 1 1-3.200 0v-1.100C8.400 9.900 5.400 6.700 4.500 2zM14 14.900c-1.200-1.700-4.200-1.200-4.200 1.300 0 1.900 1.900 3.200 4.200 5 2.300-1.800 4.200-3.100 4.200-5 0-2.500-3-3-4.200-1.300z"/>'),
};
export const ONGLETS = {
  // la lanterne qu'on décroche en partant
  seuil: plein('<path d="M14 1.500a3.6 3.6 0 0 1 3.6 3.600h-2a1.6 1.6 0 0 0-3.2 0h-2A3.6 3.6 0 0 1 14 1.500zM6.2 10.600L14 5.800l7.8 4.800v1.900H6.200z"/><path fill-rule="evenodd" d="M7.4 13.800h13.200l-1.3 9.700H8.700zM14 22c3.6-2.3 1.9-4.9 0-7.4-1.9 2.5-3.6 5.1 0 7.400z"/><rect x="7" y="24.6" width="14" height="2.2" rx="1.1"/>'),
  // un maillet sur l'établi
  atelier: plein('<path d="M14.3 2.200l9.3 6.600a1.2 1.2 0 0 1 .3 1.700l-2.7 3.700a1.2 1.2 0 0 1-1.7.3L10.2 7.900a1.2 1.2 0 0 1-.3-1.700l2.7-3.700a1.2 1.2 0 0 1 1.7-.3z"/><path d="M13 12l3.3 2.4-7 9.600H5.200z"/><rect x="2.5" y="24.6" width="23" height="2.2" rx="1.1"/>'),
  // une armoire à deux portes
  malle: plein('<path d="M4.300 1.500h19.400a1.300 1.300 0 0 1 1.200.8l1 2.700H2.100l1-2.700a1.300 1.300 0 0 1 1.200-.8z"/><path fill-rule="evenodd" d="M3.600 6.800h9.500v17.400H3.600zM9.700 13.300v4.200a.9.900 0 0 0 1.800 0v-4.200a.9.900 0 0 0-1.800 0z"/><path fill-rule="evenodd" d="M14.900 6.800h9.500v17.400h-9.500zM16.500 13.300v4.200a.9.900 0 0 0 1.800 0v-4.200a.9.900 0 0 0-1.800 0z"/><path d="M4.600 25.500h3.600v1.500H4.600zM19.800 25.500h3.600v1.500h-3.600z"/>'),
  cite: plein('<path fill-rule="evenodd" d="M1.5 24V13.200L6 7.700l4.5 5.500V24zM5 15v3.200h2.100V15z"/><path fill-rule="evenodd" d="M12 24V9.300l5-7.5 5 7.500V24zM15.9 10.800V15H18v-4.200zM15.9 17.500v3.600H18v-3.600z"/><path d="M23.5 24V12.500l3 3V24z"/>'),
  // un livre où l'on a rangé des ombres
  recueil: plein('<path fill-rule="evenodd" d="M7 1.500h15A2.500 2.500 0 0 1 24.500 4v20a2.500 2.500 0 0 1-2.500 2.500H7zM11 20c0-7 1.700-11 4.800-11s4.700 4 4.700 11l-2.300-1.700-2.400 1.700-2.400-1.700z"/><rect x="2.5" y="4.500" width="6" height="2.200" rx="1.1"/><rect x="2.5" y="10" width="6" height="2.200" rx="1.1"/><rect x="2.5" y="15.500" width="6" height="2.200" rx="1.1"/><rect x="2.5" y="21" width="6" height="2.200" rx="1.1"/>'),
} as const;

const trait24 = (corps: string): string => svg(corps, '0 0 24 24');
export const CROIX = trait24('<path d="M6 6l12 12M18 6L6 18" stroke-width="2.4"/>');
export const CHEVRON = trait24('<path d="M9 5l7 7-7 7" stroke-width="2.4"/>');
export const HAUSSE = trait24('<path d="M5 15l7-7 7 7" stroke-width="2.6"/>');
export const FLECHE = trait24('<path d="M4 12h15M13 6l6 6-6 6" stroke-width="2.4"/>');
export const COCHE = trait24('<path d="M5 12.500l5 5L19.5 7" stroke-width="2.8"/>');
export const CHANGER = trait24('<path d="M4 9h14M14 5l4 4-4 4M20 15H6M10 11l-4 4 4 4" stroke-width="2.2"/>');
export const LUNE = trait24('<path d="M19.500 14.800A8.300 8.300 0 0 1 9.200 4.500a8.300 8.300 0 1 0 10.300 10.300z" fill="currentColor"/>');
export const HORLOGE = trait24('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.300l3.5 2" stroke-width="2.2"/>');
export const OMBRE = trait24('<path d="M4 20c-1-9 2-15.5 8-15.500S21 11 20 20l-3.2-2.400L14.4 20 12 17.6 9.6 20l-2.4-2.400z" fill="currentColor"/><path d="M9.3 11.300v.1M14.7 11.300v.1" stroke="#0d1430" stroke-width="2.8"/>');
export const ECHELON = trait24('<path d="M5 13.500l7-7 7 7M5 19.500l7-7 7 7" stroke-width="2.6"/>');

/** Ce qui a évolué, ou peut évoluer. */
export const ECLAT = svg('<path d="M8 .8c.7 4.2 2.9 6.5 7.2 7.2-4.3.7-6.5 3-7.2 7.2C7.3 11 5.1 8.7.8 8 5.1 7.3 7.3 5 8 .8z" fill="currentColor" stroke="none"/>', '0 0 16 16');
/** Une luciole : la monnaie. */
export const LUCIOLE = svg('<g fill="currentColor" stroke="none"><path d="M7.300 6.700C5.500 3.200 3 1.500.4 2c.2 3.200 2.700 5.200 6.900 4.700zM8.700 6.700C10.500 3.200 13 1.500 15.600 2c-.2 3.200-2.700 5.200-6.900 4.700z" opacity=".6"/><circle cx="8" cy="5.500" r="1.600"/><path d="M8 7.900c2 0 3.400 1.200 3.400 3.200 0 2.200-1.700 4.200-3.400 4.600-1.700-.4-3.400-2.400-3.400-4.600 0-2 1.400-3.200 3.400-3.200z"/></g>', '0 0 16 16');
export const CADENAS = svg('<path d="M5 11h14v10H5zM8 11V8c0-5 8-5 8 0v3M12 15v2.5"/>', '0 0 24 24');
export const FLAMMECHE = svg('<path d="M8 15C2.5 11.5 5 7 8 1c3 6 5.5 10.5 0 14z" fill="currentColor" stroke="none"/>', '0 0 16 16');
export const COEUR = svg('<path d="M8 14.500C3 10.5 1 8 1 5.2 1 1.5 6 .8 8 4.3 10 .8 15 1.5 15 5.200c0 2.8-2 5.3-7 9.300z" fill="currentColor" stroke="none"/>', '0 0 16 16');
export const LAMPE = svg(
  '<path d="M4 7l6-5 6 5M5 7l1.5 11h7L15 7M10 18v10M7 28h6" stroke-width="1.5"/><path class="feu" d="M10 16c-3.5-2.5-1.5-5 0-8 1.5 3 3.5 5.5 0 8z" stroke="none"/>',
  '0 0 20 30',
);
export const PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.4"/><rect x="13.5" y="5" width="4" height="14" rx="1.4"/></svg>`;
const HAUT_PARLEUR = '<path d="M4 9.500h3.500L12.5 5v14l-5-4.500H4z" fill="currentColor"/>';
export const SON_OUI = trait24(`${HAUT_PARLEUR}<path d="M16 9c1.5 1.8 1.5 4.2 0 6M18.7 6.500c2.8 3.3 2.8 7.7 0 11"/>`);
export const SON_NON = trait24(`${HAUT_PARLEUR}<path d="M16.5 9.500l5 5M21.5 9.500l-5 5"/>`);
export const REGLAGES = trait24('<path d="M4 7h9M19 7h1M4 17h1M11 17h9" stroke-width="2.2"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>');
export const FILET = svg(
  '<path d="M2 8h66M112 8h66" stroke-width="1"/><path d="M72 8l4-3 4 3-4 3zM100 8l4-3 4 3-4 3z" stroke-width="1"/><path class="a" d="M90 15c-6-4-3-8 0-14 3 6 6 10 0 14z" fill="currentColor" stroke="none"/>',
  '0 0 180 16',
);
