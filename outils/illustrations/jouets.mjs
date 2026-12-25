import { AMBRE, clarte, deplacer, etoile, fil, flamme, gonfle, lueur, LUNE, ovale, papillon, plat, rond, ROSE, source, tour } from './pieces.mjs';

/*
  Les jouets restés dans la rue, et ce qu'on trouve avec eux : leurs images de menu, puis leurs morceaux pour la rue.
  Personne n'y montre son visage : un soldat le cache sous son shako, une marionnette sous son bonnet.
*/

const n = (v) => Math.round(v * 100) / 100;
const TOUR = Math.PI * 2;
/** `nb` choses en rond : `f` reçoit l'angle et le rang. */
const enRond = (nb, f, depart = 0) => Array.from({ length: nb }, (_, i) => f(depart + (i / nb) * TOUR, i));
/** Penche des pièces toutes ensemble, de `d` degrés autour d'un point. */
const pencher = (pieces, d, x, y) => pieces.map((p) => ({ ...p, rot: [d, x, y] }));
const arc = (x, y, rx, ry, a0, a1) => `M${n(x + Math.cos(a0) * rx)} ${n(y + Math.sin(a0) * ry)}A${rx} ${ry} 0 0 1 ${n(x + Math.cos(a1) * rx)} ${n(y + Math.sin(a1) * ry)}`;

const OMBRE = [0.055, 0.055, 0.115];
const ROUGE = [0.86, 0.13, 0.15];
const CREME = [0.96, 0.88, 0.72];
const MOUSSE = [0.1, 0.42, 0.34];
const PAPIER_DORE = [1, 0.76, 0.27];

// ───────────────────────── feu d'artifice ─────────────────────────
/** Une fusée debout sur sa baguette, la pointe en l'air. */
const FUSEE = [
  fil('M32 44V63', 2.800, 'bois', { k: 1 }),
  tour('M24 22h16v26H24z', 'cireRouge', { c: ROUGE }),
  plat(['M24 31l16-7v5L24 36z', 'M24 41l16-7v5L24 46z'], 'or', { b: 0.7, sansOmbre: true }),
  tour('M22.500 46h19v4.500h-19z', 'or'), tour('M22.500 20h19v4h-19z', 'or'),
  tour('M20.500 21L32 2l11.500 19z', 'emailBleu'),
];
/** Une gerbe : des traits qui retombent un peu, une perle au bout de chacun. */
const gerbe = (x, y, r, nb, c = AMBRE, depart = 0) => {
  const p = (a, k, tombe = 0) => `${n(x + Math.cos(a) * r * k)} ${n(y + Math.sin(a) * r * k + tombe * r)}`;
  return [
    lueur(enRond(nb, (a) => `M${p(a, 0.3)}Q${p(a, 0.75)} ${p(a, 1, 0.1)}`, depart), Math.max(1.2, r * 0.11), c),
    clarte(enRond(nb, (a) => rond(x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r * 1.12 + r * 0.13, Math.max(0.9, n(r * 0.09))), depart), c),
    etoile(x, y, r * 0.5, c),
  ];
};

// ───────────────────────── cerceau ─────────────────────────
/** Un cercle de bois, serré de rubans étroits : trop larges, ils en feraient une bouée. */
const cerceau = (x, y, rx, ry, w, rubans) => [
  fil(ovale(x, y, rx, ry), w, 'bois', { k: 1, c: [1, 0.66, 0.3] }),
  fil(enRond(rubans, (a) => arc(x, y, rx, ry, a, a + 0.05), 0.3), w + 0.5, 'cireRouge', { k: 1, c: ROUGE, sansOmbre: true }),
];

// ───────────────────────── cerf-volant ─────────────────────────
/** Le losange, pointe en l'air, sa croisée en (32, 24). */
const LOSANGE = [
  gonfle('M32 3L12 24h20z', 'lin', { k: 0.4, c: CREME }), gonfle('M32 3l20 21H32z', 'cireRouge', { k: 0.4, c: ROUGE, sansOmbre: true }),
  gonfle('M12 24h20v31z', 'cireRouge', { k: 0.4, c: ROUGE, sansOmbre: true }), gonfle('M52 24H32v31z', 'lin', { k: 0.4, c: CREME, sansOmbre: true }),
  fil(['M32 3v52', 'M12 24h40'], 1.500, 'bois', { k: 1 }), gonfle(rond(32, 24, 4.200), 'or', { k: 0.8 }),
];
const noeudDe = (x, y, r, a = 0) => plat(`M${n(x)} ${n(y)}l${n(-r)} ${n(-r * 0.62)}v${n(r * 1.24)}zM${n(x)} ${n(y)}l${n(r)} ${n(-r * 0.62)}v${n(r * 1.24)}z`, 'cireRouge', { b: 0.7, c: ROUGE, rot: [a, x, y] });
/** La tête du Dragon, gueule ouverte, tournée vers la droite : elle tient dans la feuille entière. */
const TETE_DE_DRAGON = [
  plat('M23 10L15 2l1 9L5 8l6 9-10 1 8 7-8 6 10 2-5 9 10-3 1 9 8-7z', 'ocre', { b: 1, c: PAPIER_DORE }),
  gonfle('M27 15C30 6 37 1 46 1c-5 4-7 8-7 14z', 'or', { k: 0.9 }), gonfle('M20 17C21 9 26 4 33 2c-3 5-4 9-3 14z', 'or', { k: 0.9 }),
  clarte('M32 34l27-3-2 12-24 3z', [1, 0.46, 0.1]),
  gonfle('M17 47c2 7 11 11 22 10 8 0 15-2 20-6 3-3 1-6-3-6-9 1-17 1-24-5z', 'cireRouge', { c: ROUGE, k: 0.6 }),
  plat(['M43 47l2-6 3 6z', 'M50 46l2-5 3 4.500z'], 'papier', { b: 0.7 }),
  gonfle('M14 32c-1-11 8-19 20-19 7 0 12 3 16 7l10 3c4 2 4 8 0 9l-18 3c-6 1-7 5-10 7-9 2-17-2-18-10z', 'cireRouge', { c: ROUGE, k: 0.65, t: [['M48 21c-2 3-2 6 0 9', 0.9]] }),
  plat(['M44 34l2 6 3-6.500z', 'M51 33l2 5.500 3-6z', 'M37 36l2 5 2.500-6z'], 'papier', { b: 0.7 }),
  fil('M23 21c5-5 11-5 16-1', 3, 'or', { k: 1 }), clarte(rond(33, 25, 4.200), [1, 0.82, 0.36]), plat('M33 21.500c2 2 2 5 0 7-2-2-2-5 0-7z', 'noir', { b: 0.4, sansOmbre: true }),
  gonfle(rond(57, 25.500, 1.700), 'noir', { sansOmbre: true }), fil('M59 31c5 3 5 8 1 13', 1.600, 'or'),
];

// ───────────────────────── boîte à musique ─────────────────────────
/** La danseuse, sur sa tige : elle n'est qu'une découpe, le pied en (32, 60). */
const danseuse = (tutu = 'lin') => [
  fil('M32 60V50', 1.800, 'or', { k: 1 }),
  gonfle('M30.500 34h3l-.8 17h-1.400z', 'noir', { c: OMBRE, k: 0.9 }), gonfle('M32 33c8 3 15 4 21 0-3 7-14 8-21 5z', 'noir', { c: OMBRE, k: 0.8 }),
  gonfle('M15 32c9-7 25-7 34 0-3 6-10 5-12 3-3 3-7 3-10 0-3 2-9 3-12-3z', tutu, { k: 0.6, t: [['M22 34l3-6M32 36v-8M42 34l-3-6', 0.7]] }),
  gonfle('M27.500 30l1.500-11h6l1.500 11c-3 1.500-6 1.500-9 0z', 'noir', { c: OMBRE }),
  fil(['M29.500 20C20 17 20 7 29 3', 'M34.500 20C44 17 44 7 35 3'], 2.400, 'noir', { c: OMBRE, k: 1 }),
  gonfle(rond(32, 12.500, 4.300), 'noir', { c: OMBRE, k: 1 }), gonfle(rond(32, 7.500, 2.400), 'noir', { c: OMBRE, k: 1 }),
];
const COFFRET = [
  plat('M5 33h48v23H5z', 'bois', { b: 1.600, t: [['M8 40h42M8 49h42', 0.7]] }), plat('M3.500 32h51v5h-51z', 'or', { b: 1.300 }), plat('M2.500 54h53v5.500h-53z', 'or', { b: 1.300 }),
  gonfle(ovale(29, 45.500, 8, 6), 'emailBleu', { k: 0.5 }), fil(ovale(29, 45.500, 8, 6), 1.600, 'or'), etoile(29, 45.500, 4.500, AMBRE),
  fil('M55 47h6v-7', 2.400, 'laiton', { k: 1 }), gonfle(rond(61, 38, 2.600), 'or', { k: 1 }),
];
const note = (x, y, r, c = AMBRE) => [lueur(`M${n(x + r * 0.8)} ${y}V${n(y - r * 4)}q${n(r * 2.200)} ${n(r * 0.6)} ${n(r * 1.400)} ${n(r * 2.400)}`, n(r * 0.55), c), clarte(ovale(x, y, r, n(r * 0.78)), c)];

// ───────────────────────── soldats de plomb ─────────────────────────
const SOCLE = tour('M17 57c0-3 30-3 30 0v3c0 3.500-30 3.500-30 0z', 'fonte', { c: MOUSSE });
const JAMBES = [gonfle(['M25.500 41h6.300v13h-6.600z', 'M32.200 41h6.300l.3 13h-6.600z'], 'lin', { k: 0.8, c: CREME }), gonfle(['M24.500 50h7.300v7H23.500z', 'M32.200 50h7.300l1 7h-8.300z'], 'noir', { k: 0.8 })];
const HABIT = [
  gonfle('M24 25c5-2 11-2 16 0l1.500 18c-6 2.500-13 2.500-19 0z', 'emailBleu', { k: 0.6 }), fil(['M25.500 26L39 42', 'M38.500 26L25 42'], 2.200, 'lin', { c: CREME }), gonfle(rond(32, 34, 2.300), 'or', { k: 1 }),
];
const SHAKO = [
  gonfle(rond(32, 20, 6), 'noir', { c: OMBRE }), plat('M26.500 23h11v3.500h-11z', 'cireRouge', { b: 1, c: ROUGE }),
  gonfle('M32 7c-5-1-4.500-6 0-7 4.500 1 5 6 0 7z', 'cireRouge', { k: 1, c: ROUGE }), tour('M24.500 6h15L38 18H26z', 'noir', { c: [0.13, 0.14, 0.27] }), tour('M24 5.500h16V9H24z', 'or'), gonfle(rond(32, 12.500, 2.700), 'or', { k: 1 }),
  plat('M24.500 17c5 2 10 2 15 0l1.500 3c-6 2-12 2-18 0z', 'noir', { b: 1 }),
];
const EPAULETTES = gonfle(['M20 24.500c3-3 7-2.500 8 0l-1 3.500h-7z', 'M44 24.500c-3-3-7-2.500-8 0l1 3.500h7z'], 'or', { k: 0.9 });
/** Au garde-à-vous, l'arme au pied. */
const SOLDAT = [
  SOCLE, fil('M46.500 56V24', 3.200, 'bois', { k: 1 }), fil('M46.500 26V7', 2, 'acier', { k: 1 }), ...JAMBES, ...HABIT,
  gonfle('M24 25.500c-4 1-5.500 4-5.500 8.500s1 8 3 10l3.800-1.500c-1-4-1-9 .7-13z', 'emailBleu', { k: 0.8 }), gonfle(rond(23, 44.500, 2.500), 'lin', { k: 1 }),
  gonfle('M39.500 25.500c4.500.5 7.500 4 9 9l-4 2.500c-2-3-4-4.500-6.500-5z', 'emailBleu', { k: 0.8 }), gonfle(rond(46.500, 37, 2.700), 'lin', { k: 1 }), EPAULETTES, ...SHAKO,
];
/** Il tire : l'arme à l'épaule, tournée vers la droite. */
const SOLDAT_TIRE = [
  SOCLE, ...JAMBES, ...HABIT, gonfle('M24.500 26c-3 3-3 7 0 10l9 1 1-4.500-6-1c-1-1.500-.5-3 .5-4z', 'emailBleu', { k: 0.8 }), EPAULETTES, ...SHAKO,
  fil('M27 30l9 .5', 4.200, 'bois', { k: 1 }), fil('M35 30.500h14', 3, 'bois', { k: 1 }), fil('M44 30.500h18.500', 2, 'acier', { k: 1 }),
  gonfle('M38 27c5 0 9 1.500 12 4l-3 4c-3-1.500-6-2-9.500-2z', 'emailBleu', { k: 0.8 }), gonfle([rond(34.500, 33.500, 2.500), rond(49, 32.500, 2.500)], 'lin', { k: 1 }),
];

// ───────────────────────── marionnettes ─────────────────────────
const BOIS_CLAIR = [0.95, 0.68, 0.4];
const MEMBRE = [gonfle('M28.500 6c1-4 6-4 7 0l1.500 22c0 5-10 5-10 0z', 'bois', { c: BOIS_CLAIR, k: 0.9 }), gonfle('M27.500 34h9l1.500 21c0 6-12 6-12 0z', 'bois', { c: BOIS_CLAIR, k: 0.9 }), gonfle([rond(32, 6, 4.500), rond(32, 32, 5)], 'or', { k: 1 })];
const BONNET = (c = ROUGE) => [
  gonfle(rond(32, 40, 15), 'noir', { c: OMBRE, k: 0.7 }),
  gonfle('M14 38C14 20 24 8 40 9c10 1 16 9 17 20-5-5-10-5-13-1 2 3 4 6 5 10-10-6-24-6-35 0z', 'cireRouge', { c, k: 0.6, t: [['M24 33C26 24 32 17 40 14M37 31c0-6 2-10 6-13', 0.9]] }), gonfle(rond(57, 32, 4.600), 'or', { k: 1 }),
];
const CORPS = [
  gonfle('M21 14c7-4 15-4 22 0l4 38c-9 5-21 5-30 0z', 'cireRouge', { c: [0.5, 0.1, 0.2], k: 0.6, t: [['M21 14L43 52M43 14L21 52', 0.8]] }), gonfle([rond(32, 24, 2.800), rond(32, 34, 2.800), rond(32, 44, 2.800)], 'or', { k: 1 }),
  gonfle('M15 13c8-8 26-8 34 0-2 4-5 4-7 2-1 3-6 4-8 1-1 3-5 3-6 0-2 3-6 2-7-1-2 2-5 1-6-2z', 'lin', { c: CREME, k: 0.6 }),
];
/** Une marionnette entière, pour les menus. */
const membre = (x, y, k, angle) => deplacer(MEMBRE, k, x - 32 * k, y - 6 * k).map((p) => ({ ...p, rot: [angle, x, y] }));
const PANTIN = [
  ...membre(27, 49, 0.27, 16), ...membre(37, 49, 0.27, -22), ...membre(23.500, 35, 0.29, 122), ...membre(40.500, 35, 0.29, -126),
  ...deplacer(CORPS, 0.470, 17, 26), ...deplacer(BONNET(), 0.540, 14.500, 3.500),
];

export const JOUETS = {
  artifice: [
    ...gerbe(15, 17, 11, 9, AMBRE, 0.2), flamme(32, 20, 18, { eclat: 1.2, rot: [215, 32, 35] }),
    ...pencher(FUSEE, 35, 32, 35), etoile(55, 46, 7), etoile(41, 59, 4.500),
  ],
  cerceau: [
    lueur(['M4 18c-2.500 9-2.500 20 0 29', 'M9.500 9c-1.600 1.700-2.700 3.300-3.600 5.200', 'M9 52c.8 1.800 1.800 3.400 3 4.800'], 2.200, AMBRE, { o: 0.8 }),
    ...cerceau(32, 33, 21, 26, 4.600, 11), fil('M61 9L45 49', 3.600, 'boisSombre', { k: 1 }), fil('M61 9l-3 7.500', 5, 'cuir', { k: 1 }), etoile(26, 26, 3.500, AMBRE, { o: 0.7 }),
  ],
  cerfvolant: [
    lueur('M36 26C46 36 54 47 61 62', 1, CREME, { o: 0.9 }), fil('M21.500 51c-6 3-11 0-13 4s4 5 3 8', 1.500, 'lin'), noeudDe(14, 53, 3.600, 20), noeudDe(9.500, 58, 3.200, -30),
    ...pencher(LOSANGE, 24, 32, 28), etoile(10, 14, 6), etoile(55, 52, 4, LUNE), etoile(14, 32, 3.500, LUNE),
  ],
  boite: [
    plat('M11 4h36l4 29H7z', 'boisSombre', { b: 1.600 }), plat('M14.500 7.500h29L46.300 31H11.700z', 'lie', { b: 0.8, sansOmbre: true }), clarte(rond(29, 18, 11), AMBRE, { o: 0.75 }),
    ...deplacer(danseuse(), 0.520, 12.400, 2.300), clarte('M8 30h42v4H8z', [1, 0.72, 0.3]), ...COFFRET, ...note(56, 17, 3), ...note(4.500, 24, 2.200),
  ],
  soldats: [source(8, 30, 16, 12), ...SOLDAT],
  marionnettes: [
    lueur(['M9 7L11.500 27', 'M55 5L52.500 26', 'M31 6v6'], 1.200, AMBRE), plat('M4 5l56-3.500v5L4 10z', 'bois', { b: 1.300 }), plat('M28 0h7v11h-7z', 'bois', { b: 1.300 }), ...PANTIN,
  ],

  e_artifice: [
    ...gerbe(33, 21, 15.500, 14, AMBRE), ...gerbe(10, 13, 7, 8, ROSE, 0.3), ...gerbe(56, 12, 6.500, 8, LUNE, 0.2), ...gerbe(54, 34, 6, 8, AMBRE, 0.1), ...gerbe(10.500, 35, 6, 8, AMBRE, 0.4),
    plat('M2 63V53l7-7 7 7v-3h3V47l7-8 7 8v4h4l7-8 7 8v3h3l5-5 5 5v9z', 'nuit', { b: 1.200, t: [['M5 51h8M21 45h10M39 48h10', 0.7]] }),
    gonfle(['M24.500 40c-.6-3 .3-5 1.500-5s2.100 2 1.500 5z', 'M42.500 44.500c-.6-3 .3-5 1.500-5s2.100 2 1.500 5z', 'M46 47c-.5-2 .3-3.500 1.200-3.500s1.700 1.500 1.200 3.500z'], 'noir', { sansOmbre: true }), gonfle([rond(26, 34, 1.500), rond(44, 38.500, 1.500), rond(47.200, 42.600, 1.200)], 'noir', { sansOmbre: true }),
    clarte(['M23.500 51h2.200v3.500h-2.200z', 'M28 51h2.200v3.500H28z', 'M44 53h2.200v3.500H44z', 'M8 54.500h2v3H8z'], [1, 0.7, 0.26]),
  ],
  e_cerceau: [
    ...enRond(12, (a) => { const x = 32 + Math.cos(a) * 18; const y = 38 + Math.sin(a) * 18; const h = 13 + 6 * Math.max(0, -Math.sin(a)); return flamme(x, y, h, { eclat: 0.45, halo: 0.75, rot: [n(((((a * 360) / TOUR + 90 + 540) % 360) - 180) * 0.72), x, y] }); }, 0.26),
    fil(rond(32, 38, 17.500), 5.400, 'fonte', { k: 1, c: [0.62, 0.2, 0.16] }), lueur(rond(32, 38, 14.600), 1.600, [1, 0.62, 0.2]), gonfle(enRond(8, (a) => rond(32 + Math.cos(a) * 17.500, 38 + Math.sin(a) * 17.500, 1.600)), 'or', { k: 1 }),
  ],
  e_cerfvolant: [
    ...[[58, 59, 3.200], [51, 57.500, 4.200], [43, 55.500, 5], [34.500, 53, 5.700], [26, 50.500, 6.300], [18, 46, 6.800], [13.500, 38, 7.200], [16, 29.500, 7.500], [24, 24, 7.700]].flatMap(([x, y, r], i, liste) => {
      const [a, b] = [liste[Math.max(0, i - 1)], liste[Math.min(liste.length - 1, i + 1)]]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const px = (b[1] - a[1]) / d; const py = -(b[0] - a[0]) / d;
      return [plat(`M${n(x + py * r * 0.7 + px * r * 0.5)} ${n(y - px * r * 0.7 + py * r * 0.5)}L${n(x + px * r * 2)} ${n(y + py * r * 2)}L${n(x - py * r * 0.7 + px * r * 0.5)} ${n(y + px * r * 0.7 + py * r * 0.5)}z`, 'ocre', { b: 0.8, c: PAPIER_DORE }), gonfle(rond(x, y, r), i % 2 ? 'ocre' : 'cireRouge', { c: i % 2 ? PAPIER_DORE : ROUGE, k: 0.8 })];
    }),
    ...deplacer(TETE_DE_DRAGON, 0.640, 23, 0),
  ],
  e_boite: [
    clarte(rond(32, 25, 22), [1, 0.68, 0.26], { o: 0.95 }), clarte(rond(32, 25, 15), [1, 0.86, 0.5], { o: 0.6 }),
    gonfle('M25 18.500c-2 4-2 7-1 10-7 4-11 11-13 20 6 2 13 2 19 0 1-7 1-13-1-19 2-4 1-8-1-11z', 'noir', { c: OMBRE, k: 0.4, sansOmbre: true }), gonfle([rond(26, 14, 3.300), rond(23, 11.500, 1.900)], 'noir', { c: OMBRE, sansOmbre: true }),
    gonfle('M35 16h6c2 4 2 9 1 13l4 20h-4l-4-14-2 14h-4l1-20c-1-5 0-9 2-13z', 'noir', { c: OMBRE, k: 0.4, sansOmbre: true }), gonfle(rond(37.500, 12, 3.200), 'noir', { c: OMBRE, sansOmbre: true }), plat('M32 9.500h11.500V8h-2V1.500h-7.500V8h-2z', 'noir', { c: OMBRE, b: 0.6, sansOmbre: true }),
    fil(['M28 20c4 1 7 1 10-1', 'M26 20C20 21 16 17 13 12', 'M40 18c4 1 8-1 11-5'], 2.300, 'noir', { c: OMBRE, sansOmbre: true }),
    gonfle('M9 48.500h46c4 0 4 12 0 12H9c-4 0-4-12 0-12z', 'or', { k: 0.9 }), gonfle([[14, 52], [22, 56], [29, 51.500], [36, 55.500], [43, 52], [50, 56], [18, 58.500], [33, 59], [46, 59]].map(([x, y]) => rond(x, y, 1.100)), 'fonte', { k: 1, sansOmbre: true }), ...note(57, 18, 2.600), ...note(5, 24, 2.200),
  ],
  e_soldats: [
    source(4, 26, 16, 12), ...deplacer(SOLDAT, 0.720, -8.500, 9), ...deplacer(SOLDAT, 0.720, 24.500, 9), ...deplacer(SOLDAT, 0.880, 3.500, 6.500),
  ],
  e_marionnettes: [
    plat('M8 8h48v46H8z', 'boisSombre', { b: 1 }), clarte('M12 14h40v40H12z', [1, 0.7, 0.28]), clarte(ovale(32, 34, 14, 15), [1, 0.88, 0.55], { o: 0.7 }),
    fil(['M23 44v12', 'M33 42v14', 'M42 46v10'], 1.200, 'noir', { sansOmbre: true }),
    gonfle('M27 45l2-13c-1-1-1.500-2.500-1.500-4l-.5-7 3 3 2.500-4 2.500 4 3-3-.5 7c0 1.500-.5 3-1.500 4l2 13c-3 1.500-8 1.500-11 0z', 'noir', { c: OMBRE, k: 0.4, sansOmbre: true }),
    gonfle('M18 48c0-6 2-10 4-12l-1-3 2.500-9 3.500 9-1 3c2 2 3 7 2.500 12-3 1.500-7 1.500-10.500 0z', 'noir', { c: OMBRE, k: 0.4, sansOmbre: true }),
    gonfle('M37 49c1-5 3-8 5-9l-1.500-8 3 2.500h2.500L49 32l-1 6c2 4 1 8 0 11-3 1.500-8 1.500-11 0z', 'noir', { c: OMBRE, k: 0.4, sansOmbre: true }),
    gonfle('M4 9h11c1 16 0 28-4 39 1 3 1 6 0 9H4z', 'cireRouge', { c: ROUGE, k: 0.8, t: [['M8 12c0 16-1 28-2 42M12 12c0 13-1 24-4 33', 0.9]] }), gonfle('M60 9H49c-1 16 0 28 4 39-1 3-1 6 0 9h7z', 'cireRouge', { c: ROUGE, k: 0.8, t: [['M56 12c0 16 1 28 2 42M52 12c0 13 1 24 4 33', 0.9]] }),
    plat('M2 55h60v7H2z', 'bois', { b: 1.300, t: [['M4 58.500h56', 0.7]] }), gonfle('M3 5h58v8c-3 5-8 5-10.500 0-2.500 5-8 5-10.500 0-2.500 5-13.500 5-16 0-2.500 5-8 5-10.500 0C11 18 6 18 3 13z', 'cireRouge', { c: ROUGE, k: 0.6 }), fil('M3 6h58', 2.800, 'or', { k: 1 }),
    gonfle('M32 0c4 2 6 5 6 8H26c0-3 2-6 6-8z', 'or', { k: 0.7 }), fil(['M12 42l-6 2.500', 'M52 42l6 2.500'], 2.400, 'or', { k: 1 }),
  ],

  briquet: [
    plat('M3 13h18v15H3z', 'laiton', { b: 2, rot: [-14, 20, 28], t: [['M4 24h16', 0.7]] }), flamme(33, 22, 22, { eclat: 1.300 }), plat('M23 20h20v11H23z', 'acier', { b: 1.200 }), plat([rond(28, 24, 1.100), rond(32, 24, 1.100), rond(28, 27.500, 1.100), rond(32, 27.500, 1.100)], 'noir', { b: 0.4, sansOmbre: true }),
    gonfle(rond(41, 19.500, 4), 'fonte', { k: 0.8, t: [['M41 15.500v8M37 19.500h8M38 16.700l6 5.600M44 16.700l-6 5.600', 0.7]] }), plat('M20 29h27v32H20z', 'laiton', { b: 2.400 }), gonfle('M36 37a9 9 0 1 0 5 14.500A8 8 0 0 1 36 37z', 'or', { k: 0.7 }), etoile(38, 43.500, 4),
    lueur(['M48 12l5-4', 'M51 19h6', 'M46 6l2-4'], 2),
  ],
  neige: [
    tour('M14 49h36l5 11H9z', 'boisSombre', { t: [['M11.500 56h41', 0.8]] }), tour('M15 46h34v5H15z', 'or'),
    clarte(rond(32, 26, 20), [0.3, 0.45, 1], { o: 0.35 }), plat('M20 27h10v16H20zM35 24h9v19h-9z', 'bleu', { b: 0.8 }), plat(['M18 28l7-8 7 8z', 'M33.500 25l6-9 6 9z'], 'lin', { b: 1.200, c: [0.9, 0.95, 1] }), clarte(['M23.500 31.500h3.200v4.500h-3.200z'], [1, 0.72, 0.25]),
    gonfle('M12.500 38c8-3 30-3 39 0-3 7-10 10.500-19.500 10.500S15.500 45 12.500 38z', 'lin', { k: 0.5, c: [0.9, 0.95, 1] }), clarte([[17, 20], [24, 13], [33, 9], [41, 13], [47, 22], [29, 17], [37, 34], [16, 30], [48, 32], [31.500, 24]].map(([x, y], i) => rond(x, y, i % 3 ? 1.100 : 1.600)), [0.88, 0.95, 1]),
    gonfle(rond(32, 27, 21.500), 'verre', { k: 0.9 }),
  ],
  allumettes: [
    plat('M29 36h31v18H29z', 'bois', { b: 1.200 }), fil(['M36 40.500h20', 'M36 45h20', 'M36 49.500h20'], 2.200, 'bois', { k: 1, c: CREME }), gonfle([rond(57, 40.500, 2.100), rond(57, 45, 2.100), rond(57, 49.500, 2.100)], 'cireRouge', { k: 1, c: ROUGE }),
    plat('M4 33h38v25H4z', 'emailBleu', { b: 1.400 }), plat('M8.500 37h29v17h-29z', 'papier', { b: 0.6, sansOmbre: true }), gonfle('M25 39a7 7 0 1 0 5 11 6 6 0 0 1-5-11z', 'or', { k: 0.8 }), etoile(30, 43, 4, [1, 0.5, 0.15]), plat('M4 54.500h38V58H4z', 'cuirSombre', { b: 0.6 }),
    fil('M12 28L41 15', 3, 'bois', { k: 1, c: CREME }), flamme(45, 18, 19, { eclat: 1.200, rot: [14, 45, 18] }), gonfle(rond(43, 14.500, 2.600), 'cireRouge', { k: 1, c: [0.35, 0.08, 0.06] }),
  ],
  bouillotte: [
    lueur(['M8 24c-4-5 4-8 0-14', 'M56 24c-4-5 4-8 0-14'], 2.400, [1, 0.5, 0.2], { o: 0.85 }), tour('M26 9h12v11H26z', 'cireRouge', { c: [0.6, 0.08, 0.14] }), tour('M23.500 3.500h17V10h-17z', 'noir', { t: [['M28 4v5M32 4v5M36 4v5', 0.7]] }),
    gonfle('M27 17h10c1.500 3 5 3 9 5 5 3 6 9 6 17 0 11-2 18-5 21-4 2-26 2-30 0-3-3-5-10-5-21 0-8 1-14 6-17 4-2 7.500-2 9-5z', 'cireRouge', { c: ROUGE, k: 0.5, t: [['M20 27v28M26 25v32M32 25v32M38 25v32M44 27v28', 1.100]] }),
    gonfle('M32 49c-6-4-9-7-9-11 0-5 6-6 9-1 3-5 9-4 9 1 0 4-3 7-9 11z', 'lin', { c: CREME, k: 0.7 }),
  ],
  chardon: [
    fil('M32 40c0 9-1 15-4 23', 3.600, 'cuir', { c: MOUSSE, k: 1 }), plat(['M31 52c-5-2-7-6-12-5l1-4c-5 2-9 1-14-3 1 6 4 8 8 9l-3 4c6 0 8 3 12 2 3 2 5 1 8-3z', 'M32 49c4-3 5-7 10-7l-2-4c5 1 9-1 13-5 0 6-2 9-6 11l4 3c-6 1-7 5-11 5-2 2-5 2-8-3z'], 'cuir', { c: MOUSSE, b: 1.600 }),
    fil(enRond(13, (a, i) => { const t = -Math.PI * 0.86 + (i / 12) * Math.PI * 0.72; return `M32 27L${n(32 + Math.cos(t) * 24)} ${n(27 + Math.sin(t) * 24)}`; }), 3, 'violet', { c: [0.62, 0.3, 0.86], k: 0.9 }),
    lueur([-2.5, -2.05, -1.57, -1.09, -0.64].map((t) => `M${n(32 + Math.cos(t) * 13)} ${n(27 + Math.sin(t) * 13)}L${n(32 + Math.cos(t) * 24)} ${n(27 + Math.sin(t) * 24)}`), 1.100, [1, 0.55, 0.9], { o: 0.8 }),
    fil([[-2.9, 8], [-3.5, 8], [2.4, 8], [1.9, 7], [1.2, 7], [0.7, 8], [0.3, 8], [-0.25, 8]].map(([t, l]) => `M${n(32 + Math.cos(t) * 9)} ${n(34 + Math.sin(t) * 9)}L${n(32 + Math.cos(t) * (11 + l))} ${n(34 + Math.sin(t) * (11 + l))}`), 1.900, 'cuir', { c: [0.5, 0.75, 0.5] }),
    gonfle('M20 28c4-4 20-4 24 0 3 9-3 17-12 17s-15-8-12-17z', 'cuir', { c: MOUSSE, k: 0.7, t: [['M21 30l16 14M27 27l15 12M33 26l10 7M43 30L27 44M37 27L22 39M31 26l-10 7', 0.8]] }),
  ],
  veilleuse: [
    clarte(['M17 25L0 12v14z', 'M22 14L12 0h15z', 'M42 14L52 0H37z', 'M47 25l17-13v14z'], [1, 0.7, 0.3], { o: 0.42 }), etoile(6, 18, 5, AMBRE), etoile(58, 18, 5, AMBRE), etoile(19.500, 5, 4, AMBRE), etoile(44.500, 5, 4, AMBRE),
    tour('M26 42h12l2.500 10h-17z', 'or'), tour('M17 51h30l3.500 9h-37z', 'or', { t: [['M15.500 56h33', 0.9]] }),
    gonfle('M11 43C9 24 19 11 32 11s23 13 21 32c-8 4.500-34 4.500-42 0z', 'emailBleu', { k: 0.6, c: [0.2, 0.3, 0.86] }),
    clarte(['M34 18.500a9.500 9.500 0 1 0 8.500 13A8 8 0 0 1 34 18.500z'], [1, 0.86, 0.5]), ...[[43, 20.500, 5], [20, 26, 4.600], [46.500, 34.500, 5], [18.500, 37.500, 3.800], [33.500, 40.500, 3.600]].map(([x, y, r]) => etoile(x, y, r, [1, 0.86, 0.5])),
    fil('M11 43c8 4.500 34 4.500 42 0', 3.200, 'or', { k: 1 }), gonfle(rond(32, 10, 3), 'or', { k: 1 }),
  ],
  bandouliere: [
    fil('M10 9C2 34 20 54 47 52', 7, 'cuirSombre', { k: 0.9 }), fil('M10 9c18 4 36 20 42 42', 9.500, 'cuir', { k: 0.7, c: [0.6, 0.31, 0.16], t: [['M12 6.500c19 4 36 20 42.500 41M9 12c17 5 32 18 39 39', 0.6]] }),
    ...[[19, 13, -62], [25.500, 17, -58], [31.500, 22, -52]].map(([x, y, a]) => gonfle(`M${x - 2} ${y - 5}c0-3 4-3 4 0v10h-4z`, 'or', { k: 1, rot: [a + 90, x, y] })),
    fil('M37 25l8 1.500 2 8-8-2z', 2.800, 'or', { k: 1 }), gonfle('M34 41h25c1 8 0 14-2 20H37c-3-6-4-12-3-20z', 'cuir', { k: 0.5, c: [0.6, 0.31, 0.16] }), gonfle('M33 39h27l-1 9c-4 5-9 6.500-12.500 6.500S38 53 34 48z', 'cuir', { k: 0.5, c: [0.68, 0.36, 0.18], t: [['M36 42l1 5c3 3.500 6 5 9.500 5s7-1.500 10-5l.7-5', 0.7]] }), gonfle(rond(46.500, 51, 2.700), 'or', { k: 1 }),
  ],
  poches: [
    gonfle('M12 5h40l5 57H36l-4-30-4 30H7z', 'bleu', { k: 0.5, c: [0.24, 0.35, 0.8], t: [['M32 13v18M17 14c0 7-3 12-7 15M47 14c0 7 3 12 7 15', 0.9]] }), gonfle('M11.500 3h41l.7 9h-42.400z', 'bleu', { k: 0.5, c: [0.18, 0.27, 0.62] }), gonfle(rond(32, 7.500, 2.600), 'or', { k: 1 }), plat(['M19 2h3.500v11H19z', 'M41.500 2H45v11h-3.500z'], 'bleu', { b: 0.8, c: [0.24, 0.35, 0.8] }),
    gonfle('M14 16c-8 2-12 9-12.500 18-.3 6 5 8 9 5.500C15 36 18 27 18.500 18z', 'lin', { c: CREME, k: 0.7, t: [['M13 20c-5 4-7 9-7.500 15M15.500 22c-3 5-4 9-5 14', 0.8]] }), gonfle('M50 16c8 2 12 9 12.500 18 .3 6-5 8-9 5.500C49 36 46 27 45.500 18z', 'lin', { c: CREME, k: 0.7, t: [['M51 20c5 4 7 9 7.500 15M48.500 22c3 5 4 9 5 14', 0.8]] }),
    ...papillon(54, 51, 17, 24),
  ],

  couronne: [
    plat('M10 30l9 5 13-6 13 6 9-5-3 9H13z', 'ocre', { b: 0.6, c: [0.62, 0.38, 0.12] }), plat('M4 21l11 13 6-24 11 20L43 10l6 24 11-13-5 34c-14 6-32 6-46 0z', 'papier', { b: 1, c: PAPIER_DORE, t: [['M15 34l1 23M32 30v28M49 34l-1 23', 0.8], ['M10.500 47.500c13 5 30 5 43 0', 0.9]] }),
    gonfle([rond(4.500, 20, 3), rond(21, 9, 3.200), rond(43, 9, 3.200), rond(59.500, 20, 3)], 'cireRouge', { k: 1, c: ROUGE }), gonfle('M32 35l4.500 6-4.500 6-4.500-6z', 'cireRouge', { k: 0.9, c: ROUGE }), gonfle([rond(20.500, 42, 2.800), rond(43.500, 42, 2.800)], 'emailBleu', { k: 1 }),
  ],
  dompteur: [
    gonfle('M20 14l-11 6-4 27c3 3 7 3 9 1l8-17z', 'cireRouge', { c: ROUGE, k: 0.6 }), gonfle('M44 14l11 6 4 27c-3 3-7 3-9 1l-8-17z', 'cireRouge', { c: ROUGE, k: 0.6 }), fil(['M5.500 44c3 2 6 2 9 .5', 'M58.500 44c-3 2-6 2-9 .5'], 3.200, 'or', { k: 1 }),
    gonfle('M18.500 13c9 3.500 18 3.500 27 0l-1.500 41c-8 4-16 4-24 0z', 'cireRouge', { c: ROUGE, k: 0.5, t: [['M32 18v38', 1.100]] }), fil(['M22 24q10 4 20 0', 'M22 31.500q10 4 20 0', 'M22.500 39q9.500 4 19 0', 'M23 46.500q9 4 18 0'], 2.400, 'or', { k: 1 }), gonfle([[22, 24], [42, 24], [22, 31.500], [42, 31.500], [22.500, 39], [41.500, 39], [23, 46.500], [41, 46.500]].map(([x, y]) => rond(x, y, 2)), 'or', { k: 1 }),
    gonfle('M23 6c6 2.500 12 2.500 18 0l2 9c-7 3.500-15 3.500-22 0z', 'nuit', { k: 0.6 }), gonfle(['M8 19c4-6 10-7 14-5l-2 7c-4-1-8 0-11 3z', 'M56 19c-4-6-10-7-14-5l2 7c4-1 8 0 11 3z'], 'or', { k: 0.8 }), fil(['M9 23v5', 'M12 21.500v5', 'M15 20.500v5', 'M55 23v5', 'M52 21.500v5', 'M49 20.500v5'], 1.500, 'or', { k: 1 }),
  ],
  tisonnier: [
    flamme(45, 53, 30, { eclat: 1.100 }), flamme(56.500, 56, 19, { eclat: 0.6 }), flamme(31, 57, 17, { eclat: 0.6 }),
    fil('M15 15L43 47', 4.800, 'fonte', { k: 1 }), fil('M33 35.500c-3 5-1 10 4 12', 4, 'fonte', { k: 1 }), lueur(['M36 39l8 9', 'M33 42c.5 3 2 4.500 4.500 5.500'], 2.600, [1, 0.42, 0.08]), lueur('M40 43.500l4 4.500', 1.500, [1, 0.9, 0.6]),
    fil(rond(9.500, 9, 5.500), 3.600, 'or', { k: 1 }), fil('M14 14l7.500 8.500', 6.400, 'or', { k: 1 }),
    gonfle([rond(24, 58, 4.600), rond(33, 57, 5.600), rond(43.500, 57.500, 6), rond(54, 57.500, 5.400), rond(60.500, 59.500, 3.600)], 'pierre', { c: [0.2, 0.13, 0.2], k: 0.8 }), lueur(['M22 58.500l5-1.500', 'M31 58.500l4.500-3', 'M40 55.500l5 3.500', 'M51 59l5-3'], 1.500, [1, 0.42, 0.08]),
  ],
  diapason: [
    lueur(['M14 8c-4 7-4 15 0 22', 'M50 8c4 7 4 15 0 22'], 2.800), lueur(['M7 4c-5 9-5 21 0 30', 'M57 4c5 9 5 21 0 30'], 2, AMBRE, { o: 0.7 }), fil('M23 5v18c0 13 18 13 18 0V5', 5.600, 'or', { k: 1 }), fil('M32 33v12', 5.600, 'or', { k: 1 }),
    plat('M5 44h54v15H5z', 'bois', { b: 1.600, t: [['M7 48.500h50M7 54.500h50', 0.6]] }), gonfle(ovale(32, 51.500, 8, 4.500), 'noir', { k: 0.4 }), gonfle(rond(32, 43.500, 4), 'laiton', { k: 0.8 }),
  ],
};

export const JOUETS_RUE = {
  // la fusée, pointe en l'air ; le cerceau, vu de face ; le cerf-volant, sa croisée au milieu
  r_fusee: FUSEE,
  r_cerceau: cerceau(32, 32, 26, 26, 6, 11),
  r_cerceauFeu: [fil(rond(32, 32, 25), 7, 'fonte', { k: 1, c: [0.62, 0.2, 0.16] }), lueur(rond(32, 32, 21.500), 2, [1, 0.62, 0.2]), gonfle(enRond(8, (a) => rond(32 + Math.cos(a) * 25, 32 + Math.sin(a) * 25, 2.200)), 'or', { k: 1 })],
  r_cerfvolant: deplacer(LOSANGE, 1, 0, 3),
  r_dragonTete: TETE_DE_DRAGON,
  r_dragonAnneau: [
    plat('M13 26L7 10l13 6L32 0l12 16 13-6-6 16z', 'ocre', { b: 1.200, c: PAPIER_DORE }), gonfle(ovale(32, 36, 23, 20), 'cireRouge', { c: ROUGE, k: 0.7, t: [['M14 36q6 8 12 0q6 8 12 0q6 8 12 0M20 26q6 8 12 0q6 8 12 0M20 46q6 7 12 0q6 7 12 0', 1.300]] }),
    fil(arc(32, 36, 23, 20, 0.3, Math.PI - 0.3), 4, 'or', { k: 1 }),
  ],
  r_dragonQueue: [plat('M6 32L26 8l-3 13L58 32 23 43l3 13z', 'ocre', { b: 1.200, c: PAPIER_DORE }), gonfle(rond(40, 32, 10), 'cireRouge', { c: ROUGE, k: 0.7 })],
  // la boîte ouverte, son couvercle à part : il tombe d'un coup
  r_boite: [plat('M7 30h46v6H7z', 'lie', { b: 0.8 }), clarte('M9 31h42v4H9z', [1, 0.72, 0.3]), ...COFFRET],
  r_boiteCouvercle: [plat('M7 4h44l2.500 28h-49z', 'boisSombre', { b: 1.800 }), plat('M11 8h36l1.800 20H9.200z', 'lie', { b: 0.9, sansOmbre: true, c: [0.72, 0.18, 0.3] }), fil('M4.500 32h49', 3, 'or', { k: 1 })],
  r_danseuse: danseuse(),
  r_soldat: SOLDAT,
  r_soldatTire: SOLDAT_TIRE,
  // une marionnette en morceaux : le corps, un membre pendu à son articulation, et trois bonnets
  r_pantinCorps: CORPS,
  r_pantinMembre: MEMBRE,
  r_pantinFou: BONNET(),
  r_pantinRoi: [gonfle(rond(32, 40, 15), 'noir', { c: OMBRE, k: 0.7 }), plat('M15 34l-3-19 10 9 10-15 10 15 10-9-3 19c-10-5-24-5-34 0z', 'or', { b: 1.400 }), gonfle([rond(12, 14, 2.600), rond(32, 8, 2.800), rond(52, 14, 2.600)], 'cireRouge', { k: 1, c: ROUGE })],
  r_pantinLoup: [gonfle('M14 26L9 6l15 12c5-2 11-2 16 0L55 6l-5 20c3 9 1 17-6 23-8 7-16 7-24 0-7-6-9-14-6-23z', 'noir', { c: [0.12, 0.13, 0.26], k: 0.6, t: [['M14 13l5 9M50 13l-5 9', 1]] }), fil('M18 52c8 5 20 5 28 0', 4, 'cireRouge', { c: ROUGE, k: 1 })],
};
