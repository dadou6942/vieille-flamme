/** Textures différentes dans un même paquet. */
export const UNITES = 8;
/** Lampes prises en compte pour le relief : les plus proches, les plus fortes. */
export const FEUX = 12;
/** L'image claire est gardée plus sombre qu'à l'écran : ce qui brille a de la marge avant de brûler. */
export const ECHELLE_CLAIR = 0.5;
/** Ondes de choc qui courbent l'image. */
export const ONDES = 4;

export function programme(gl: WebGL2RenderingContext, sommet: string, fragment: string): WebGLProgram {
  const p = gl.createProgram()!;
  for (const [genre, texte] of [[gl.VERTEX_SHADER, sommet], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(genre)!;
    gl.shaderSource(s, texte.trim());
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'nuanceur');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'programme');
  return p;
}

const TETE = `#version 300 es
precision highp float;
precision highp int;
`;

export const SOMMET_PINCEAU = `${TETE}
layout(location=0) in vec2 aOu;
layout(location=1) in vec2 aUv;
layout(location=2) in vec4 aTeinte;
layout(location=3) in uvec4 aQuoi;
uniform vec4 uCible;
out vec2 uv;
out vec4 teinte;
flat out uvec4 quoi;
void main() {
  uv = aUv;
  teinte = aTeinte;
  quoi = aQuoi;
  gl_Position = vec4(aOu * uCible.xy + uCible.zw, 0., 1.);
}`;

/**
 * Le relief, en trois nombres : la pente (x, y), puis la matière.
 * Matière de 0 à 0,5 : de la pierre, plus ou moins luisante, jusqu'à l'eau. Au-delà : un corps, dont le bord accroche la lumière.
 */
export const FRAGMENT_PINCEAU = `${TETE}
in vec2 uv;
in vec4 teinte;
flat in uvec4 quoi;
${Array.from({ length: UNITES }, (_, i) => `uniform sampler2D T${i};`).join('\n')}
uniform sampler2D uNuancier;
uniform sampler2D uBruit;
uniform float uTemps;
uniform float uEchelle;
layout(location=0) out vec4 couleur;
layout(location=1) out vec4 relief;
vec4 lire(uint n, vec2 p) {
${Array.from({ length: UNITES }, (_, i) => `  if (n == ${i}u) return textureLod(T${i}, p, 0.);`).join('\n')}
  return vec4(0.);
}
void main() {
  vec4 t;
  relief = vec4(0.);
  uint g = quoi.y;
  if (g == 0u) {
    t = lire(quoi.x, uv) * teinte;
    if (quoi.w == 1u) relief = vec4(lire(quoi.x, uv + vec2(.5, 0.)).rgb * t.a, t.a);
  } else if (g == 1u) t = teinte;
  else if (g == 2u) t = teinte * clamp(uv.y - abs(uv.x), 0., 1.);
  else if (g == 3u) t = texture(uNuancier, vec2(uv.x * (255. / 256.) + .5 / 256., (float(quoi.x) + .5) / 256.)) * teinte;
  else if (g == 4u) t = texture(uNuancier, vec2(min(1., length(uv)) * (255. / 256.) + .5 / 256., (float(quoi.x) + .5) / 256.)) * teinte;
  else if (g == 6u) {
    // une ombre qui se consume : le feu monte, ronge au hasard, et laisse un bord de braise
    vec4 i = lire(quoi.x, uv);
    vec2 p = uv * vec2(quoi.w == 1u ? 2. : 1., 1.) * teinte.b * 1.9 + teinte.g * vec2(7.3, 3.1);
    float n = texture(uBruit, p).z * .55 + texture(uBruit, p * 3.1).z * .45;
    n = clamp((n - .5) * 2.4 + .5, 0., 1.);
    float reste = n * .5 + (1. - uv.y) * .5 - teinte.r * 1.16 + .08;
    float la = smoothstep(0., .02, reste) * i.a * teinte.a;
    float braise = la * smoothstep(.17, .0, reste) * smoothstep(0., .12, teinte.r) * 1.9;
    if (quoi.z == 1u) t = vec4(mix(vec3(1., .3, .06), vec3(1., .86, .5), smoothstep(.07, .01, reste)) * braise, braise);
    else {
      t = vec4(i.rgb * la / max(i.a, .001), la);
      if (quoi.w == 1u) relief = vec4(lire(quoi.x, uv + vec2(.5, 0.)).rgb * la, la);
    }
  } else {
    // l'eau : une houle lente, et ses lignes de niveau gravées au burin, qui se rompent et se reforment
    vec2 p = uv * vec2(.42, 1.5);
    vec4 a = texture(uBruit, p * .0021 + uTemps * vec2(.0036, .0016));
    vec4 b = texture(uBruit, p * .0052 - uTemps * vec2(.0052, -.0022));
    vec4 d = texture(uBruit, uv * .0016 + uTemps * vec2(-.002, .003));
    float h = (a.z * .66 + b.z * .34) * 13. + uTemps * .05;
    float ligne = abs(fract(h) - .5) / max(fwidth(h), .0001);
    float trait = (1. - smoothstep(.35, 1.25, ligne)) * smoothstep(.5, .62, d.z * .55 + b.z * .45);
    float creux = smoothstep(.34, .66, a.z);
    t = vec4(mix(mix(vec3(.12, .25, .34), vec3(.23, .43, .51), creux), vec3(.78, .92, .95), trait * .62), 1.) * teinte;
    relief = vec4(clamp((a.xy + b.xy * .7 - .85) * .34 + .5, 0., 1.), .48, 1.) * t.a;
  }
  couleur = vec4(t.rgb * uEchelle, t.a * (1. - float(quoi.z)));
}`;

export const SOMMET_PLEIN = `${TETE}
out vec2 uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  uv = p;
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

/**
 * Lit un dessin à l'encre et en tire son relief : à gauche l'image, à droite sa pente et sa matière.
 * uGenre 1 : la pierre — les traits sombres sont des creux. 2 : un corps — il s'arrondit vers ses bords. 3 : une flaque.
 */
export const FRAGMENT_RELIEF = `${TETE}
in vec2 uv;
uniform sampler2D uImage;
uniform vec2 uPas;       // un texel de l'image
uniform vec2 uTaille;    // l'image, en texels
uniform int uGenre;
uniform float uEchelle;  // texels par unité du monde
uniform float uForce;
uniform float uLustre;
uniform bool uRaccord;   // le motif se répète
uniform vec4 uPans[6];   // des pans entiers : x0, y0, x1, y1 en part de l'image
uniform vec3 uPentes[6]; // leur pente, et leur lustre
uniform int uNbPans;
out vec4 c;
vec4 lire(vec2 p) { return textureLod(uImage, uRaccord ? fract(p) : clamp(p, uPas * .5, 1. - uPas * .5), 0.); }
float haut(vec2 p) {
  vec4 t = lire(p);
  if (uGenre == 2) return smoothstep(.55, .95, t.a);
  float l = dot(t.rgb, vec3(.3, .55, .15));
  return smoothstep(.02, .62, l) + (1. - t.a) * .4;
}
void main() {
  float W = uTaille.x * 2. + 4.;
  float x = uv.x * W;
  // un pixel de raccord de chaque côté : le filtrage ne mélange pas l'image et son relief
  bool droite = x >= W * .5 - 1.;
  float lx = droite ? x - W * .5 : x;
  vec2 p = vec2(lx / uTaille.x, uv.y);
  if (!droite) { c = lire(p); return; }
  vec4 ici = lire(p);
  vec2 g = vec2(0.);
  float poids = 0., cavite = 0.;
  float R = (uGenre == 2 ? 6.5 : 2.6) * uEchelle;
  for (int i = 0; i < 16; i++) {
    float a = float(i) * .39269908;
    vec2 d = vec2(cos(a), sin(a));
    for (int k = 1; k <= 3; k++) {
      float r = R * float(k) / 3.;
      float w = 1. / float(k);
      float h = haut(p + d * r * uPas);
      g -= d * h * w;
      cavite += h * w;
      poids += w;
    }
  }
  g /= poids; cavite /= poids;
  vec2 pente = g * uForce;
  float matiere;
  if (uGenre == 2) {
    float bord = clamp(length(g) * 3.4, 0., 1.);
    matiere = .5 + .5 * bord * smoothstep(.55, .95, ici.a);
    pente = length(g) > 1e-4 ? normalize(g) * min(1., length(g) * 3.4) : vec2(0.);
  } else if (uGenre == 3) {
    pente = vec2(0.); matiere = .46;
  } else {
    float lustre = uLustre;
    for (int i = 0; i < uNbPans; i++) {
      vec4 r = uPans[i];
      if (p.x >= r.x && p.y >= r.y && p.x < r.z && p.y < r.w) { pente += uPentes[i].xy; lustre = uPentes[i].z; }
    }
    // les pierres hautes luisent, les joints restent mats
    matiere = .42 * lustre * smoothstep(.45, .8, haut(p)) * smoothstep(.35, .8, cavite);
  }
  c = vec4(clamp(pente * .5 + .5, 0., 1.), matiere, 1.);
}`;

/** La scène d'encre et de pierre, prise dans la lumière. */
export const FRAGMENT_LUMIERE = `${TETE}
#define CLAIR ${ECHELLE_CLAIR.toFixed(3)}
in vec2 uv;
uniform sampler2D uScene;
uniform sampler2D uRelief;
uniform sampler2D uCarte;
uniform sampler2D uBruit;
uniform vec4 uVue;       // coin et taille de la fenêtre, en unités du monde
uniform vec4 uCadre;     // où tombe la fenêtre dans la carte de lumière : décalage, étendue
uniform vec2 uPasCarte;
uniform vec3 uNuit;
uniform vec3 uLune;      // d'où vient la lune
uniform float uTemps;
uniform float uBrume;
uniform vec3 uTeinteBrume;
uniform float uMouille;
uniform int uNb;
uniform vec4 uFeux[${FEUX}];    // x, y, hauteur, rayon
uniform vec4 uTeintes[${FEUX}]; // couleur, force
out vec4 c;
vec3 carte(vec2 p) {
  vec2 d = uPasCarte * .75;
  return (textureLod(uCarte, p, 0.).rgb * 2. + textureLod(uCarte, p + d, 0.).rgb + textureLod(uCarte, p - d, 0.).rgb
    + textureLod(uCarte, p + vec2(d.x, -d.y), 0.).rgb + textureLod(uCarte, p + vec2(-d.x, d.y), 0.).rgb) / 6.;
}
void main() {
  vec4 a = textureLod(uScene, uv, 0.);
  vec3 r = textureLod(uRelief, uv, 0.).rgb;
  vec2 monde = uVue.xy + uv * uVue.zw;
  vec3 lum = carte(uCadre.xy + uv * uCadre.zw);
  float corps = max(0., r.b - .5) * 2.;
  float lustre = r.b < .5 ? r.b * 2. : 0.;
  float eau = smoothstep(.88, .92, lustre);
  vec2 pente = (r.rg - .5) * 2.;
  if (length(pente) < .02) pente = vec2(0.);
  if (eau > 0. && corps <= 0.) {
    // une flaque frissonne
    vec4 o = texture(uBruit, monde * vec2(.012, .02) + uTemps * vec2(.016, .011));
    pente += (o.xy - .5) * .22 * eau;
  }
  vec3 N = normalize(vec3(pente * 1.15, 1.));
  // la nuit n'est pas égale : de grands nuages passent devant la lune
  float ciel = texture(uBruit, monde * vec2(.00052, .0007) + uTemps * vec2(.0011, .0004)).z;
  ciel = clamp((ciel - .5) * 2.4 + .5, 0., 1.);
  lum += uNuit * (ciel - .55) * .42;
  // ce que la nuit donne, et ce que les lampes ajoutent
  float feu = clamp(dot(max(vec3(0.), lum - uNuit), vec3(1.2, .8, .2)), 0., 1.);
  float cote = clamp(dot(N, uLune) / uLune.z, .5, 1.7);
  float somme = .0001, accord = 0.;
  vec3 eclat = vec3(0.), lisere = vec3(0.);
  for (int i = 0; i < ${FEUX}; i++) {
    if (i >= uNb) break;
    vec4 f = uFeux[i];
    vec3 vers = vec3(f.xy - monde, f.z);
    float d = length(vers.xy);
    float att = clamp(1. - d / f.w, 0., 1.);
    att *= att * uTeintes[i].a;
    if (att <= .001) continue;
    vec3 L = normalize(vers);
    float plat = max(L.z, .34);
    accord += att * clamp(max(0., dot(N, L)) / plat, 0., 2.4);
    somme += att;
    if (lustre > 0.) {
      vec3 H = normalize(L + vec3(0., .18, 1.));
      float s = pow(max(0., dot(N, H)), mix(26., 150., eau));
      // juste sous la lampe, tout brillerait d'un coup : on garde le dessin de la pierre
      s *= 1. - .72 * smoothstep(.45, .95, L.z) * (1. - eau);
      // sur l'eau, la lampe s'étire vers celui qui regarde
      float trainee = eau * exp(-abs(vers.x) * .055) * smoothstep(0., 30., -vers.y + 30.) * (.35 + .65 * N.x * N.x * 9.);
      eclat += uTeintes[i].rgb * att * (s * (lustre * .9 + eau * 1.6) + trainee * .55);
    }
    if (corps > 0.) lisere += uTeintes[i].rgb * att * pow(max(0., dot(pente, normalize(vers.xy + vec2(0., -14.)))), 1.5) * 2.6;
  }
  float mele = clamp(somme * 1.6, 0., 1.) * feu;
  float sens = mix(cote, accord / somme, mele);
  sens = mix(1., sens, .92);
  vec3 col = a.rgb * lum * sens * 1.1;
  // l'encre et les ombres boivent la lumière
  float mat = smoothstep(.03, .22, dot(a.rgb, vec3(.3, .55, .15)));
  // la lune accroche l'arête des pavés et des tuiles
  vec3 clair = uNuit * 1.5 + .12;
  float rase = pow(max(0., dot(N, normalize(uLune + vec3(0., 0., 1.)))), 34.);
  col += clair * mat * rase * lustre * (.26 + .6 * uMouille) * (1. - eau * .55) * (.4 + ciel) * (1. - feu * .7);
  col += eclat * mat * (.35 + .65 * feu) * (.55 + .75 * uMouille);
  // un corps : son bord prend la lampe d'un côté, la lune de l'autre
  col += lisere * corps + clair * corps * pow(max(0., dot(pente, normalize(uLune.xy))), 1.4) * .8 * (1. - feu * .55);
  // la brume, plus épaisse loin des lampes
  if (uBrume > 0.) {
    vec2 p = monde * .0011;
    float n = texture(uBruit, p + uTemps * vec2(.0022, .0009)).z * .58 + texture(uBruit, p * 2.3 - uTemps * vec2(.0036, .0006)).z * .42;
    n = (n - .5) * 2.7 + .5;
    float b = smoothstep(.42, 1.05, n) * uBrume * (1. - feu * .8) * (r.b > .495 ? .4 : 1.); // elle ne cache pas ce qui vient
    col = mix(col, uTeinteBrume * (lum * .85 + .1), b);
  }
  c = vec4(col * CLAIR, 1.);
}`;

/** La ville vue de l'autre rive : le ciel, son soleil mort, les nuages, et l'eau qui renvoie tout. */
export const FRAGMENT_VILLE = `${TETE}
#define CLAIR ${ECHELLE_CLAIR.toFixed(3)}
in vec2 uv;
uniform sampler2D uScene;
uniform sampler2D uBruit;
uniform vec2 uTaille;
uniform float uEau;      // la ligne d'eau, en pixels
uniform float uUnite;    // pixels par unité de la ville
uniform vec3 uSoleil;    // centre et rayon, en pixels
uniform float uChaud;    // sa couronne : froide, puis chaude à mesure que la ville se rallume
uniform float uJour;
uniform float uEclat;    // part des fenêtres allumées
uniform float uTemps;
out vec4 c;
float hasard(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
vec3 ciel(vec2 p) {
  float t = clamp(p.y / uEau, 0., 1.);
  vec3 nuit = mix(mix(vec3(.030, .043, .115), vec3(.100, .148, .325), smoothstep(0., .5, t)), vec3(.32, .43, .74), smoothstep(.42, 1.05, t));
  vec3 jour = mix(mix(vec3(.20, .31, .56), vec3(.54, .50, .68), smoothstep(0., .42, t)), mix(vec3(.94, .66, .47), vec3(1., .84, .60), smoothstep(.75, 1., t)), smoothstep(.36, .8, t));
  vec3 col = mix(nuit, jour, uJour);
  vec2 u = p / uUnite;
  vec2 v = p - uSoleil.xy;
  float d = length(v) / uSoleil.z;
  vec2 dir = v / max(length(v), 1.);
  vec3 couronne = mix(vec3(.62, .74, 1.), vec3(1., .72, .42), uChaud);
  // des nuages longs, gravés, qui passent devant lui
  vec2 q = vec2(u.x * .55, u.y * 1.9);
  float n = texture(uBruit, q * .0021 + vec2(uTemps * .0016, 0.)).z * .62 + texture(uBruit, q * .0062 + vec2(uTemps * .0031, .3)).z * .38;
  n = (n - .5) * 2.6 + .5;
  float nuage = smoothstep(.46, .95, n) * (1. - smoothstep(.72, 1., t) * .7);
  // les étoiles que personne n'a perdues, minuscules
  if (uJour < 1.) {
    vec2 g = floor(u / 17.);
    float h = hasard(g);
    if (h > .72) {
      vec2 o = (g + .2 + .6 * vec2(hasard(g + 7.), hasard(g + 13.))) * 17.;
      float s = exp(-dot(u - o, u - o) * 2.4) * (.35 + .65 * hasard(g + 3.)) * (.7 + .3 * sin(uTemps * (1. + h * 2.) + h * 40.));
      col += vec3(.75, .84, 1.) * s * (1. - smoothstep(.45, .85, t)) * (1. - uJour) * smoothstep(1.05, 1.4, d);
    }
  }
  float rai = texture(uBruit, dir * .19 + vec2(uTemps * .0028, uTemps * .0014)).z * .6 + texture(uBruit, dir * .47 - vec2(uTemps * .004, 0.)).z * .4;
  rai = clamp((rai - .5) * 3. + .5, 0., 1.6);
  if (d < 1.) {
    float bord = smoothstep(.9, 1., d);
    vec3 disque = mix(vec3(.022, .030, .078), couronne * .16, bord * bord);
    float trame = smoothstep(.62, .8, abs(fract(v.y / (uUnite * 4.5)) - .5) * 2.) * smoothstep(-.1, -1., v.x / uSoleil.z) * .07;
    col = mix(col, disque + trame * vec3(.5, .6, .9), smoothstep(1., .985, d));
  } else {
    col += couronne * exp(-(d - 1.) * 2.7) * (.18 + .5 * rai) * (1. - uJour * .4);
    col += couronne * exp(-(d - 1.) * 26.) * .75;
    // la lumière qui passe par-dessus son bord
    col += vec3(1., .92, .8) * exp(-(d - 1.) * 70.) * smoothstep(.35, 1., dot(dir, normalize(vec2(-.6, -.75)))) * 1.3;
  }
  float pres = exp(-max(0., d - .9) * .8);
  vec3 eclaire = mix(mix(vec3(.13, .18, .38), vec3(.30, .40, .72), t), vec3(.98, .72, .56), uJour * .8) + couronne * pres * .16;
  float trait = smoothstep(.45, .9, abs(fract(u.y / 3.1 + n * 2.2) - .5) * 2.);
  col = mix(col, eclaire * (.82 + .3 * trait), nuage * (d < 1. ? .5 : .62));
  return col;
}
vec3 tout(vec2 p) {
  vec4 s = textureLod(uScene, clamp(p / uTaille, 0., 1.), 0.);
  float m = max(s.r, max(s.g, s.b));
  return ciel(p) * (1. - s.a) + s.rgb * (1. + .8 * smoothstep(.72, 1., m));
}
void main() {
  vec2 p = uv * uTaille;
  float prof = (p.y - uEau) / uUnite;
  vec2 u = p / uUnite;
  vec3 col;
  if (prof < 0.) col = tout(p);
  else {
    // l'eau : la ville à l'envers, tirée vers le bas et brisée par la houle
    float loin = 1. / (1. + prof * .03);
    vec2 q = vec2(u.x * .0024, prof * .021 * (.4 + .6 * loin));
    vec4 a = texture(uBruit, q + uTemps * vec2(.0026, -.0052));
    vec4 b = texture(uBruit, q * vec2(2.6, 2.3) - uTemps * vec2(.0044, .0088));
    vec2 o = ((a.xy + b.xy * .8) - .9);
    float amp = (1.6 + prof * .11) * uUnite;
    vec3 r = vec3(0.);
    for (int i = 0; i < 4; i++) {
      float k = float(i) - 1.5;
      r += tout(vec2(p.x + o.x * amp * 3. + k * o.y * amp * .4, uEau - prof * uUnite * .9 - 1.5 * uUnite + (o.y * 4.5 + k * 1.1) * amp));
    }
    r *= .25;
    // une lumière se voit mieux dans l'eau que le mur qui la porte
    r += r * smoothstep(.02, .4, r.r - r.b) * vec3(1., .62, .2);
    vec3 fond = mix(vec3(.035, .055, .14), vec3(.35, .30, .42), uJour * .7);
    float miroir = .82 - .42 * smoothstep(0., 210., prof);
    col = mix(fond, r * vec3(.78, .84, .98), miroir);
    float h = (a.z * .6 + b.z * .4) * 11.;
    float ligne = abs(fract(h) - .5) / max(fwidth(h), .0001);
    col += mix(vec3(.42, .52, .85), vec3(1., .8, .6), uJour) * (1. - smoothstep(.3, 1.2, ligne)) * smoothstep(.46, .7, b.z) * .34 * smoothstep(3., 40., prof);
    col += vec3(.5, .6, .95) * exp(-prof * .7) * .22;
  }
  // la brume du fleuve, dorée par les fenêtres
  float pr = prof < 0. ? -prof / 46. : prof / 26.;
  float br = texture(uBruit, vec2(u.x * .0016 + uTemps * .0024, u.y * .006)).z * .6 + texture(uBruit, vec2(u.x * .004 - uTemps * .0034, u.y * .011)).z * .4;
  br = smoothstep(.3, .75, (br - .5) * 2. + .5) * exp(-pr * pr);
  vec3 lueur = mix(vec3(.36, .46, .80), vec3(1., .66, .36), (.28 + uJour * .5) * smoothstep(0., .6, uEclat) * exp(-abs(u.x - uTaille.x / uUnite * .5) * .009) + uJour * .3);
  col = mix(col, lueur * .72, br * .42);
  c = vec4(col * CLAIR, 1.);
}`;

/** Ce qui déborde de clarté, réduit de moitié. */
export const FRAGMENT_SEUIL = `${TETE}
in vec2 uv;
uniform sampler2D uImage;
uniform vec2 uPas;
uniform float uSeuil;
out vec4 c;
vec3 lire(vec2 p) {
  vec3 t = textureLod(uImage, p, 0.).rgb;
  float m = max(t.r, max(t.g, t.b));
  return t * smoothstep(uSeuil, uSeuil * 2., m);
}
void main() {
  c = vec4((lire(uv + uPas * vec2(-1., -1.)) + lire(uv + uPas * vec2(1., -1.)) + lire(uv + uPas * vec2(-1., 1.)) + lire(uv + uPas)) * .25, 1.);
}`;

export const FRAGMENT_REDUIRE = `${TETE}
in vec2 uv;
uniform sampler2D uImage;
uniform vec2 uPas;
out vec4 c;
void main() {
  vec3 s = textureLod(uImage, uv, 0.).rgb * 4.;
  s += textureLod(uImage, uv + uPas * vec2(-1., -1.), 0.).rgb + textureLod(uImage, uv + uPas * vec2(1., -1.), 0.).rgb;
  s += textureLod(uImage, uv + uPas * vec2(-1., 1.), 0.).rgb + textureLod(uImage, uv + uPas, 0.).rgb;
  c = vec4(s / 8., 1.);
}`;

export const FRAGMENT_AGRANDIR = `${TETE}
in vec2 uv;
uniform sampler2D uImage;
uniform vec2 uPas;
uniform float uForce;
out vec4 c;
void main() {
  vec3 s = vec3(0.);
  s += textureLod(uImage, uv + uPas * vec2(-2., 0.), 0.).rgb + textureLod(uImage, uv + uPas * vec2(2., 0.), 0.).rgb;
  s += textureLod(uImage, uv + uPas * vec2(0., -2.), 0.).rgb + textureLod(uImage, uv + uPas * vec2(0., 2.), 0.).rgb;
  s += 2. * (textureLod(uImage, uv + uPas * vec2(-1., 1.), 0.).rgb + textureLod(uImage, uv + uPas, 0.).rgb);
  s += 2. * (textureLod(uImage, uv + uPas * vec2(-1., -1.), 0.).rgb + textureLod(uImage, uv + uPas * vec2(1., -1.), 0.).rgb);
  c = vec4(s / 12. * uForce, 0.);
}`;

/** L'image finie : les ondes la courbent, les lueurs débordent, puis l'étalonnage. */
export const FRAGMENT_FINALE = `${TETE}
in vec2 uv;
uniform sampler2D uImage;
uniform sampler2D uHalo;
uniform sampler2D uBruit;
uniform vec2 uTaille;
uniform float uTemps;
uniform float uDebord;
uniform float uCadre;
uniform float uGrain;
uniform vec3 uOmbres;
uniform vec3 uClairs;
uniform int uNb;
uniform vec4 uOndes[${ONDES}]; // centre, rayon, force, en pixels
out vec4 c;
void main() {
  vec2 p = vec2(uv.x, 1. - uv.y);
  vec2 pousse = vec2(0.);
  float ecart = 0.;
  for (int i = 0; i < ${ONDES}; i++) {
    if (i >= uNb) break;
    vec2 d = p * uTaille - uOndes[i].xy;
    float r = length(d);
    float e = (r - uOndes[i].z) / (26. + uOndes[i].z * .12);
    float k = exp(-e * e) * uOndes[i].w;
    pousse -= normalize(d + 1e-4) * k * sign(e + .0001) * smoothstep(0., .6, abs(e));
    ecart += k;
  }
  vec2 q = p + pousse / uTaille;
  vec3 col = textureLod(uImage, q, 0.).rgb;
  if (ecart > .3) {
    vec2 s = pousse / uTaille * .5;
    col.r = textureLod(uImage, q + s, 0.).r;
    col.b = textureLod(uImage, q - s, 0.).b;
  }
  col = (col + textureLod(uHalo, q, 0.).rgb * uDebord) * 2.;
  // les clairs s'arrondissent au lieu de brûler, et gardent leur teinte
  float m = max(col.r, max(col.g, col.b));
  if (m > .62) {
    float k = .62 + .38 * (1. - exp(-(m - .62) / .62));
    col = mix(col * (k / m), vec3(k), smoothstep(1., 2.2, m) * .55);
  }
  float l = dot(col, vec3(.3, .59, .11));
  col = mix(vec3(l), col, 1.04);
  col += uOmbres * (1. - smoothstep(0., .45, l)) + uClairs * smoothstep(.4, 1., l);
  col = mix(col, col * col * (3. - 2. * col), .22);
  vec2 v = (p - .5) * vec2(.92, 1.);
  col *= 1. - uCadre * smoothstep(.16, .62, dot(v, v) * 1.5);
  float g = textureLod(uBruit, gl_FragCoord.xy / 256. + fract(uTemps * vec2(7.1, 3.7)), 0.).w - .5;
  col += g * uGrain;
  c = vec4(col, 1.);
}`;
