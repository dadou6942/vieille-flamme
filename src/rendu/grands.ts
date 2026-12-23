import { forme, trait } from './encre';
import type { Pinceau } from './outils';

const T = Math.PI * 2;

/* Les gardiens des quartiers. `p` : 0 → 1, le temps d'un balancement. `leve` : 0 en ronde, 1 dans son geste. */

/** Le Passeur : trop grand pour sa barque, encapuchonné, sa perche plus haute que les toits. */
export function passeur(c: Pinceau, p: number, leve: number): void {
  const o = Math.sin(p * T);
  c.save();
  c.rotate(o * 0.018);
  // la barque : la coque relevée aux deux bouts
  forme(c, 'M-70 -20 C-56 -14 -40 -13 0 -13 C40 -13 56 -14 72 -26 C68 -8 54 2 38 3 L-40 3 C-54 2 -64 -6 -70 -20 Z');
  forme(c, 'M62 -20 C72 -26 76 -36 73 -45 C80 -40 82 -26 70 -16 Z');
  // le fanal éteint, à la proue
  trait(c, 2, 73, -44, 80, -50, 80, -44);
  c.lineWidth = 1.6;
  c.strokeRect(75.5, -44, 9, 12);
  // la robe, qui pend jusque dans la barque
  c.beginPath();
  c.moveTo(-9, -124);
  c.bezierCurveTo(-26, -104, -20, -60, -27 - o, -12);
  for (let i = 0; i < 6; i++) c.lineTo(-27 + i * 10.4 + 5, -7 - (i % 2) * 7 + Math.sin(p * T + i) * 1.6), c.lineTo(-27 + (i + 1) * 10.4, -12);
  c.bezierCurveTo(27, -58, 24, -106, 7, -124);
  c.fill();
  // le capuchon : une pointe qui retombe, et le vide dedans
  forme(c, 'M-15 -112 C-20 -136 -8 -154 8 -156 C24 -158 34 -146 40 -132 C28 -140 23 -138 20 -128 C19 -118 15 -110 8 -107 Z');
  // des algues aux épaules
  for (let i = 0; i < 5; i++) {
    const x = -20 + i * 9;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(x, -108 + Math.abs(i - 2) * 3);
    c.quadraticCurveTo(x - 4 + o * 2, -92, x + Math.sin(p * T + i) * 3, -74 + (i % 2) * 9);
    c.stroke();
  }
  // les bras et la perche
  const hx = -26 + leve * 18;
  const hy = -84 - leve * 44;
  trait(c, 6.5, -12, -106, -30 + leve * 4, -96 - leve * 10, hx, hy);
  trait(c, 6.5, 10, -106, 4 + leve * 16, -86 - leve * 26, hx + 7 + leve * 8, hy + 26 - leve * 4);
  c.save();
  c.translate(hx, hy);
  c.rotate(0.1 + leve * 0.95 + o * 0.02);
  c.fillRect(-2, -96 + leve * 10, 4, 188 - leve * 30);
  // la gaffe, au bout
  forme(c, `M-2 ${-96 + leve * 10} C-3 ${-112 + leve * 10} 4 ${-118 + leve * 10} 13 ${-112 + leve * 10} C6 ${-110 + leve * 10} 4 ${-104 + leve * 10} 2 ${-94 + leve * 10} Z`);
  c.restore();
  // on voit le fond de la barque à travers lui
  c.globalCompositeOperation = 'destination-out';
  forme(c, `M4 -100 C${-4 - leve * 3} -76 ${-6 - leve * 4} -46 -2 -22 L8 -22 C${12 + leve * 4} -46 ${10 + leve * 3} -76 4 -100 Z`);
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 5; i++) trait(c, 1.5, -5, -86 + i * 13, 4, -82 + i * 13, 12, -86 + i * 13);
  c.restore();
}

/** Le Chef de gare : une casquette, un sifflet, et une horloge à la place du ventre. */
export function chef(c: Pinceau, p: number, leve: number): void {
  const o = Math.sin(p * T);
  // redingote raide, coupée droit
  c.beginPath();
  c.moveTo(-20, -120);
  c.bezierCurveTo(-31, -92, -28, -60, -36 - o * 1.5, -5);
  c.lineTo(-24, -1);
  c.lineTo(-20, -13);
  c.lineTo(-10, 2);
  c.lineTo(-3, -22);
  c.lineTo(3, -22);
  c.lineTo(10, 2);
  c.lineTo(20, -13);
  c.lineTo(24, -1);
  c.lineTo(36 + o * 1.5, -5);
  c.bezierCurveTo(28, -60, 31, -92, 20, -120);
  c.fill();
  // le col, et une tête longue sous la casquette
  forme(c, 'M-14 -114 L-12 -128 L12 -128 L14 -114 Z');
  c.beginPath();
  c.ellipse(1, -136, 9, 13, 0.05, 0, T);
  c.fill();
  c.save();
  c.translate(1, -147 - o * 0.8);
  c.rotate(-0.05 + o * 0.02);
  forme(c, 'M-17 -3 C-19 -17 -11 -23 0 -23 C12 -23 20 -17 18 -3 Z');
  forme(c, 'M-12 -4 L18 -4 C25 -2 28 3 25 6 C19 1 6 1 -12 1 Z');
  c.restore();
  // boutons et galons
  // bras gauche : la montre qu'il consulte ; bras droit : le guidon levé
  trait(c, 7, -18, -112, -32, -88, -24 + leve * 2, -70 + o);
  c.beginPath();
  c.arc(-22, -66 + o, 6, 0, T);
  c.fill();
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(-18, -62 + o);
  c.quadraticCurveTo(-8, -48, 0, -58);
  c.stroke();
  const mx = 34 + leve * 10;
  const my = -84 - leve * 60;
  trait(c, 7, 18, -112, 34 + leve * 2, -98 - leve * 18, mx, my);
  c.save();
  c.translate(mx, my);
  c.rotate(0.15 - leve * 0.1 + o * 0.03);
  c.fillRect(-1.5, -30, 3, 44);
  c.beginPath();
  c.arc(0, -42, 13, 0, T);
  c.fill();
  c.globalCompositeOperation = 'destination-out';
  c.fillRect(-8.5, -44.5, 17, 5);
  c.globalCompositeOperation = 'source-over';
  c.restore();
  // le cadran, creusé dans le manteau
  c.globalCompositeOperation = 'destination-out';
  c.beginPath();
  c.arc(0, -84, 14.5 + leve * 1.5, 0, T);
  c.fill();
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * T;
    trait(c, i % 3 ? 1 : 2, Math.cos(a) * 11, -84 + Math.sin(a) * 11, Math.cos(a) * 14, -84 + Math.sin(a) * 14);
  }
  const h = p * T;
  trait(c, 2.4, 0, -84, Math.cos(h) * 10, -84 + Math.sin(h) * 10);
  trait(c, 2.8, 0, -84, Math.cos(-1.1) * 6.5, -84 + Math.sin(-1.1) * 6.5);
}

/** Le Bourdon : une cloche plus haute qu'une porte, qui marche sur les jambes de son sonneur. */
export function bourdon(c: Pinceau, p: number, leve: number): void {
  const o = Math.sin(p * T);
  // quatre jambes maigres, qui ploient
  ([[-26, 0], [-9, 0.5], [10, 0.25], [27, 0.75]] as const).forEach(([x, k]) => {
    const s = Math.sin((p + k) * T);
    const plie = leve * 6;
    trait(c, 5, x, -34 + plie, x * 1.25 + s * 5, -19 + plie * 0.6, x * 1.12 + s * 8, -Math.max(0, s) * 4);
    trait(c, 2.4, x * 1.12 + s * 8 - 4, 0, x * 1.12 + s * 8 + 6, 0);
  });
  c.save();
  c.translate(0, -26 + leve * 5 + Math.abs(o) * -1.5);
  c.rotate(o * (0.045 + leve * 0.05));
  forme(c, 'M0 -126 C-24 -124 -31 -102 -34 -70 C-36 -44 -44 -26 -58 -8 Q0 14 58 -8 C44 -26 36 -44 34 -70 C31 -102 24 -124 0 -126 Z');
  // les anses
  c.lineWidth = 5;
  c.beginPath();
  c.arc(0, -130, 9, Math.PI * 0.9, Math.PI * 2.1);
  c.stroke();
  trait(c, 4, -17, -122, -12, -136, -6, -130);
  trait(c, 4, 17, -122, 12, -136, 6, -130);
  // le battant, tenu par deux mains
  trait(c, 5, 0, -6, o * 9, 16 - leve * 4);
  c.beginPath();
  c.arc(o * 10, 19 - leve * 4, 7.5, 0, T);
  c.fill();
  for (const s of [-1, 1]) {
    trait(c, 4, s * 40, -34, s * (56 + leve * 8), -44 - leve * 34, s * (50 + leve * 16), -62 - leve * 44);
    for (const g of [-4, 0, 4]) trait(c, 1.7, s * (50 + leve * 16), -62 - leve * 44, s * (50 + leve * 16) + g, -72 - leve * 47);
  }
  // les filets et la fêlure, en creux
  c.globalCompositeOperation = 'destination-out';
  c.lineWidth = 2;
  for (const [y, l] of [[-92, 31], [-86, 32], [-26, 45]] as const) {
    c.beginPath();
    c.moveTo(-l, y);
    c.quadraticCurveTo(0, y + 9, l, y);
    c.stroke();
  }
  c.lineWidth = 3 + leve * 2.4;
  c.beginPath();
  c.moveTo(13, -3);
  c.lineTo(8, -20);
  c.lineTo(16, -33);
  c.lineTo(7, -48);
  c.lineTo(13, -62);
  c.stroke();
  c.globalCompositeOperation = 'source-over';
  c.restore();
}

/** La Tailleuse : une robe comme une haie, un chapeau de paille noire, des cisailles plus longues que ses bras. */
export function tailleuse(c: Pinceau, p: number, leve: number): void {
  const o = Math.sin(p * T);
  // la robe : du buis, taillé en cloche, avec ses feuilles
  c.beginPath();
  c.moveTo(-8, -96);
  c.bezierCurveTo(-20, -84, -22, -66, -36, -46);
  c.bezierCurveTo(-50, -30, -52, -14, -46 - o, -2);
  c.lineTo(46 + o, -2);
  c.bezierCurveTo(52, -14, 50, -30, 36, -46);
  c.bezierCurveTo(22, -66, 20, -84, 8, -96);
  c.fill();
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const s = i % 2 ? 1 : -1;
    const y = -78 + t * 74;
    const x = s * (18 + t * 32 + Math.sin(i * 2.4) * 3) + o * t * 1.4;
    c.save();
    c.translate(x, y);
    c.rotate(s * 0.7 + Math.sin(i * 5) * 0.6);
    c.beginPath();
    c.ellipse(s * 4, 0, 6, 2.5, 0, 0, T);
    c.fill();
    c.restore();
  }
  for (let x = -42; x <= 42; x += 7) trait(c, 1.8, x, -3, x + Math.sin(x + p * T) * 2, 3);
  // le corsage, le cou, la tête penchée
  forme(c, 'M-11 -92 C-15 -108 -9 -120 0 -122 C10 -120 15 -108 11 -92 Z');
  c.save();
  c.translate(1, -132 + o * 0.6);
  c.rotate(0.12 + o * 0.03);
  c.beginPath();
  c.ellipse(0, 0, 7.6, 9.6, 0, 0, T);
  c.fill();
  // le chapeau, immense, et ses fleurs sèches
  c.beginPath();
  c.ellipse(0, -7, 33, 6.4, -0.08, 0, T);
  c.fill();
  forme(c, 'M-13 -8 C-14 -22 -6 -26 1 -26 C10 -26 15 -20 13 -9 Z');
  for (const [x, y, q] of [[-15, -14, 4], [-20, -9, 3.4], [-9, -18, 3.6], [17, -12, 3]] as const) {
    c.beginPath();
    c.arc(x, y, q, 0, T);
    c.fill();
  }
  trait(c, 1.6, -18, -4, -23, 8 + o, -20, 17 + o);
  c.restore();
  // les cisailles : ouvertes quand elle va couper
  const ox = 30 + leve * 4;
  const oy = -78 - leve * 26;
  trait(c, 5, -10, -110, -26 + leve * 22, -96 - leve * 6, ox - 14, oy + 10);
  trait(c, 5, 11, -110, 27, -98 - leve * 8, ox + 2, oy + 14);
  c.save();
  c.translate(ox, oy);
  c.rotate(0.35 - leve * 0.2 + o * 0.02);
  const ouvre = 0.09 + leve * 0.34;
  for (const s of [-1, 1]) {
    c.save();
    c.rotate(s * ouvre);
    forme(c, `M${-3 * s} 4 C${-6 * s} -26 ${-3 * s} -62 ${2 * s} -84 C${5 * s} -60 ${6 * s} -26 ${4 * s} 4 Z`);
    trait(c, 3.6, -s * 1, 2, -s * 6, 26);
    c.lineWidth = 3;
    c.beginPath();
    c.arc(-s * 7, 31, 5.5, 0, T);
    c.stroke();
    c.restore();
  }
  c.restore();
  // la robe s'ouvre sur un tronc creux
  c.globalCompositeOperation = 'destination-out';
  forme(c, `M0 -84 C${-6 - leve * 3} -62 ${-8 - leve * 5} -36 -5 -10 L5 -10 C${8 + leve * 5} -36 ${6 + leve * 3} -62 0 -84 Z`);
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 4; i++) {
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-8, -66 + i * 14);
    c.quadraticCurveTo(o * 2, -60 + i * 14, 8, -68 + i * 14);
    c.stroke();
  }
}
