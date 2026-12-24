import { describe, expect, it } from 'vitest';
import { estSavoir, niveauxVides } from '../src/donnees/ameliorations';
import { cirePourNiveau } from '../src/donnees/lampiste';
import { IDS_PERSOS, IDS_SAVOIRS, PERSONNAGES, REGLES, SAVOIRS, TIRAGE_SAVOIRS, type IdPerso, type IdSavoir } from '../src/donnees/personnages';
import { persosOuverts, porteurDe } from '../src/moteur/cite';
import { graver, reprendre } from '../src/moteur/memoire';
import { PAS, Partie, type Preparatifs } from '../src/moteur/partie';
import type { Evenement } from '../src/moteur/types';
import { decoder, sauvegardeVide, VERSION } from '../src/sauvegarde';

const RIEN = { x: 0, y: 0 };
/** Une nuit vide, avec qui l'on veut : rien ne naît, rien ne frappe tout seul. */
const nuit = (perso: IdPerso, prep: Preparatifs = {}, savoirs: IdSavoir[] = []): Partie => {
  const p = new Partie(11, { nuits: 3, perso, ...prep });
  Object.assign(p, { peupler: () => undefined });
  Object.assign(p.niveaux, niveauxVides());
  p.perso.savoirs.push(...savoirs);
  return p;
};
const passer = (p: Partie, s: number, fin: () => boolean = () => false): Evenement[] => {
  const vus: Evenement[] = [];
  for (let i = 0; i < s / PAS && !fin(); i++) {
    p.avancer(PAS, RIEN);
    vus.push(...p.relever());
  }
  return vus;
};
const gouttes = (p: Partie, n: number): void => {
  for (let i = 0; i < n; i++) p.cires.push({ x: p.joueur.x, y: p.joueur.y, ox: p.joueur.x, oy: p.joueur.y, valeur: 0.001, attiree: false, v: 0, age: 0 });
  p.avancer(PAS, RIEN);
  p.avancer(PAS, RIEN);
};
const refaire = (p: Partie): void => (p as unknown as { recalculer(): void }).recalculer();
/** Monte d'un niveau et rend les cartes. */
const monter = (p: Partie): Partie['choix'] => {
  p.cireRecue = cirePourNiveau(p.niveau);
  for (let i = 0; i < 5 && p.phase !== 'choix'; i++) p.avancer(PAS, RIEN);
  expect(p.phase).toBe('choix');
  return p.choix;
};

describe('qui porte la lampe', () => {
  it('chacun a sa règle, son point fort, son point faible et trois cartes que nul autre n’a', () => {
    expect(IDS_PERSOS).toHaveLength(6);
    expect(new Set(IDS_PERSOS.flatMap((id) => PERSONNAGES[id].savoirs)).size).toBe(IDS_SAVOIRS.length);
    for (const s of Object.values(SAVOIRS)) expect(s.effet.length).toBeLessThan(75);
    // un seul choisit son arme
    expect(IDS_PERSOS.filter((id) => !PERSONNAGES[id].arme)).toEqual(['noctambre']);
  });

  it('la première et la dernière nuit sont celles du Noctambre', () => {
    expect(new Partie(3, { nuits: 0, perso: 'veuve' }).perso.id).toBe('noctambre');
    expect(new Partie(3, { nuits: 30, perso: 'veuve', quartier: 'place' }).perso.id).toBe('noctambre');
    expect(new Partie(3, { nuits: 1, perso: 'veuve' }).perso.id).toBe('veuve');
    expect(porteurDe({ nuits: 0, quartier: 'cendres', perso: 'fondeur' })).toBe('noctambre');
    expect(porteurDe({ nuits: 9, quartier: 'place', perso: 'fondeur' })).toBe('noctambre');
    expect(porteurDe({ nuits: 9, quartier: 'cendres', perso: 'fondeur' })).toBe('fondeur');
  });

  it('un habitant part avec son arme, le Noctambre avec celle qu’on lui choisit', () => {
    const arme = (perso: IdPerso) => Object.entries(new Partie(3, { nuits: 5, perso, arme: 'cloche' }).niveaux).filter(([, n]) => n > 0).map(([id]) => id);
    expect(arme('noctambre')).toEqual(['cloche']);
    for (const id of IDS_PERSOS.slice(1)) expect(arme(id)).toEqual([PERSONNAGES[id].arme]);
  });

  it('un habitant ne sort qu’une fois sa première demande faite', () => {
    const s = sauvegardeVide();
    expect(persosOuverts(s)).toEqual(['noctambre']);
    s.habitants.astronome = { etape: 1, progres: 0, vu: true };
    expect(persosOuverts(s)).toEqual(['noctambre', 'astronome']);
  });
});

describe('leurs règles', () => {
  it('Alice : vingt gouttes font une bougie, douze avec la Cire douce', () => {
    const { gouttes: vingt, fonte } = REGLES.alice;
    const p = nuit('ciriere');
    gouttes(p, vingt - 1);
    expect(p.arsenal.cierges).toHaveLength(0);
    gouttes(p, 1);
    expect(p.arsenal.cierges).toHaveLength(1);
    const q = nuit('ciriere', {}, ['fonte']);
    gouttes(q, fonte);
    expect(q.arsenal.cierges).toHaveLength(1);
    const r = nuit('noctambre');
    gouttes(r, vingt * 2);
    expect(r.arsenal.cierges).toHaveLength(0);
  });

  it('Hugo : un coup reçu repousse et brûle tout autour, pas deux fois de suite', () => {
    const p = nuit('fondeur');
    p.ennemis = [];
    p.perso.attente = 0;
    const { x, y } = p.joueur;
    const e = p.faireNaitre('ancien', x + 70, y);
    e.etat = 'marche';
    const avant = e.vie;
    p.toucher(5, x + 10, y);
    expect(p.evenements.filter((q) => q.type === 'contrecoup')).toHaveLength(1);
    p.joueur.repit = 0;
    p.toucher(5, x + 10, y);
    expect(p.evenements.filter((q) => q.type === 'contrecoup')).toHaveLength(1);
    passer(p, 0.6);
    expect(e.vie).toBeLessThan(avant);
    // le cuir : trente pour cent de moins
    const perte = (savoirs: IdSavoir[]) => {
      const q = nuit('fondeur', {}, savoirs);
      const v = q.vie;
      q.toucher(10, x, y);
      return v - q.vie;
    };
    expect(perte(['cuir'])).toBeCloseTo(perte([]) * (1 - REGLES.hugo.cuir));
  });

  it('Hugo : chauffé au rouge, il frappe plus fort, puis il refroidit', () => {
    const p = nuit('fondeur', {}, ['rouge']);
    p.ennemis = [];
    passer(p, 0.1);
    const { degats } = p.stats;
    p.toucher(1, p.joueur.x, p.joueur.y);
    passer(p, 0.1);
    expect(p.stats.degats).toBeCloseTo(degats + REGLES.hugo.rouge.degats);
    p.ennemis = [];
    passer(p, REGLES.hugo.rouge.duree + 0.2);
    expect(p.stats.degats).toBeCloseTo(degats);
  });

  it('Rose : quatre cartes, et un coup sur douze secondes passe à côté', () => {
    expect(monter(nuit('veuve'))).toHaveLength(4);
    expect(monter(nuit('ciriere'))).toHaveLength(3);
    const p = nuit('veuve', {}, ['pressentiment']);
    const { x, y } = p.joueur;
    p.toucher(10, x, y);
    expect(p.vie).toBe(p.stats.vieMax);
    p.joueur.repit = 0;
    p.toucher(10, x, y);
    expect(p.vie).toBeLessThan(p.stats.vieMax);
  });

  it('Lila : sa doublure entre à quelques pas, les ombres la suivent, puis elle éclate', () => {
    const p = nuit('actrice');
    p.ennemis = [];
    p.perso.attente = 0;
    const { x, y } = p.joueur;
    passer(p, PAS);
    expect(p.doublures).toHaveLength(1);
    const d = p.doublures[0]!;
    expect(Math.hypot(d.x - x, d.y - y)).toBeGreaterThan(50);
    p.arsenal.brasiers = []; // pour voir courir l'ombre jusqu'au bout
    const e = p.faireNaitre('ancien', d.x + (d.x - x), d.y + (d.y - y));
    e.etat = 'marche';
    const loin = Math.hypot(e.x - d.x, e.y - d.y);
    passer(p, 1.5);
    expect(e.leurre).toBe(d);
    expect(Math.hypot(e.x - d.x, e.y - d.y)).toBeLessThan(loin);
    const vie = e.vie;
    const vus = passer(p, 3.5);
    expect(vus.some((q) => q.type === 'rideau')).toBe(true);
    expect(p.doublures).toHaveLength(0);
    expect(e.vie).toBeLessThan(vie);
  });

  it('Lila : une Fausse lampe devient sa doublure, au lieu de la mordre', () => {
    const p = nuit('actrice');
    p.ennemis = [];
    p.perso.attente = 99;
    const e = p.faireNaitre('mime', p.joueur.x + 80, p.joueur.y);
    e.etat = 'feinte';
    passer(p, PAS * 2);
    expect(p.doublures).toHaveLength(1);
    expect(p.ennemis.includes(e) && !e.mort).toBe(false);
    expect(p.vie).toBe(p.stats.vieMax);
  });

  it('Jules : une étoile sur la plus solide, deux avec la Carte du ciel', () => {
    for (const [savoirs, n] of [[[], 1], [['carteDuCiel'], 2]] as [IdSavoir[], number][]) {
      const p = nuit('astronome', {}, savoirs);
      p.ennemis = [];
      const { x, y } = p.joueur;
      const faible = p.faireNaitre('rampant', x + 60, y);
      const forte = p.faireNaitre('ancien', x - 90, y);
      for (const e of [faible, forte]) Object.assign(e, { etat: 'marche', vueLibre: true });
      p.perso.attente = 0;
      passer(p, PAS);
      expect(p.arsenal.etoiles).toHaveLength(n);
      expect(Math.hypot(p.arsenal.etoiles[0]!.x - forte.x, p.arsenal.etoiles[0]!.y - forte.y)).toBeLessThan(10);
    }
  });

  it('le Noctambre : chaque lampe allumée renforce ses armes', () => {
    const p = nuit('noctambre', {}, ['tour']);
    refaire(p);
    const avant = p.stats.degats;
    p.reverberes[0]!.allume = true;
    p.reverberes[1]!.allume = true;
    refaire(p);
    expect(p.stats.degats).toBeCloseTo(avant + 2 * REGLES.tour);
  });
});

describe('les savoir-faire', () => {
  const proposes = (p: Partie, jusque: number): number[] => {
    const vus: number[] = [];
    while (p.niveau < jusque) {
      const cartes = monter(p);
      if (cartes.some(estSavoir)) vus.push(p.niveau);
      p.choisir(cartes.find((c) => !estSavoir(c))!);
    }
    return vus;
  };

  it('viennent aux niveaux dits, et jamais la première nuit', () => {
    for (const id of IDS_PERSOS) {
      const vus = proposes(nuit(id), 17);
      expect(vus).toHaveLength(TIRAGE_SAVOIRS.length);
      // une évolution garde sa place : le savoir-faire attend alors le niveau suivant
      vus.forEach((n, i) => expect(n).toBeGreaterThanOrEqual(TIRAGE_SAVOIRS[i]!));
      expect(vus[0]).toBe(TIRAGE_SAVOIRS[0]);
    }
    expect(proposes(new Partie(11, { nuits: 0 }), 10)).toEqual([]);
  });

  it('changer les cartes ne fait pas perdre la sienne', () => {
    const p = nuit('fondeur');
    p.relances = 3;
    while (p.niveau < TIRAGE_SAVOIRS[0] - 1) p.choisir(monter(p)[0]!);
    const savoir = monter(p).find(estSavoir)!;
    expect(PERSONNAGES.fondeur.savoirs).toContain(savoir);
    for (let i = 0; i < 3; i++) {
      expect(p.relancer()).toBe(true);
      expect(p.choix.at(-1)).toBe(savoir);
      expect(p.choix).toHaveLength(3);
    }
    p.choisir(savoir);
    expect(p.perso.savoirs).toEqual([savoir]);
    expect(p.nuit.savoirs).toBe(1);
  });

  it('le Marc de café donne trois changements de plus', () => {
    const p = nuit('veuve');
    const avant = p.relances;
    monter(p);
    p.choix = ['marc'];
    p.choisir('marc');
    expect(p.relances).toBe(avant + REGLES.rose.relances);
  });

  it('Deux as donne parfois deux niveaux, jamais une évolution par surprise', () => {
    const p = nuit('veuve', {}, ['deuxAs']);
    let doubles = 0;
    for (let i = 0; i < 90; i++) {
      p.niveaux.lanterne = i % 5;
      p.phase = 'choix';
      p.choix = ['lanterne'];
      p.choisir('lanterne');
      const gagne = p.niveaux.lanterne - (i % 5);
      if (gagne === 2) doubles++;
      expect(p.niveaux.lanterne).toBeLessThanOrEqual(5);
    }
    expect(doubles).toBeGreaterThan(10);
    expect(p.relever().filter((e) => e.type === 'deuxAs')).toHaveLength(doubles);
  });
});

describe('la mémoire', () => {
  it.each(IDS_PERSOS)('une nuit de %s reprend au pas près', (id) => {
    const p = new Partie(23, { nuits: 6, perso: id });
    p.perso.savoirs.push(...PERSONNAGES[id].savoirs);
    refaire(p);
    const pas = (q: Partie, i: number): void => {
      q.vie = Math.max(q.vie, 60);
      if (q.phase === 'choix') q.choisir(q.choix[0]!);
      q.avancer(PAS, { x: Math.cos(i / 40), y: Math.sin(i / 55) });
      q.relever();
    };
    for (let i = 0; i < 60 * 26 || (id === 'actrice' && !p.ennemis.some((e) => e.leurre)); i++) pas(p, i);
    const texte = JSON.stringify(graver(p));
    const r = reprendre(JSON.parse(texte));
    expect(r.perso).toEqual(p.perso);
    // l'ombre court toujours après la même doublure, pas après sa copie
    for (const e of r.ennemis) if (e.leurre && e.leurre.t < e.leurre.duree) expect(r.doublures).toContain(e.leurre);
    for (let i = 0; i < 60 * 8; i++) {
      pas(p, i);
      pas(r, i);
    }
    expect(JSON.stringify(graver(r))).toBe(JSON.stringify(graver(p)));
  });
});

describe('sauvegarde version 10', () => {
  it('les aubes d’avant sont celles du Noctambre', () => {
    const { perso: _, aubesDe: __, ...avant } = { ...sauvegardeVide(), nuits: 20, victoires: 7, lampes: 60 };
    const s = decoder(JSON.stringify({ ...avant, version: 9 }));
    expect(s).toMatchObject({ version: VERSION, perso: 'noctambre', victoires: 7, lampes: 60 });
    expect(s.aubesDe).toEqual({ noctambre: 7, ciriere: 0, fondeur: 0, veuve: 0, actrice: 0, astronome: 0 });
  });

  it('un personnage inconnu, ou pas encore rentré, rend la lampe au Noctambre', () => {
    const vide = sauvegardeVide();
    expect(decoder(JSON.stringify({ ...vide, perso: 'personne' })).perso).toBe('noctambre');
    expect(decoder(JSON.stringify({ ...vide, perso: 'veuve' })).perso).toBe('noctambre');
    const habitants = { ...vide.habitants, veuve: { etape: 1, progres: 0, vu: true } };
    expect(decoder(JSON.stringify({ ...vide, lampes: 200, habitants, perso: 'veuve' })).perso).toBe('veuve');
  });
});
