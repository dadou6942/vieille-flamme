/** De quoi composer une pile de pièces : voir `atelier.js` pour ce qu'elles deviennent. Tout tient sur une feuille de 64 × 64. */
const liste = (d) => (Array.isArray(d) ? d : [d]);

/** Tourné comme sur un tour : lampe, cloche, bougie. */
export const tour = (d, m, o = {}) => ({ d: liste(d), m, f: 'tour', ...o });
/** Rembourré : tissu, cuir, cire modelée. */
export const gonfle = (d, m, o = {}) => ({ d: liste(d), m, f: 'gonfle', k: 0.62, ...o });
/** Plat, les bords arrondis : tôle, papier, lame. */
export const plat = (d, m, o = {}) => ({ d: liste(d), m, f: 'plat', ...o });
/** Un fil, une tige, une anse. */
export const fil = (d, w, m, o = {}) => ({ d: liste(d), w, m, f: 'gonfle', ...o });

export const AMBRE = [1, 0.62, 0.2];
export const LUNE = [0.62, 0.78, 1];
export const ROSE = [1, 0.36, 0.46];
/** Un trait de lumière. */
export const lueur = (d, w = 1.8, c = AMBRE, o = {}) => ({ d: liste(d), w, lueur: c, ...o });
/** Une forme pleine de lumière. */
export const clarte = (d, c = AMBRE, o = {}) => ({ d: liste(d), lueur: c, ...o });

const n = (v) => Math.round(v * 100) / 100;
/** Une flamme posée en (x, y), haute de `h`. */
export const flamme = (x, y, h, o = {}) => {
  const p = (a, b) => `${n(x + (a * h) / 20)} ${n(y + (b * h) / 20)}`;
  return { d: [`M${p(0, 0)}C${p(-5, 0)} ${p(-7, -5)} ${p(-4.6, -9.5)}C${p(-3, -12.5)} ${p(-0.6, -14.5)} ${p(0.8, -20)}C${p(3, -15.5)} ${p(7, -11.5)} ${p(6.2, -6)}C${p(5.7, -2.2)} ${p(3.4, 0)} ${p(0, 0)}z`], feu: 'or', ...o };
};
/** Une lumière sans flamme : quelque chose brille hors de la feuille. */
export const source = (x, y, z, f) => ({ source: { x, y, z, f } });
/** Un éclat à quatre branches. */
export const etoile = (x, y, r, c = AMBRE, o = {}) => {
  const q = r * 0.16;
  return clarte(`M${n(x)} ${n(y - r)}Q${n(x + q)} ${n(y - q)} ${n(x + r)} ${n(y)}Q${n(x + q)} ${n(y + q)} ${n(x)} ${n(y + r)}Q${n(x - q)} ${n(y + q)} ${n(x - r)} ${n(y)}Q${n(x - q)} ${n(y - q)} ${n(x)} ${n(y - r)}z`, c, o);
};
export const rond = (x, y, r) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
export const ovale = (x, y, rx, ry) => `M${n(x - rx)} ${n(y)}a${rx} ${ry} 0 1 0 ${n(rx * 2)} 0a${rx} ${ry} 0 1 0 ${n(-rx * 2)} 0z`;
/** Regarde des pièces de plus près : `k` fois plus grand, puis décalé de (x, y). */
export const deplacer = (pieces, k, x, y) => pieces.filter((p) => !p.source).map((p) => ({ ...p, vue: p.vue ? [p.vue[0] * k, p.vue[1] * k + x, p.vue[2] * k + y] : [k, x, y] }));
/** Un papillon de feu, ailes ouvertes, centré, large de `l`. */
export const papillon = (x, y, l, rot = 0) => {
  const q = l / 40; const p = (a, b) => `${n(x + a * q)} ${n(y + b * q)}`;
  const aile = (s) => [
    gonfle(`M${p(0, 2)}C${p(3 * s, 8)} ${p(12 * s, 17)} ${p(16 * s, 14)}C${p(20 * s, 11)} ${p(13 * s, 1)} ${p(0, 0)}z`, 'cuivre', { c: [1, 0.44, 0.12], k: 0.4, rot: [rot, x, y] }),
    gonfle(`M${p(0, 1)}C${p(4 * s, -12)} ${p(15 * s, -19)} ${p(21 * s, -14)}C${p(24 * s, -9)} ${p(18 * s, 4)} ${p(0, 2)}z`, 'ambre', { k: 0.4, rot: [rot, x, y], t: l > 24 ? [[`M${p(2 * s, 0)}L${p(17 * s, -13)}M${p(3 * s, 1)}L${p(19 * s, -6)}`, 0.7]] : undefined }),
  ];
  return [
    clarte([`M${p(0, 0)}C${p(6, -14)} ${p(18, -18)} ${p(20, -12)}C${p(20, 0)} ${p(14, 14)} ${p(0, 2)}C${p(-14, 14)} ${p(-20, 0)} ${p(-20, -12)}C${p(-18, -18)} ${p(-6, -14)} ${p(0, 0)}z`], [1, 0.5, 0.12], { rot: [rot, x, y], o: 0.9 }),
    ...aile(-1), ...aile(1),
    fil([`M${p(-0.6, -7)}Q${p(-3, -13)} ${p(-7, -14)}`, `M${p(0.6, -7)}Q${p(3, -13)} ${p(7, -14)}`], Math.max(0.8, 1.3 * q), 'noir', { rot: [rot, x, y] }),
    gonfle(`M${p(-2, -7)}C${p(-1, -10)} ${p(1, -10)} ${p(2, -7)}L${p(1.4, 13)}L${p(0, 16)}L${p(-1.4, 13)}z`, 'cuirSombre', { k: 1, rot: [rot, x, y] }),
  ];
};
