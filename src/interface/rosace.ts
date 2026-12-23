import { VERRES, type Teinte } from '../donnees/vitrail';

/* La rosace de Sainte-Veille : seize lobes au bord, huit pétales, un cœur. Tout est calculé, rien n'est posé à l'œil. */

const RAD = Math.PI / 180;
const p = (r: number, a: number): string => `${(Math.cos(a * RAD) * r).toFixed(1)} ${(Math.sin(a * RAD) * r).toFixed(1)}`;

/** Contour de chaque verre, et où tombe son motif. */
interface Place { d: string; x: number; y: number; k: number }
const place = (d: string, r: number, a: number, k: number): Place => ({ d, x: Math.cos(a * RAD) * r, y: Math.sin(a * RAD) * r, k });

const PLACES: Place[] = VERRES.map((v, i) => {
  if (v.anneau === 0) {
    const a = -90 + 22.5 * i + 11.25;
    const e = 9.8;
    return place(`M${p(106, a - e * 0.96)}L${p(136, a - e)}A24.5 24.5 0 0 1 ${p(136, a + e)}L${p(106, a + e * 0.96)}A106 106 0 0 0 ${p(106, a - e * 0.96)}Z`, 131, a, 0.95);
  }
  if (v.anneau === 1) {
    const a = -90 + 45 * (i - 16) + 22.5;
    return place(`M${p(42, a - 17)}Q${p(72, a - 25)} ${p(90, a - 15)}L${p(100, a)}L${p(90, a + 15)}Q${p(72, a + 25)} ${p(42, a + 17)}A42 42 0 0 0 ${p(42, a - 17)}Z`, 72, a, 1.15);
  }
  return place('M35 0A35 35 0 1 1 -35 0A35 35 0 1 1 35 0Z', 0, 0, 1.6);
});

/** Un trait de plomb par motif, dans un carré de 24 centré sur zéro. Les huit premiers font deux fois le tour. */
const MOTIFS = [
  'M0 9C-6 5-9 1-9-3c0-4 6-6 9-1 3-5 9-3 9 1 0 4-3 8-9 12z',
  'M-7-8H4l4 4-4 4H-7zM-2 0V9',
  'M0-9a9 9 0 1 0 .1 0M0-4a4 4 0 1 0 .1 0',
  'M-3-9c1 5 0 8-1 11h6c4 1 6 3 6 6H-8c-1-6 0-11-1-17z',
  'M-4-10V10M4-10V10M-4-5H4M-4 0H4M-4 5H4',
  'M0-10C5-3 7 0 7 4A7 7 0 0 1-7 4C-7 0-5-3 0-10z',
  'M2-10L-6 2H0L-2 10 6-2H0z',
  'M-8-8V1A8 8 0 0 0 8 1V-8H3V1A3 3 0 0 1-3 1V-8zM-8-4h5M3-4h5',
  'M-3-10H3V-5C8-2 8 2 8 4 8 9-8 9-8 4-8 2-8-2-3-5zM-7 2C-3 0 3 4 7 2',
  'M-9-1V8H9V-1zM-9-1C-9-8 9-8 9-1M0-3V3',
  'M-9-4H7L3-8M9 4H-7L-3 8',
  'M-6-5L0-10 6-5M-5-5L-3 7H3L5-5M0 7V10M0 3C-3 1-1-2 0-4 1-2 3 1 0 3z',
  'M-9 8L6-7M9 8L-6-7M-9-9l3 2-2 3M9-9l-3 2 2 3',
  'M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10z',
  'M-8 3L0-5 8 3M-8 9L0 1 8 9',
  'M0 7C-6 3-8 0-8-3c0-4 5-5 8-1 3-4 8-3 8 1M5 3v8M1 7h8',
  'M0-8a8 8 0 1 0 .1 0M0-17v5M0 12v5M-17 0h5M12 0h5M-12-12l3.500 3.500M8.500 8.500L12 12M12-12L8.500-8.500M-8.500 8.500L-12 12',
] as const;
const motif = (i: number): string => MOTIFS[i < 16 ? i % 8 : i - 8]!;

const VERRE: Record<Teinte, [string, string]> = {
  bleu: ['#8fb0ff', '#2f53cf'], eau: ['#8eebea', '#1f86a3'], violet: ['#d3b1ff', '#6b43c4'], lune: ['#f4f7ff', '#8ba2e4'], ambre: ['#fff0c4', '#ff9a35'],
};

/** `posable` : sa place attend. `choisi` : celui dont on lit la fiche. */
export function rosace(poses: readonly number[], posable: (i: number) => boolean, choisi: number, dire: (i: number) => string): string {
  const verres = VERRES.map((v, i) => {
    const q = PLACES[i]!;
    const pose = poses.includes(i);
    const classe = pose ? 'pose' : posable(i) ? 'attend' : 'ferme';
    return `
      <g class="verre ${classe} ${i === choisi ? 'choisi' : ''}" data-verre="${i}" role="button" tabindex="0" aria-label="${dire(i)}" ${i === choisi ? 'aria-current="true"' : ''}>
        <path class="lame" d="${q.d}" ${pose ? `fill="url(#verre-${v.teinte})"` : ''}/>
        <path class="motif" d="${motif(i)}" transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${q.k})"/>
      </g>`;
  });
  // le choisi se dessine en dernier : son contour passe par-dessus les autres
  const avant = verres.splice(choisi, 1);
  return `
    <svg class="rosace" viewBox="-168 -168 336 336">
      <defs>${(Object.keys(VERRE) as Teinte[]).map((t) => `<radialGradient id="verre-${t}" cx="0" cy="0" r="165" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${VERRE[t][0]}"/><stop offset="1" stop-color="${VERRE[t][1]}"/></radialGradient>`).join('')}</defs>
      <circle r="164" class="pierre"/><circle r="102.500" class="plomb"/><circle r="38.500" class="plomb"/>
      ${verres.join('')}${avant.join('')}
    </svg>`;
}
