import { expect, it } from 'vitest';
import { Mesure, PALIERS } from '../src/mesure';
import { CRANS } from '../src/rendu/finesse';
import type { Rendu } from '../src/rendu/rendu';

it('la mesure joue jusqu’au bout, à chaque finesse, et rend au téléphone celle qu’il avait', () => {
  const crans: number[] = [];
  let chrono: Map<string, number> | null = null;
  const rendu = {
    cran: 1, crans: CRANS.carte, taille: '10×20', moteur: 'carte graphique',
    regler(c: number) { this.cran = c; crans.push(c); },
    recevoir() {},
    dessiner() { for (const [k, v] of [['attente', 1], ['scène', 4], ['halos', 3]] as const) chrono?.set(k, (chrono.get(k) ?? 0) + v); },
    chronometrer: (oui: boolean) => (chrono = oui ? new Map() : null),
  };
  const m = new Mesure(rendu as unknown as Rendu);
  const duree = PALIERS.reduce((s, p) => s + p.duree, 0);
  let t = 0;
  while (!m.fini && t < duree + 2) {
    m.avancer(1 / 60);
    t += 1 / 60;
  }
  expect(m.fini).toBe(true);
  // un niveau gagné ne l'arrête pas en route
  expect(m.partie.temps).toBeGreaterThan(duree - 0.5);
  expect(crans).toEqual([0, 0, 0, 2, 4, 0, 1]);
  expect(chrono).toBeNull();
  const lignes = (m as unknown as { lignes: string[] }).lignes;
  expect(lignes).toHaveLength(PALIERS.length);
  expect(lignes[2]).toContain('300 ombres (10×20) : 60 images/s');
  expect(lignes.at(-1)).toContain('scène 3.0, halos 2.0 ; total 5.0, attente 1.0');
});
