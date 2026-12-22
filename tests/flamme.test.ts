import { describe, expect, it } from 'vitest';
import { LANTERNE } from '../src/donnees/armes';
import { ENNEMIS, MOUCHEUR } from '../src/donnees/ennemis';
import { EMBRASEMENT, FLAMME, JOUEUR, MAINS } from '../src/donnees/lampiste';
import { APPARITION } from '../src/donnees/vagues';
import { PAS, Partie } from '../src/moteur/partie';
import { calculerStatistiques, niveauxVides } from '../src/moteur/statistiques';
import type { Entree } from '../src/moteur/types';

const ARRET: Entree = { x: 0, y: 0, lache: false };
const NORD: Entree = { x: 0, y: -1, lache: false };
const LACHE: Entree = { x: 0, y: 0, lache: true };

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

const sansArme = { tirer: () => undefined };
const sansMains = { pousserMains: () => undefined };

describe('la vie', () => {
  it('un coup coûte de la vie, et ni flamme ni portée', () => {
    const p = nuitVide();
    const { halo } = p.stats;
    expect(p.toucher(20, 0, 0)).toBe(true);
    expect(p.vie).toBe(JOUEUR.vie - 20);
    expect(p.flamme).toBe(FLAMME.depart);
    laisser(p, 0.5, NORD);
    expect(p.stats.halo).toBe(halo);
  });

  it('laisse un répit entre deux coups', () => {
    const p = nuitVide();
    expect(p.toucher(5, 0, 0)).toBe(true);
    expect(p.toucher(5, 0, 0)).toBe(false);
    laisser(p, JOUEUR.repit + 0.05);
    expect(p.toucher(5, 0, 0)).toBe(true);
  });

  it('à zéro, la nuit est perdue', () => {
    const p = nuitVide();
    p.toucher(500, 0, 0);
    p.avancer(PAS, ARRET);
    expect(p.phase).toBe('defaite');
    expect(p.vie).toBe(0);
    expect(p.relever().some((e) => e.type === 'defaite')).toBe(true);
  });
});

describe('la flamme et l’embrasement', () => {
  it('lâcher ne fait rien tant que la flamme n’est pas pleine', () => {
    const p = nuitVide();
    p.flamme = FLAMME.max - 1;
    p.avancer(PAS, LACHE);
    expect(p.ondes).toHaveLength(0);
    expect(p.flamme).toBe(FLAMME.max - 1);
  });

  it('pleine, elle attend le geste : s’arrêter ne la dépense pas', () => {
    const p = nuitVide();
    p.flamme = FLAMME.max;
    laisser(p, 1);
    expect(p.pleine).toBe(true);
    p.avancer(PAS, LACHE);
    expect(p.flamme).toBe(0);
    expect(p.bilan.embrasements).toBe(1);
    expect(p.relever().filter((e) => e.type === 'embrasement')).toHaveLength(1);
  });

  it('brûle ce qui est proche, épargne ce qui est loin', () => {
    const p = nuitVide();
    Object.assign(p, sansArme);
    p.flamme = FLAMME.max;
    for (let i = 0; i < 6; i++) p.faireNaitre('rampant', p.joueur.x + 90 * Math.cos(i), p.joueur.y + 90 * Math.sin(i));
    const loin = p.faireNaitre('rampant', p.joueur.x, p.joueur.y - EMBRASEMENT.rayon - 90);
    p.avancer(PAS, LACHE);
    laisser(p, 0.5);
    expect(p.bilan.ombres).toBe(6);
    expect(loin.vie).toBe(loin.vieMax);
  });

  it('gardée pleine, elle accélère la lanterne', () => {
    const tirs = (flamme: number): number => {
      const p = nuitVide();
      Object.assign(p, sansMains, { nourrir: () => undefined });
      p.flamme = flamme;
      const cible = p.faireNaitre('mime', p.joueur.x + 90, p.joueur.y);
      Object.assign(cible, { etat: 'emerge', t: -99, vie: 1e9 });
      laisser(p, 8);
      return p.relever().filter((e) => e.type === 'salve').length;
    };
    expect(tirs(FLAMME.max)).toBeGreaterThan(tirs(20));
  });

  it('annonce une seule fois qu’elle est pleine', () => {
    const p = nuitVide();
    p.flamme = FLAMME.max - 1;
    for (let i = 0; i < 3; i++) p.blesser(p.faireNaitre('rampant', p.joueur.x + 20, p.joueur.y), 999, true);
    laisser(p, 1);
    expect(p.relever().filter((e) => e.type === 'pleine')).toHaveLength(1);
    expect(p.flamme).toBe(FLAMME.max);
  });
});

describe('les Mains de suie', () => {
  it('préviennent, puis frappent qui reste immobile', () => {
    const p = nuitVide();
    laisser(p, MAINS.sursis + MAINS.patience + 0.1);
    expect(p.relever().some((e) => e.type === 'avertissement')).toBe(true);
    expect(p.vie).toBe(JOUEUR.vie);
    laisser(p, MAINS.preavis);
    expect(p.vie).toBe(JOUEUR.vie - MAINS.degats);
  });

  it('s’évitent d’un pas de côté pendant l’avertissement', () => {
    const p = nuitVide();
    laisser(p, MAINS.sursis + MAINS.patience + 0.1);
    laisser(p, 0.5, NORD);
    laisser(p, 1);
    expect(p.relever().some((e) => e.type === 'mains')).toBe(true);
    expect(p.vie).toBe(JOUEUR.vie);
  });

  it('laissent en paix qui marche, et qui embrase', () => {
    const p = nuitVide();
    laisser(p, MAINS.sursis);
    for (let i = 0; i < 20; i++) laisser(p, 0.5, { x: i % 4 < 2 ? 1 : -1, y: 0, lache: false });
    expect(p.relever().some((e) => e.type === 'avertissement')).toBe(false);
    laisser(p, MAINS.patience + 0.3);
    expect(p.mains).toHaveLength(1);
    p.flamme = FLAMME.max;
    p.avancer(PAS, LACHE);
    expect(p.mains).toHaveLength(0);
  });
});

describe('les améliorations', () => {
  it('rendent chacune plus fort, sans jamais réduire la portée ni la vie', () => {
    const base = calculerStatistiques(niveauxVides());
    const avec = (id: keyof ReturnType<typeof niveauxVides>) => calculerStatistiques({ ...niveauxVides(), [id]: 1 });
    expect(avec('eclats').braises).toBe(LANTERNE.braises + 1);
    expect(avec('huile').degats).toBeGreaterThan(base.degats);
    expect(avec('verre').halo).toBeGreaterThan(base.halo);
    expect(avec('verre').ralentiHalo).toBeGreaterThan(0);
    expect(avec('meche').flammeParCire).toBeGreaterThan(base.flammeParCire);
    expect(avec('flambee').embrasement.rayon).toBeGreaterThan(base.embrasement.rayon);
    expect(avec('manteau').vieMax).toBeGreaterThan(base.vieMax);
    for (const id of Object.keys(niveauxVides()) as (keyof ReturnType<typeof niveauxVides>)[]) {
      expect(avec(id).halo).toBeGreaterThanOrEqual(base.halo);
      expect(avec(id).vieMax).toBeGreaterThanOrEqual(base.vieMax);
    }
  });

  it('le Manteau soigne autant qu’il ajoute', () => {
    const p = nuitVide();
    p.vie = 50;
    p.phase = 'choix';
    p.choix = ['manteau'];
    p.choisir('manteau');
    expect(p.vie).toBe(50 + p.stats.vieMax - JOUEUR.vie);
  });
});

describe('les ombres', () => {
  it('sortent des pavés sans mordre tout de suite', () => {
    const p = nuitVide();
    Object.assign(p, sansArme);
    const e = p.faireNaitre('rampant', p.joueur.x + 12, p.joueur.y);
    laisser(p, APPARITION.emergence - 0.1);
    expect(e.etat).toBe('emerge');
    expect(p.vie).toBe(JOUEUR.vie);
    laisser(p, 0.4);
    expect(p.vie).toBe(JOUEUR.vie - ENNEMIS.rampant.morsure);
  });

  it('la lanterne ne vise que ce qui est dans le halo', () => {
    const p = nuitVide();
    p.faireNaitre('mime', p.joueur.x, p.joueur.y - 110); // feinte : jamais visée
    p.faireNaitre('moucheur', p.joueur.x, p.joueur.y - p.stats.halo - 60);
    laisser(p, 0.5);
    expect(p.projectiles).toHaveLength(0);
    p.faireNaitre('rampant', p.joueur.x + 100, p.joueur.y);
    laisser(p, 0.25);
    expect(p.relever().some((e) => e.type === 'salve')).toBe(true);
  });

  it('vaincues, elles lâchent une cire qui remplit la flamme et fait monter de niveau', () => {
    const p = nuitVide();
    p.blesser(p.faireNaitre('rampant', p.joueur.x + 40, p.joueur.y), 999, true);
    expect(p.cires).toHaveLength(ENNEMIS.rampant.cire);
    laisser(p, 1);
    expect(p.cires).toHaveLength(0);
    expect(p.flamme).toBe(FLAMME.depart + FLAMME.parCire);
    expect(p.cireRecue).toBe(1);
  });

  it('le Moucheur inspire, puis fonce : il blesse et mouche une part de la flamme', () => {
    const p = nuitVide();
    Object.assign(p, sansArme);
    p.flamme = 60;
    const e = p.faireNaitre('moucheur', p.joueur.x + 150, p.joueur.y);
    laisser(p, APPARITION.emergence + 0.9);
    expect(e.etat).toBe('inspire');
    laisser(p, 1.2);
    expect(p.vie).toBe(JOUEUR.vie - MOUCHEUR.souffle);
    expect(p.flamme).toBe(60 - MOUCHEUR.flammeMouchee);
    expect(p.relever().some((ev) => ev.type === 'touche' && ev.souffle)).toBe(true);
  });

  it('on esquive le souffle en s’écartant après le verrouillage', () => {
    const p = nuitVide();
    Object.assign(p, sansArme);
    const e = p.faireNaitre('moucheur', p.joueur.x + 150, p.joueur.y);
    while (!(e.etat === 'inspire' && e.t > MOUCHEUR.inspiration - MOUCHEUR.verrou)) p.avancer(PAS, ARRET);
    laisser(p, 0.7, NORD);
    expect(p.relever().some((ev) => ev.type === 'touche')).toBe(false);
  });

  it('jamais plus de deux Moucheurs ne chargent à la fois', () => {
    const p = nuitVide();
    Object.assign(p, sansArme, sansMains, { vie: 1e9 });
    for (let i = 0; i < 9; i++) p.faireNaitre('moucheur', p.joueur.x + 150 * Math.cos(i), p.joueur.y + 60 * Math.sin(i));
    let max = 0;
    for (let i = 0; i < 60 * 6; i++) {
      p.avancer(PAS, ARRET);
      max = Math.max(max, p.ennemis.filter((e) => e.etat === 'inspire' || e.etat === 'fonce').length);
    }
    expect(max).toBe(MOUCHEUR.simultanes);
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
