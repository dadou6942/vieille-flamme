import { expect, it } from 'vitest';
import { Mesure, PALIERS } from '../src/mesure';
import { CRANS } from '../src/rendu/finesse';
import type { Partie } from '../src/moteur/partie';
import type { Evenement } from '../src/moteur/types';
import type { Rendu } from '../src/rendu/rendu';

it('la mesure joue jusqu’au bout, à chaque finesse, et rend au téléphone celle qu’il avait', () => {
  const crans: number[] = [];
  let chrono: Map<string, number> | null = null;
  const jouees: Partie[] = [];
  const grands = new Set<string>();
  const vaincues = new Map<string, number>();
  const rendu = {
    prepare: true,
    recommencer: (p: Partie) => void jouees.push(p),
    cran: 1, crans: CRANS.carte, taille: '10×20', moteur: 'carte graphique',
    regler(c: number) { this.cran = c; crans.push(c); },
    recevoir(e: Evenement, p: Partie) { if (e.type === 'mort') vaincues.set(p.quartier.id, (vaincues.get(p.quartier.id) ?? 0) + 1); },
    dessiner(p: Partie) { if (p.gardien) grands.add(p.quartier.id); for (const [k, v] of [['attente', 1], ['scène', 4], ['halos', 3]] as const) chrono?.set(k, (chrono.get(k) ?? 0) + v); },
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
  expect(jouees.reduce((s, p) => s + p.temps, 0)).toBeGreaterThan(duree - 0.5);
  expect(crans).toEqual([0, 0, 0, 0, 0, 0, 4, 1]);
  // une foule, puis deux combats : un gardien qui tient, des lampes allumées, et des ombres qui tombent vraiment
  expect(jouees.map((p) => p.quartier.id)).toEqual(['cendres', 'cendres', 'canaux']);
  expect([...grands]).toEqual(['cendres', 'canaux']);
  expect(jouees[1]!.nbAllumes).toBe(4);
  for (const q of ['cendres', 'canaux']) expect(vaincues.get(q), q).toBeGreaterThan(40);
  for (const p of jouees) expect(p.phase).toBe('jeu');
  expect(chrono).toBeNull();
  const lignes = (m as unknown as { lignes: string[] }).lignes;
  expect(lignes).toHaveLength(PALIERS.length);
  expect(lignes[1]).toContain('300 ombres (10×20) : 60 images/s');
  expect(lignes[2]).toContain('combat à Cendrefond, 110 ombres et un gardien (10×20) : 60 images/s');
  expect(lignes[2]).toContain('pire 17 ms');
  // chaque détail repart de zéro
  for (const [i, lieu] of [[3, 'Cendrefond'], [5, 'Noyelune']] as const) {
    expect(lignes[i]).toContain(`étapes en ms, combat à ${lieu}`);
    expect(lignes[i]).toContain('scène 3.0, halos 2.0 ; total 5.0, attente 1.0');
  }
});

it('la mesure attend que le quartier soit prêt avant de compter', () => {
  const rendu = { prepare: false, recommencer() {}, cran: 0, crans: CRANS.carte, taille: '10×20', moteur: 'canevas', regler() {}, recevoir() {}, dessiner() {}, chronometrer: () => null };
  const m = new Mesure(rendu as unknown as Rendu);
  const reste = m.reste;
  for (let i = 0; i < 120; i++) m.avancer(1 / 60);
  expect(m.reste).toBe(reste);
  rendu.prepare = true;
  for (let i = 0; i < 125; i++) m.avancer(1 / 60);
  expect(m.reste).toBe(reste - 2);
});
