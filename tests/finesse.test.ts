import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Allure, CRANS, finesseRetenue, retenirFinesse } from '../src/rendu/finesse';

/** Un téléphone dont l'image coûte `fixe` + `parPixel` × pixels, avec un écran qui bat à `cadence` images par seconde. */
function jouer(a: Allure, images: number, cout: (definition: number) => number, cadence = 60): number[] {
  const vus = [a.cran];
  for (let i = 0; i < images; i++) if (a.suivre(Math.max(1 / cadence, cout(a.crans[a.cran]!.definition)))) vus.push(a.cran);
  return vus;
}

describe('la finesse suit le téléphone', () => {
  it('ne touche à rien quand tout va bien', () => {
    expect(jouer(new Allure(CRANS.carte), 4000, () => 0.012)).toEqual([0]);
  });

  it('descend d’un coup au cran qu’il faut, puis le retient', () => {
    const retenir = vi.fn();
    // 26 ms à pleine finesse, comme l'iPhone de la version 2.0.1
    const vus = jouer(new Allure(CRANS.carte, 0, retenir), 600, (d) => 0.026 * (d / 2.2) ** 2);
    expect(vus).toHaveLength(2);
    expect(0.026 * (CRANS.carte[vus[1]!]!.definition / 2.2) ** 2).toBeLessThan(1 / 60);
    expect(retenir).toHaveBeenCalledWith(vus[1]);
  });

  it('réagit en moins de deux secondes', () => {
    const a = new Allure(CRANS.carte);
    let t = 0;
    while (!a.suivre(0.026)) t += 0.026;
    expect(t).toBeLessThan(2);
  });

  it('rend sa finesse à l’image quand baisser ne sert à rien : téléphone bridé à 30 images', () => {
    const retenir = vi.fn();
    const vus = jouer(new Allure(CRANS.carte, 0, retenir), 2000, () => 0.01, 30);
    expect(vus).toHaveLength(3);
    expect(vus.at(-1)).toBe(0);
    expect(retenir).not.toHaveBeenCalled();
  });

  it('oublie les accrocs isolés et les retours d’une autre application', () => {
    const a = new Allure(CRANS.carte);
    for (let i = 0; i < 3000; i++) expect(a.suivre(i % 400 === 0 ? 40 : i % 25 === 0 ? 0.06 : 1 / 60)).toBe(false);
  });

  it('s’arrête au dernier cran', () => {
    const a = new Allure(CRANS.canevas);
    jouer(a, 6000, (d) => 0.05 * d);
    expect(a.cran).toBeLessThan(CRANS.canevas.length);
  });
});

describe('la finesse se retient d’une fois sur l’autre', () => {
  const memoire = new Map<string, string>();
  beforeEach(() => {
    memoire.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v) });
  });

  it('le même jour, on la reprend ; le lendemain, on regagne un cran', () => {
    expect(finesseRetenue('lundi')).toBe(0);
    retenirFinesse(3, 'lundi');
    expect(finesseRetenue('lundi')).toBe(3);
    expect(finesseRetenue('mardi')).toBe(2);
  });

  it('une nouvelle version repart du plus beau, une mémoire abîmée aussi', () => {
    memoire.set('noctambre-finesse', '0.0.1|3|lundi');
    expect(finesseRetenue('lundi')).toBe(0);
    memoire.set('noctambre-finesse', 'n’importe quoi');
    expect(finesseRetenue('lundi')).toBe(0);
  });

  it('sans mémoire du tout, le jeu tourne quand même', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('non'); }, setItem: () => { throw new Error('non'); } });
    expect(finesseRetenue('lundi')).toBe(0);
    expect(() => retenirFinesse(2, 'lundi')).not.toThrow();
  });
});
