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
