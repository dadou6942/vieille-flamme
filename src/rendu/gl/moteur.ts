import type { Rect } from '../../moteur/geometrie';
import { K, peindreHalo, POINT, POINT_FROID, RAYON_MAX, type CarteLumiere, type Fanal } from '../lumiere';
import type { Pinceau } from '../outils';
import { contourDe, type Contour } from './contour';
import { matiereDe, type Matiere } from './matiere';
import {
  ECHELLE_CLAIR, FEUX, FRAGMENT_AGRANDIR, FRAGMENT_CIEL, FRAGMENT_FINALE, FRAGMENT_LAMPES, FRAGMENT_LUMIERE, FRAGMENT_REDUIRE, FRAGMENT_RELIEF, FRAGMENT_SEUIL, FRAGMENT_VILLE, ONDES, UNITES, programme,
  SOMMET_PLEIN,
} from './nuances';
import { ImageGL, PinceauGL, Surface, type Texture } from './pinceau';

/** Une passe plein écran : un programme, et ses réglages retrouvés par leur nom. */
class Passe {
  private readonly prog: WebGLProgram;
  private readonly lieux = new Map<string, WebGLUniformLocation | null>();
  private unites = 0;

  constructor(private readonly gl: WebGL2RenderingContext, fragment: string) {
    this.prog = programme(gl, SOMMET_PLEIN, fragment);
  }

  prendre(): this {
    this.gl.useProgram(this.prog);
    this.unites = 0;
    return this;
  }

  private lieu(n: string): WebGLUniformLocation | null {
    let l = this.lieux.get(n);
    if (l === undefined) {
      l = this.gl.getUniformLocation(this.prog, n);
      this.lieux.set(n, l);
    }
    return l;
  }

  image(n: string, t: WebGLTexture): this {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + this.unites);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(this.lieu(n), this.unites++);
    return this;
  }

  entier(n: string, v: number): this {
    this.gl.uniform1i(this.lieu(n), v);
    return this;
  }

  v(n: string, ...v: number[]): this {
    const { gl } = this;
    const l = this.lieu(n);
    if (v.length === 1) gl.uniform1f(l, v[0]!);
    else if (v.length === 2) gl.uniform2f(l, v[0]!, v[1]!);
    else if (v.length === 3) gl.uniform3f(l, v[0]!, v[1]!, v[2]!);
    else gl.uniform4f(l, v[0]!, v[1]!, v[2]!, v[3]!);
    return this;
  }

  liste(n: string, taille: 3 | 4, v: Float32Array): this {
    if (taille === 4) this.gl.uniform4fv(this.lieu(n), v);
    else this.gl.uniform3fv(this.lieu(n), v);
    return this;
  }

  /** `ajouter` : par-dessus ce qui y est déjà. Sinon on efface d'abord : la carte n'a pas à relire l'image d'avant. */
  peindre(cible: WebGLFramebuffer | null, l: number, h: number, ajouter = false): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, cible);
    gl.viewport(0, 0, l, h);
    if (!ajouter) gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

const AMBRE_FEU = [1, 0.72, 0.36] as const;
const FROID_FEU = [0.55, 0.76, 1] as const;

/** Clarté à partir de laquelle une couleur déborde. */
const SEUIL = 0.36;

interface Feu { x: number; y: number; z: number; r: number; force: number; froid: boolean }

/** La carte de lumière, tenue par la carte graphique. Elle garde aussi la place de chaque lampe : le relief en a besoin. */
class LumiereGL implements CarteLumiere {
  surface: Surface | null = null;
  gx = 0;
  gy = 0;
  readonly nuit: [number, number, number] = [0, 0, 0];
  feux: Feu[] = [];
  /** Même grille que la carte : la clarté adoucie, d'où elle vient, et la brume. */
  lampes: Surface | null = null;
  private readonly tampon: Surface;

  constructor(private readonly m: MoteurGL) {
    this.tampon = m.surface(RAYON_MAX * 2 * K, RAYON_MAX * 2 * K);
  }

  ouvrir(gx: number, gy: number, l: number, h: number, ambiance: readonly [number, number, number]): void {
    const w = Math.ceil(l * K) + 2;
    const hh = Math.ceil(h * K) + 2;
    if (this.surface?.width !== w || this.surface.height !== hh) {
      this.m.jeter(this.surface);
      this.surface = this.m.surface(w, hh);
      this.m.jeter(this.lampes);
      this.lampes = this.m.surface(w, hh, 3);
    }
    this.gx = Math.floor(gx * K) / K;
    this.gy = Math.floor(gy * K) / K;
    this.feux = [];
    for (let i = 0; i < 3; i++) this.nuit[i] = ambiance[i]! / 255;
    this.m.pinceau.viser(this.surface);
    this.m.pinceau.effacer(...this.nuit, 1);
  }

  private peindre(cible: Surface, x: number, y: number, r: number, murs: readonly Rect[]): void {
    const c = this.m.pinceau;
    c.viser(cible);
    c.effacer(0, 0, 0, 0);
    peindreHalo(c, cible.width, x, y, r, murs);
  }

  halo(x: number, y: number, r: number, murs: readonly Rect[], force = 1): void {
    const t = this.tampon.width;
    this.peindre(this.tampon, x, y, Math.min(r, RAYON_MAX), murs);
    const c = this.m.pinceau;
    c.viser(this.surface);
    c.globalAlpha = force;
    c.drawImage(this.tampon, (x - this.gx) * K - t / 2, (y - this.gy) * K - t / 2);
    c.globalAlpha = 1;
    this.feux.push({ x, y, z: 34, r: r * 1.12, force: force * 1.3, froid: false });
  }

  cuire(x: number, y: number, r: number, murs: readonly Rect[]): Fanal {
    const taille = Math.ceil(r * 2 * K);
    const s = this.m.surface(taille, taille);
    this.peindre(s, x, y, r, murs);
    this.m.pinceau.viser(this.surface);
    return { toile: s, taille, x, y };
  }

  oublier(f: Fanal): void {
    if (f.toile instanceof Surface) this.m.jeter(f.toile);
  }

  fanal(f: Fanal, force: number, echelle = 1): void {
    const t = f.taille * echelle;
    const c = this.m.pinceau;
    c.globalAlpha = Math.min(1, force);
    c.drawImage(f.toile as Surface, (f.x - this.gx) * K - t / 2, (f.y - this.gy) * K - t / 2, t, t);
    c.globalAlpha = 1;
    this.feux.push({ x: f.x, y: f.y, z: 62, r: (t / K / 2) * 1.12, force, froid: false });
  }

  point(x: number, y: number, r: number, force: number, froid = false): void {
    if (force <= 0.01) return;
    const c = this.m.pinceau;
    c.globalAlpha = Math.min(1, force);
    c.drawImage(froid ? POINT_FROID : POINT, (x - r - this.gx) * K, (y - r - this.gy) * K, r * 2 * K, r * 2 * K);
    c.globalAlpha = 1;
    this.feux.push({ x, y, z: 18, r, force: force * 0.8, froid });
  }
}

/** L'air d'un lieu : sa brume, l'eau sur ses pierres, la couleur de ses ombres. */
export interface Climat {
  brume: number;
  teinteBrume: readonly [number, number, number];
  mouille: number;
  ombres: readonly [number, number, number];
  clairs: readonly [number, number, number];
}

/** Ce que le ciel et l'eau doivent savoir de la ville, en pixels de l'écran. */
export interface Panorama {
  eau: number;
  unite: number;
  soleil: readonly [x: number, y: number, r: number];
  chaud: number;
  jour: number;
  eclat: number;
}

interface Onde { x: number; y: number; r: number; t: number; duree: number; force: number }

/** Une carte graphique imitée par le processeur : le canevas ira plus vite. On le demande sur une toile à part, que rien ne retient. */
function emulee(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return true;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const nom = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(nom);
}

/** Une image de bruit qui se raccorde : pente (rouge, vert), hauteur (bleu), grain (alpha). */
function bruiter(): Uint8Array {
  const N = 256;
  const H = new Float32Array(N * N);
  let graine = 77123;
  const alea = (): number => ((graine = (Math.imul(graine, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
  let poids = 0;
  for (const [n, k] of [[4, 1], [8, 0.62], [16, 0.38], [32, 0.2], [64, 0.1]] as const) {
    const g = Float32Array.from({ length: n * n }, alea);
    poids += k;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = (x * n) / N;
      const fy = (y * n) / N;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const u = (fx - x0) ** 2 * (3 - 2 * (fx - x0));
      const v = (fy - y0) ** 2 * (3 - 2 * (fy - y0));
      const x1 = (x0 + 1) % n;
      const y1 = (y0 + 1) % n;
      H[y * N + x]! += k * ((g[y0 * n + x0]! * (1 - u) + g[y0 * n + x1]! * u) * (1 - v) + (g[y1 * n + x0]! * (1 - u) + g[y1 * n + x1]! * u) * v);
    }
  }
  const t = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    const dx = H[y * N + ((x + 2) % N)]! - H[y * N + ((x + N - 2) % N)]!;
    const dy = H[((y + 2) % N) * N + x]! - H[((y + N - 2) % N) * N + x]!;
    t[i * 4] = Math.max(0, Math.min(255, 128 + dx * 620));
    t[i * 4 + 1] = Math.max(0, Math.min(255, 128 + dy * 620));
    t[i * 4 + 2] = Math.max(0, Math.min(255, (H[i]! / poids) * 255));
    t[i * 4 + 3] = alea() * 255;
  }
  return t;
}

/** Au-delà (en pixels), on ne cherche pas le contour d'une image : c'est un sol ou un mur, elle est pleine. */
const GRANDE = 1e6;

/** Le moteur d'image : la scène et son relief, puis la lumière, puis ce qui brille, puis l'image finie. */
export class MoteurGL {
  pinceau!: PinceauGL;
  lumiere!: LumiereGL;
  /** Change quand la carte graphique a tout oublié : ce qui était cuit est à refaire. */
  generation = 0;
  perdu = false;
  /** 2 : tout. 1 : halos plus courts. 0 : ni brume ni halos. */
  richesse = 2;
  temps = 0;

  private textures = new WeakMap<HTMLCanvasElement, Texture>();
  /** Le contour de chaque dessin, gardé même si la carte oublie tout. `null` : à peindre en entier. */
  private readonly contours = new WeakMap<HTMLCanvasElement, Contour | null>();
  private bruit!: WebGLTexture;
  private scene: Surface | null = null;
  private claire: Surface | null = null;
  private halos: Surface[] = [];
  /** Le ciel de la ville, et ce qu'il montrait. */
  private ciel: Surface | null = null;
  private cielVu: number[] = [];
  private passes!: Record<'relief' | 'lampes' | 'lumiere' | 'seuil' | 'reduire' | 'agrandir' | 'finale' | 'ciel' | 'ville', Passe>;
  private maximum = 4096;
  private vide!: WebGLVertexArrayObject;
  private ondes: Onde[] = [];
  private vivants = new Map<string, { brut: Surface; pret: ImageGL; tampon: WebGLFramebuffer }>();
  private w = 1;
  private h = 1;
  private vue = { gx: 0, gy: 0, l: 1, h: 1 };
  /** Pour la mesure seulement : le temps de chaque étape, en faisant attendre la carte à chacune. */
  chrono: Map<string, number> | null = null;
  private depuis = 0;

  private constructor(private readonly gl: WebGL2RenderingContext, toile: HTMLCanvasElement) {
    toile.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.perdu = true;
    });
    toile.addEventListener('webglcontextrestored', () => {
      this.naitre();
      this.perdu = false;
    });
    this.naitre();
  }

  /** `force` : même si la machine peine à l'émuler. Sans carte graphique, `null` : le canevas fera l'affaire. */
  static ouvrir(toile: HTMLCanvasElement, force = false): MoteurGL | null {
    try {
      if (!force && emulee()) return null;
      const gl = toile.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
      return gl ? new MoteurGL(gl, toile) : null;
    } catch (e) {
      console.warn('Carte graphique inutilisable', e);
      return null;
    }
  }

  private naitre(): void {
    const { gl } = this;
    this.generation++;
    this.maximum = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    this.textures = new WeakMap();
    this.vivants.clear();
    this.scene = this.claire = this.ciel = null;
    this.halos = [];
    this.vide = gl.createVertexArray()!;
    this.bruit = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.bruit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, bruiter());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    this.passes = {
      relief: new Passe(gl, FRAGMENT_RELIEF), lampes: new Passe(gl, FRAGMENT_LAMPES), lumiere: new Passe(gl, FRAGMENT_LUMIERE), seuil: new Passe(gl, FRAGMENT_SEUIL),
      reduire: new Passe(gl, FRAGMENT_REDUIRE), agrandir: new Passe(gl, FRAGMENT_AGRANDIR), finale: new Passe(gl, FRAGMENT_FINALE),
      ciel: new Passe(gl, FRAGMENT_CIEL), ville: new Passe(gl, FRAGMENT_VILLE),
    };
    this.pinceau = new PinceauGL(gl, (s) => this.texture(s), this.bruit);
    this.lumiere = new LumiereGL(this);
    this.dimensionner(this.w, this.h);
  }

  dimensionner(w: number, h: number): void {
    this.w = w;
    this.h = h;
    if (w < 2) return;
    this.jeter(this.scene);
    this.jeter(this.claire);
    this.jeter(this.ciel);
    this.ciel = null;
    for (const s of this.halos) this.jeter(s);
    this.scene = this.surface(w, h, 2);
    this.claire = this.surface(w, h, 1, true);
    this.claire.echelle = ECHELLE_CLAIR;
    this.halos = [];
    // ce qui déborde est flou : un seizième des pixels lui suffit
    for (let i = 2; i <= 6; i++) {
      const s = this.surface(Math.max(4, w >> i), Math.max(4, h >> i), 1, true);
      this.halos.push(s);
      if (Math.min(s.width, s.height) < 16) break;
    }
  }

  // ───────────────────────── images ─────────────────────────

  /** `fin` : dix bits par couleur, pour que les dégradés sombres restent lisses. */
  private nouvelle(l: number, h: number, fin = false): WebGLTexture {
    const { gl } = this;
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, fin ? gl.RGB10_A2 : gl.RGBA8, Math.max(1, l), Math.max(1, h));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return t;
  }

  /** `nb` images d'un coup : une seule, une scène et son relief, ou les trois cartes des lampes. `fin` : la première a dix bits par couleur. */
  surface(l: number, h: number, nb: 1 | 2 | 3 = 1, fin = false): Surface {
    const { gl } = this;
    const L = Math.ceil(l);
    const H = Math.ceil(h);
    const textures = Array.from({ length: nb }, (_, i) => this.nouvelle(L, H, fin && !i));
    const tampon = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, tampon);
    textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return new Surface(textures[0]!, tampon, L, H, nb, textures[1] ?? null, textures[2] ?? null);
  }

  jeter(s: Surface | null): void {
    if (!s) return;
    const { gl } = this;
    gl.deleteFramebuffer(s.tampon);
    gl.deleteTexture(s.tex);
    if (s.relief) gl.deleteTexture(s.relief);
    if (s.tierce) gl.deleteTexture(s.tierce);
    if (s.pochoir) gl.deleteRenderbuffer(s.pochoir);
  }

  private texture(toile: HTMLCanvasElement): Texture {
    let t = this.textures.get(toile);
    if (t) return t;
    const { gl } = this;
    const brute = this.nouvelle(toile.width, toile.height);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, toile);
    const m = matiereDe(toile);
    if (m && toile.width * 2 + 4 <= this.maximum) {
      const tampon = gl.createFramebuffer()!;
      const double = this.nouvelle(toile.width * 2 + 4, toile.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, tampon);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, double, 0);
      this.cuire(brute, toile.width, toile.height, m, tampon);
      gl.deleteFramebuffer(tampon);
      gl.deleteTexture(brute);
      t = { tex: double, u: toile.width / (toile.width * 2 + 4), v: 1, relief: true };
      this.pinceau.reprendre();
    } else t = { tex: brute, u: 1, v: 1, relief: false };
    if (m?.genre !== 'pierre' && toile.width * toile.height <= GRANDE) {
      let forme = this.contours.get(toile);
      if (forme === undefined) {
        forme = contourDe(toile.getContext('2d')!.getImageData(0, 0, toile.width, toile.height).data, toile.width, toile.height);
        this.contours.set(toile, forme);
      }
      if (forme) t.contour = forme;
    }
    this.textures.set(toile, t);
    return t;
  }

  /** Ces toiles ont changé, ou ne serviront plus. */
  oublier(toiles: Iterable<HTMLCanvasElement>): void {
    for (const t of toiles) {
      this.contours.delete(t);
      const x = this.textures.get(t);
      if (!x) continue;
      this.gl.deleteTexture(x.tex);
      this.textures.delete(t);
    }
  }

  /** Cette image servira : la carte l'a, et son relief avec, avant qu'on en ait besoin. */
  envoyer(toile: HTMLCanvasElement): void {
    this.texture(toile);
  }

  connait(toile: HTMLCanvasElement): boolean {
    return this.textures.has(toile);
  }

  /**
   * La carte ne prépare un programme qu'à son premier usage, pour chaque sorte de cible et chaque mélange : la première eau, le premier
   * mur derrière une lampe, le premier jour accrochaient l'image. On joue donc tout une fois d'avance. Chaque tâche précède une image
   * qui la recouvre aussitôt : rien ne s'en voit.
   */
  essais(climat: Climat): (() => void)[] {
    const c = this.pinceau;
    const L = this.lumiere;
    // autant d'images que le pinceau peut en tenir d'un coup
    const images = Array.from({ length: UNITES }, () => {
      const t = document.createElement('canvas');
      t.width = t.height = 4;
      return t;
    });
    const poser = (): void => {
      c.fillStyle = '#000';
      c.fillRect(1, 1, 4, 4);
      for (const t of images) c.drawImage(t, 1, 1, 4, 4);
      c.vider();
    };
    const petite = (nb: 1 | 2, suite: () => void) => (): void => {
      const s = this.surface(8, 8, nb);
      c.viser(s);
      poser();
      suite();
      c.vider();
      c.viser(null);
      this.jeter(s);
    };
    const eclairee = (): void => {
      this.tableau(300, 650);
      L.ouvrir(0, 0, 300, 650, [40, 50, 90]);
      L.halo(150, 300, 120, [{ x: 170, y: 250, l: 40, h: 40 }]);
      L.point(80, 80, 30, 0.5);
      this.eclairer(climat);
    };
    return [
      // le héros et les halos ; un halo est rogné par les murs
      petite(1, () => {
        c.globalCompositeOperation = 'destination-out';
        poser();
      }),
      // l'eau qui monte, découpée au ras des quais
      petite(2, () => {
        c.beginPath();
        c.arc(4, 4, 3, 0, 6.28);
        c.clip();
        poser();
        c.eau(1, 1, 4, 4);
      }),
      () => {
        this.tableau(300, 650);
        poser();
        c.eau(1, 1, 4, 4);
        c.sol(images[0]!, images[1]!, [{ x: 1, y: 1, l: 4, h: 4 }], 4, 4, 4);
      },
      () => {
        eclairee();
        poser();
        c.globalCompositeOperation = 'screen'; // le jour qui se lève
        poser();
      },
      () => {
        eclairee();
        this.finir(climat, 0);
        poser();
      },
    ];
  }

  private neutre(): void {
    const { gl } = this;
    gl.bindVertexArray(this.vide);
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.STENCIL_TEST);
  }

  private cuire(source: WebGLTexture, l: number, h: number, m: Matiere, tampon: WebGLFramebuffer): void {
    this.neutre();
    const pans = m.pans ?? [];
    const p = this.passes.relief.prendre().image('uImage', source).v('uPas', 1 / l, 1 / h).v('uTaille', l, h)
      .entier('uGenre', m.genre === 'pierre' ? 1 : m.genre === 'corps' ? 2 : 3).v('uEchelle', m.echelle).v('uForce', m.force ?? 3.2)
      .v('uLustre', m.lustre ?? 0.5).entier('uRaccord', m.raccord ? 1 : 0).entier('uNbPans', Math.min(6, pans.length));
    if (pans.length) {
      const R = new Float32Array(24);
      const P = new Float32Array(18);
      pans.slice(0, 6).forEach((q, i) => {
        R.set([q.x0, q.y0, q.x1, q.y1], i * 4);
        P.set([q.px, q.py, q.lustre], i * 3);
      });
      p.liste('uPans', 4, R).liste('uPentes', 3, P);
    }
    p.peindre(tampon, l * 2 + 4, h);
  }

  /**
   * Quelqu'un qui bouge à chaque image, et qui doit pourtant prendre la lumière : on le peint à part, on relève son relief,
   * et on rend une image à poser dans la scène. À faire avant de commencer la scène.
   */
  vivant(nom: string, l: number, h: number, res: number, dessin: (c: Pinceau) => void): ImageGL {
    const { gl } = this;
    const W = Math.ceil(l * res);
    const H = Math.ceil(h * res);
    let v = this.vivants.get(nom);
    if (v && (v.brut.width !== W || v.brut.height !== H)) {
      // la finesse a changé : à l'ancienne taille, il sortirait trop petit, décalé, ou pas du tout
      this.jeter(v.brut);
      gl.deleteFramebuffer(v.tampon);
      gl.deleteTexture(v.pret.texture.tex);
      v = undefined;
    }
    if (!v) {
      const tampon = gl.createFramebuffer()!;
      const tex = this.nouvelle(W * 2 + 4, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, tampon);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      v = { brut: this.surface(W, H), tampon, pret: new ImageGL({ tex, u: W / (W * 2 + 4), v: 1, relief: true }, W, H) };
      this.vivants.set(nom, v);
    }
    const c = this.pinceau;
    c.viser(v.brut);
    c.effacer(0, 0, 0, 0);
    c.scale(res, res);
    dessin(c);
    c.vider();
    this.cuire(v.brut.tex, W, H, { genre: 'corps', echelle: res }, v.tampon);
    return v.pret;
  }

  // ───────────────────────── une image ─────────────────────────

  /** Fin d'une étape, pour la mesure : la carte termine tout ce qu'on lui a confié, puis on lit l'heure. */
  etape(nom: string): void {
    if (!this.chrono) return;
    const { gl } = this;
    this.pinceau.vider();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const t = performance.now();
    if (nom) this.chrono.set(nom, (this.chrono.get(nom) ?? 0) + t - this.depuis);
    this.depuis = t;
  }

  /** La scène commence. */
  commencer(gx: number, gy: number, l: number, h: number): Pinceau {
    this.vue = { gx, gy, l, h };
    if (this.ciel) {
      this.jeter(this.ciel);
      this.ciel = null;
    }
    this.pinceau.temps = this.temps;
    this.pinceau.appels = 0;
    this.pinceau.viser(this.scene);
    this.pinceau.effacer(0.04, 0.05, 0.1, 1);
    return this.pinceau;
  }

  /** La ville, sur un ciel encore vide. */
  tableau(l: number, h: number): Pinceau {
    this.vue = { gx: 0, gy: 0, l, h };
    this.pinceau.temps = this.temps;
    this.pinceau.appels = 0;
    this.pinceau.viser(this.scene);
    this.pinceau.effacer(0, 0, 0, 0);
    return this.pinceau;
  }

  /** Pose le ciel derrière elle, et l'eau devant. Ce qu'on peint ensuite est au premier plan. */
  refleter(v: Panorama): Pinceau {
    const c = this.pinceau;
    c.vider();
    this.neutre();
    this.repeindreCiel(v);
    this.passes.ville.prendre().image('uScene', this.scene!.tex).image('uCiel', this.ciel!.tex).image('uBruit', this.bruit).v('uTaille', this.w, this.h).v('uTemps', this.temps)
      .v('uEau', v.eau).v('uUnite', v.unite).v('uJour', v.jour).v('uEclat', v.eclat)
      .peindre(this.claire!.tampon, this.w, this.h);
    c.viser(this.claire);
    return c;
  }

  /** Les nuages avancent d'un ou deux pixels par seconde : le ciel ne se repeint que six fois dans ce temps, ou quand le cadre bouge. */
  private repeindreCiel(v: Panorama): void {
    const vu = [v.eau, v.unite * 200, ...v.soleil, v.chaud * 100, v.jour * 200];
    const change = vu.some((x, i) => Math.abs(x - (this.cielVu[i] ?? 1e9)) > 0.3);
    if (this.ciel && !change && Math.abs(this.temps - this.cielVu[vu.length]!) < 1 / 6) return;
    this.ciel ??= this.surface(this.w, this.h, 1, true);
    this.cielVu = [...vu, this.temps];
    this.passes.ciel.prendre().image('uBruit', this.bruit).v('uTaille', this.w, this.h).v('uTemps', this.temps)
      .v('uEau', v.eau).v('uUnite', v.unite).v('uSoleil', ...v.soleil).v('uChaud', v.chaud).v('uJour', v.jour)
      .peindre(this.ciel.tampon, this.w, this.h);
  }

  /** Prend la scène dans la lumière. Ce qu'on peint ensuite brille par soi-même. */
  eclairer(climat: Climat): Pinceau {
    const c = this.pinceau;
    const L = this.lumiere;
    const S = L.surface!;
    const { gx, gy, l, h } = this.vue;
    c.vider();
    const cx = gx + l / 2;
    const cy = gy + h / 2;
    const score = (f: Feu): number => (f.force * f.r) / (60 + Math.hypot(f.x - cx, f.y - cy));
    const feux = L.feux.filter((f) => f.x > gx - f.r && f.x < gx + l + f.r && f.y > gy - f.r && f.y < gy + h + f.r).sort((a, b) => score(b) - score(a)).slice(0, this.richesse ? FEUX : 5);
    const F = new Float32Array(FEUX * 4);
    const T = new Float32Array(FEUX * 4);
    feux.forEach((f, i) => {
      F.set([f.x, f.y, f.z, f.r], i * 4);
      T.set([...(f.froid ? FROID_FEU : AMBRE_FEU), f.force], i * 4);
    });
    this.neutre();
    const lune = [-0.54, -0.48, 0.691] as const;
    const rase = Math.hypot(lune[0], lune[1], lune[2] + 1);
    const petit = L.lampes!;
    this.passes.lampes.prendre().image('uCarte', S.tex).image('uBruit', this.bruit)
      .v('uMonde', L.gx, L.gy, S.width / K, S.height / K).v('uPasCarte', 1 / S.width, 1 / S.height).v('uNuit', ...L.nuit).v('uTemps', this.temps)
      .v('uBrume', this.richesse ? climat.brume : 0).entier('uNb', feux.length).liste('uFeux', 4, F).liste('uTeintes', 4, T)
      .peindre(petit.tampon, petit.width, petit.height);
    this.etape('lampes');
    this.passes.lumiere.prendre()
      .image('uScene', this.scene!.tex).image('uRelief', this.scene!.relief!).image('uClarte', petit.tex).image('uSens', petit.relief!).image('uPart', petit.tierce!).image('uBruit', this.bruit)
      .v('uVue', gx, gy, l, h).v('uCadre', ((gx - L.gx) * K) / S.width, ((gy - L.gy) * K) / S.height, (l * K) / S.width, (h * K) / S.height)
      .v('uNuit', ...L.nuit).v('uLune', ...lune).v('uRase', lune[0] / rase, lune[1] / rase, (lune[2] + 1) / rase).v('uTemps', this.temps)
      .v('uTeinteBrume', ...climat.teinteBrume).v('uMouille', climat.mouille).v('uChaud', ...AMBRE_FEU).v('uFroid', ...FROID_FEU)
      .entier('uNb', feux.length).liste('uFeux', 4, F).liste('uTeintes', 4, T)
      .peindre(this.claire!.tampon, this.w, this.h);
    this.etape('lumière');
    c.viser(this.claire);
    return c;
  }

  /**
   * Les lueurs débordent, l'image est étalonnée et posée à l'écran. Ce qu'on peint ensuite reste net.
   * `eclair` : une lumière d'ambre sur toute l'image. `rouge` : ce qui monte au bord quand on est touché.
   */
  finir(climat: Climat, dt: number, cadre = 0.42, eclair = 0, rouge = 0): Pinceau {
    const c = this.pinceau;
    c.vider();
    this.neutre();
    const { gl } = this;
    const { reduire, agrandir, seuil, finale } = this.passes;
    const claire = this.claire!;
    const n = this.richesse === 2 ? this.halos.length : this.richesse ? 3 : 0;
    if (n) {
      seuil.prendre().image('uImage', claire.tex).v('uPas', 1 / claire.width, 1 / claire.height).v('uSeuil', SEUIL).peindre(this.halos[0]!.tampon, this.halos[0]!.width, this.halos[0]!.height);
      for (let i = 1; i < n; i++) {
        const a = this.halos[i - 1]!;
        reduire.prendre().image('uImage', a.tex).v('uPas', 0.75 / a.width, 0.75 / a.height).peindre(this.halos[i]!.tampon, this.halos[i]!.width, this.halos[i]!.height);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = n - 1; i > 0; i--) {
        const a = this.halos[i]!;
        agrandir.prendre().image('uImage', a.tex).v('uPas', 0.5 / a.width, 0.5 / a.height).v('uForce', 0.86).peindre(this.halos[i - 1]!.tampon, this.halos[i - 1]!.width, this.halos[i - 1]!.height, true);
      }
      gl.disable(gl.BLEND);
    }
    this.etape('halos');
    for (const o of this.ondes) o.t += dt;
    this.ondes = this.ondes.filter((o) => o.t < o.duree);
    const s = this.w / this.vue.l;
    const O = new Float32Array(ONDES * 4);
    this.ondes.slice(-ONDES).forEach((o, i) => {
      const t = o.t / o.duree;
      O.set([(o.x - this.vue.gx) * s, (o.y - this.vue.gy) * s, o.r * s * (1 - (1 - t) ** 2.4), o.force * s * (1 - t) ** 1.5], i * 4);
    });
    finale.prendre().image('uImage', claire.tex).image('uHalo', (n ? this.halos[0]! : claire).tex).image('uBruit', this.bruit)
      .v('uTaille', this.w, this.h).v('uTemps', this.temps % 10).v('uDebord', n ? 0.34 : 0).v('uSeuil', SEUIL).v('uCadre', cadre).v('uGrain', 0.028)
      .v('uOmbres', ...climat.ombres).v('uClairs', ...climat.clairs).entier('uNb', Math.min(ONDES, this.ondes.length)).liste('uOndes', 4, O).v('uEclair', eclair).v('uRouge', rouge)
      .peindre(null, this.w, this.h);
    this.etape('finale');
    c.viser(null);
    return c;
  }

  /** Une onde de choc : l'image se courbe à son passage. */
  onde(x: number, y: number, r: number, duree: number, force: number): void {
    this.ondes.push({ x, y, r, t: 0, duree, force });
  }

  calmer(): void {
    this.ondes = [];
  }
}
