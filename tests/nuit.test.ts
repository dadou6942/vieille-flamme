import { describe, expect, it } from 'vitest';
import { AMELIORATIONS, IDS_AMELIORATIONS } from '../src/donnees/ameliorations';
import { ENNEMIS, PLAFOND_ENNEMIS } from '../src/donnees/ennemis';
import { cirePourNiveau } from '../src/donnees/flamme';
import { QUARTIER, REVERBERE } from '../src/donnees/quartier';
import { STAGNATION, VAGUES } from '../src/donnees/vagues';
import { Champ } from '../src/moteur/champ';
import { dansRect } from '../src/moteur/geometrie';
import { PAS, Partie } from '../src/moteur/partie';
import { Pilote } from '../outils/pilote';

const ARRET = { x: 0, y: 0 };

function sansApparitions(): Partie {
  const p = new Partie(1);
  p.ennemis = [];
  Object.assign(p, { peupler: () => undefined });
  return p;
}

function aller(p: Partie, i: number): void {
  const r = QUARTIER.reverberes[i]!;
  Object.assign(p.joueur, { x: r.x + 30, y: r.y + 20, ox: r.x + 30, oy: r.y + 20 });
}

describe('les réverbères', () => {
  it('se rallument en tenant la position, au prix de la flamme', () => {
    const p = sansApparitions();
    p.flamme = 70;
    aller(p, 0);
    const duree = REVERBERE.duree[0];
    for (let t = 0; t < duree - 0.5; t += PAS) p.avancer(PAS, ARRET);
    expect(p.reverberes[0]!.allume).toBe(false);
    expect(p.flamme).toBeLessThan(70 - REVERBERE.don[0] * 0.8);
    for (let t = 0; t < 1; t += PAS) p.avancer(PAS, ARRET);
    expect(p.reverberes[0]!.allume).toBe(true);
    expect(p.nbAllumes).toBe(1);
  });

  it('refusent une flamme trop faible', () => {
    const p = sansApparitions();
    p.flamme = REVERBERE.flammeMin - 3;
    p.joueur.interrompu = 99;
    aller(p, 0);
    for (let t = 0; t < 1; t += PAS) p.avancer(PAS, ARRET);
    expect(p.reverberes[0]!.bloque).toBe(true);
    expect(p.reverberes[0]!.progres).toBe(0);
  });

  it('allumés, ils soignent dans la limite de leur réserve', () => {
    const p = sansApparitions();
    aller(p, 0);
    Object.assign(p.reverberes[0]!, { allume: true, reserve: 10 });
    p.flamme = 30;
    Object.assign(p.joueur, { interrompu: 999 });
    for (let t = 0; t < 5; t += PAS) p.avancer(PAS, ARRET);
    expect(p.flamme).toBeCloseTo(40, 0);
    expect(p.reverberes[0]!.reserve).toBeCloseTo(0, 5);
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
      for (let i = 0; i < 60 * 25 && p.phase === 'jeu'; i++) p.avancer(PAS, { x: Math.sin(i / 90), y: Math.cos(i / 70) });
      return [p.flamme, p.joueur.x, p.joueur.y, p.ennemis.length, p.bilan.ombres];
    };
    expect(jouer()).toEqual(jouer());
  });

  it('fait naître les ombres dans le noir, hors des murs', () => {
    const p = new Partie(5);
    const connus = new Set(p.ennemis.map((e) => e.id));
    for (let i = 0; i < 60 * 30 && p.phase === 'jeu'; i++) {
      p.avancer(PAS, ARRET);
      for (const e of p.ennemis) {
        if (connus.has(e.id)) continue;
        connus.add(e.id);
        expect(Math.hypot(e.x - p.joueur.x, e.y - p.joueur.y)).toBeGreaterThan(p.halo);
        expect(QUARTIER.batiments.some((b) => dansRect(e.x, e.y, b))).toBe(false);
      }
    }
    expect(connus.size).toBeGreaterThan(10);
  });

  it('envoie des Moucheurs à qui s’attarde', () => {
    const p = sansApparitions();
    p.avancer(PAS, ARRET);
    const avant = p.debitActuel().moucheurs;
    for (let t = 0; t < STAGNATION.plein; t += PAS) p.avancer(PAS, ARRET);
    expect(p.debitActuel().moucheurs).toBeGreaterThan(avant + 0.3);
  });

  it('ne dépasse jamais le plafond d’ombres', () => {
    const p = new Partie(3);
    p.flamme = 1e9;
    p.temps = VAGUES.at(-1)!.t;
    for (let i = 0; i < PLAFOND_ENNEMIS - 5; i++) p.faireNaitre('rampant', 200 + (i % 20) * 12, 550 + Math.floor(i / 20) * 12);
    for (let i = 0; i < 300; i++) {
      p.avancer(PAS, ARRET);
      if (p.phase === 'choix') p.choisir(p.choix[0]!);
      expect(p.ennemis.length).toBeLessThanOrEqual(PLAFOND_ENNEMIS);
    }
  });

  it('peut être gagnée, et ne se gagne pas toute seule', () => {
    const jouer = (style: 'presse' | 'immobile', graine: number): string => {
      const p = new Partie(graine);
      const pilote = new Pilote(style);
      let d = ARRET;
      for (let i = 0; i < 60 * 240 && (p.phase === 'jeu' || p.phase === 'choix'); i++) {
        if (p.phase === 'choix') p.choisir(p.choix[0]!);
        if (i % 9 === 0) d = pilote.decider({ x: p.joueur.x, y: p.joueur.y, flamme: p.flamme, flammeMax: p.stats.flammeMax, ennemis: p.ennemis, cires: p.cires, reverberes: p.reverberes });
        p.avancer(PAS, d);
      }
      return p.phase;
    };
    const graines = [1000, 1001, 1002, 1003, 1004, 1005, 1006, 1007];
    // garde-fou d'équilibrage : un joueur automatique médiocre doit gagner au moins une nuit sur huit
    expect(graines.some((g) => jouer('presse', g) === 'victoire')).toBe(true);
    expect(graines.slice(0, 3).every((g) => jouer('immobile', g) === 'defaite')).toBe(true);
  }, 30_000);

  it('donne des chiffres sensés à chaque ombre', () => {
    for (const f of Object.values(ENNEMIS)) {
      expect(f.vie).toBeGreaterThan(0);
      expect(f.cire).toBeGreaterThan(0);
      expect(f.morsure).toBeLessThan(20);
    }
  });
});
