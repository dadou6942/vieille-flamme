import { describe, expect, it } from 'vitest';
import { QUARTIERS, type IdLieu } from '../src/donnees/quartier';
import { Partie } from '../src/moteur/partie';
import { appuyer, ecarter, seVoit, type Vue } from '../src/rendu/reperes';

/** Un iPhone de 393×852 points, jauges et bande du haut comprises. */
const ECH = 393 / 440;
const vueDe = (x: number, y: number): Vue => ({ gx: x - 220, gy: y - 440, l: 440, h: 852 / ECH, haut: y - 440 + 119 / ECH });

const viser = (p: Partie, x: number, y: number): void => (p as unknown as { champ: { viser(x: number, y: number): void } }).champ.viser(x, y);

describe('on n’est jamais perdu', () => {
  for (const id of Object.keys(QUARTIERS) as IdLieu[]) {
    it(`de partout, chaque lampe qu’on cherche se voit ou se montre du doigt : ${id}`, () => {
      const p = new Partie(3, { quartier: id, nuits: 5 });
      const { largeur, hauteur } = p.quartier;
      let places = 0;
      let montrees = 0;
      for (let x = 60; x < largeur; x += 110) {
        for (let y = 60; y < hauteur; y += 110) {
          if (p.obstacles.some((o) => x > o.x - 14 && x < o.x + o.l + 14 && y > o.y - 14 && y < o.y + o.h + 14)) continue;
          Object.assign(p.joueur, { x, y });
          viser(p, x, y);
          const v = vueDe(x, y);
          const poses: { x: number; y: number }[] = [];
          places++;
          for (const r of p.reverberes) {
            if (seVoit(v, r.x, r.y)) continue;
            const q = ecarter(v, appuyer(v, x, y, p.versLeBut(r.x, r.y)), poses);
            expect(q.x).toBeGreaterThan(v.gx + 14);
            expect(q.x).toBeLessThan(v.gx + v.l - 14);
            expect(q.y).toBeGreaterThan(v.haut + 14);
            expect(q.y).toBeLessThan(v.gy + v.h - 14);
            for (const a of poses) expect(Math.hypot(a.x - q.x, a.y - q.y)).toBeGreaterThan(24);
            poses.push(q);
            montrees++;
          }
        }
      }
      expect(places).toBeGreaterThan(100);
      expect(montrees).toBeGreaterThan(places);
    });
  }

  it('à Noyelune, le médaillon montre le pont, pas l’eau', () => {
    const p = new Partie(3, { quartier: 'canaux', nuits: 5 });
    const v = vueDe(p.joueur.x, p.joueur.y);
    const { x, y } = p.joueur;
    viser(p, x, y);
    const detours = p.reverberes.map((r) => ({ r, q: p.versLeBut(r.x, r.y) })).filter(({ r, q }) => q.x !== r.x || q.y !== r.y);
    expect(detours.length).toBeGreaterThan(0);
    for (const { q } of detours) {
      const a = appuyer(v, x, y, q);
      expect(Math.atan2(q.y - y, q.x - x)).toBeCloseTo(a.angle, 5);
    }
  });
});
