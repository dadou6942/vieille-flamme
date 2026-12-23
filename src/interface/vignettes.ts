import type { IdLieu } from '../donnees/quartier';

/* Chaque quartier en une petite gravure : le ciel, une silhouette, et une seule lumière chaude. */

const N = '#080d1f';
const gravure = (ciel: string, lueur: [number, number], corps: string): string => `
  <svg viewBox="0 0 96 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="96" height="72" fill="${ciel}"/>
    <circle cx="${lueur[0]}" cy="${lueur[1]}" r="17" fill="#ff9a3a" opacity=".2"/>
    <circle cx="${lueur[0]}" cy="${lueur[1]}" r="8" fill="#ffb14e" opacity=".38"/>
    <g fill="${N}" stroke="${N}" stroke-linecap="round" stroke-linejoin="round">${corps}</g>
    <circle cx="${lueur[0]}" cy="${lueur[1]}" r="2.6" fill="#ffe2ac"/>
  </svg>`;

export const VIGNETTES: Record<IdLieu, string> = {
  // des toits de guingois, un réverbère
  cendres: gravure('#4a5f9e', [70, 27], `
    <path d="M0 72V38l11-15 12 14v-9l9-16 10 17v9l8-8 9 11v31z"/>
    <path d="M16 23V11h5v18" />
    <path d="M70 72V33M64 72h12M66 33h8l2-10H64zM63 22l7-7 7 7" fill="none" stroke-width="2.4"/>
    <path d="M9 47h5v8H9zM30 40h5v8h-5zM45 54h5v7h-5z" fill="#6f86cc" stroke="none"/>
    <path d="M0 72h96v-5H0z"/>`),
  // un pont en dos d'âne, et son reflet
  canaux: gravure('#3f7197', [27, 24], `
    <path d="M0 34c20 0 26-12 48-12s28 12 48 12v11H77c-3-10-14-16-29-16S22 35 19 45H0z"/>
    <path d="M27 32V26M22 26h10" stroke-width="2.2" fill="none"/>
    <path d="M0 47h96v25H0z" fill="#223f63" stroke="none"/>
    <path d="M58 60c0-6-1-9 1-13 1-2 2 0 2 3 0-4 1-6 2.500-5 1 1 .5 3 .5 6 1-3 2.500-4 3.300-3 .8 1-.8 4-1.300 6 1.500-1 2.500-1 2.700 0 .3 1.500-3.700 2.500-4.200 6z"/>
    <path d="M8 55h17M34 63h22M72 66h16M16 68h12M74 54h14" stroke="#9ec4e4" stroke-width="1.3" opacity=".7"/>`),
  // la verrière d'une gare, son horloge arrêtée, une voie qui s'en va
  gare: gravure('#5b6390', [48, 27], `
    <path d="M10 50V36C12 14 30 6 48 6s36 8 38 30v14z"/>
    <path d="M18 50V37C20 21 34 14 48 14s28 7 30 23v13z" fill="#7d8cc4" stroke="none" opacity=".55"/>
    <path d="M48 14v10M27 24l8 9M69 24l-8 9M18 38h15M63 38h15M33 50V33M63 50V33" fill="none" stroke-width="1.8"/>
    <circle cx="48" cy="27" r="7.500" fill="none" stroke-width="2.6"/>
    <path d="M0 50h96v22H0z" fill="#1b2340" stroke="none"/>
    <path d="M42 50L22 72M54 50l20 20" stroke="#9fb0de" stroke-width="2" fill="none"/>
    <path d="M38 55h20M33 60.500h30M26 67h44" stroke-width="2.6"/>`),
  // une cloche couchée dans l'herbe, une tour vide
  cloches: gravure('#4d7391', [16, 34], `
    <path d="M70 60V24l8-12 8 12v36zM74 30h8v9h-8z" fill-rule="evenodd"/>
    <path d="M16 60V38M12 38h8l1-7H11zM10 30l6-6 6 6" fill="none" stroke-width="2.200"/>
    <g transform="rotate(-13 44 48)"><path d="M44 18c-10 0-13 8-14 18-1 9-4 14-9 20 13 7 33 7 46 0-5-6-8-11-9-20-1-10-4-18-14-18z"/><path d="M40 17c-3-6 11-6 8 0" fill="none" stroke-width="3"/><path d="M31 39c8 4 18 4 26 0M25 51c12 6 26 6 38 0" fill="none" stroke="#7fa6c6" stroke-width="1.500"/></g>
    <path d="M0 60c14-4 30 1 46-1s34-3 50 1v12H0z"/>
    <path d="M6 60l-2-6M12 60l1-7M58 60l2-8M64 60l-1-7M66 60l4-6M90 60l2-7M22 61l-2-6" stroke-width="1.600"/>`),
  // une statue de dos, une serre, une haie
  jardins: gravure('#666c9c', [82, 22], `
    <path d="M46 60V34c0-8 9-15 24-15s24 7 24 15v26z" fill="#46537f"/>
    <path d="M46 60V34c0-8 9-15 24-15s24 7 24 15v26M58 60V22M70 60V19M82 60V22M46 40h48M70 19v-7" fill="none" stroke-width="1.700"/>
    <path d="M0 60V48c4-4 8 1 12-2s9 1 12-1v15z"/>
    <path d="M22 62h20v-5H22zM26 57l2-20c-3-3-3-8 1-9-2-8 9-8 7 0 4 1 4 6 1 9l2 20z" fill="#aab6d8" stroke-width="1.600"/>
    <path d="M0 60h96v12H0z" fill="#20284a" stroke="none"/><path d="M6 66h20M36 68h26M70 65h18" stroke="#8c99c8" stroke-width="1.300" opacity=".7"/>`),
  // une place, un poteau vide, et des lampes qui viennent de partout
  place: gravure('#5a62a6', [48, 58], `
    <path d="M0 52V22l8-9 9 9v-7l8-7 8 8v36zM96 52V20l-9-10-8 10v-6l-8-6-8 8v36z"/>
    <path d="M38 52V24l10-17 10 17v28z" fill="#4a5594" stroke="none"/>
    <path d="M48 7V2M45.5 4h5" stroke-width="1.6"/>
    <path d="M0 50h96v22H0z" fill="#232c5c" stroke="none"/>
    <path d="M48 62V31M43 62h10M43.5 30h9" fill="none" stroke-width="2.6"/>
    <path d="M20 66v-9c0-4 5-4 5 0v9zM33 70v-9c0-4 5-4 5 0v9zM60 70v-9c0-4 5-4 5 0v9zM73 66v-9c0-4 5-4 5 0v9z"/>
    <g fill="#ffd48a" stroke="none"><circle cx="28" cy="59" r="2.2"/><circle cx="41" cy="63" r="2.2"/><circle cx="57" cy="63" r="2.2"/><circle cx="70" cy="59" r="2.2"/></g>`),
};
