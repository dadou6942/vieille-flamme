import { describe, expect, it } from 'vitest';
import { AMELIORATIONS, IDS_AMELIORATIONS } from '../src/donnees/ameliorations';
import { ENNEMIS, PLAFOND_ENNEMIS } from '../src/donnees/ennemis';
import { cirePourNiveau, EMBRASEMENT, FLAMME, MAINS } from '../src/donnees/lampiste';
import { QUARTIER, REVERBERE } from '../src/donnees/quartier';
import { RYTHME, VAGUES } from '../src/donnees/vagues';
import { Champ } from '../src/moteur/champ';
import { dansRect } from '../src/moteur/geometrie';
import { PAS, Partie } from '../src/moteur/partie';
import { calculerStatistiques } from '../src/moteur/statistiques';
import { Pilote, type Style } from '../outils/pilote';

const ARRET = { x: 0, y: 0, lache: false };

function sansApparitions(): Partie {
  const p = new Partie(1);
  p.ennemis = [];
  Object.assign(p, { peupler: () => undefined, pousserMains: () => undefined });
  return p;
}

function aller(p: Partie, i: number): void {
  const r = QUARTIER.reverberes[i]!;
  Object.assign(p.joueur, { x: r.x + 30, y: r.y + 20, ox: r.x + 30, oy: r.y + 20 });
}

describe('les réverbères', () => {
  it('se rallument en tenant la position, puis rendent de la vie', () => {
    const p = sansApparitions();
    p.vie = 40;
    aller(p, 0);
    for (let t = 0; t < REVERBERE.duree[0] - 0.5; t += PAS) p.avancer(PAS, ARRET);
    expect(p.reverberes[0]!.allume).toBe(false);
    expect(p.vie).toBe(40);
    expect(p.flamme).toBe(FLAMME.depart); // tenir ne coûte rien d'autre que le danger
    for (let t = 0; t < 1; t += PAS) p.avancer(PAS, ARRET);
    expect(p.reverberes[0]!.allume).toBe(true);
    expect(p.nbAllumes).toBe(1);
    expect(p.vie).toBeGreaterThanOrEqual(40 + REVERBERE.souffle.vie);
  });

  it('avancent d’un bond quand on embrase dans leur cercle', () => {
    const p = sansApparitions();
    aller(p, 0);
    p.flamme = FLAMME.max;
    p.avancer(PAS, { ...ARRET, lache: true });
    expect(p.reverberes[0]!.progres).toBeCloseTo(EMBRASEMENT.avanceReverbere, 1);
    expect(p.reverberes[1]!.progres).toBe(0);
  });

  it('allumés, ils soignent un moment, puis faiblissent', () => {
    const p = sansApparitions();
    aller(p, 0);
    Object.assign(p.reverberes[0]!, { allume: true, reserve: 3 });
    p.vie = 30;
    for (let t = 0; t < 6; t += PAS) p.avancer(PAS, ARRET);
    expect(p.vie).toBeCloseTo(30 + 3 * REVERBERE.refuge.soin, 0);
    expect(p.reverberes[0]!.reserve).toBe(0);
  });

  it('les trois allumés donnent la victoire', () => {
    const p = sansApparitions();
    for (const r of p.reverberes) r.allume = true;
    p.avancer(PAS, ARRET);
    expect(p.phase).toBe('victoire');
  });

  it('sont tous accessibles, et loin des murs', () => {
    const champ = new Champ(QUARTIER.largeur, QUARTIER.hauteur, QUARTIER.batiments);
    for (const lieu of [...QUARTIER.reverberes, ...QUARTIER.mimes]) {
      expect(QUARTIER.batiments.some((b) => dansRect(lieu.x, lieu.y, b, 24))).toBe(false);
      champ.viser(lieu.x, lieu.y);
      expect(champ.direction(QUARTIER.depart.x, QUARTIER.depart.y, { x: 0, y: 0 })).toBe(true);
    }
  });
});

describe('les niveaux', () => {
  it('proposent trois améliorations différentes et appliquent le choix', () => {
    const p = sansApparitions();
    p.cireRecue = cirePourNiveau(1);
    p.avancer(PAS, ARRET);
    expect(p.phase).toBe('choix');
    expect(new Set(p.choix).size).toBe(3);
    const t = p.temps;
    p.avancer(PAS, ARRET);
    expect(p.temps).toBe(t); // la Nuit attend
    const id = p.choix[0]!;
    p.choisir(id);
    expect(p.niveaux[id]).toBe(1);
    expect(p.phase).toBe('jeu');
  });

  it('ignorent un choix qui n’était pas proposé', () => {
    const p = sansApparitions();
    p.cireRecue = cirePourNiveau(1);
    p.avancer(PAS, ARRET);
    const absent = IDS_AMELIORATIONS.find((id) => !p.choix.includes(id))!;
    p.choisir(absent);
    expect(p.niveaux[absent]).toBe(0);
    expect(p.phase).toBe('choix');
  });

  it('ne proposent plus ce qui est au maximum', () => {
    const p = sansApparitions();
    for (const id of IDS_AMELIORATIONS) if (id !== 'verre') p.niveaux[id] = AMELIORATIONS[id].niveauMax;
    p.cireRecue = cirePourNiveau(1);
    p.avancer(PAS, ARRET);
    expect(p.choix).toEqual(['verre']);
  });
});

describe('la Nuit', () => {
  it('se rejoue à l’identique avec la même graine', () => {
    const jouer = (): number[] => {
      const p = new Partie(42);
      for (let i = 0; i < 60 * 25 && p.phase === 'jeu'; i++) p.avancer(PAS, { x: Math.sin(i / 90), y: Math.cos(i / 70), lache: i % 200 === 0 });
      return [p.vie, p.flamme, p.joueur.x, p.joueur.y, p.ennemis.length, p.bilan.ombres];
    };
    expect(jouer()).toEqual(jouer());
  });

  it('fait naître les ombres hors du halo, hors des murs', () => {
    const p = new Partie(5);
    const connus = new Set(p.ennemis.map((e) => e.id));
    for (let i = 0; i < 60 * 30 && p.phase === 'jeu'; i++) {
      p.avancer(PAS, ARRET);
      for (const e of p.ennemis) {
        if (connus.has(e.id)) continue;
        connus.add(e.id);
        expect(Math.hypot(e.x - p.joueur.x, e.y - p.joueur.y)).toBeGreaterThan(p.stats.halo);
        expect(QUARTIER.batiments.some((b) => dansRect(e.x, e.y, b))).toBe(false);
      }
    }
    expect(connus.size).toBeGreaterThan(10);
  });

  it('respire : chaque vague a son creux', () => {
    const p = sansApparitions();
    p.temps = RYTHME.periode * 1.5;
    const crete = p.debitActuel().debit;
    p.temps = RYTHME.periode * 2;
    expect(p.debitActuel().debit).toBeLessThan(crete * 0.4);
  });

  it('ne dépasse jamais le plafond d’ombres', () => {
    const p = new Partie(3);
    p.vie = 1e9;
    p.temps = VAGUES.at(-1)!.t;
    for (let i = 0; i < PLAFOND_ENNEMIS - 5; i++) p.faireNaitre('rampant', 200 + (i % 20) * 12, 550 + Math.floor(i / 20) * 12);
    for (let i = 0; i < 300; i++) {
      p.avancer(PAS, ARRET);
      if (p.phase === 'choix') p.choisir(p.choix[0]!);
      expect(p.ennemis.length).toBeLessThanOrEqual(PLAFOND_ENNEMIS);
    }
  });

  const jouer = (style: Style, graine: number): Partie => {
    const p = new Partie(graine);
    const pilote = new Pilote(style);
    let e = ARRET;
    for (let i = 0; i < 60 * 300 && (p.phase === 'jeu' || p.phase === 'choix'); i++) {
      if (p.phase === 'choix') p.choisir(p.choix[0]!);
      e = i % 9 === 0
        ? pilote.decider({ x: p.joueur.x, y: p.joueur.y, vie: p.vie / p.stats.vieMax, pleine: p.pleine, niveau: p.niveau, ennemis: p.ennemis, cires: p.cires, mains: p.mains, reverberes: p.reverberes })
        : { ...e, lache: false };
      p.avancer(PAS, e);
    }
    return p;
  };

  it('peut être gagnée par un joueur correct', () => {
    expect([1000, 1001, 1002, 1003, 1004].some((g) => jouer('moyen', g).phase === 'victoire')).toBe(true);
  }, 30_000);

  it('ne se gagne pas sans bouger', () => {
    for (const g of [1000, 1001, 1002]) expect(jouer('immobile', g).phase).toBe('defaite');
  }, 30_000);

  it('punit l’immobilité même quand on est très amélioré', () => {
    // le défaut signalé sur le premier prototype : quelques améliorations, et l'on tenait sans un geste
    for (const g of [500, 501, 502]) {
      const p = new Partie(g);
      Object.assign(p.niveaux, { eclats: 4, huile: 5, verre: 4, flambee: 2 });
      p.stats = calculerStatistiques(p.niveaux);
      p.temps = 60;
      while (p.temps < 120 && p.phase !== 'defaite') {
        if (p.phase === 'choix') p.choisir(p.choix[0]!);
        p.avancer(PAS, { ...ARRET, lache: true });
      }
      expect(p.phase).toBe('defaite');
      expect(p.temps - 60).toBeGreaterThan(MAINS.patience + MAINS.intervalle * 3); // mais pas d'un coup
    }
  }, 30_000);

  it('donne des chiffres sensés à chaque ombre', () => {
    for (const f of Object.values(ENNEMIS)) {
      expect(f.vie).toBeGreaterThan(0);
      expect(f.cire).toBeGreaterThan(0);
      expect(f.morsure).toBeLessThan(20);
    }
  });
});
