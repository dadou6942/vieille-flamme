import { describe, expect, it } from 'vitest';
import { IDS_AMELIORATIONS, type IdAmelioration } from '../src/donnees/ameliorations';
import { ENNEMIS, PLAFOND_ENNEMIS, VEILLEUR } from '../src/donnees/ennemis';
import { cirePourNiveau } from '../src/donnees/lampiste';
import { IDS_QUARTIERS, QUARTIERS, REVERBERE } from '../src/donnees/quartier';
import { RYTHME, STAGNATION, VAGUES } from '../src/donnees/vagues';
import { Champ } from '../src/moteur/champ';
import { dansRect } from '../src/moteur/geometrie';
import { PAS, Partie } from '../src/moteur/partie';
import { calculerStatistiques } from '../src/moteur/statistiques';
import { choisirCarte, Pilote, REACTION, voir, type Style } from '../outils/pilote';

const QUARTIER = QUARTIERS.cendres;

const ARRET = { x: 0, y: 0 };

function sansApparitions(): Partie {
  const p = new Partie(1);
  p.ennemis = [];
  p.fioles = [];
  Object.assign(p, { peupler: () => undefined });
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
    for (let t = 0; t < 1; t += PAS) p.avancer(PAS, ARRET);
    expect(p.reverberes[0]!.allume).toBe(true);
    expect(p.nbAllumes).toBe(1);
    expect(p.vie).toBeGreaterThanOrEqual(40 + REVERBERE.souffle.vie);
  });

  it('gardent l’effort de qui s’éloigne un moment', () => {
    const p = sansApparitions();
    aller(p, 0);
    for (let t = 0; t < 4; t += PAS) p.avancer(PAS, ARRET);
    const { progres } = p.reverberes[0]!;
    aller(p, 1);
    for (let t = 0; t < 5; t += PAS) p.avancer(PAS, ARRET);
    expect(p.reverberes[0]!.progres).toBe(progres);
    expect(progres).toBeGreaterThan(0.2);
  });

  it('repoussent les ombres à chaque quart du chemin', () => {
    const p = sansApparitions();
    Object.assign(p, { tirer: () => undefined });
    aller(p, 0);
    for (let t = 0; t < REVERBERE.duree[0] + 0.5; t += PAS) p.avancer(PAS, ARRET);
    expect(p.relever().filter((e) => e.type === 'sursaut')).toHaveLength(REVERBERE.sursauts.nombre - 1);
  });

  it('tiennent les Moucheurs en respect : aucun ne charge qui est dans le cercle', () => {
    const p = sansApparitions();
    Object.assign(p, { tirer: () => undefined });
    aller(p, 0);
    for (let i = 0; i < 4; i++) p.faireNaitre('moucheur', p.joueur.x + 140 * Math.cos(i), p.joueur.y + 100 * Math.sin(i));
    for (let t = 0; t < 6; t += PAS) p.avancer(PAS, ARRET);
    expect(p.relever().some((e) => e.type === 'inspire')).toBe(false);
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

  it('le dernier allumé fait venir le Veilleur, pas la victoire', () => {
    const p = sansApparitions();
    p.reverberes.forEach((r, i) => (r.allume = i > 0));
    p.reverberes[0]!.progres = 0.999;
    aller(p, 0);
    for (let t = 0; t < 0.2; t += PAS) p.avancer(PAS, ARRET);
    expect(p.nbAllumes).toBe(5);
    expect(p.phase).toBe('jeu');
    expect(p.gardien).toBeNull();
    for (let t = 0; t < VEILLEUR.attente + 0.1; t += PAS) p.avancer(PAS, ARRET);
    expect(p.gardien).not.toBeNull();
  });

  it('sont tous accessibles, et loin des murs', () => {
    const champ = new Champ(QUARTIER.largeur, QUARTIER.hauteur, QUARTIER.batiments);
    for (const lieu of [...QUARTIER.reverberes, ...QUARTIER.mimes, ...QUARTIER.reverberes.map((r) => r.fiole), ...QUARTIER.coffrets]) {
      expect(QUARTIER.batiments.some((b) => dansRect(lieu.x, lieu.y, b, 14))).toBe(false);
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
    const id = p.choix[0] as IdAmelioration;
    const avant = p.niveaux[id];
    p.choisir(id);
    expect(p.niveaux[id]).toBe(avant + 1);
    expect(p.phase).toBe('jeu');
  });

  it('ignorent un choix qui n’était pas proposé', () => {
    const p = sansApparitions();
    p.cireRecue = cirePourNiveau(1);
    p.avancer(PAS, ARRET);
    const absent = IDS_AMELIORATIONS.find((id) => !p.choix.includes(id) && p.niveaux[id] === 0)!;
    p.choisir(absent);
    expect(p.niveaux[absent]).toBe(0);
    expect(p.phase).toBe('choix');
  });

  it('ne proposent plus ce qui est au maximum, ni une quatrième arme', () => {
    const p = sansApparitions();
    Object.assign(p.niveaux, { lanterne: 6, cloche: 6, perche: 6, huile: 4, verre: 3, meche: 4 });
    p.cireRecue = cirePourNiveau(1);
    p.avancer(PAS, ARRET);
    expect(p.choix).toEqual(['verre']);
  });

  it('quand il ne reste rien à prendre, la nuit continue sans s’arrêter', () => {
    const p = sansApparitions();
    Object.assign(p.niveaux, { lanterne: 6, cloche: 6, perche: 6, huile: 4, verre: 4, meche: 4 });
    p.cireRecue = cirePourNiveau(1);
    p.avancer(PAS, ARRET);
    expect(p.niveau).toBe(2);
    expect(p.phase).toBe('jeu');
  });
});

describe('la Nuit', () => {
  it('se rejoue à l’identique avec la même graine', () => {
    const jouer = (): number[] => {
      const p = new Partie(42);
      for (let i = 0; i < 60 * 25 && p.phase === 'jeu'; i++) p.avancer(PAS, { x: Math.sin(i / 90), y: Math.cos(i / 70) });
      return [p.vie, p.joueur.x, p.joueur.y, p.ennemis.length, p.bilan.ombres];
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
    for (let i = 0; i < PLAFOND_ENNEMIS - 10; i++) p.faireNaitre('rampant', 200 + (i % 20) * 12, 550 + Math.floor(i / 20) * 12);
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
      if (p.phase === 'choix') p.choisir(choisirCarte(p, style));
      if (i % REACTION[style] === 0) e = pilote.decider(voir(p));
      p.avancer(PAS, e);
    }
    return p;
  };

  describe('laisse un novice tenir les réverbères sans bouger', () => {
    // le défaut signalé sur le deuxième essai : impossible de rester sous une lampe
    const graines = [3000, 3001, 3002, 3003];
    const lampes = new Map<number, number>();
    const tenir = (g: number): number => {
      if (!lampes.has(g)) lampes.set(g, jouer('novice', g).nbAllumes);
      return lampes.get(g)!;
    };
    // une nuit par essai : ensemble, elles frôlaient la limite de temps sur une machine lente
    it.each(graines)('nuit %i : deux lampes au moins', (g) => expect(tenir(g)).toBeGreaterThanOrEqual(2), 30_000);
    it('l’une d’elles va jusqu’à la cinquième', () => expect(graines.some((g) => tenir(g) === 5)).toBe(true), 60_000);
  });

  it('ne se gagne pas sans bouger', () => {
    for (const g of [1000, 1001, 1002]) expect(jouer('immobile', g).phase).toBe('defaite');
  }, 30_000);

  it('fait affluer les ombres vers qui s’installe loin des lampes, jamais vers qui tient une lampe', () => {
    const p = sansApparitions();
    for (let t = 0; t < STAGNATION.debut - 0.5; t += PAS) p.avancer(PAS, ARRET);
    expect(p.stagnation).toBe(0); // souffler quelques secondes ne coûte rien
    for (let t = 0; t < STAGNATION.plein; t += PAS) p.avancer(PAS, ARRET);
    expect(p.stagnation).toBe(1);
    aller(p, 2);
    for (let t = 0; t < STAGNATION.plein; t += PAS) p.avancer(PAS, ARRET);
    expect(p.reverberes[2]!.allume).toBe(true);
    expect(p.stagnation).toBeLessThan(0.1);
  });

  it('ne laisse pas un joueur très amélioré tenir immobile loin des lampes', () => {
    // le défaut signalé sur le premier essai : quelques améliorations, et l'on tenait sans un geste
    const portes = [
      { t: 60, n: { lanterne: 4, cloche: 1, huile: 3, verre: 2, meche: 1 } },
      { t: 200, n: { lanterne: 4, cloche: 6, verre: 2, huile: 2 } }, // la cloche repousse tout : le cas le plus tenace
      { t: 350, n: { lanterne: 6, encensoir: 5, cierges: 2, huile: 2, verre: 1, semelles: 1 } },
      { t: 200, n: { boite: 6, cloche: 6, neige: 4, chardon: 4 } }, // tout ce qui détourne, gèle ou repousse
    ];
    for (const { t, n } of portes) {
      for (const g of [500, 501]) {
        const p = new Partie(g);
        Object.assign(p.niveaux, n);
        p.stats = calculerStatistiques(p.niveaux);
        p.temps = t;
        while (p.temps < t + 75 && p.phase !== 'defaite') {
          if (p.phase === 'choix') p.choisir(p.choix[0]!);
          p.avancer(PAS, ARRET);
        }
        expect(p.phase).toBe('defaite');
        expect(p.temps - t).toBeGreaterThan(STAGNATION.debut); // mais on a le temps de repartir
      }
    }
  }, 30_000);

  it('ni même tout équipé au grade Soleil', () => {
    // la Montre fige, la Gabardine repousse, le Tablier soigne : rien de tout cela ne doit remplacer la marche
    const pieces = (['chapeau', 'gabardine', 'cle', 'montre'] as const).map((id) => ({ id, grade: 3 as const }));
    const autres = (['capuche', 'tablier', 'mouchettes', 'montre'] as const).map((id) => ({ id, grade: 3 as const }));
    for (const portees of [pieces, autres]) {
      for (const g of [500, 501]) {
        const p = new Partie(g, { pieces: portees });
        Object.assign(p.niveaux, { lanterne: 5, cloche: 5, verre: 2, huile: 2 });
        p.temps = 200;
        while (p.temps < 320 && p.phase !== 'defaite') {
          if (p.phase === 'choix') p.choisir(p.choix[0]!);
          p.avancer(PAS, ARRET);
        }
        expect(p.phase).toBe('defaite');
      }
    }
  }, 30_000);

  it('donne des chiffres sensés à chaque ombre', () => {
    for (const [type, f] of Object.entries(ENNEMIS)) {
      expect(f.vie).toBeGreaterThan(0);
      // un gardien n'a pas de cire : après lui, c'est l'aube
      if (!IDS_QUARTIERS.some((id) => QUARTIERS[id].gardien === type)) expect(f.cire).toBeGreaterThan(0);
      expect(f.morsure).toBeLessThan(20);
    }
  });
});
