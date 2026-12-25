import { describe, expect, it } from 'vitest';
import type { Niveaux } from '../src/donnees/ameliorations';
import { QUARTIERS } from '../src/donnees/quartier';
import type { IdLieu } from '../src/donnees/quartier';
import { graver, reprendre, type NuitGravee } from '../src/moteur/memoire';
import { PAS, Partie } from '../src/moteur/partie';

const ARMES_DU_DEBUT = { lanterne: 6, cloche: 3, perche: 4, cierges: 6, chien: 6, encensoir: 2, phalenes: 4, soufflet: 3 };
const JOUETS = { phalenes: 0, artifice: 6, cerceau: 6, cerfvolant: 6, boite: 6, soldats: 6, marionnettes: 6, neige: 3, allumettes: 3, briquet: 3, chardon: 2, veilleuse: 2, bouillotte: 2, bandouliere: 1 };

/** Une nuit où tout arrive à la fois : beaucoup d'ombres, toutes les armes, le gardien et la Mère. */
function nuitPleine(quartier: IdLieu, niveaux: Partial<Niveaux> = ARMES_DU_DEBUT): Partie {
  const p = new Partie(11, { quartier, nuits: 6, arme: 'phalenes', profondeur: 3 });
  Object.assign(p.niveaux, niveaux);
  for (let i = 0; i < 60 * 24; i++) pas(p, i);
  p.appelerGardien();
  p.appelerMere();
  for (let i = 0; i < 150; i++) p.faireNaitre(i % 4 ? 'rampant' : 'moucheur', p.joueur.x + Math.cos(i) * (200 + 2 * i), p.joueur.y + Math.sin(i) * (200 + 2 * i));
  for (let i = 0; i < 60; i++) pas(p, i);
  return p;
}

function pas(p: Partie, i: number): void {
  p.vie = p.stats.vieMax;
  if (p.phase === 'choix') p.choisir(p.choix[0]!);
  p.avancer(PAS, { x: Math.cos(i / 40), y: Math.sin(i / 55) });
  p.relever();
}

const ranger = (p: Partie): string => JSON.stringify(graver(p));
const rouvrir = (t: string): Partie => reprendre(JSON.parse(t) as NuitGravee);

describe('une nuit mise de côté', () => {
  it.each(Object.keys(QUARTIERS) as IdLieu[])('reprend au pas près : %s', (quartier) => {
    const p = nuitPleine(quartier);
    expect(p.ennemis.length).toBeGreaterThan(20);
    expect(p.gardien).not.toBeNull();
    const texte = ranger(p);
    expect(texte.length).toBeLessThan(300_000); // le téléphone garde cinq millions de signes par site
    const r = rouvrir(texte);
    expect(ranger(r)).toBe(texte);
    // la même marche mène au même endroit, ombre pour ombre
    for (let i = 0; i < 60 * 10; i++) {
      pas(p, i);
      pas(r, i);
    }
    expect(ranger(r)).toBe(ranger(p));
  });

  it('garde aussi les jouets en route : fusées, boîte ouverte, soldats, troupe, ombres gelées', () => {
    const p = nuitPleine('jardins', JOUETS);
    const { arsenal: a } = p;
    expect([a.cerceaux.length, a.cerfs.length, a.soldats.length, a.marionnettes.length].every((n) => n > 0)).toBe(true);
    expect(a.marionnettes.some((m) => m.duree === Infinity)).toBe(true);
    expect(p.ennemis.some((e) => e.froid !== 0)).toBe(true);
    const texte = ranger(p);
    const r = rouvrir(texte);
    expect(ranger(r)).toBe(texte);
    expect(r.etalage).toEqual(p.etalage);
    for (let i = 0; i < 60 * 10; i++) {
      pas(p, i);
      pas(r, i);
    }
    expect(r.arsenal.marionnettes).toHaveLength(p.arsenal.marionnettes.length);
    expect(ranger(r)).toBe(ranger(p));
  });

  it.each([['escorte', 'canaux'], ['siege', 'jardins'], ['chasse', 'cloches']] as const)('reprend aussi une nuit à but au pas près : %s', (but, quartier) => {
    const p = new Partie(4001, { quartier, nuits: 6, but });
    const aller = (q: Partie, i: number): void => {
      const g = q.but!.garde;
      if (g && i % 200 < 120) Object.assign(q.joueur, { x: g.x + 40, y: g.y + 30 }); // il reste près de ce qu'il garde, puis s'éloigne
      pas(q, i);
    };
    for (let i = 0; i < 60 * 70; i++) aller(p, i);
    expect(p.nbAllumes).toBeGreaterThan(but === 'chasse' ? -1 : 0);
    const texte = ranger(p);
    const r = rouvrir(texte);
    expect(ranger(r)).toBe(texte);
    expect(r.but!.id).toBe(but);
    for (let i = 0; i < 60 * 15; i++) {
      aller(p, i);
      aller(r, i);
    }
    expect(ranger(r)).toBe(ranger(p));
  });

  it('garde ses liens : le gardien est bien l’une des ombres, et mène toujours la danse', () => {
    const r = rouvrir(ranger(nuitPleine('canaux')));
    expect(r.ennemis).toContain(r.gardien!.e);
    expect(r.gardien!.e.maitre).toBe(r.gardien);
    expect(r.quartier).toBe(QUARTIERS.canaux);
    expect(r.murs).toBe(QUARTIERS.canaux.batiments);
  });

  it('reprend aussi un choix de cartes en attente, et le mode sans fin', () => {
    const p = new Partie(3, { nuits: 2 });
    p.cireRecue = 1000;
    p.avancer(PAS, { x: 0, y: 0 });
    expect(p.phase).toBe('choix');
    const r = rouvrir(ranger(p));
    expect(r.choix).toEqual(p.choix);
    r.choisir(r.choix[0]!);
    expect(r.phase).toBe('jeu');
    p.phase = 'victoire';
    p.rester();
    expect(rouvrir(ranger(p)).blanche).toBe(p.blanche);
  });
});
