import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Allure, CRANS, finesseRetenue, Journal, retenirFinesse } from '../src/rendu/finesse';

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

  it('réagit en moins de deux secondes à une lenteur franche', () => {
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

  it('laisse passer quelques secondes chargées, mais pas une lenteur qui dure', () => {
    const passagere = new Allure(CRANS.carte);
    for (let i = 0; i < 6000; i++) expect(passagere.suivre(i % 600 < 80 ? 0.021 : 1 / 60)).toBe(false);
    const durable = new Allure(CRANS.carte);
    expect(jouer(durable, 400, (d) => 0.02 * (d / 2.2) ** 2)).toEqual([0, 1]);
  });

  it('un téléphone à bout de souffle n’est pas pris pour une longue absence', () => {
    const a = new Allure(CRANS.carte);
    jouer(a, 400, (d) => 0.4 * (d / 2.2) ** 2);
    expect(a.cran).toBeGreaterThan(0);
  });

  it('ne juge pas le réveil de la carte graphique, au début d’une nuit', () => {
    const a = new Allure(CRANS.carte);
    a.recommencer();
    for (let i = 0; i < 600; i++) expect(a.suivre(i < 90 ? 0.033 : 1 / 60)).toBe(false);
  });

  it('regagne un cran entre deux nuits quand tout va bien, jamais en pleine nuit', () => {
    const retenir = vi.fn();
    const a = new Allure(CRANS.carte, 2, retenir);
    expect(a.recommencer()).toBe(false); // rien n'est encore prouvé
    expect(jouer(a, 3000, () => 0.012)).toEqual([2]);
    expect(a.recommencer()).toBe(true);
    expect(a.cran).toBe(1);
    expect(retenir).not.toHaveBeenCalled();
    jouer(a, 3000, () => 0.012);
    expect(retenir).toHaveBeenLastCalledWith(1);
    expect(a.recommencer()).toBe(true);
    jouer(a, 3000, () => 0.012);
    expect(a.recommencer()).toBe(false);
    expect(a.cran).toBe(0);
  });

  it('s’il rechute, il attend de plus en plus de nuits avant d’y revenir', () => {
    // un téléphone qui tient le deuxième cran, pas le premier
    const a = new Allure(CRANS.carte, 1);
    const essais: number[] = [];
    for (let nuit = 0; nuit < 20; nuit++) {
      if (a.recommencer()) essais.push(nuit);
      jouer(a, 3000, (d) => (d > 2 ? 0.021 : 0.012));
      expect(a.cran).toBe(1);
    }
    expect(essais).toEqual([1, 3, 7, 15]);
  });

  it('s’arrête au dernier cran', () => {
    const a = new Allure(CRANS.canevas);
    jouer(a, 6000, (d) => 0.05 * d);
    expect(a.cran).toBeLessThan(CRANS.canevas.length);
  });
});

it('le journal raconte ce qui s’est passé en jeu', () => {
  const j = new Journal();
  expect(j.texte).toContain('pas encore joué');
  for (let i = 0; i < 600; i++) j.noter(i % 10 ? 1 / 60 : 1 / 30);
  j.noter(30); // une autre application est passée devant
  expect(j.texte.split('\n')).toEqual(['en jeu depuis le lancement : 11 s, 55 images/s, 10 % lentes ; finesse : inchangée', 'pires accrocs en jeu : aucun', 'moments les plus lents : aucun']);
  j.changer(1, 5.4);
  j.changer(2, 67);
  expect(j.texte).toContain('finesse : cran 2 à 0:05, cran 3 à 1:07');
});

it('le journal retient les pires accrocs et les pires secondes, avec ce qu’on voyait', () => {
  const j = new Journal();
  let vu = 0;
  const scene = (): string => `scène ${++vu}`;
  const calme = (s: number): void => { for (let i = 0; i < s * 60; i++) j.noter(1 / 60, scene); };
  calme(5);
  expect(vu).toBe(0); // on ne raconte rien tant que tout va bien
  j.noter(0.08, scene);
  j.noter(0.12, scene); // le même moment, en pire
  j.noter(0.05, scene);
  calme(5);
  for (let i = 0; i < 90; i++) j.noter(1 / 40, scene); // deux secondes de peine
  calme(5);
  for (let k = 0; k < 9; k++) {
    j.noter(0.04 + k / 1000, scene);
    calme(3);
  }
  const [, accrocs, lents] = j.texte.split('\n');
  expect(accrocs).toMatch(/^pires accrocs en jeu : 120 ms \(scène 2\) ; 48 ms \(scène \d+\) ; 47 ms/);
  expect(accrocs!.split(' ; ')).toHaveLength(6);
  expect(lents).toMatch(/^moments les plus lents : 40 images\/s \(scène \d+\)/);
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
