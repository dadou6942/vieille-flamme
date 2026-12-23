import { describe, expect, it } from 'vitest';
import { ACCORD, accordDe, ACCORDS, IDS_ACCORDS } from '../src/donnees/accords';
import { estArme, estFelee, lireCarte } from '../src/donnees/ameliorations';
import { ARMES, IDS_ARMES, NIVEAU_EVOLUE } from '../src/donnees/armes';
import { ENNEMIS, JUMELLES, MERE, PORTEUR, SONNEUR } from '../src/donnees/ennemis';
import { FELEES, IDS_FELEES, TIRAGE_FELEES } from '../src/donnees/felees';
import { cirePourNiveau } from '../src/donnees/lampiste';
import { QUARTIERS, TIRAGE } from '../src/donnees/quartier';
import { MARCHAND, OFFRES, PROCESSION } from '../src/donnees/rencontres';
import { Alea } from '../src/moteur/alea';
import { Champ } from '../src/moteur/champ';
import { dansRect } from '../src/moteur/geometrie';
import { PAS, Partie, type Preparatifs } from '../src/moteur/partie';
import { tirerLampes, tirerMimes } from '../src/moteur/tirage';
import type { Ennemi } from '../src/moteur/types';

const ARRET = { x: 0, y: 0 };
const laisser = (p: Partie, s: number): void => {
  for (let t = 0; t < s; t += PAS) p.avancer(PAS, ARRET);
};

/** Une nuit déjà connue, vide, et un Lampiste sans arme : on ne mesure que ce qu'on y pose. */
function vide(prep: Preparatifs = {}): Partie {
  const p = new Partie(3, { nuits: 5, ...prep });
  Object.assign(p, { peupler: () => undefined });
  p.ennemis = [];
  p.rencontres.congedier();
  return p;
}
const desarmer = (p: Partie): Partie => {
  for (const id of IDS_ARMES) p.niveaux[id] = 0;
  return p;
};
const poser = (p: Partie, type: Ennemi['type'], dx: number, dy: number): Ennemi => {
  const e = p.faireNaitre(type, p.joueur.x + dx, p.joueur.y + dy);
  e.etat = 'marche';
  return e;
};

describe('les lampes changent de place', () => {
  const q = QUARTIERS.cendres;

  it('la première nuit est toujours la même, les suivantes non', () => {
    const noms = (graine: number, nuits: number): string => new Partie(graine, { nuits }).reverberes.map((r) => r.nom).join();
    expect(noms(1, 0)).toBe(noms(2, 0));
    const tirages = new Set(Array.from({ length: 20 }, (_, i) => noms(i, 3)));
    expect(tirages.size).toBeGreaterThan(12);
  });

  it('sont espacées, atteignables, et jamais collées au départ', () => {
    const champ = new Champ(q.largeur, q.hauteur, q.batiments);
    for (let g = 0; g < 60; g++) {
      const lampes = tirerLampes(q, new Alea(g));
      expect(new Set(lampes.map((r) => r.nom)).size).toBe(TIRAGE.lampes);
      for (const [i, r] of lampes.entries()) {
        expect(Math.hypot(r.x - q.depart.x, r.y - q.depart.y)).toBeGreaterThan(TIRAGE.depart - 1);
        for (const s of lampes.slice(i + 1)) expect(Math.hypot(r.x - s.x, r.y - s.y)).toBeGreaterThan(400);
      }
      expect(tirerMimes(q, lampes, new Alea(g)).length).toBeGreaterThan(3);
    }
    for (const lieu of [...q.reverberes, ...q.reverberes.map((r) => r.fiole), ...q.porches]) {
      expect(q.batiments.some((b) => dansRect(lieu.x, lieu.y, b, 12))).toBe(false);
      champ.viser(lieu.x, lieu.y);
      expect(champ.direction(q.depart.x, q.depart.y, { x: 0, y: 0 })).toBe(true);
    }
  });
});

describe('le Sonneur', () => {
  it('s’annonce, puis presse les autres tant qu’il est là', () => {
    const p = desarmer(vide());
    const s = poser(p, 'sonneur', 180, 0);
    const r = poser(p, 'rampant', 250, 40);
    r.fige = 1e9;
    s.repos = 0;
    laisser(p, SONNEUR.preavis * 0.8);
    expect(s.etat).toBe('sonne');
    expect(r.hate).toBe(0);
    laisser(p, SONNEUR.preavis * 0.4);
    expect(r.hate).toBeGreaterThan(0);
    expect(p.relever().some((e) => e.type === 'glas')).toBe(true);
    p.blesser(s, 1e9, true);
    expect(r.hate).toBe(0);
  });
});

describe('les Jumelles', () => {
  const couple = (p: Partie): [Ennemi, Ennemi] => {
    const a = poser(p, 'jumelle', -70, -130);
    const b = poser(p, 'jumelle', 70, -130);
    a.lien = b;
    b.lien = a;
    a.repos = b.repos = 0;
    return [a, b];
  };

  it('le fil prévient avant de balayer, puis blesse une fois', () => {
    const p = desarmer(vide());
    couple(p);
    laisser(p, JUMELLES.preavis * 0.9);
    expect(p.vie).toBe(p.stats.vieMax);
    expect(p.relever().some((e) => e.type === 'tend')).toBe(true);
    laisser(p, JUMELLES.balayage + 0.3);
    expect(p.vie).toBeCloseTo(p.stats.vieMax - JUMELLES.degats, 0);
  });

  it('en vaincre une rompt le fil', () => {
    const p = desarmer(vide());
    const [a, b] = couple(p);
    laisser(p, 0.3);
    p.blesser(a, 1e9, true);
    expect(b.lien).toBeNull();
    laisser(p, JUMELLES.preavis + JUMELLES.balayage);
    expect(p.relever().some((e) => e.type === 'rompu')).toBe(true);
    expect(p.vie).toBeGreaterThan(p.stats.vieMax - JUMELLES.degats);
  });
});

describe('le Porteur', () => {
  it('laisse sortir ce qu’il portait', () => {
    const p = desarmer(vide());
    const e = poser(p, 'porteur', 150, 0);
    p.blesser(e, 1e9, true);
    laisser(p, PAS);
    expect(p.ennemis.filter((o) => o.type === 'rampant')).toHaveLength(PORTEUR.contenu);
  });
});

describe('la Mère des Veuves', () => {
  it('vient après la troisième lampe, à partir de la troisième nuit', () => {
    for (const [nuits, attendue] of [[0, false], [1, false], [2, true]] as const) {
      const p = new Partie(3, { nuits });
      Object.assign(p, { peupler: () => undefined });
      p.ennemis = [];
      p.reverberes.forEach((r, i) => { r.allume = i < MERE.lampe - 1; });
      const r = p.reverberes[MERE.lampe - 1]!;
      r.progres = 0.999;
      Object.assign(p.joueur, { x: r.x + 24, y: r.y + 24 });
      laisser(p, 0.5);
      p.joueur.repit = 1e9;
      laisser(p, MERE.attente + 0.2);
      expect(p.mere !== null).toBe(attendue);
    }
  });

  it('laisse un coffret, et la nuit continue', () => {
    const p = desarmer(vide());
    const avant = p.coffrets.length;
    const { e } = p.appelerMere();
    p.joueur.repit = 1e9;
    laisser(p, MERE.entree + 0.2);
    p.blesser(e, 1e9, true);
    p.avancer(PAS, ARRET);
    expect(p.coffrets).toHaveLength(avant + 1);
    expect(p.mere).toBeNull();
    expect(p.phase).toBe('jeu');
  });

  it('annonce tout ce qu’elle fait', () => {
    const p = desarmer(vide());
    p.appelerMere();
    p.joueur.repit = 1e9;
    const gestes = new Set<string>();
    for (let t = 0; t < 30; t += PAS) {
      p.avancer(PAS, ARRET);
      for (const ev of p.relever()) if (ev.type === 'geste') gestes.add(ev.geste);
    }
    expect([...gestes].sort()).toEqual(['filles', 'larmes', 'voile']);
  });
});

describe('le Soufflet et le Chien de cire', () => {
  it('le Soufflet brûle devant, pas derrière', () => {
    const p = vide({ arme: 'soufflet' });
    Object.assign(p.joueur, { dirX: 0, dirY: -1 });
    const devant = poser(p, 'ancien', 0, -80);
    const derriere = poser(p, 'ancien', 0, 100);
    devant.fige = derriere.fige = 1e9;
    laisser(p, 2);
    expect(devant.vie).toBeLessThan(devant.vieMax);
    expect(derriere.vie).toBe(derriere.vieMax);
  });

  it('le Chien mord, et fond s’il s’éloigne trop', () => {
    const p = vide({ arme: 'chien' });
    const e = poser(p, 'ancien', 110, 0);
    e.fige = 1e9;
    laisser(p, 2.5);
    expect(e.vie).toBeLessThan(e.vieMax);
    p.ennemis = [];
    p.arsenal.chiens[0]!.x = p.joueur.x + p.stats.halo * 4;
    Object.assign(p.arsenal.chiens[0]!, { cible: null, vx: 0, vy: 0 });
    let fondu = false;
    for (let t = 0; t < 1.5 && !fondu; t += PAS) {
      p.arsenal.chiens[0]!.x = p.joueur.x + p.stats.halo * 4;
      p.avancer(PAS, ARRET);
      fondu = p.arsenal.chiens[0]!.fondu;
    }
    expect(fondu).toBe(true);
    laisser(p, 2);
    expect(p.arsenal.chiens[0]!.fondu).toBe(false);
  });

  it('ne se trouvent pas en chemin la toute première nuit', () => {
    for (let g = 0; g < 30; g++) {
      const p = new Partie(g);
      for (let n = 0; n < 6; n++) {
        p.cireRecue = cirePourNiveau(p.niveau);
        p.avancer(PAS, ARRET);
        expect(p.choix.some((id) => id === 'soufflet' || id === 'chien' || estFelee(id))).toBe(false);
        p.choisir(p.choix[0]!);
      }
    }
  });
});

describe('les accords', () => {
  it('chaque paire d’armes en a un, et tous servent', () => {
    const vus = new Set<string>();
    for (const a of IDS_ARMES) for (const b of IDS_ARMES) {
      if (a === b) continue;
      expect(ACCORDS[accordDe(a, b)]).toBeDefined();
      expect(accordDe(a, b)).toBe(accordDe(b, a));
      vus.add(accordDe(a, b));
    }
    expect([...vus].sort()).toEqual([...IDS_ACCORDS].sort());
  });

  it('s’éveillent à la deuxième évolution, et frappent', () => {
    for (const [a, b] of [['lanterne', 'cloche'], ['lanterne', 'perche'], ['lanterne', 'cierges'], ['cloche', 'chien'], ['cloche', 'phalenes'], ['perche', 'cierges'], ['lanterne', 'soufflet']] as const) {
      const p = vide({ arme: a });
      p.niveaux[a] = NIVEAU_EVOLUE;
      p.niveaux[b] = NIVEAU_EVOLUE - 1;
      p.niveaux[ARMES[b].evolution.avec] = 1;
      (p as unknown as { recalculer(): void }).recalculer();
      const avant = p.stats.degats;
      Object.assign(p, { phase: 'choix', choix: [b], offrande: 'niveau' });
      p.choisir(b);
      const accord = accordDe(a, b);
      expect(p.accords).toEqual([accord]);
      if (accord === 'unisson') expect(p.stats.degats).toBeCloseTo(avant + ACCORD.unisson.degats);
      desarmer(p);
      p.ennemis = [];
      const es = Array.from({ length: 6 }, (_, i) => poser(p, 'ancien', Math.cos(i) * 80, Math.sin(i) * 80));
      for (const e of es) e.fige = 1e9;
      if (accord === 'unisson') continue;
      if (accord === 'follets') for (let i = 0; i < 12; i++) p.blesser(poser(p, 'rampant', 70, 20 + i), 1e9, true);
      laisser(p, 4);
      expect(es.reduce((s, e) => s + e.vieMax - e.vie, 0), accord).toBeGreaterThan(0);
    }
  });
});

describe('les cartes fêlées', () => {
  it('disent leur prix, et le prennent', () => {
    for (const id of IDS_FELEES) {
      const p = vide();
      const carte = lireCarte(id, p.niveaux);
      expect(carte.prix).toBeTruthy();
      const avant = { ...p.stats };
      Object.assign(p, { phase: 'choix', choix: [id], offrande: 'niveau' });
      p.choisir(id);
      expect(p.felees).toEqual([id]);
      const { effets, fragile, sevrage } = FELEES[id];
      if (effets.vieMax) expect(p.stats.vieMax).toBe(avant.vieMax + effets.vieMax);
      if (id === 'dette') expect(p.niveaux.lanterne).toBe(3);
      if (!effets.vieMax && !fragile && !sevrage) expect(p.stats).not.toEqual(avant);
      if (fragile) {
        const v = p.vie;
        p.joueur.repit = 0;
        p.toucher(10, p.joueur.x, p.joueur.y);
        expect(v - p.vie).toBeCloseTo(10 * (1 + fragile));
      }
    }
  });

  it('une seule à la fois, jamais plus de trois par nuit', () => {
    let vues = 0;
    for (let g = 0; g < 40; g++) {
      const p = new Partie(g, { nuits: 4 });
      Object.assign(p, { peupler: () => undefined });
      p.niveau = TIRAGE_FELEES.niveau;
      for (let n = 0; n < 12; n++) {
        p.ennemis = [];
        p.cireRecue = cirePourNiveau(p.niveau);
        p.avancer(PAS, ARRET);
        if (p.phase !== 'choix') break;
        const f = p.choix.filter(estFelee);
        expect(f.length).toBeLessThanOrEqual(1);
        vues += f.length;
        p.choisir(f[0] ?? p.choix[0]!);
        p.relever();
      }
      expect(p.felees.length).toBeLessThanOrEqual(TIRAGE_FELEES.maximum);
    }
    expect(vues).toBeGreaterThan(20);
  });
});

/** Avance jusqu'à ce que la rencontre paraisse. */
function attendre(quoi: 'procession' | 'marchand'): Partie {
  for (let g = 0; g < 30; g++) {
    const p = desarmer(new Partie(g, { nuits: 5 }));
    Object.assign(p, { peupler: () => undefined });
    p.ennemis = [];
    for (let t = 0; t < 220 && !p.rencontres[quoi]; t += PAS) p.avancer(PAS, ARRET);
    if (p.rencontres[quoi]) return p;
  }
  throw new Error(`aucune rencontre : ${quoi}`);
}

describe('la procession', () => {
  const suivre = (p: Partie, dx: number, duree: number): void => {
    for (let t = 0; t < duree && p.rencontres.procession?.coffret; t += PAS) {
      const c = p.rencontres.procession.file[PROCESSION.rang]!;
      Object.assign(p.joueur, { x: c.x + dx, y: c.y, vx: 0, vy: 0 });
      p.avancer(PAS, ARRET);
    }
  };

  it('laisse son coffret à qui l’accompagne sans y toucher', () => {
    const p = attendre('procession');
    const n = p.coffrets.length;
    suivre(p, 60, PROCESSION.dureeEscorte + 6);
    expect(p.relever().map((e) => e.type)).toContain('offrande');
    expect(p.coffrets).toHaveLength(n + 1);
    expect(p.ennemis.filter((e) => e.type === 'veuve')).toHaveLength(0);
  });

  it('se change en Veuves si on lui prend', () => {
    const p = attendre('procession');
    laisser(p, 6);
    suivre(p, 0, 1);
    expect(p.relever().map((e) => e.type)).toContain('profanation');
    expect(p.phase).toBe('choix');
    expect(p.ennemis.filter((e) => e.type === 'veuve').length).toBeGreaterThan(0);
  });
});

describe('le marchand', () => {
  const aborder = (): Partie => {
    const p = attendre('marchand');
    Object.assign(p.joueur, { x: p.rencontres.marchand!.x + 10, y: p.rencontres.marchand!.y + 10 });
    p.avancer(PAS, ARRET);
    expect(p.offrande).toBe('marchand');
    expect(p.choix).toHaveLength(MARCHAND.offres);
    return p;
  };

  it('se laisse refuser, et n’insiste pas tant qu’on reste près de lui', () => {
    const p = aborder();
    p.refuser();
    expect(p.phase).toBe('jeu');
    laisser(p, 1);
    expect(p.phase).toBe('jeu');
    expect(p.rencontres.marchand).not.toBeNull();
  });

  it('prend son prix en vie, et ne tue personne', () => {
    const etaler = (id: keyof typeof OFFRES): Partie => {
      const p = new Partie(4, { nuits: 4 });
      p.rencontres.marchand = { x: p.joueur.x, y: p.joueur.y, offres: [id], vu: true };
      p.ouvrirEtal([id]);
      return p;
    };
    for (const id of Object.keys(OFFRES) as (keyof typeof OFFRES)[]) {
      const p = etaler(id);
      const { vieMax } = p.stats;
      const v = p.vie;
      p.choisir(id);
      expect(p.rencontres.marchand).toBeNull();
      if (OFFRES[id].toujours) expect(p.stats.vieMax).toBe(vieMax - OFFRES[id].prix);
      else expect(p.vie).toBeCloseTo(v - OFFRES[id].prix);
      expect(p.phase).toBe(id === 'flamme' ? 'choix' : 'jeu');
      if (id === 'flamme') expect(p.choix.every((k) => estArme(k) || k in p.niveaux)).toBe(true);

      const q = etaler(id);
      q.vie = 6;
      Object.assign(q.stats, { vieMax: 60 });
      q.choisir(id);
      expect(q.vie).toBe(6);
      expect(q.phase).toBe('choix');
    }
  });
});

it('chaque ombre a une vie, une vitesse et un rayon', () => {
  for (const e of Object.values(ENNEMIS)) {
    expect(e.vie).toBeGreaterThan(0);
    expect(e.vitesse).toBeGreaterThan(0);
    expect(e.rayon).toBeGreaterThan(5);
  }
});
