import earcut from 'earcut';
import type { Rect } from '../../moteur/geometrie';
import type { Pinceau } from '../outils';
import { couleur, ranger } from './couleur';
import { Degrade } from './nuanciers';
import { PLEIN, type Contour } from './contour';
import { FRAGMENT_EAU, FRAGMENT_PINCEAU, FRAGMENT_SOL, programme, SOMMET_PINCEAU, UNITES } from './nuances';

/** Une image qui vit dans la carte graphique : on y peint, puis on la pose ailleurs. */
export class Surface {
  /** Force avec laquelle on y range les couleurs. */
  echelle = 1;

  constructor(
    readonly tex: WebGLTexture, readonly tampon: WebGLFramebuffer, readonly width: number, readonly height: number, readonly nb: 1 | 2 | 3,
    /** La seconde image, quand la scène garde son relief ; et la troisième, pour la carte des lampes. */
    readonly relief: WebGLTexture | null = null, readonly tierce: WebGLTexture | null = null,
    /** Il ne vient qu'à la première découpe qui en a besoin : l'emporter à chaque passe coûte. */
    public pochoir: WebGLRenderbuffer | null = null,
  ) {}
}

/** Une texture prête à poser. `relief` : sa moitié droite dit comment elle prend la lumière. */
export interface Texture {
  tex: WebGLTexture;
  /** Part de la largeur et de la hauteur que l'image occupe. */
  u: number;
  v: number;
  relief: boolean;
  /** Ce qu'il y a vraiment à peindre : le reste est vide. */
  contour?: Contour;
}

/** Une image née dans la carte graphique, avec son relief. */
export class ImageGL {
  constructor(readonly texture: Texture, readonly width: number, readonly height: number) {}
}

type Source = HTMLCanvasElement | Surface | ImageGL;
type Mode = 'over' | 'multiply' | 'screen' | 'gomme';

interface Etat {
  m: [number, number, number, number, number, number];
  fill: string | Degrade;
  trait: string | Degrade;
  alpha: number;
  largeur: number;
  bout: CanvasLineCap;
  jointure: CanvasLineJoin;
  tirets: number[];
  decalage: number;
  op: GlobalCompositeOperation;
  cadre: Cadre | null;
  masque: boolean;
}

interface Cadre { x0: number; y0: number; x1: number; y1: number }

/** Ce que le nuanceur doit faire d'un sommet. */
const GENRE = { image: 0, aplat: 1, trait: 2, lineaire: 3, rond: 4, eau: 5, cendre: 6 } as const;

const MOTS = 6;
const MAX_SOMMETS = 60_000;
const MAX_INDICES = MAX_SOMMETS * 3;
const TOUR = Math.PI * 2;
/** Qui peint le paquet : le pinceau de tout le monde, l'eau, ou le sol. */
type Main = 'commun' | 'eau' | 'sol';
/** Largeur du bord adouci des aplats, en pixels. */
const BORD = 0.9;
const MODES: Partial<Record<GlobalCompositeOperation, [Mode, 0 | 1]>> = {
  'source-over': ['over', 0], lighter: ['over', 1], multiply: ['multiply', 0], screen: ['screen', 0], 'destination-out': ['gomme', 0],
};

/**
 * Un pinceau qui se tient comme celui du canevas, mais qui peint avec la carte graphique.
 * Tous les dessins du jeu marchent avec l'un comme avec l'autre : ils ne savent pas lequel ils tiennent.
 * Les formes partent par paquets : on ne parle à la carte que lorsqu'il le faut.
 */
export class PinceauGL implements Pinceau {
  fillStyle: string | CanvasGradient | CanvasPattern = '#000';
  strokeStyle: string | CanvasGradient | CanvasPattern = '#000';
  globalAlpha = 1;
  lineWidth = 1;
  lineCap: CanvasLineCap = 'butt';
  lineJoin: CanvasLineJoin = 'miter';
  lineDashOffset = 0;
  globalCompositeOperation: GlobalCompositeOperation = 'source-over';
  /** Appels à la carte depuis le début de l'image : pour la mesure. */
  appels = 0;
  temps = 0;

  private a = 1;
  private b = 0;
  private c = 0;
  private d = 1;
  private e = 0;
  private f = 0;
  private tirets: number[] = [];
  private readonly pile: Etat[] = [];

  // le tracé en cours, déjà en pixels
  private readonly chemins: number[][] = [];
  private readonly fermes: boolean[] = [];
  private nb = 0;
  private rects = 0;

  // le paquet en cours
  private readonly memoire = new ArrayBuffer(MAX_SOMMETS * MOTS * 4);
  private readonly F = new Float32Array(this.memoire);
  private readonly U = new Uint32Array(this.memoire);
  private readonly I = new Uint16Array(MAX_INDICES);
  private ns = 0;
  private ni = 0;
  private mode: Mode = 'over';
  private readonly unites: WebGLTexture[] = [];

  private cible: Surface | null = null;
  private l = 1;
  private h = 1;
  private cadre: Cadre | null = null;
  private masque = false;

  private readonly progs: Record<Main, WebGLProgram>;
  private readonly lieux: Record<Main, { cible: WebGLUniformLocation | null; echelle: WebGLUniformLocation | null; temps: WebGLUniformLocation | null; pas: WebGLUniformLocation | null }>;
  /** Qui peint le paquet en cours. */
  private main: Main = 'commun';
  /** Le sol : pavés par unité du monde, part de l'image qu'ils occupent, et quartier par unité du monde. */
  private pas: [number, number, number, number] = [1, 1, 1, 1];
  private readonly vao: WebGLVertexArrayObject;
  private readonly vbo: WebGLBuffer;
  private readonly ibo: WebGLBuffer;
  private readonly nuancier: WebGLTexture;
  private readonly rangs = new Map<string, number>();

  constructor(private readonly gl: WebGL2RenderingContext, private readonly textureDe: (s: HTMLCanvasElement) => Texture, private readonly bruit: WebGLTexture) {
    this.progs = { commun: programme(gl, SOMMET_PINCEAU, FRAGMENT_PINCEAU), eau: programme(gl, SOMMET_PINCEAU, FRAGMENT_EAU), sol: programme(gl, SOMMET_PINCEAU, FRAGMENT_SOL) };
    this.vao = gl.createVertexArray()!;
    this.vbo = gl.createBuffer()!;
    this.ibo = gl.createBuffer()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    const pas = MOTS * 4;
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, pas, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, pas, 8);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, pas, 16);
    gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, pas, 20);
    gl.bindVertexArray(null);
    const lieux = (p: WebGLProgram) => ({ cible: gl.getUniformLocation(p, 'uCible'), echelle: gl.getUniformLocation(p, 'uEchelle'), temps: gl.getUniformLocation(p, 'uTemps'), pas: gl.getUniformLocation(p, 'uPas') });
    const { commun, eau, sol } = this.progs;
    this.lieux = { commun: lieux(commun), eau: lieux(eau), sol: lieux(sol) };
    gl.useProgram(eau);
    gl.uniform1i(gl.getUniformLocation(eau, 'uBruit'), UNITES + 1);
    gl.useProgram(sol);
    gl.uniform1i(gl.getUniformLocation(sol, 'uPaves'), 0);
    gl.uniform1i(gl.getUniformLocation(sol, 'uLavis'), 1);
    gl.useProgram(commun);
    for (let i = 0; i < UNITES; i++) gl.uniform1i(gl.getUniformLocation(commun, `T${i}`), i);
    gl.uniform1i(gl.getUniformLocation(commun, 'uNuancier'), UNITES);
    gl.uniform1i(gl.getUniformLocation(commun, 'uBruit'), UNITES + 1);
    this.nuancier = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + UNITES);
    gl.bindTexture(gl.TEXTURE_2D, this.nuancier);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 256, 256);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }

  // ───────────────────────── cible ─────────────────────────

  /** Peindre là, désormais. `null` : l'écran. */
  viser(s: Surface | null, l = s?.width ?? this.gl.drawingBufferWidth, h = s?.height ?? this.gl.drawingBufferHeight): void {
    this.vider();
    this.cible = s;
    this.l = l;
    this.h = h;
    this.cadre = null;
    this.masque = false;
    this.reprendre();
    this.setTransform(1, 0, 0, 1, 0, 0);
    this.globalAlpha = 1;
    this.globalCompositeOperation = 'source-over';
    this.tirets = [];
    this.pile.length = 0;
  }

  /** Après une passe plein écran : la carte retrouve la cible du pinceau. */
  reprendre(): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.cible?.tampon ?? null);
    gl.viewport(0, 0, this.l, this.h);
  }

  effacer(r: number, v: number, b: number, a: number): void {
    this.vider();
    const { gl } = this;
    gl.disable(gl.SCISSOR_TEST);
    if (this.cible?.nb === 2) {
      gl.clearBufferfv(gl.COLOR, 0, [r, v, b, a]);
      gl.clearBufferfv(gl.COLOR, 1, [0.5, 0.5, 0, 1]);
      if (this.cible.pochoir) gl.clearBufferiv(gl.STENCIL, 0, [0]);
    } else {
      gl.clearColor(r, v, b, a);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  }

  // ───────────────────────── état ─────────────────────────

  save(): void {
    this.pile.push({
      m: [this.a, this.b, this.c, this.d, this.e, this.f], fill: this.fillStyle as string, trait: this.strokeStyle as string, alpha: this.globalAlpha, largeur: this.lineWidth,
      bout: this.lineCap, jointure: this.lineJoin, tirets: this.tirets, decalage: this.lineDashOffset, op: this.globalCompositeOperation, cadre: this.cadre, masque: this.masque,
    });
  }

  restore(): void {
    const s = this.pile.pop();
    if (!s) return;
    [this.a, this.b, this.c, this.d, this.e, this.f] = s.m;
    this.fillStyle = s.fill;
    this.strokeStyle = s.trait;
    this.globalAlpha = s.alpha;
    this.lineWidth = s.largeur;
    this.lineCap = s.bout;
    this.lineJoin = s.jointure;
    this.tirets = s.tirets;
    this.lineDashOffset = s.decalage;
    this.globalCompositeOperation = s.op;
    if (this.cadre !== s.cadre || this.masque !== s.masque) this.vider();
    this.cadre = s.cadre;
    this.masque = s.masque;
  }

  setTransform(a?: number | DOMMatrix2DInit, b = 0, c = 0, d = 1, e = 0, f = 0): void {
    this.a = typeof a === 'number' ? a : 1;
    this.b = b;
    this.c = c;
    this.d = d;
    this.e = e;
    this.f = f;
  }

  translate(x: number, y: number): void {
    this.e += this.a * x + this.c * y;
    this.f += this.b * x + this.d * y;
  }

  scale(x: number, y: number): void {
    this.a *= x;
    this.b *= x;
    this.c *= y;
    this.d *= y;
  }

  rotate(t: number): void {
    const k = Math.cos(t);
    const s = Math.sin(t);
    const { a, b, c, d } = this;
    this.a = a * k + c * s;
    this.b = b * k + d * s;
    this.c = c * k - a * s;
    this.d = d * k - b * s;
  }

  setLineDash(t: number[]): void {
    this.tirets = t;
  }

  createLinearGradient(x0: number, y0: number, x1: number, y1: number): CanvasGradient {
    return new Degrade(false, x0, y0, x1, y1);
  }

  createRadialGradient(x0: number, y0: number, r0: number, _x1: number, _y1: number, r1: number): CanvasGradient {
    return new Degrade(true, x0, y0, x0, y0, r0, r1);
  }

  // ───────────────────────── tracé ─────────────────────────

  beginPath(): void {
    this.nb = 0;
    this.rects = 0;
  }

  private ouvrir(): number[] {
    const p = (this.chemins[this.nb] ??= []);
    p.length = 0;
    this.fermes[this.nb] = false;
    this.nb++;
    return p;
  }

  private get dernier(): number[] | null {
    return this.nb ? this.chemins[this.nb - 1]! : null;
  }

  moveTo(x: number, y: number): void {
    const d = this.dernier;
    const p = d && d.length <= 2 ? d : this.ouvrir();
    p.length = 0;
    this.fermes[this.nb - 1] = false;
    p.push(this.a * x + this.c * y + this.e, this.b * x + this.d * y + this.f);
  }

  lineTo(x: number, y: number): void {
    let p = this.dernier;
    if (p && this.fermes[this.nb - 1]) {
      const [x0, y0] = p;
      p = this.ouvrir();
      p.push(x0!, y0!);
    }
    (p ?? this.ouvrir()).push(this.a * x + this.c * y + this.e, this.b * x + this.d * y + this.f);
  }

  closePath(): void {
    if (this.nb) this.fermes[this.nb - 1] = true;
  }

  quadraticCurveTo(x1: number, y1: number, x2: number, y2: number): void {
    if (!this.dernier) this.moveTo(x1, y1);
    const p = this.dernier!;
    const x0 = p[p.length - 2]!;
    const y0 = p[p.length - 1]!;
    const X1 = this.a * x1 + this.c * y1 + this.e;
    const Y1 = this.b * x1 + this.d * y1 + this.f;
    const X2 = this.a * x2 + this.c * y2 + this.e;
    const Y2 = this.b * x2 + this.d * y2 + this.f;
    const n = Math.max(2, Math.min(24, Math.ceil(Math.sqrt(Math.hypot(x0 - 2 * X1 + X2, y0 - 2 * Y1 + Y2)))));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      p.push(u * u * x0 + 2 * u * t * X1 + t * t * X2, u * u * y0 + 2 * u * t * Y1 + t * t * Y2);
    }
  }

  bezierCurveTo(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void {
    if (!this.dernier) this.moveTo(x1, y1);
    const p = this.dernier!;
    const { a, b, c, d, e, f } = this;
    const X0 = p[p.length - 2]!;
    const Y0 = p[p.length - 1]!;
    const X1 = a * x1 + c * y1 + e;
    const Y1 = b * x1 + d * y1 + f;
    const X2 = a * x2 + c * y2 + e;
    const Y2 = b * x2 + d * y2 + f;
    const X3 = a * x3 + c * y3 + e;
    const Y3 = b * x3 + d * y3 + f;
    const n = Math.max(3, Math.min(32, Math.ceil(Math.sqrt((Math.hypot(X1 - X0, Y1 - Y0) + Math.hypot(X2 - X1, Y2 - Y1) + Math.hypot(X3 - X2, Y3 - Y2)) * 0.9))));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      const k0 = u * u * u;
      const k1 = 3 * u * u * t;
      const k2 = 3 * u * t * t;
      const k3 = t * t * t;
      p.push(k0 * X0 + k1 * X1 + k2 * X2 + k3 * X3, k0 * Y0 + k1 * Y1 + k2 * Y2 + k3 * Y3);
    }
  }

  arc(x: number, y: number, r: number, a0: number, a1: number, inverse = false): void {
    this.ellipse(x, y, r, r, 0, a0, a1, inverse);
  }

  ellipse(x: number, y: number, rx: number, ry: number, rotation: number, a0: number, a1: number, inverse = false): void {
    let da = a1 - a0;
    if (inverse) da = da <= -TOUR ? -TOUR : da > 0 ? (da % TOUR) - TOUR : da;
    else da = da >= TOUR ? TOUR : da < 0 ? (da % TOUR) + TOUR : da;
    const entier = Math.abs(da) >= TOUR - 1e-4;
    let p = this.dernier;
    // un tour complet est toujours sa propre forme
    if (!p || this.fermes[this.nb - 1] || (entier && p.length > 2)) p = this.ouvrir();
    else if (entier) p.length = 0;
    const rp = Math.max(Math.abs(rx), Math.abs(ry)) * this.zoom;
    const n = Math.max(entier ? 8 : 2, Math.min(120, Math.ceil(Math.abs(da) * Math.sqrt(Math.max(1, rp) * 0.62))));
    const kr = Math.cos(rotation);
    const sr = Math.sin(rotation);
    for (let i = 0; i <= (entier ? n - 1 : n); i++) {
      const t = a0 + (da * i) / n;
      const ex = Math.cos(t) * rx;
      const ey = Math.sin(t) * ry;
      const X = x + ex * kr - ey * sr;
      const Y = y + ex * sr + ey * kr;
      p.push(this.a * X + this.c * Y + this.e, this.b * X + this.d * Y + this.f);
    }
    if (entier) this.fermes[this.nb - 1] = true;
  }

  rect(x: number, y: number, l: number, h: number): void {
    const p = this.ouvrir();
    const { a, b, c, d, e, f } = this;
    p.push(a * x + c * y + e, b * x + d * y + f, a * (x + l) + c * y + e, b * (x + l) + d * y + f, a * (x + l) + c * (y + h) + e, b * (x + l) + d * (y + h) + f, a * x + c * (y + h) + e, b * x + d * (y + h) + f);
    this.fermes[this.nb - 1] = true;
    this.rects++;
  }

  roundRect(x: number, y: number, l: number, h: number, r: number | DOMPointInit | (number | DOMPointInit)[] = 0): void {
    const k = Math.min(typeof r === 'number' ? r : typeof r === 'object' && Array.isArray(r) ? Number(r[0]) : 0, l / 2, h / 2);
    this.ouvrir();
    this.arc(x + l - k, y + k, k, -Math.PI / 2, 0);
    this.arc(x + l - k, y + h - k, k, 0, Math.PI / 2);
    this.arc(x + k, y + h - k, k, Math.PI / 2, Math.PI);
    this.arc(x + k, y + k, k, Math.PI, Math.PI * 1.5);
    this.closePath();
  }

  // ───────────────────────── remplir, tracer ─────────────────────────

  fill(regle?: CanvasFillRule | Path2D, _?: CanvasFillRule): void {
    const force = this.globalAlpha;
    if (!(force > 0.002)) return;
    const style = this.fillStyle as string | Degrade;
    if (regle === 'evenodd' && this.nb === 2) {
      const [p, q] = this.chemins as [number[], number[]];
      const tout = p.concat(q);
      this.poser(tout, earcut(tout, [p.length / 2]), style, force);
      return;
    }
    for (let i = 0; i < this.nb; i++) this.remplir(this.chemins[i]!, style, force);
  }

  private remplir(p: number[], style: string | Degrade, force: number): void {
    // sans points doublés, la triangulation tient
    let n = p.length;
    while (n >= 4 && Math.abs(p[n - 2]! - p[0]!) < 0.01 && Math.abs(p[n - 1]! - p[1]!) < 0.01) n -= 2;
    if (n < 6) return;
    p.length = n;
    const N = n / 2;
    let signe = 0;
    let convexe = true;
    let aire = 0;
    for (let i = 0; i < N; i++) {
      const i1 = (i + 1) % N;
      const i2 = (i + 2) % N;
      const x0 = p[i * 2]!;
      const y0 = p[i * 2 + 1]!;
      const x1 = p[i1 * 2]!;
      const y1 = p[i1 * 2 + 1]!;
      aire += x0 * y1 - x1 * y0;
      const z = (x1 - x0) * (p[i2 * 2 + 1]! - y1) - (y1 - y0) * (p[i2 * 2]! - x1);
      if (z > 0.02) {
        if (signe < 0) convexe = false;
        signe = 1;
      } else if (z < -0.02) {
        if (signe > 0) convexe = false;
        signe = -1;
      }
    }
    // un contour qui tourne plus d'une fois n'est pas convexe, même si tous ses angles vont du même côté
    if (convexe && N > 12) {
      let tour = 0;
      for (let i = 0; i < N; i++) {
        const i1 = (i + 1) % N;
        const i2 = (i + 2) % N;
        const ax = p[i1 * 2]! - p[i * 2]!;
        const ay = p[i1 * 2 + 1]! - p[i * 2 + 1]!;
        const bx = p[i2 * 2]! - p[i1 * 2]!;
        const by = p[i2 * 2 + 1]! - p[i1 * 2 + 1]!;
        tour += Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
      }
      if (Math.abs(tour) > TOUR * 1.2) convexe = false;
    }
    this.poser(p, convexe ? null : earcut(p), style, force, aire > 0 ? 1 : -1);
  }

  /** Écrit une forme pleine : ses triangles, puis un fin bord qui s'efface. */
  private poser(p: number[], tri: number[] | null, style: string | Degrade, force: number, sens = 0): void {
    const N = p.length / 2;
    this.place(N * 5, N * 9);
    const [quoi, col, U, V] = this.teinte(style, force);
    const base = this.ns;
    for (let i = 0; i < N; i++) this.sommet(p[i * 2]!, p[i * 2 + 1]!, U(p[i * 2]!, p[i * 2 + 1]!), V(p[i * 2]!, p[i * 2 + 1]!), col, quoi);
    if (tri) for (let i = 0; i < tri.length; i++) this.I[this.ni++] = base + tri[i]!;
    else for (let i = 2; i < N; i++) {
      this.I[this.ni++] = base;
      this.I[this.ni++] = base + i - 1;
      this.I[this.ni++] = base + i;
    }
    if (!sens) return;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const x0 = p[i * 2]!;
      const y0 = p[i * 2 + 1]!;
      const x1 = p[j * 2]!;
      const y1 = p[j * 2 + 1]!;
      const d = Math.hypot(x1 - x0, y1 - y0);
      if (d < 0.05) continue;
      const nx = ((y1 - y0) / d) * sens * BORD;
      const ny = (-(x1 - x0) / d) * sens * BORD;
      const k = this.ns;
      this.sommet(x0 + nx, y0 + ny, U(x0, y0), V(x0, y0), 0, quoi);
      this.sommet(x1 + nx, y1 + ny, U(x1, y1), V(x1, y1), 0, quoi);
      this.indices(base + i, k, base + j, k + 1);
    }
  }

  stroke(_?: Path2D): void {
    let force = this.globalAlpha;
    if (!(force > 0.002)) return;
    let demi = (this.lineWidth * this.zoom) / 2;
    if (demi < 0.5) {
      force *= demi * 2;
      demi = 0.5;
    }
    const style = this.strokeStyle as string | Degrade;
    const nom = typeof style === 'string' ? style : style.arrets[style.arrets.length >> 1]![1];
    const col = ranger(couleur(nom), force);
    const tirets = this.tirets.length ? this.tirets.map((t) => t * this.zoom) : null;
    for (let i = 0; i < this.nb; i++) {
      const p = this.chemins[i]!;
      if (p.length < 4) continue;
      if (tirets) this.pointiller(p, this.fermes[i]!, tirets, this.lineDashOffset * this.zoom, demi, col);
      else this.bande(p, p.length / 2, this.fermes[i]!, demi, col);
    }
  }

  private pointiller(p: number[], ferme: boolean, tirets: number[], decalage: number, demi: number, col: number): void {
    const total = tirets.reduce((s, t) => s + t, 0);
    if (total < 0.5) return;
    let reste = ((decalage % total) + total) % total;
    let k = 0;
    while (reste >= tirets[k % tirets.length]!) reste -= tirets[k++ % tirets.length]!;
    let long = tirets[k % tirets.length]! - reste;
    const N = p.length / 2;
    let bout: number[] = k % 2 === 0 ? [p[0]!, p[1]!] : [];
    for (let i = 0; i < (ferme ? N : N - 1); i++) {
      const j = (i + 1) % N;
      let x = p[i * 2]!;
      let y = p[i * 2 + 1]!;
      const X = p[j * 2]!;
      const Y = p[j * 2 + 1]!;
      let d = Math.hypot(X - x, Y - y);
      while (d > long) {
        const t = long / d;
        x += (X - x) * t;
        y += (Y - y) * t;
        d -= long;
        if (k % 2 === 0) {
          bout.push(x, y);
          this.bande(bout, bout.length / 2, false, demi, col);
          bout = [];
        } else bout = [x, y];
        k++;
        long = tirets[k % tirets.length]!;
      }
      long -= d;
      if (k % 2 === 0) bout.push(X, Y);
    }
    if (bout.length >= 4) this.bande(bout, bout.length / 2, false, demi, col);
  }

  /** Une bande le long d'une ligne brisée : le bord se fond de lui-même, à toutes les épaisseurs. */
  private bande(p: number[], N: number, ferme: boolean, demi: number, col: number): void {
    const large = demi + 0.5;
    const quoi = GENRE.trait << 8 | this.additif();
    this.place(N * 24 + 32, N * 60 + 60);
    // directions, sans les pas nuls
    const pts: number[] = [];
    for (let i = 0; i < N; i++) {
      const x = p[i * 2]!;
      const y = p[i * 2 + 1]!;
      const n = pts.length;
      if (n && Math.abs(pts[n - 2]! - x) < 0.02 && Math.abs(pts[n - 1]! - y) < 0.02) continue;
      pts.push(x, y);
    }
    let n = pts.length / 2;
    if (ferme && n > 2 && Math.abs(pts[0]! - pts[n * 2 - 2]!) < 0.02 && Math.abs(pts[1]! - pts[n * 2 - 1]!) < 0.02) n--;
    if (n < 2) return;
    const boucle = ferme && n > 2;
    const segs = boucle ? n : n - 1;
    const nx = (i: number): number => {
      const j = (i + 1) % n;
      return (pts[j * 2 + 1]! - pts[i * 2 + 1]!) / Math.hypot(pts[j * 2]! - pts[i * 2]!, pts[j * 2 + 1]! - pts[i * 2 + 1]!);
    };
    const ny = (i: number): number => {
      const j = (i + 1) % n;
      return -(pts[j * 2]! - pts[i * 2]!) / Math.hypot(pts[j * 2]! - pts[i * 2]!, pts[j * 2 + 1]! - pts[i * 2 + 1]!);
    };
    const paire = (x: number, y: number, ox: number, oy: number): number => {
      const k = this.ns;
      this.sommet(x + ox * large, y + oy * large, large, large, col, quoi);
      this.sommet(x - ox * large, y - oy * large, -large, large, col, quoi);
      return k;
    };
    const rond = (x: number, y: number, a0: number, da: number): void => {
      const m = Math.max(3, Math.min(14, Math.ceil(Math.abs(da) * Math.sqrt(large) * 0.7)));
      const k = this.ns;
      this.sommet(x, y, 0, large, col, quoi);
      for (let i = 0; i <= m; i++) this.sommet(x + Math.cos(a0 + (da * i) / m) * large, y + Math.sin(a0 + (da * i) / m) * large, large, large, col, quoi);
      for (let i = 1; i <= m; i++) {
        this.I[this.ni++] = k;
        this.I[this.ni++] = k + i;
        this.I[this.ni++] = k + i + 1;
      }
    };
    let ax = nx(0);
    let ay = ny(0);
    let debut: number;
    let premiere = -1;
    if (boucle) {
      const zx = nx(n - 1);
      const zy = ny(n - 1);
      const s = zx * ax + zy * ay;
      debut = s > -0.3 ? paire(pts[0]!, pts[1]!, (zx + ax) / (1 + s), (zy + ay) / (1 + s)) : paire(pts[0]!, pts[1]!, ax, ay);
      premiere = debut;
    } else debut = paire(pts[0]!, pts[1]!, ax, ay);
    if (!boucle && this.lineCap === 'round' && demi > 0.7) rond(pts[0]!, pts[1]!, Math.atan2(ay, ax), -Math.PI);
    for (let i = 1; i <= segs; i++) {
      const x = pts[(i % n) * 2]!;
      const y = pts[(i % n) * 2 + 1]!;
      if (i === segs) {
        if (boucle && premiere >= 0) this.indices(debut, debut + 1, premiere, premiere + 1);
        else {
          const k = paire(x, y, ax, ay);
          this.indices(debut, debut + 1, k, k + 1);
          if (!boucle && this.lineCap === 'round' && demi > 0.7) rond(x, y, Math.atan2(ay, ax), Math.PI);
        }
        break;
      }
      const bx = nx(i % n);
      const by = ny(i % n);
      const s = ax * bx + ay * by;
      if (s > -0.3) {
        const k = paire(x, y, (ax + bx) / (1 + s), (ay + by) / (1 + s));
        this.indices(debut, debut + 1, k, k + 1);
        debut = k;
      } else {
        const k = paire(x, y, ax, ay);
        this.indices(debut, debut + 1, k, k + 1);
        if (demi > 0.9) rond(x, y, 0, TOUR);
        debut = paire(x, y, bx, by);
      }
      ax = bx;
      ay = by;
    }
  }

  fillRect(x: number, y: number, l: number, h: number): void {
    if (!(this.globalAlpha > 0.002)) return;
    const { a, b, c, d, e, f } = this;
    this.place(4, 6);
    const [quoi, col, U, V] = this.teinte(this.fillStyle as string | Degrade, this.globalAlpha);
    const k = this.ns;
    for (const [px, py] of [[x, y], [x + l, y], [x, y + h], [x + l, y + h]] as const) {
      const X = a * px + c * py + e;
      const Y = b * px + d * py + f;
      this.sommet(X, Y, U(X, Y), V(X, Y), col, quoi);
    }
    this.indices(k, k + 1, k + 2, k + 3);
  }

  strokeRect(x: number, y: number, l: number, h: number): void {
    this.beginPath();
    this.rect(x, y, l, h);
    this.stroke();
  }

  clearRect(): void {
    this.effacer(0, 0, 0, 0);
  }

  /** De l'eau vivante : le nuanceur la peint, en coordonnées du monde pour qu'elle ne suive pas la caméra. */
  eau(x: number, y: number, l: number, h: number, force = 1): void {
    const { a, b, c, d, e, f } = this;
    this.place(4, 6, 'eau');
    const o = Math.round(force * 255);
    const col = (o | (o << 8) | (o << 16) | (o << 24)) >>> 0;
    const quoi = (GENRE.eau << 8) | (1 << 24);
    const k = this.ns;
    for (const [px, py] of [[x, y], [x + l, y], [x, y + h], [x + l, y + h]] as const) this.sommet(a * px + c * py + e, b * px + d * py + f, px, py, col, quoi);
    this.indices(k, k + 1, k + 2, k + 3);
  }

  // ───────────────────────── images ─────────────────────────

  /**
   * Le sol d'un quartier : son pavé répété, et le lavis qui en change la teinte d'un bout à l'autre, peints d'un seul geste.
   * C'est la plus grande surface de l'image : la peindre deux fois coûtait autant que tout ce qui marche dessus.
   */
  sol(paves: HTMLCanvasElement, lavis: HTMLCanvasElement, morceaux: readonly Rect[], dalle: number, largeur: number, hauteur: number): void {
    this.vider();
    const P = this.textureDe(paves);
    const W = this.textureDe(lavis);
    this.place(morceaux.length * 4, morceaux.length * 6, 'sol');
    this.unites.push(P.tex, W.tex);
    this.pas = [1 / dalle, P.u, 1 / largeur, 1 / hauteur];
    const { a, b, c, d, e, f } = this;
    for (const { x, y, l, h } of morceaux) {
      const k = this.ns;
      for (const [px, py] of [[x, y], [x + l, y], [x, y + h], [x + l, y + h]] as const) this.sommet(a * px + c * py + e, b * px + d * py + f, px, py, 0xffffffff, 0);
      this.indices(k, k + 1, k + 2, k + 3);
    }
    this.vider();
  }

  drawImage(image: CanvasImageSource | Surface | ImageGL, x: number, y: number, l?: number, h?: number, dx?: number, dy?: number, dl?: number, dh?: number): void {
    const force = this.globalAlpha;
    if (!(force > 0.002)) return;
    const s = image as Source;
    const T: Texture = s instanceof Surface ? { tex: s.tex, u: 1, v: 1, relief: false } : s instanceof ImageGL ? s.texture : this.textureDe(s);
    let u0 = 0;
    let v0 = 0;
    let u1 = T.u;
    let v1 = T.v;
    let X = x;
    let Y = y;
    let L = l ?? s.width;
    let H = h ?? s.height;
    if (dx !== undefined) {
      u0 = (x / s.width) * T.u;
      v0 = (y / s.height) * T.v;
      u1 = ((x + l!) / s.width) * T.u;
      v1 = ((y + h!) / s.height) * T.v;
      X = dx;
      Y = dy!;
      L = dl!;
      H = dh!;
    }
    const forme = (dx === undefined && T.contour) || PLEIN;
    this.place(forme.length, forme.length * 3);
    const unite = this.unite(T.tex);
    const o = Math.min(255, Math.round(force * 255));
    const col = (o | (o << 8) | (o << 16) | (o << 24)) >>> 0;
    const quoi = unite | this.additif() | (T.relief ? 1 << 24 : 0);
    const { a, b, c, d, e, f } = this;
    const x0 = a * X + c * Y + e;
    const y0 = b * X + d * Y + f;
    const poser = (u: number, v: number): void => this.sommet(x0 + a * L * u + c * H * v, y0 + b * L * u + d * H * v, u0 + (u1 - u0) * u, v0 + (v1 - v0) * v, col, quoi);
    this.etaler(forme, poser);
  }

  /** Pose les coins d'une forme, tranche après tranche, puis les relie. `poser` place un point donné en parts de l'image. */
  private etaler(forme: Contour, poser: (u: number, v: number) => void): void {
    const k = this.ns;
    for (let i = 0; i < forme.length; i += 3) {
      poser(forme[i + 1]!, forme[i]!);
      poser(forme[i + 2]!, forme[i]!);
    }
    for (let i = k; i + 2 < this.ns; i += 2) this.indices(i, i + 1, i + 2, i + 3);
  }

  /**
   * Une silhouette qui se consume, des pieds à la tête. `t` : de 0, entière, à 1, partie.
   * En mélange additif, on n'en voit que le bord qui rougeoie.
   */
  consumer(image: HTMLCanvasElement, x: number, y: number, l: number, h: number, t: number, graine: number): void {
    const T = this.textureDe(image);
    const forme = T.contour ?? PLEIN;
    this.place(forme.length, forme.length * 3);
    const add = this.additif();
    const quoi = this.unite(T.tex) | (GENRE.cendre << 8) | add | (T.relief ? 1 << 24 : 0);
    const { a, b, c, d, e, f } = this;
    const o = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255)));
    const col = (o(t) | (o(graine) << 8) | (o(Math.max(l, h) / 256) << 16) | (o(this.globalAlpha) << 24)) >>> 0;
    this.etaler(forme, (u, v) => this.sommet(a * (x + u * l) + c * (y + v * h) + e, b * (x + u * l) + d * (y + v * h) + f, u * T.u, v * T.v, col, quoi));
  }

  /**
   * L'ombre d'une silhouette, couchée au sol à l'opposé d'une lumière : ses pieds restent en (x, y), sa tête part vers (ux, uy).
   * Elle s'efface en s'allongeant.
   */
  ombre(image: HTMLCanvasElement | ImageGL, ax: number, ay: number, l: number, h: number, x: number, y: number, ux: number, uy: number, longueur: number, taille: number, force: number): void {
    const T = image instanceof ImageGL ? image.texture : this.textureDe(image);
    const forme = T.contour ?? PLEIN;
    this.place(forme.length, forme.length * 3);
    const unite = this.unite(T.tex);
    const { a, b, c, d, e, f } = this;
    const sens = uy < 0 ? 1 : -1;
    // l'image est couchée : sa hauteur suit la lumière, sa largeur est en travers, aplatie comme le sol
    this.etaler(forme, (u, v) => {
      const travers = (u * l - ax) * taille;
      const long = ((ay - v * h) / ay) * longueur;
      const X = x + ux * long + Math.abs(uy) * travers;
      const Y = y + uy * long * 0.8 + ux * sens * travers * 0.62;
      const o = Math.max(0, Math.min(255, Math.round(force * (0.12 + 0.88 * v) * 255)));
      this.sommet(a * X + c * Y + e, b * X + d * Y + f, u * T.u, v * T.v, (o << 24) >>> 0, unite);
    });
  }

  // ───────────────────────── découpe ─────────────────────────

  /** Un rectangle droit se découpe sans effort ; toute autre forme passe par un pochoir, une seule à la fois. */
  clip(_?: CanvasFillRule | Path2D, _2?: CanvasFillRule): void {
    this.vider();
    if (this.nb === 1 && this.rects === 1 && Math.abs(this.b) < 1e-6 && Math.abs(this.c) < 1e-6) {
      const p = this.chemins[0]!;
      const r = { x0: Math.min(p[0]!, p[4]!), y0: Math.min(p[1]!, p[5]!), x1: Math.max(p[0]!, p[4]!), y1: Math.max(p[1]!, p[5]!) };
      const a = this.cadre;
      this.cadre = a ? { x0: Math.max(a.x0, r.x0), y0: Math.max(a.y0, r.y0), x1: Math.min(a.x1, r.x1), y1: Math.min(a.y1, r.y1) } : r;
      return;
    }
    const { gl } = this;
    this.masque = false;
    if (!this.cible) {
      console.warn('À l’écran, on ne découpe que des rectangles droits');
      return;
    }
    if (!this.cible.pochoir) {
      this.cible.pochoir = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.cible.pochoir);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.STENCIL_INDEX8, this.cible.width, this.cible.height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.STENCIL_ATTACHMENT, gl.RENDERBUFFER, this.cible.pochoir);
    }
    gl.clearStencil(0);
    gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.ALWAYS, 1, 255);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    gl.colorMask(false, false, false, false);
    for (let i = 0; i < this.nb; i++) this.remplir(this.chemins[i]!, '#000', 1);
    this.vider(true);
    gl.colorMask(true, true, true, true);
    this.masque = true;
  }

  // ───────────────────────── paquets ─────────────────────────

  private get zoom(): number {
    return Math.sqrt(Math.abs(this.a * this.d - this.b * this.c));
  }

  private additif(): number {
    return (MODES[this.globalCompositeOperation]?.[1] ?? 0) << 16;
  }

  /** Genre et couleur d'un aplat, et où lire sa nuance. */
  private teinte(style: string | Degrade, force: number): [quoi: number, col: number, u: (x: number, y: number) => number, v: (x: number, y: number) => number] {
    const add = this.additif();
    if (!(style instanceof Degrade)) return [(GENRE.aplat << 8) | add, ranger(couleur(style), force), NUL, NUL];
    const rang = this.rang(style);
    const o = Math.min(255, Math.round(force * 255));
    const col = (o | (o << 8) | (o << 16) | (o << 24)) >>> 0;
    const { a, b, c, d, e, f } = this;
    const det = a * d - b * c || 1;
    const ux = (x: number, y: number): number => (d * (x - e) - c * (y - f)) / det;
    const uy = (x: number, y: number): number => (a * (y - f) - b * (x - e)) / det;
    if (style.rond) {
      const { x0, y0, r1 } = style;
      return [rang | (GENRE.rond << 8) | add, col, (x, y) => (ux(x, y) - x0) / r1, (x, y) => (uy(x, y) - y0) / r1];
    }
    const vx = style.x1 - style.x0;
    const vy = style.y1 - style.y0;
    const L = vx * vx + vy * vy || 1;
    return [rang | (GENRE.lineaire << 8) | add, col, (x, y) => ((ux(x, y) - style.x0) * vx + (uy(x, y) - style.y0) * vy) / L, NUL];
  }

  private rang(g: Degrade): number {
    const cle = g.cle();
    let r = this.rangs.get(cle);
    if (r === undefined) {
      if (this.rangs.size >= 256) {
        this.vider();
        this.rangs.clear();
      }
      r = this.rangs.size;
      this.rangs.set(cle, r);
      const { gl } = this;
      gl.activeTexture(gl.TEXTURE0 + UNITES);
      gl.bindTexture(gl.TEXTURE_2D, this.nuancier);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, g.etaler());
    }
    return r;
  }

  private unite(t: WebGLTexture): number {
    let i = this.unites.indexOf(t);
    if (i < 0) {
      if (this.unites.length >= UNITES) this.vider();
      i = this.unites.push(t) - 1;
    }
    return i;
  }

  /** Fait de la place, et change de paquet si la façon de mêler les couleurs change. */
  private place(sommets: number, indices: number, main: Main = 'commun'): void {
    const M = MODES[this.globalCompositeOperation];
    if (!M) throw new Error(`Mélange inconnu : ${this.globalCompositeOperation}`);
    if (M[0] !== this.mode || main !== this.main || this.ns + sommets > MAX_SOMMETS || this.ni + indices > MAX_INDICES) this.vider();
    this.mode = M[0];
    this.main = main;
  }

  private sommet(x: number, y: number, u: number, v: number, col: number, quoi: number): void {
    const k = this.ns++ * MOTS;
    this.F[k] = x;
    this.F[k + 1] = y;
    this.F[k + 2] = u;
    this.F[k + 3] = v;
    this.U[k + 4] = col;
    this.U[k + 5] = quoi;
  }

  private indices(a: number, b: number, c: number, d: number): void {
    const I = this.I;
    I[this.ni++] = a;
    I[this.ni++] = b;
    I[this.ni++] = c;
    I[this.ni++] = b;
    I[this.ni++] = d;
    I[this.ni++] = c;
  }

  /** Envoie le paquet. */
  vider(pochoir = false): void {
    if (!this.ni) {
      this.ns = 0;
      return;
    }
    const { gl } = this;
    // entre-temps, une surface a pu naître et prendre la place
    this.reprendre();
    gl.useProgram(this.progs[this.main]);
    const u = this.lieux[this.main];
    gl.bindVertexArray(this.vao);
    // dans une surface, la première ligne est en haut ; à l'écran, elle est en bas
    gl.uniform4f(u.cible, 2 / this.l, this.cible ? 2 / this.h : -2 / this.h, -1, this.cible ? -1 : 1);
    if (this.main === 'eau') gl.uniform1f(u.temps, this.temps);
    if (this.main === 'sol') gl.uniform4f(u.pas, ...this.pas);
    gl.uniform1f(u.echelle, this.cible?.echelle ?? 1);
    // les places libres aussi : une image restée là pourrait être celle où l'on peint
    for (let i = 0; i < UNITES; i++) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.unites[i] ?? this.bruit);
    }
    gl.activeTexture(gl.TEXTURE0 + UNITES);
    gl.bindTexture(gl.TEXTURE_2D, this.nuancier);
    gl.activeTexture(gl.TEXTURE0 + UNITES + 1);
    gl.bindTexture(gl.TEXTURE_2D, this.bruit);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.F.subarray(0, this.ns * MOTS), gl.STREAM_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.I.subarray(0, this.ni), gl.STREAM_DRAW);
    gl.enable(gl.BLEND);
    if (this.mode === 'over') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else if (this.mode === 'multiply') gl.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA);
    else if (this.mode === 'screen') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    else gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    if (this.cadre) {
      const x = Math.max(0, Math.floor(this.cadre.x0));
      const l = Math.max(0, Math.ceil(this.cadre.x1) - x);
      const y = Math.max(0, Math.floor(this.cadre.y0));
      const h = Math.max(0, Math.ceil(this.cadre.y1) - y);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x, this.cible ? y : this.h - y - h, l, h);
    } else gl.disable(gl.SCISSOR_TEST);
    if (!pochoir) {
      if (this.masque) {
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.EQUAL, 1, 255);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      } else gl.disable(gl.STENCIL_TEST);
    }
    gl.drawElements(gl.TRIANGLES, this.ni, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
    this.appels++;
    this.ns = 0;
    this.ni = 0;
    this.unites.length = 0;
  }
}

const NUL = (): number => 0;
