import { describe, expect, it } from 'vitest';
import type { IdArme } from '../src/donnees/armes';
import { ENNEMIS, MOUCHEUR, VEUVE } from '../src/donnees/ennemis';
import { effetsPortes, IDS_OBJETS, OBJETS, POUVOIRS, type Grade, type IdObjet, type Piece } from '../src/donnees/objets';
import { IDS_PRESAGES, PRESAGES } from '../src/donnees/presages';
import { durete } from '../src/donnees/talents';
import { PAS, Partie, type Preparatifs } from '../src/moteur/partie';
import type { Evenement } from '../src/moteur/types';

const porter = (...p: [IdObjet, Grade][]): Piece[] => p.map(([id, grade]) => ({ id, grade }));

function nuitVide(prep: Preparatifs = {}): Partie {
  const p = new Partie(1, prep);
  p.ennemis = [];
  p.fioles = [];
  p.coffrets = [];
  Object.assign(p, { peupler: () => undefined });
  return p;
}
function laisser(p: Partie, secondes: number): Evenement[] {
  for (let i = 0; i < Math.round(secondes / PAS); i++) p.avancer(PAS, { x: 0, y: 0 });
  return p.relever();
}

describe('ce qu’on porte', () => {
  it('chaque objet, dès la Cendre, améliore ce qu’il annonce', () => {
    const nu = new Partie(1).stats;
    for (const id of IDS_OBJETS) {
      const { stat } = OBJETS[id];
      const s = new Partie(1, { pieces: porter([id, 0]) }).stats;
      expect(JSON.stringify(s), `${id} (${stat})`).not.toBe(JSON.stringify(nu));
    }
  });

  it('s’additionne, et l’on commence avec toute sa vie', () => {
    const pieces = porter(['chapeau', 1], ['gabardine', 2], ['alliance', 0]);
    expect(effetsPortes(pieces).vieMax).toBe(16 + 32 + 6);
    const p = new Partie(1, { pieces });
    expect(p.stats.vieMax).toBe(154);
    expect(p.vie).toBe(154);
  });

  it('reste acquis quand on choisit une carte', () => {
    const p = nuitVide({ pieces: porter(['gabardine', 1]) });
    p.cireRecue = 5;
    laisser(p, 0.1);
    p.choisir(p.choix[0]!);
    expect(p.stats.vieMax).toBeGreaterThanOrEqual(120);
  });
});

describe('les pouvoirs', () => {
  it('le Chapeau arrête un coup, puis se fait attendre', () => {
    const p = nuitVide({ pieces: porter(['chapeau', 1]) });
    expect(p.gardePrete).toBe(true);
    p.toucher(30, 0, 0);
    expect(p.vie).toBe(p.stats.vieMax);
    expect(p.relever().map((e) => e.type)).toContain('pare');
    expect(p.gardePrete).toBe(false);
    laisser(p, 2);
    p.toucher(30, 0, 0);
    expect(p.vie).toBeCloseTo(p.stats.vieMax - 30);
    laisser(p, OBJETS.chapeau.forces[1]);
    expect(p.gardePrete).toBe(true);
  });

  it('le Chapeau de Cendre n’arrête rien', () => {
    const p = nuitVide({ pieces: porter(['chapeau', 0]) });
    p.toucher(30, 0, 0);
    expect(p.vie).toBe(p.stats.vieMax - 30);
  });

  it('la Gabardine repousse les ombres quand on est blessé', () => {
    const p = nuitVide({ pieces: porter(['gabardine', 1]) });
    const e = p.faireNaitre('rampant', p.joueur.x + 120, p.joueur.y);
    e.vie = 1e6;
    laisser(p, 0.9); // le temps de sortir des pavés
    e.x = p.joueur.x + 60;
    p.toucher(5, 0, 0);
    expect(p.ondes).toHaveLength(1);
    laisser(p, 0.25);
    expect(e.x - p.joueur.x).toBeGreaterThan(75);
    laisser(p, 1);
    p.toucher(5, 0, 0);
    expect(p.ondes).toHaveLength(0); // pas deux fois de suite
  });

  it('la Montre fige le cercle toutes les vingt-cinq secondes, s’il y a quelqu’un', () => {
    const p = nuitVide({ pieces: porter(['montre', 1]) });
    expect(laisser(p, POUVOIRS.arret + 1).some((e) => e.type === 'arret')).toBe(false);
    const e = p.faireNaitre('ancien', p.joueur.x + 90, p.joueur.y);
    e.vie = 1e6;
    p.joueur.x += 200; // il a marché : rester planté userait la Montre
    e.x += 200;
    expect(laisser(p, 0.3).some((v) => v.type === 'arret')).toBe(true);
    expect(e.fige).toBeGreaterThan(0.5);
  });

  it('la Coiffe à miroir agrandit le cercle à chaque lampe', () => {
    const p = nuitVide({ pieces: porter(['miroir', 3]) });
    const avant = p.stats.halo;
    const r = p.reverberes[0]!;
    Object.assign(p.joueur, { x: r.x + 30, y: r.y + 24 });
    r.progres = 0.999;
    laisser(p, 0.2);
    expect(p.nbAllumes).toBe(1);
    expect(p.stats.halo).toBeGreaterThan(avant * 1.03);
  });

  it('l’Alliance frappe plus fort sous un tiers de vie, et se rendort après', () => {
    const p = nuitVide({ pieces: porter(['alliance', 2]) });
    const avant = p.stats.degats;
    p.vie = p.stats.vieMax * 0.3;
    laisser(p, 0.05);
    expect(p.stats.degats).toBeGreaterThan(avant * 1.3);
    p.vie = p.stats.vieMax;
    laisser(p, 0.05);
    expect(p.stats.degats).toBeCloseTo(avant);
  });

  it('la Capuche adoucit les larmes, la Redingote mord les Anciens, le Tablier soigne', () => {
    const larme = (pieces: Piece[]): number => {
      const p = nuitVide({ pieces });
      p.larmes.push({ x: p.joueur.x, y: p.joueur.y, ox: p.joueur.x, oy: p.joueur.y, vx: 0, vy: 0, age: 0 });
      laisser(p, 0.1);
      return p.stats.vieMax - p.vie;
    };
    expect(larme([])).toBeCloseTo(VEUVE.degats);
    expect(larme(porter(['capuche', 2]))).toBeCloseTo(VEUVE.degats * 0.5);
    expect(MOUCHEUR.souffle).toBeGreaterThan(0);

    const coup = (pieces: Piece[], type: 'ancien' | 'rampant'): number => {
      const p = nuitVide({ pieces });
      const e = p.faireNaitre(type, p.joueur.x + 80, p.joueur.y);
      e.vie = e.vieMax = 1e6;
      p.blesser(e, 100, true);
      return 1e6 - e.vie;
    };
    expect(coup(porter(['redingote', 2]), 'ancien')).toBeCloseTo(125);
    expect(coup(porter(['redingote', 2]), 'rampant')).toBeCloseTo(100);

    const p = nuitVide({ pieces: porter(['tablier', 3]) });
    p.vie = 50;
    for (let i = 0; i < POUVOIRS.moisson; i++) p.blesser(p.faireNaitre('rampant', p.joueur.x + 300, p.joueur.y), 1e6, true);
    expect(p.vie).toBe(55);
  });

  it('la Clé fige les ombres quand la lampe sursaute, le Médaillon cache des coffrets, la Burette embrase large', () => {
    const p = nuitVide({ pieces: porter(['cle', 2]) });
    const r = p.reverberes[0]!;
    Object.assign(p.joueur, { x: r.x + 30, y: r.y + 24 });
    r.progres = 0.249;
    const e = p.faireNaitre('ancien', r.x + 70, r.y + 30);
    e.vie = 1e6;
    laisser(p, 0.6);
    expect(e.fige).toBeGreaterThan(0);

    expect(new Partie(1, { pieces: porter(['medaillon', 2]) }).coffrets).toHaveLength(new Partie(1).coffrets.length + 2);

    const rayon = (pieces: Piece[]): number => {
      const q = nuitVide({ pieces });
      q.fioles.push({ x: q.joueur.x, y: q.joueur.y } as Partie['fioles'][number]);
      laisser(q, 0.1);
      return q.ondes.find((o) => o.type === 'fiole')!.rMax;
    };
    expect(rayon(porter(['burette', 1]))).toBeCloseTo(rayon([]) * 1.2);
  });

  it('les Mouchettes font laisser plus de fioles', () => {
    const compter = (pieces: Piece[]): number => {
      const p = nuitVide({ pieces });
      let n = 0;
      for (let i = 0; i < 4000; i++) {
        p.blesser(p.faireNaitre('rampant', p.joueur.x + 300, p.joueur.y), 1e6, true);
        n += p.fioles.length;
        p.fioles = [];
        p.cires = [];
        p.ennemis = [];
      }
      return n;
    };
    expect(ENNEMIS.rampant.fiole).toBeGreaterThan(0);
    expect(compter(porter(['mouchettes', 3]))).toBeGreaterThan(compter([]) * 1.6);
  });

  it('la Couronne de papier donne de l’avance à l’arme de départ', () => {
    for (const [grade, niveau] of [[0, 1], [1, 2], [2, 3], [3, 4]] as const) {
      const p = new Partie(1, { arme: 'cerceau', pieces: porter(['couronne', grade]) });
      expect(p.niveaux.cerceau).toBe(niveau);
      expect(p.niveau).toBe(1); // l'avance ne coûte aucune carte
    }
  });

  it('l’Habit de dompteur renforce ce qui se bat pour toi, et rien d’autre', () => {
    const force = (arme: IdArme, pieces: Piece[]): number => {
      const p = nuitVide({ arme, pieces });
      const e = p.faireNaitre('rampant', p.joueur.x + 60, p.joueur.y);
      Object.assign(e, { etat: 'marche', fige: 99, vie: 1e7, vieMax: 1e7 });
      let coup = 0;
      for (let i = 0; i < 60 * 4 && !coup; i++) {
        p.avancer(PAS, { x: 0, y: 0 });
        coup = e.vieMax - e.vie;
      }
      return coup;
    };
    const habit = porter(['dompteur', 2]);
    for (const arme of ['chien', 'soldats', 'marionnettes', 'phalenes'] as const) expect(force(arme, habit) / force(arme, []), arme).toBeCloseTo(1.35, 5);
    expect(force('lanterne', habit)).toBeCloseTo(force('lanterne', []), 5);
  });

  it('le Tisonnier attise tout ce qui brûle', () => {
    const brulure = (pieces: Piece[]): number => {
      const p = nuitVide({ pieces });
      const e = p.faireNaitre('ancien', p.joueur.x + 80, p.joueur.y);
      p.arsenal.enflammer(e, 10, 2);
      return e.brulure;
    };
    expect(brulure(porter(['tisonnier', 3])) / brulure([])).toBeCloseTo(1.7);
    expect(brulure(porter(['tisonnier', 0]))).toBeCloseTo(brulure([]));
  });

  it('le Diapason renforce les combinaisons', () => {
    const unisson = (pieces: Piece[]): number => {
      const p = nuitVide({ pieces });
      const sans = p.stats.degats;
      p.accords.push('unisson');
      (p as unknown as { recalculer(): void }).recalculer();
      return p.stats.degats - sans;
    };
    expect(unisson([])).toBeCloseTo(0.3);
    expect(unisson(porter(['diapason', 3]))).toBeCloseTo(0.6);
  });
});

it('les nuits profondes durcissent de plus en plus vite, sans changer les deux premières', () => {
  expect(durete(1)).toBe(0);
  expect(durete(2)).toBe(1);
  for (let p = 3; p < 12; p++) expect(durete(p) - durete(p - 1)).toBeGreaterThan(durete(p - 1) - durete(p - 2));
});

describe('les présages', () => {
  it('paient plus, et rendent bien la nuit différente', () => {
    for (const id of IDS_PRESAGES) {
      const [calme, rude] = [null, id].map((presage) => {
        const p = new Partie(5, { presage });
        p.bilan.ombres = 1000;
        p.reverberes.forEach((r) => { r.allume = true; });
        return p.etincelles;
      }) as [number, number];
      expect(rude).toBe(Math.round(calme * PRESAGES[id].etincelles));
      expect(new Partie(5, { presage: id }).nuit.presage).toBe(true);
    }
    expect(new Partie(5).nuit.presage).toBe(false);
  });

  it('avare : la lampe qui prend rend cinq fois moins de vie', () => {
    const rendu = (presage: 'avare' | null): number => {
      const p = nuitVide({ presage });
      const r = p.reverberes[0]!;
      Object.assign(p.joueur, { x: r.x + 30, y: r.y + 24 });
      p.vie = 20;
      r.progres = 0.999;
      laisser(p, 0.05);
      expect(p.nbAllumes).toBe(1);
      return p.vie - 20;
    };
    expect(rendu('avare')).toBeLessThan(rendu(null) * 0.35);
  });
});
