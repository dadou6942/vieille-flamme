/*
 * L'atelier des illustrations. S'exécute dans un navigateur, une fois, sur l'ordinateur de qui dessine : le jeu n'embarque que les images.
 *
 * Un objet est une pile de pièces. Chaque pièce a un contour (un tracé sur une feuille de 64 × 64), une matière, et une façon
 * de prendre du volume. On en tire une hauteur, de la hauteur une pente, et de la pente la lumière : l'ambre vient d'en haut à gauche,
 * le bleu de la nuit d'en bas à droite, et chaque flamme dessinée éclaire vraiment ce qui l'entoure.
 */
const N = window.FINESSE ?? 384;
const U = N / 64;
const NN = N * N;

// ───────────────────────── matières ─────────────────────────
// c : couleur ; m : métal ; r : rugosité ; s : reflets ; d : la lumière la traverse ; g : grain [genre, force] ; a : opacité
const MATIERES = {
  laiton: { c: [0.93, 0.62, 0.24], m: 1, r: 0.34, g: ['patine', 0.22] },
  or: { c: [1, 0.76, 0.3], m: 1, r: 0.2 },
  cuivre: { c: [0.9, 0.43, 0.24], m: 1, r: 0.36, g: ['patine', 0.2] },
  argent: { c: [0.8, 0.86, 1], m: 1, r: 0.22 },
  acier: { c: [0.55, 0.62, 0.78], m: 1, r: 0.36, g: ['patine', 0.2] },
  fonte: { c: [0.27, 0.3, 0.44], m: 0.9, r: 0.5, g: ['patine', 0.25] },
  noir: { c: [0.085, 0.09, 0.17], m: 0, r: 0.5, s: 0.35 },
  verre: { c: [0.55, 0.72, 1], m: 0, r: 0.08, s: 1.3, a: 0.26, verre: 1 },
  ambre: { c: [1, 0.62, 0.16], m: 0, r: 0.1, s: 1.1, d: 0.8 },
  huile: { c: [0.98, 0.52, 0.1], m: 0, r: 0.15, s: 0.7, d: 0.9 },
  cire: { c: [0.98, 0.88, 0.68], m: 0, r: 0.5, s: 0.3, d: 0.6 },
  cireRouge: { c: [0.78, 0.13, 0.17], m: 0, r: 0.35, s: 0.6, d: 0.3 },
  cuir: { c: [0.5, 0.27, 0.15], m: 0, r: 0.5, s: 0.32, g: ['peau', 0.2] },
  cuirSombre: { c: [0.27, 0.16, 0.15], m: 0, r: 0.45, s: 0.4, g: ['peau', 0.22] },
  bois: { c: [0.55, 0.33, 0.17], m: 0, r: 0.6, s: 0.2, g: ['fil', 0.3] },
  boisSombre: { c: [0.33, 0.2, 0.15], m: 0, r: 0.55, s: 0.25, g: ['fil', 0.3] },
  bleu: { c: [0.2, 0.3, 0.72], m: 0, r: 0.9, s: 0.08, g: ['trame', 0.12] },
  nuit: { c: [0.15, 0.17, 0.4], m: 0, r: 0.9, s: 0.08, g: ['trame', 0.14] },
  violet: { c: [0.42, 0.28, 0.72], m: 0, r: 0.9, s: 0.1, g: ['trame', 0.12] },
  lie: { c: [0.5, 0.13, 0.25], m: 0, r: 0.9, s: 0.1, g: ['trame', 0.12] },
  ocre: { c: [0.86, 0.58, 0.22], m: 0, r: 0.85, s: 0.14, g: ['trame', 0.1] },
  lin: { c: [0.86, 0.8, 0.7], m: 0, r: 0.9, s: 0.06, g: ['trame', 0.1] },
  papier: { c: [0.95, 0.86, 0.68], m: 0, r: 0.95, s: 0.03, g: ['peau', 0.1] },
  os: { c: [0.93, 0.87, 0.76], m: 0, r: 0.6, s: 0.2, d: 0.2 },
  peau: { c: [0.93, 0.68, 0.52], m: 0, r: 0.6, s: 0.16, d: 0.35 },
  email: { c: [0.93, 0.2, 0.3], m: 0, r: 0.12, s: 1, d: 0.35 },
  emailBleu: { c: [0.16, 0.26, 0.66], m: 0, r: 0.14, s: 1 },
  lune: { c: [0.82, 0.88, 1], m: 0, r: 0.6, s: 0.25, d: 0.75, g: ['patine', 0.18] },
  pierre: { c: [0.5, 0.54, 0.68], m: 0, r: 0.85, s: 0.1, g: ['peau', 0.22] },
};

// ───────────────────────── outils ─────────────────────────
const toile = document.createElement('canvas');
toile.width = toile.height = N;
const X = toile.getContext('2d', { willReadFrequently: true });
const borner = (v, a, b) => (v < a ? a : v > b ? b : v);
const lisse = (a, b, v) => { const t = borner((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const norme = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };

/** L'encre d'un tracé, rempli ou au trait. */
function encrer(traces, vue) {
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.clearRect(0, 0, N, N);
  if (vue) X.setTransform(U * vue[0], 0, 0, U * vue[0], U * vue[1], U * vue[2]);
  else X.setTransform(U, 0, 0, U, 0, 0);
  X.lineCap = 'round';
  X.lineJoin = 'round';
  for (const [d, w, regle] of traces) {
    const p = new Path2D(d);
    if (w) { X.lineWidth = w; X.stroke(p); } else X.fill(p, regle ?? 'nonzero');
  }
  const px = X.getImageData(0, 0, N, N).data;
  const a = new Float32Array(NN);
  for (let i = 0; i < NN; i++) a[i] = px[i * 4 + 3] / 255;
  return a;
}

/** Flou gaussien approché, trois passes de moyenne. `r` en unités de la feuille. */
function flouter(src, r) {
  let a = Float32Array.from(src);
  const k = Math.max(1, Math.round(r * U * 0.6));
  const b = new Float32Array(NN);
  for (let n = 0; n < 3; n++) for (const [pas, saut] of [[1, N], [N, 1]]) {
    for (let l = 0; l < N; l++) {
      const o = l * saut;
      let s = 0;
      for (let i = -k; i <= k; i++) if (i >= 0 && i < N) s += a[o + i * pas];
      for (let i = 0; i < N; i++) {
        b[o + i * pas] = s / (2 * k + 1);
        if (i + k + 1 < N) s += a[o + (i + k + 1) * pas];
        if (i - k >= 0) s -= a[o + (i - k) * pas];
      }
    }
    a.set(b);
  }
  return a;
}

/** Distance au bord, en unités (Felzenszwalb). `dehors` : distance à la forme, vue de l'extérieur. */
function distance(a, dehors = false) {
  const f = new Float64Array(NN);
  for (let i = 0; i < NN; i++) f[i] = (a[i] > 0.5) !== dehors ? 1e12 : 0;
  const v = new Int32Array(N);
  const z = new Float64Array(N + 1);
  const d = new Float64Array(N);
  const g = new Float64Array(N);
  const ligne = (o, pas) => {
    for (let q = 0; q < N; q++) g[q] = f[o + q * pas];
    let k = 0;
    v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < N; q++) {
      let s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + g[v[k]]; }
    for (let q = 0; q < N; q++) f[o + q * pas] = d[q];
  };
  for (let x = 0; x < N; x++) ligne(x, N);
  for (let y = 0; y < N; y++) ligne(y * N, 1);
  const r = new Float32Array(NN);
  for (let i = 0; i < NN; i++) r[i] = Math.max(0, (Math.sqrt(f[i]) - 0.5) / U);
  return r;
}

/** Un ballon qu'on gonfle dans la forme : une membrane tendue sur son bord (équation de Poisson, du grossier au fin). */
function gonfler(a) {
  let u = null;
  let avant = 0;
  for (let n = N / 16; n <= N; n *= 2) {
    const p = N / n;
    const m = new Uint8Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) m[y * n + x] = a[Math.min(N - 1, y * p + (p >> 1)) * N + Math.min(N - 1, x * p + (p >> 1))] > 0.5 ? 1 : 0;
    const w = new Float32Array(n * n);
    if (u) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y * n + x]) w[y * n + x] = u[(y >> 1) * avant + (x >> 1)];
    const h2 = (64 / n) ** 2;
    const tours = n <= 48 ? 120 : n <= 96 ? 70 : 40;
    for (let t = 0; t < tours; t++) for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      if (m[i]) w[i] += 1.7 * ((w[i - 1] + w[i + 1] + w[i - n] + w[i + n] + h2) * 0.25 - w[i]);
    }
    u = w; avant = n;
  }
  return u.map((v) => 2 * Math.sqrt(Math.max(0, v)));
}

/** Une pièce tournée : chaque rang est la tranche d'un cylindre. */
function tourner(a) {
  const h = new Float32Array(NN);
  for (let y = 0; y < N; y++) {
    let s = 0;
    let c = 0;
    for (let x = 0; x < N; x++) { const v = a[y * N + x]; s += v; c += v * (x + 0.5); }
    if (s < 0.5) continue;
    c /= s;
    const w = s / 2;
    for (let x = 0; x < N; x++) { const e = x + 0.5 - c; h[y * N + x] = Math.sqrt(Math.max(0, w * w - e * e)) / U; }
  }
  return h;
}

/** Un plateau aux bords arrondis sur `b` unités. */
function biseauter(a, b) {
  const d = distance(a);
  return d.map((v) => { const t = Math.min(1, v / b); return b * Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)); });
}

const hasard = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function bruit(x, y) {
  const i = Math.floor(x); const j = Math.floor(y); let u = x - i; let v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (hasard(i, j) * (1 - u) + hasard(i + 1, j) * u) * (1 - v) + (hasard(i, j + 1) * (1 - u) + hasard(i + 1, j + 1) * u) * v;
}
const nuage = (x, y) => bruit(x, y) * 0.55 + bruit(x * 2.1 + 9, y * 2.1) * 0.3 + bruit(x * 4.3, y * 4.3 + 5) * 0.15;
const grain = (genre, x, y) =>
  genre === 'patine' ? (nuage(x * 0.16, y * 0.16) - 0.5) * 2.2
  : genre === 'peau' ? (nuage(x * 0.55, y * 0.55) - 0.5) * 2
  : genre === 'fil' ? (nuage(x * 0.75, y * 0.1) - 0.5) * 2.4
  : Math.sin(x * 5.2) * Math.sin(y * 5.2) * 0.7 + (nuage(x * 0.2, y * 0.2) - 0.5) * 1.2;

/** Fait tourner une nappe autour d'un point de la feuille. */
function pivoter(src, deg, cx, cy) {
  const r = new Float32Array(NN);
  const c = Math.cos(deg * Math.PI / 180); const s = Math.sin(deg * Math.PI / 180);
  const ox = cx * U; const oy = cy * U;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - ox; const dy = y - oy;
    const u = dx * c + dy * s + ox; const v = -dx * s + dy * c + oy;
    const i = Math.floor(u); const j = Math.floor(v);
    if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) continue;
    const a = u - i; const b = v - j; const k = j * N + i;
    r[y * N + x] = (src[k] * (1 - a) + src[k + 1] * a) * (1 - b) + (src[k + N] * (1 - a) + src[k + N + 1] * a) * b;
  }
  return r;
}

// ───────────────────────── lumière ─────────────────────────
const CLE = norme([-0.55, -0.62, 0.56]);
const NUIT = norme([0.78, 0.42, 0.3]);

/** Ce qu'un métal poli voit autour de lui : une verrière d'ambre, la nuit, et un sol sombre. */
function alentour(r, flou) {
  const k = r[0] * CLE[0] + r[1] * CLE[1] + r[2] * CLE[2];
  const f = r[0] * NUIT[0] + r[1] * NUIT[1] + r[2] * NUIT[2];
  const haut = 0.5 - 0.5 * r[1];
  const a = lisse(0.72 - flou * 0.9, 0.86 + flou * 0.25, k) * (1.9 - flou * 1.1);
  const b = lisse(0.62 - flou * 0.6, 0.95, f) * 0.95;
  const bande = lisse(0.35, 0, Math.abs(r[1] - 0.12) ) * 0.12;
  return [0.17 + 0.2 * haut + a + b * 0.3 + bande, 0.17 + 0.22 * haut + a * 0.86 + b * 0.46 + bande, 0.26 + 0.34 * haut + a * 0.62 + b * 1.15 + bande];
}

/** Peint un objet, et rend ses pixels (RVBA, 0–255, alpha non prémultiplié) à moitié de la définition. */
function peindre(pieces) {
  // d'abord les flammes : elles éclairent le reste
  const feux = [];
  for (const l of pieces) if (l.source) feux.push(l.source);
  const prets = pieces.filter((l) => !l.source).map((l) => {
    let a = encrer(l.d.map((d) => [d, l.w, l.regle]), l.vue);
    let grave = l.t ? encrer(l.t.map(([d, w]) => [d, w ?? 1]), l.vue) : null;
    if (l.dans) { const m = encrer([[l.dans]]); a = a.map((v, i) => v * m[i]); }
    if (l.feu || l.lueur) {
      if (l.rot) a = pivoter(a, ...l.rot);
      if (l.feu) {
        let s = 0; let cx = 0; let cy = 0;
        for (let i = 0; i < NN; i++) if (a[i] > 0.02) { s += a[i]; cx += a[i] * (i % N); cy += a[i] * Math.floor(i / N); }
        if (s > 0) feux.push({ x: cx / s / U, y: cy / s / U, z: 5, f: Math.sqrt(s) / U * (l.eclat ?? 1) });
      }
      return { l, a };
    }
    let h = l.f === 'tour' ? tourner(a) : l.f === 'plat' ? biseauter(a, l.b ?? 1.4) : gonfler(a);
    const k = l.k ?? 1;
    if (k !== 1) h = h.map((v) => v * k);
    if (l.rot) { a = pivoter(a, ...l.rot); h = pivoter(h, ...l.rot); if (grave) grave = pivoter(grave, ...l.rot); }
    return { l, a, h, grave: grave && flouter(grave, 0.12) };
  });

  const col = new Float32Array(NN * 3); // prémultiplié
  const opa = new Float32Array(NN);
  const lum = new Float32Array(NN * 3); // ce qui brille par-dessus
  const solide = new Float32Array(NN); // ce que l'encre entoure : pas les lueurs

  for (const { l, a, h, grave } of prets) {
    if (l.lueur) {
      const c = l.lueur;
      const halo = flouter(a, 1.6);
      for (let i = 0; i < NN; i++) {
        const v = a[i] * (l.o ?? 1); const g = halo[i] * 0.95 * (l.o ?? 1);
        for (let k = 0; k < 3; k++) {
          const coeur = c[k] + (1 - c[k]) * 0.3;
          col[i * 3 + k] = col[i * 3 + k] * (1 - v) + coeur * v;
          lum[i * 3 + k] += c[k] * g;
        }
        opa[i] = opa[i] * (1 - v) + v;
      }
      continue;
    }
    if (l.feu) {
      const d = distance(a);
      let max = 0; let bas = 0; let haut = N;
      for (let i = 0; i < NN; i++) if (a[i] > 0.5) { if (d[i] > max) max = d[i]; const y = Math.floor(i / N); if (y > bas) bas = y; if (y < haut) haut = y; }
      const teinte = l.feu === 'bleu' ? [[0.2, 0.34, 1], [0.5, 0.7, 1], [0.95, 0.98, 1]] : l.feu === 'violet' ? [[0.42, 0.2, 0.95], [0.72, 0.5, 1], [1, 0.95, 1]] : [[1, 0.36, 0.06], [1, 0.68, 0.18], [1, 0.95, 0.72]];
      const halo = flouter(a, 3.4); const pres = flouter(a, 1.2);
      for (let i = 0; i < NN; i++) {
        const g = (halo[i] * 0.8 + pres[i] * 0.3) * (l.halo ?? 1) * 1.5;
        for (let k = 0; k < 3; k++) lum[i * 3 + k] += teinte[0][k] * g * 0.75 + teinte[1][k] * g * 0.25;
        if (a[i] <= 0) continue;
        const y = (Math.floor(i / N) - haut) / Math.max(1, bas - haut);
        const t = borner(d[i] / max * (0.62 + 0.62 * y), 0, 1);
        const p = lisse(0, 0.5, t); const q = lisse(0.42, 0.9, t);
        const v = a[i];
        for (let k = 0; k < 3; k++) {
          const c = (teinte[0][k] * (1 - p) + teinte[1][k] * p) * (1 - q) + teinte[2][k] * q;
          col[i * 3 + k] = col[i * 3 + k] * (1 - v) + c * v;
        }
        opa[i] = opa[i] * (1 - v) + v;
        solide[i] = solide[i] * (1 - v) + v;
      }
      continue;
    }

    const M = { ...MATIERES[l.m], ...(l.c ? { c: l.c } : {}) };
    if (!M.c) throw new Error(`matière inconnue : ${l.m}`);
    const H = flouter(h, 0.16);
    if (grave) for (let i = 0; i < NN; i++) H[i] -= grave[i] * (l.creux ?? 0.7);
    // ce qui est dessous reçoit son ombre
    if (!l.sansOmbre) {
      const o = flouter(a, 1.5);
      const dx = Math.round(1.1 * U); const dy = Math.round(1.5 * U);
      for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) {
        const s = x >= dx && y >= dy ? o[(y - dy) * N + x - dx] : 0;
        const f = 1 - s * 0.55 * (M.verre ? 0.25 : 1);
        const i = (y * N + x) * 3;
        col[i] *= f; col[i + 1] *= f; col[i + 2] *= f * 1.0;
      }
    }
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      if (a[i] <= 0.004) continue;
      const px = x / U; const py = y / U;
      let gx = (H[i + 1] - H[i - 1]) * U / 2; let gy = (H[i + N] - H[i - N]) * U / 2;
      const p = Math.hypot(gx, gy); const borne = 3.2;
      if (p > borne) { gx *= borne / p; gy *= borne / p; }
      const g = M.g ? grain(M.g[0], px, py) * M.g[1] : 0;
      const n = norme([-gx, -gy, 1]);
      const G = grave ? grave[i] : 0;
      const base = M.c.map((v) => v * (1 + g) * (1 - 0.62 * G));
      // un dégradé d'ensemble : plus sombre vers le bas à droite
      const chute = 1.1 - 0.34 * lisse(-10, 60, (px - 32) * 0.45 + (py - 22));
      const cl = n[0] * CLE[0] + n[1] * CLE[1] + n[2] * CLE[2];
      const nu = n[0] * NUIT[0] + n[1] * NUIT[1] + n[2] * NUIT[2];
      const mou = M.d ?? 0;
      const dif = Math.max(0, (cl + mou * 0.45) / (1 + mou * 0.45)) * chute;
      const fro = Math.max(0, nu);
      const e = [0.25 + dif * 1.12 + fro * 0.12, 0.26 + dif * 0.98 + fro * 0.24, 0.36 + dif * 0.78 + fro * 0.72];
      if (mou) { e[0] += mou * 0.24; e[1] += mou * 0.17; e[2] += mou * 0.1; }
      const eclat = [0, 0, 0];
      if (!M.verre) for (const f of feux) {
        const v = [f.x - px, f.y - py, f.z]; const D = Math.hypot(...v); const L = v.map((q) => q / D);
        const at = f.f * 1.5 / (1 + D * D * 0.02) * 0.62;
        const t = Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2] + 0.25) / 1.25) * at;
        e[0] += t; e[1] += t * 0.58; e[2] += t * 0.18;
        const demi = norme([L[0], L[1], L[2] + 1]);
        const sp = Math.max(0, n[0] * demi[0] + n[1] * demi[1] + n[2] * demi[2]) ** (4 + 60 * (1 - M.r)) * at * (M.m ? 0.9 : (M.s ?? 0.2) * 0.8);
        eclat[0] += sp; eclat[1] += sp * 0.62; eclat[2] += sp * 0.25;
      }
      const r = [2 * n[2] * n[0], 2 * n[2] * n[1], 2 * n[2] * n[2] - 1];
      const env = alentour(r, M.r);
      const bord = (1 - n[2]) ** 3;
      const sortie = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const mat = base[k] * e[k];
        const met = base[k] * (env[k] * 1.18 * chute + (e[k] - 0.3) * 0.34);
        let v = mat * (1 - M.m) + met * M.m;
        const demi = norme([CLE[0], CLE[1], CLE[2] + 1]);
        const sp = Math.max(0, n[0] * demi[0] + n[1] * demi[1] + n[2] * demi[2]) ** (6 + 110 * (1 - M.r) ** 2) * (M.s ?? 0) * 0.85;
        v += sp * [1, 0.93, 0.8][k] * (1 - G) + eclat[k] * (M.m ? base[k] * 1.2 : 1);
        v += bord * fro * [0.22, 0.34, 0.85][k] * (M.m ? 0.9 : 0.75);
        sortie[k] = v;
      }
      let al = a[i];
      if (M.verre) {
        const demi = norme([CLE[0], CLE[1], CLE[2] + 1]);
        const sp = Math.max(0, n[0] * demi[0] + n[1] * demi[1] + n[2] * demi[2]) ** 60;
        al *= borner(M.a * 0.7 + bord * 0.9 + sp * 0.7 + G * 0.5, 0, 1);
      }
      else if (l.o !== undefined) al *= l.o;
      // des hachures de graveur là où la lumière n'entre pas
      const clair = sortie[0] * 0.35 + sortie[1] * 0.45 + sortie[2] * 0.2;
      const hach = lisse(0.5, 0.12, clair) * lisse(0.1, 0.45, Math.abs((((px + py) / 1.5) % 1) - 0.5) * 2) * 0.2;
      for (let k = 0; k < 3; k++) {
        const v = sortie[k] * (1 - hach * (M.verre ? 0 : 1));
        const rond = v < 0.8 ? v : 0.8 + 0.2 * (1 - Math.exp(-(v - 0.8) / 0.32));
        col[i * 3 + k] = col[i * 3 + k] * (1 - al) + rond * al;
      }
      // ce qui passe devant une flamme en cache le halo
      if (!M.verre) for (let k = 0; k < 3; k++) lum[i * 3 + k] *= 1 - al * 0.7;
      opa[i] = opa[i] * (1 - al) + al;
      solide[i] = solide[i] * (1 - al) + (M.verre ? a[i] * (1 - solide[i]) + al : al);
    }
  }

  // le trait d'encre autour de tout, l'ombre portée, les halos
  const dur = solide.map((v) => (v > 0.45 ? 1 : 0));
  const loin = distance(dur, true);
  const ombre = flouter(dur, 2.2);
  const R = N / 2;
  const sortie = new Uint8ClampedArray(R * R * 4);
  const fin = new Float32Array(NN * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    let o = opa[i];
    const c = [col[i * 3], col[i * 3 + 1], col[i * 3 + 2]];
    const trait = 1 - lisse(1.15, 1.45, loin[i]);
    const dy = Math.round(1.6 * U);
    const pose = (y >= dy ? ombre[i - dy * N] : 0) * 0.5;
    const sous = Math.max(trait, pose);
    const enc = [0.032, 0.036, 0.1];
    for (let k = 0; k < 3; k++) c[k] += enc[k] * sous * (1 - o);
    o += sous * (1 - o);
    const L = [lum[i * 3], lum[i * 3 + 1], lum[i * 3 + 2]];
    const m = Math.min(0.85, Math.max(...L));
    for (let k = 0; k < 3; k++) fin[i * 4 + k] = c[k] + L[k] * (1 - c[k]) * 0.8;
    fin[i * 4 + 3] = o + m * (1 - o);
  }
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
    const s = [0, 0, 0, 0];
    for (const j of [0, 1]) for (const i of [0, 1]) { const q = ((y * 2 + j) * N + x * 2 + i) * 4; for (let k = 0; k < 4; k++) s[k] += fin[q + k] / 4; }
    const q = (y * R + x) * 4;
    for (let k = 0; k < 3; k++) sortie[q + k] = s[3] > 0.003 ? (s[k] / s[3]) ** 0.92 * 255 : 0;
    sortie[q + 3] = s[3] * 255;
  }
  return new ImageData(sortie, R, R);
}
window.peindre = peindre;
window.COTE = N / 2;
