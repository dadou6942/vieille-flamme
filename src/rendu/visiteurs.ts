import { RES, trait, forme } from './encre';
import { calque, ENCRE, type Pinceau } from './outils';

const T = Math.PI * 2;

/** Un ourlet qui flotte, de x0 à x1. Suppose le tracé déjà commencé. */
function ourlet(c: Pinceau, x0: number, x1: number, n: number, p: number, creux = 4): void {
  const l = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * l;
    c.quadraticCurveTo(x + l * 0.4, creux + Math.sin(p * T + i * 1.4) * 1.8, x + l, -2 + Math.sin(p * T + i) * 1.2);
  }
}

/** Le Sonneur : un bedeau plié en deux, qui tient sa cloche au-dessus de lui. `leve` : il la balance à toute volée. */
export function sonneur(c: Pinceau, p: number, leve: boolean): void {
  const o = Math.sin(p * T);
  c.beginPath();
  c.moveTo(-4, -43);
  c.bezierCurveTo(-11, -34, -14, -18, -13 - o * 0.6, -1);
  ourlet(c, -13, 13, 5, p);
  c.bezierCurveTo(15, -14, 14, -31, 8, -43);
  c.quadraticCurveTo(2, -48, -4, -43);
  c.fill();
  // la tête, rentrée dans les épaules, et sa corde pour ceinture
  c.beginPath();
  c.ellipse(3, -47, 5.6, 6.2, 0.2, 0, T);
  c.fill();
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(9, -22);
  c.quadraticCurveTo(17, -14 + o * 2, 14 + o * 2, -4);
  c.stroke();
  const h = leve ? -74 : -66;
  const b = leve ? o * 9 : o * 2;
  trait(c, 2.8, -5, -38, -17 + b * 0.3, -50, -9 + b, h);
  trait(c, 2.8, 8, -38, 21 + b * 0.3, -50, 13 + b, h);
  // la cloche
  c.save();
  c.translate(2 + b, h + 2);
  c.rotate(leve ? o * 0.42 : o * 0.07);
  forme(c, 'M0 -34 C-10 -32 -9 -20 -12 -11 L-18 -2 Q0 5 18 -2 L12 -11 C9 -20 10 -32 0 -34 Z');
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, -36, 2.6, 0, T);
  c.stroke();
  c.beginPath();
  c.arc(leve ? -o * 7 : -o * 2, 3.5, 3.2, 0, T);
  c.fill();
  c.restore();
}

/** Une Jumelle : petite, en robe, deux nattes raides. Le fil part de sa main. */
export function jumelle(c: Pinceau, p: number, tendue: boolean): void {
  const o = Math.sin(p * T);
  c.beginPath();
  c.moveTo(-4, -30);
  c.quadraticCurveTo(-9, -16, -11 - o * 0.5, -1);
  ourlet(c, -11, 11, 4, p, 3);
  c.quadraticCurveTo(9, -16, 4, -30);
  c.fill();
  c.beginPath();
  c.ellipse(0, -36, 6, 6.6, 0, 0, T);
  c.fill();
  // les nattes, et leurs nœuds
  for (const s of [-1, 1]) {
    trait(c, 2.4, s * 5, -39, s * 11, -42 - o * s, s * 13, -34 + o * 1.4);
    forme(c, `M${s * 5} -39 L${s * 12} -46 L${s * 12} -38 Z`);
  }
  // les bras : l'un tient le fil, l'autre pend
  if (tendue) {
    trait(c, 2, 4, -26, 12, -27, 21, -23);
    trait(c, 2, -4, -26, -12, -27, -21, -23);
  } else {
    trait(c, 1.9, 4, -26, 10, -19, 15 + o, -14);
    trait(c, 1.9, -4, -26, -10, -19, -15 + o, -14);
  }
  trait(c, 2, -4, -4, -4 + o * 3, 0);
  trait(c, 2, 4, -4, 4 - o * 3, 0);
}

/** Le Porteur : un cercueil qui marche tout seul. Le couvercle bâille, des mains le retiennent. */
export function porteur(c: Pinceau, p: number): void {
  const o = Math.sin(p * T);
  const q = Math.cos(p * T);
  ([[-28, 0], [-15, 0.5], [14, 0.25], [27, 0.75]] as const).forEach(([x, k]) => {
    const s = Math.sin((p + k) * T);
    trait(c, 3.6, x, -13, x + s * 5 - 3, -7 - Math.max(0, s) * 3, x + s * 7, -Math.max(0, s) * 2.6);
  });
  c.save();
  c.translate(0, q * 1.1);
  c.rotate(o * 0.022);
  forme(c, 'M-39 -26 L35 -26 L41 -19 L33 -9 L-30 -9 L-42 -17 Z');
  // couvercle
  c.save();
  c.translate(-38, -27);
  c.rotate(-0.24 + q * 0.035);
  forme(c, 'M-2 0 L4 -11 L66 -14 L76 -9 L75 -1 L2 2 Z');
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(36, -12);
  c.lineTo(36, -25);
  c.moveTo(30, -20);
  c.lineTo(42, -20);
  c.stroke();
  c.restore();
  // les mains
  for (const x of [2, 15, 27]) {
    trait(c, 2.2, x, -24, x + 2, -32, x + 6, -36 - o);
    for (const g of [-2, 1, 4]) trait(c, 1.1, x + 6, -36 - o, x + 6 + g, -42 - o);
  }
  // des chaînes qui traînent
  c.lineWidth = 1.6;
  c.setLineDash([3, 2.4]);
  c.beginPath();
  c.moveTo(-40, -18);
  c.quadraticCurveTo(-46, -4, -50 + o * 2, -1);
  c.stroke();
  c.setLineDash([]);
  c.restore();
}

/** La Mère des Veuves : un voile immense, une couronne de peignes, et trop de mains. `leve` : elles montent toutes. */
export function mere(c: Pinceau, p: number, leve: number): void {
  const o = Math.sin(p * T);
  c.beginPath();
  c.moveTo(-7, -106);
  c.bezierCurveTo(-30, -88, -26, -42, -50 - o * 1.4, -2);
  ourlet(c, -50, 50, 10, p, 6);
  c.bezierCurveTo(26, -42, 30, -88, 7, -106);
  c.fill();
  c.beginPath();
  c.ellipse(1, -114, 10.5, 12.5, 0.08, 0, T);
  c.fill();
  for (let i = -4; i <= 4; i++) trait(c, 1.8, i * 2.2, -122, i * 6.6, -147 + Math.abs(i) * 4.4 + o);
  // le voile de tête
  c.lineWidth = 1.6;
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    c.beginPath();
    c.moveTo(s * 9, -120);
    c.bezierCurveTo(s * (30 + k * 6), -108, s * (24 + k * 8), -66 + o * 3, s * (42 + k * 9), -34 + o * 4);
    c.stroke();
  }
  for (const s of [-1, 1]) {
    ([[25, -84, -98], [40, -64, -74], [46, -43, -48]] as const).forEach(([a, b, d], i) => {
      const m = d - leve * (34 + i * 8) + Math.sin(p * T + i) * 2;
      const x = s * (a + 8 + leve * (4 - i * 3));
      trait(c, 3.2, s * 14, b, s * (a + leve * 4), b + 5 - leve * 12, x, m);
      for (const g of [-3.4, 0, 3.4]) trait(c, 1.2, x, m, x + g * (1 + leve * 0.3), m - 7 - leve * 2);
    });
  }
  // le voile s'ouvre un peu : il n'y a personne dessous non plus
  c.globalCompositeOperation = 'destination-out';
  forme(c, `M0 -84 C${-5 - leve * 4} -58 ${-7 - leve * 5} -34 -4 -12 L4 -12 C${7 + leve * 5} -34 ${5 + leve * 4} -58 0 -84 Z`);
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 4; i++) trait(c, 1.4, -7, -68 + i * 14, 0, -64 + i * 14, 7, -68 + i * 14);
}

/** Une pleureuse de la procession : courbée, capuche basse, un cierge devant elle. */
export function pleureuse(c: Pinceau, p: number): void {
  const o = Math.sin(p * T);
  c.beginPath();
  c.moveTo(-5, -40);
  c.bezierCurveTo(-12, -30, -10, -14, -13 - o * 0.7, -1);
  ourlet(c, -13, 12, 5, p, 3.4);
  c.bezierCurveTo(10, -14, 12, -28, 7, -40);
  c.fill();
  forme(c, 'M-6 -38 C-9 -52 4 -58 9 -47 C11 -42 9 -38 6 -36 Z');
  trait(c, 2, 4, -30, 11, -27 + o * 0.4, 14, -28 + o * 0.4);
  c.fillRect(12.6, -37 + o * 0.4, 2.8, 10);
}

/** La civière : deux porteuses basses, et la place du coffret au-dessus. */
export function civiere(c: Pinceau, p: number): void {
  const o = Math.sin(p * T);
  for (const x of [-17, 17]) {
    c.beginPath();
    c.moveTo(x - 4, -25);
    c.quadraticCurveTo(x - 9, -12, x - 9 - o * 0.5, -1);
    ourlet(c, x - 9, x + 9, 3, p, 3);
    c.quadraticCurveTo(x + 9, -12, x + 4, -25);
    c.fill();
    c.beginPath();
    c.arc(x, -26, 5, 0, T);
    c.fill();
  }
  c.fillRect(-26, -20 + o * 0.4, 52, 3);
}

/** Le marchand : un grand chapeau plat, un manteau d'où pendent trop de choses. */
export function marchand(c: Pinceau, p: number): void {
  const o = Math.sin(p * T);
  forme(c, 'M-8 -44 C-19 -30 -20 -12 -22 0 L22 0 C20 -12 19 -30 8 -44 Z');
  c.beginPath();
  c.ellipse(0, -47, 6.5, 7, 0, 0, T);
  c.fill();
  forme(c, 'M-23 -51 Q0 -57 23 -51 Q0 -46 -23 -51 Z M-9 -53 L-7 -64 L8 -65 L9 -53 Z');
  // un bras écarte le pan du manteau, l'autre tient une balance
  trait(c, 3, -9, -36, -22, -34, -27, -22);
  trait(c, 3, 9, -36, 22, -38, 26, -46 + o);
  trait(c, 1.2, 18, -46 + o, 34, -46 + o * 1.8);
  for (const x of [18, 34]) {
    trait(c, 0.9, x, -46 + o * (x > 20 ? 1.8 : 1), x, -37 + o);
    c.beginPath();
    c.arc(x, -37 + o, 3.6, 0, Math.PI);
    c.fill();
  }
  // ce qui pend à la doublure
  c.lineWidth = 1.2;
  for (const [x, l] of [[-17, 9], [-12, 14], [13, 12], [18, 8]] as const) {
    trait(c, 1, x, -24, x, -24 + l);
    c.beginPath();
    c.arc(x, -22 + l, 2, 0, T);
    c.fill();
  }
}

/** Le Chien de cire : clair, un peu coulé, la mèche allumée au bout de la queue. Six temps de course. */
export function chien(p: number): HTMLCanvasElement {
  const { toile, c } = calque(60, 46, RES + 0.6);
  c.translate(29, 40);
  const o = Math.sin(p * T);
  const q = Math.cos(p * T);
  c.strokeStyle = ENCRE;
  const patte = (x: number, k: number, teinte: string): void => {
    const s = Math.sin((p + k) * T);
    c.lineWidth = 5.4;
    c.strokeStyle = ENCRE;
    const trace = (): void => {
      c.beginPath();
      c.moveTo(x, -11);
      c.lineTo(x + s * 4, -5);
      c.lineTo(x + s * 9, -Math.max(0, -Math.cos((p + k) * T)) * 4);
      c.stroke();
    };
    trace();
    c.lineWidth = 3;
    c.strokeStyle = teinte;
    trace();
  };
  patte(9, 0.55, '#d99c4e');
  patte(-10, 0.05, '#d99c4e');
  c.save();
  c.translate(0, -Math.abs(q) * 1.6);
  c.rotate(o * 0.06);
  const corps = new Path2D('M-15 -9 C-20 -13 -22 -19 -23 -26 C-19 -24 -16 -20 -12 -19 L8 -20 C11 -24 13 -28 17 -29 L18 -35 L22 -30 L28 -26 L27 -22 L19 -19 C17 -13 15 -10 12 -8 C6 -6 -8 -5 -15 -9 Z');
  c.lineWidth = 3;
  c.strokeStyle = ENCRE;
  c.stroke(corps);
  c.fillStyle = '#ffdca0';
  c.fill(corps);
  // les coulures
  c.strokeStyle = '#eab566';
  c.lineWidth = 1.6;
  c.beginPath();
  for (const [x, l] of [[-9, 5], [-3, 8], [3, 4.5]] as const) {
    c.moveTo(x, -18);
    c.lineTo(x, -18 + l);
  }
  c.stroke();
  c.fillStyle = ENCRE;
  c.beginPath();
  c.arc(21.5, -26, 1.2, 0, T);
  c.fill();
  c.restore();
  patte(12, 0, '#ffd28a');
  patte(-8, 0.5, '#ffd28a');
  return toile;
}
