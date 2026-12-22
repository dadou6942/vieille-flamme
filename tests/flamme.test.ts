import { describe, expect, it } from 'vitest';
import { FLAMBEE, LANTERNE } from '../src/donnees/armes';
import { ENNEMIS, MOUCHEUR } from '../src/donnees/ennemis';
import { FLAMME, JOUEUR } from '../src/donnees/flamme';
import { PAS, Partie } from '../src/moteur/partie';
import { attrait, calculerStatistiques, niveauxVides, rayonHalo } from '../src/moteur/statistiques';
import type { Entree } from '../src/moteur/types';

const ARRET: Entree = { x: 0, y: 0 };
const NORD: Entree = { x: 0, y: -1 };

/** Une nuit vide : ni Mimes, ni apparitions. */
function nuitVide(): Partie {
  const p = new Partie(1);
  p.ennemis = [];
  Object.assign(p, { peupler: () => undefined });
  return p;
}

function laisser(p: Partie, secondes: number, entree: Entree = ARRET): void {
  for (let i = 0; i < Math.round(secondes / PAS); i++) p.avancer(PAS, entree);
}

describe('la flamme est la vue', () => {
  it('ouvre et referme le halo', () => {
    expect(rayonHalo(100)).toBeGreaterThan(rayonHalo(50));
    expect(rayonHalo(50)).toBeGreaterThan(rayonHalo(10));
    expect(rayonHalo(0)).toBe(FLAMME.halo.base);
  });

  it('un coup réduit la flamme et referme le halo', () => {
    const p = nuitVide();
    p.flamme = 80;
    laisser(p, 2, NORD);
    const avant = { flamme: p.flamme, halo: p.halo };
    expect(p.toucher(20, 0, 0)).toBe(true);
    laisser(p, 0.5, NORD);
    expect(p.flamme).toBeLessThan(avant.flamme - 19);
    expect(p.halo).toBeLessThan(avant.halo - 15);
  });

  it('laisse un répit entre deux coups', () => {
    const p = nuitVide();
    expect(p.toucher(5, 0, 0)).toBe(true);
    expect(p.toucher(5, 0, 0)).toBe(false);
    laisser(p, JOUEUR.repit + 0.05);
    expect(p.toucher(5, 0, 0)).toBe(true);
  });

  it('la nuit est perdue quand la flamme s’éteint', () => {
    const p = nuitVide();
    p.toucher(500, 0, 0);
    p.avancer(PAS, ARRET);
    expect(p.phase).toBe('defaite');
    expect(p.relever().some((e) => e.type === 'defaite')).toBe(true);
  });

  it('marcher consume la flamme, sans jamais tuer', () => {
    const p = nuitVide();
    p.flamme = 9;
    for (let i = 0; i < 40; i++) laisser(p, 0.5, i % 2 ? NORD : { x: 0, y: 1 });
    expect(p.phase).toBe('jeu');
    expect(p.flamme).toBeGreaterThanOrEqual(FLAMME.plancherConsommation - 0.01);
  });

  it('une grande flamme attire plus d’ombres', () => {
    expect(attrait(100, 1)).toBeGreaterThan(attrait(20, 1));
  });
});

describe('lâcher : concentrer la lumière', () => {
  it('la flamme remonte à l’arrêt et le halo se resserre', () => {
    const p = nuitVide();
    p.flamme = 50;
    laisser(p, 1, NORD);
    const { flamme, halo } = p;
    laisser(p, 3);
    expect(p.joueur.concentration).toBe(1);
    expect(p.flamme).toBeGreaterThan(flamme + 3);
    expect(p.halo).toBeLessThan(halo);
  });

  it('brûle ce qui est proche, pas ce qui est loin', () => {
    const p = nuitVide();
    p.flamme = 60;
    laisser(p, 1);
    Object.assign(p, { tirer: () => undefined });
    const pres = p.faireNaitre('moucheur', p.joueur.x + 34, p.joueur.y);
    const loin = p.faireNaitre('moucheur', p.joueur.x, p.joueur.y - 240);
    laisser(p, 0.6);
    expect(pres.vie).toBeLessThan(pres.vieMax);
    expect(loin.vie).toBe(loin.vieMax);
  });

  it('un coup interrompt la reprise', () => {
    const p = nuitVide();
    laisser(p, 1);
    p.toucher(5, 0, 0);
    const { flamme } = p;
    laisser(p, FLAMME.concentration.interruption - 0.1);
    expect(p.flamme).toBeCloseTo(flamme, 5);
  });
});

describe('puissance contre lumière', () => {
  it('la lanterne ne vise que ce qu’elle éclaire', () => {
    const p = nuitVide();
    p.flamme = 30;
    laisser(p, 0.5, NORD);
    p.faireNaitre('mime', p.joueur.x, p.joueur.y - 60); // feinte : jamais visée
    p.faireNaitre('moucheur', p.joueur.x, p.joueur.y - 190);
    laisser(p, 0.3);
    expect(p.projectiles).toHaveLength(0);
    p.faireNaitre('rampant', p.joueur.x + 60, p.joueur.y);
    laisser(p, 0.25);
    expect(p.relever().some((e) => e.type === 'salve')).toBe(true);
  });

  it('la Grande Flambée se paie en flamme et disperse les ombres', () => {
    const p = nuitVide();
    p.niveaux.flambee = 1;
    p.flamme = 80;
    for (let i = 0; i < 6; i++) p.faireNaitre('rampant', p.joueur.x + 70 * Math.cos(i), p.joueur.y + 70 * Math.sin(i));
    Object.assign(p, { tirer: () => undefined, brulerAutour: () => undefined, rechargeFlambee: 0 });
    p.avancer(PAS, ARRET);
    expect(p.flamme).toBeCloseTo(80 - FLAMBEE[0].cout, 1);
    laisser(p, 0.5);
    expect(p.bilan.ombres).toBe(6);
  });

  it('la Grande Flambée se retient quand la flamme est trop basse', () => {
    const p = nuitVide();
    p.niveaux.flambee = 1;
    p.flamme = FLAMME.plancherPuissance;
    for (let i = 0; i < 6; i++) p.faireNaitre('rampant', p.joueur.x + 70 * Math.cos(i), p.joueur.y + 70 * Math.sin(i));
    Object.assign(p, { rechargeFlambee: 0 });
    p.avancer(PAS, ARRET);
    expect(p.ondes).toHaveLength(0);
  });

  it('chaque amélioration a un prix', () => {
    const base = calculerStatistiques(niveauxVides());
    const avec = (id: keyof ReturnType<typeof niveauxVides>) => calculerStatistiques({ ...niveauxVides(), [id]: 1 });
    expect(avec('eclats').braises).toBe(LANTERNE.braises + 1);
    expect(avec('eclats').coutSalve).toBeGreaterThan(0);
    expect(avec('huile').degats).toBeGreaterThan(base.degats);
    expect(avec('huile').facteurHalo).toBeLessThan(1);
    expect(avec('verre').facteurHalo).toBeGreaterThan(1);
    expect(avec('verre').facteurAttrait).toBeGreaterThan(1);
    expect(avec('meche').flammeMax).toBeGreaterThan(base.flammeMax);
    expect(avec('meche').facteurConsommation).toBeGreaterThan(1);
    expect(avec('recueil').reprise).toBeGreaterThan(base.reprise);
    expect(avec('recueil').vitesse).toBeLessThan(base.vitesse);
  });
});

describe('les ombres', () => {
  it('vaincues, elles lâchent une cire qui ravive la flamme', () => {
    const p = nuitVide();
    p.flamme = 40;
    p.joueur.interrompu = 99;
    const e = p.faireNaitre('rampant', p.joueur.x + 40, p.joueur.y);
    p.blesser(e, 999, true);
    expect(p.cires).toHaveLength(ENNEMIS.rampant.cire);
    laisser(p, 1);
    expect(p.cires).toHaveLength(0);
    expect(p.flamme).toBeCloseTo(40 + FLAMME.parCire, 1);
    expect(p.cireRecue).toBe(1);
  });

  it('le Moucheur inspire, puis fonce et souffle la flamme', () => {
    const p = nuitVide();
    Object.assign(p, { tirer: () => undefined, brulerAutour: () => undefined });
    p.flamme = 60;
    p.joueur.interrompu = 99;
    const e = p.faireNaitre('moucheur', p.joueur.x + 150, p.joueur.y);
    laisser(p, 0.9);
    expect(e.etat).toBe('inspire');
    laisser(p, 1.2);
    expect(p.flamme).toBeLessThanOrEqual(60 - MOUCHEUR.souffle + 0.5);
    expect(p.relever().some((ev) => ev.type === 'touche' && ev.souffle)).toBe(true);
  });

  it('on esquive le souffle en s’écartant après le verrouillage', () => {
    const p = nuitVide();
    Object.assign(p, { tirer: () => undefined });
    const e = p.faireNaitre('moucheur', p.joueur.x + 150, p.joueur.y);
    while (!(e.etat === 'inspire' && e.t > MOUCHEUR.inspiration - MOUCHEUR.verrou)) p.avancer(PAS, ARRET);
    laisser(p, 0.7, NORD);
    expect(p.relever().some((ev) => ev.type === 'touche')).toBe(false);
  });

  it('le Mime feint jusqu’à ce qu’on l’approche', () => {
    const p = nuitVide();
    const e = p.faireNaitre('mime', p.joueur.x, p.joueur.y - 150);
    laisser(p, 1);
    expect(e.etat).toBe('feinte');
    laisser(p, 0.8, NORD);
    expect(e.etat).not.toBe('feinte');
    expect(p.relever().some((ev) => ev.type === 'reveilMime')).toBe(true);
  });
});
