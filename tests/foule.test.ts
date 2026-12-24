import { describe, expect, it } from 'vitest';
import { ENNEMIS, NUEE, PLAFOND_ENNEMIS, RUEE } from '../src/donnees/ennemis';
import { JOUEUR } from '../src/donnees/lampiste';
import { dansRect } from '../src/moteur/geometrie';
import { graver, reprendre } from '../src/moteur/memoire';
import { PAS, Partie, type Preparatifs } from '../src/moteur/partie';
import type { Evenement } from '../src/moteur/types';

const RIEN = { x: 0, y: 0 };
/** Une nuit où il ne peut ni mourir ni frapper, pour regarder la foule. */
const nuit = (prep: Preparatifs = { nuits: 3 }): Partie => {
  const p = new Partie(11, prep);
  Object.assign(p, { tirer: () => undefined });
  return p;
};
const passer = (p: Partie, s: number, fin: () => boolean = () => false): Evenement[] => {
  const vus: Evenement[] = [];
  for (let i = 0; i < s / PAS && !fin(); i++) {
    p.vie = p.stats.vieMax;
    p.cireRecue = 0;
    p.avancer(PAS, RIEN);
    vus.push(...p.relever());
  }
  return vus;
};
const allumer = (p: Partie, i: number): void => {
  const r = p.reverberes[i]!;
  Object.assign(p.joueur, { x: r.x + 30, y: r.y + 30, ox: r.x + 30, oy: r.y + 30 });
  r.progres = 0.995;
  passer(p, 2, () => r.allume);
  expect(r.allume).toBe(true);
};

describe('les petites', () => {
  it('viennent par grappes, jamais dans un mur, et pas au tout début', () => {
    const p = nuit();
    passer(p, NUEE.debut - 1);
    expect(p.ennemis.some((e) => e.petite)).toBe(false);
    p.ennemis = [];
    p.temps = NUEE.plein;
    passer(p, 4, () => p.ennemis.filter((e) => e.petite).length >= NUEE.nombre[0]);
    const petites = p.ennemis.filter((e) => e.petite);
    expect(petites.length).toBeGreaterThanOrEqual(NUEE.nombre[0]);
    for (const e of petites) {
      expect(p.murs.some((m) => dansRect(e.x, e.y, m))).toBe(false);
      expect(Math.min(...petites.filter((o) => o !== e).map((o) => Math.hypot(o.x - e.x, o.y - e.y)))).toBeLessThan(120);
    }
  });

  it('ne pèsent qu’une part de Rôdeur : vie, morsure, répit, gouttes', () => {
    const p = nuit();
    p.ennemis = [];
    const grande = p.faireNaitre('rampant', 100, 100);
    const petite = p.naitrePetite(100, 100);
    expect(petite.vieMax).toBeCloseTo(grande.vieMax * NUEE.vie);
    expect(petite.taille).toBeLessThan(0.8);
    p.ennemis = [];
    const { x, y } = p.joueur;
    Object.assign(p.naitrePetite(x + 8, y), { etat: 'marche' });
    p.avancer(PAS, RIEN);
    expect(p.stats.vieMax - p.vie).toBeCloseTo(ENNEMIS.rampant.morsure * NUEE.morsure);
    expect(p.joueur.repit).toBeLessThanOrEqual(NUEE.repit);
    expect(NUEE.repit).toBeLessThan(JOUEUR.repit);
    p.cires = [];
    for (let i = 0; i < 400; i++) p.blesser(p.naitrePetite(x + 300, y), 1e6, true);
    expect(p.cires.length).toBeGreaterThan(400 * NUEE.goutte * 0.6);
    expect(p.cires.length).toBeLessThan(400 * NUEE.goutte * 1.5);
  });
});

describe('la ruée', () => {
  it('s’annonce après la deuxième lampe, puis arrive d’un seul côté', () => {
    const p = nuit();
    allumer(p, 0);
    expect(p.ruee).toBeNull();
    allumer(p, 1);
    expect(p.ruee).not.toBeNull();
    Object.assign(p, { peupler: () => undefined });
    p.ennemis = [];
    const vus = passer(p, RUEE.attente - 0.5);
    expect(vus.filter((e) => e.type === 'ruee')).toHaveLength(1);
    expect(p.ennemis).toHaveLength(0);
    const { angles: [angle], total } = p.ruee!;
    passer(p, 1);
    const cote = p.ennemis.filter((e) => Math.cos(Math.atan2(e.y - p.joueur.y, e.x - p.joueur.x) - angle!) > 0.6);
    expect(cote.length).toBeGreaterThan(p.ennemis.length * 0.7);
    passer(p, RUEE.duree);
    expect(p.ennemis.filter((e) => e.ruee).length).toBeGreaterThan(total * 0.8);
    expect(p.ennemis.length).toBeLessThanOrEqual(PLAFOND_ENNEMIS);
  });

  it('rompue, rend toutes les gouttes laissées par terre', () => {
    const p = nuit();
    allumer(p, 0);
    allumer(p, 1);
    passer(p, RUEE.attente + RUEE.duree + 0.5);
    p.cires = [{ x: p.joueur.x + 900, y: p.joueur.y, ox: 0, oy: 0, valeur: 1, attiree: false, v: 0, age: 0 }];
    for (const e of p.ennemis) if (e.ruee) p.blesser(e, 1e6, true);
    const vus = passer(p, 0.1);
    expect(vus.some((e) => e.type === 'rueeRompue')).toBe(true);
    expect(p.ruee).toBeNull();
    expect(p.cires.every((c) => c.attiree)).toBe(true);
  });

  it('s’éparpille si on la fuit trop longtemps, sans rien rendre', () => {
    const p = nuit();
    allumer(p, 0);
    allumer(p, 1);
    const vus = passer(p, RUEE.attente + RUEE.oubli + 1);
    expect(vus.some((e) => e.type === 'rueeRompue')).toBe(false);
    expect(p.ruee).toBeNull();
    expect(p.ennemis.some((e) => e.ruee)).toBe(false);
  });

  it('épargne la deuxième lampe de la toute première nuit, et cède la place au gardien', () => {
    const p = nuit({ nuits: 0 });
    allumer(p, 0);
    allumer(p, 1);
    expect(p.ruee).toBeNull();
    allumer(p, 2);
    allumer(p, 3);
    expect(p.ruee).not.toBeNull();
    allumer(p, 4);
    expect(p.ruee).toBeNull();
  });

  it('reprend là où le téléphone l’a coupée', () => {
    const p = nuit();
    allumer(p, 0);
    allumer(p, 1);
    passer(p, RUEE.attente + 1);
    const q = reprendre(JSON.parse(JSON.stringify(graver(Object.assign(p, { tirer: undefined })))) as ReturnType<typeof graver>);
    expect(q.ruee).toEqual(p.ruee);
    expect(q.ennemis.filter((e) => e.ruee).length).toBe(p.ennemis.filter((e) => e.ruee).length);
  });
});
