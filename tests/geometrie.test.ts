import { describe, expect, it } from 'vitest';
import { Alea } from '../src/moteur/alea';
import { creuser, type Rect } from '../src/moteur/geometrie';

const dans = (r: Rect, x: number, y: number): boolean => x > r.x && x < r.x + r.l && y > r.y && y < r.y + r.h;

describe('le sol autour des maisons', () => {
  it('couvre tout ce qui n’est pas sous une maison, une seule fois', () => {
    const a = new Alea(5);
    for (let essai = 0; essai < 60; essai++) {
      const tout = { x: a.entre(-40, 40), y: a.entre(-40, 40), l: a.entre(100, 440), h: a.entre(200, 950) };
      const maisons = Array.from({ length: Math.floor(a.entre(0, 9)) }, () => ({ x: a.entre(-100, 400), y: a.entre(-100, 900), l: a.entre(60, 260), h: a.entre(60, 220) }));
      const morceaux = creuser(tout, maisons);
      for (let i = 0; i < 200; i++) {
        const x = tout.x + a.suivant() * tout.l;
        const y = tout.y + a.suivant() * tout.h;
        expect(morceaux.filter((r) => dans(r, x, y)).length).toBe(maisons.some((m) => dans(m, x, y)) ? 0 : 1);
      }
    }
  });

  it('laisse entier un sol sans maison, et vide un sol tout couvert', () => {
    const r = { x: 0, y: 0, l: 10, h: 10 };
    expect(creuser(r, [{ x: 20, y: 0, l: 5, h: 5 }])).toEqual([r]);
    expect(creuser(r, [{ x: -1, y: -1, l: 12, h: 12 }])).toEqual([]);
  });
});
