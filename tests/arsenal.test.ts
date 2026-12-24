import { describe, expect, it } from 'vitest';
import { ARMES, EMPLACEMENTS, IDS_ARMES, NIVEAU_EVOLUE, NIVEAU_MAX_ARME, type IdArme } from '../src/donnees/armes';
import { estProposable, IDS_AMELIORATIONS, lireCarte, niveauxVides, peutEvoluer } from '../src/donnees/ameliorations';
import { ANCIEN, VEILLEUR, VEUVE } from '../src/donnees/ennemis';
import { cirePourNiveau, COFFRET } from '../src/donnees/lampiste';
import { IDS_TALENTS, TALENTS, talentsVides, etincellesGagnees, prixTalent } from '../src/donnees/talents';
import { PAS, Partie, type Preparatifs } from '../src/moteur/partie';
import { dansDanger } from '../src/moteur/veilleur';
import type { Entree, Evenement } from '../src/moteur/types';

const ARRET: Entree = { x: 0, y: 0 };

function nuitVide(prep: Preparatifs = {}): Partie {
  const p = new Partie(1, prep);
  p.ennemis = [];
  p.fioles = [];
  p.coffrets = [];
  Object.assign(p, { peupler: () => undefined });
  return p;
}

function laisser(p: Partie, secondes: number, entree: Entree = ARRET): Evenement[] {
  for (let i = 0; i < Math.round(secondes / PAS); i++) p.avancer(PAS, entree);
  return p.relever();
}

/** Ne garde qu'une arme, au niveau voulu. */
function seule(arme: IdArme, niveau: number): Partie {
  const p = nuitVide({ arme });
  p.niveaux[arme] = niveau;
  return p;
}

describe('les six armes', () => {
  it.each(IDS_ARMES)('%s frappe toute seule, et de mieux en mieux', (arme) => {
    // douze ombres increvables autour du Lampiste : on mesure la vie prise en six secondes
    const mesurer = (niveau: number): number => {
      const p = seule(arme, niveau);
      Object.assign(p, { toucher: () => false });
      const cibles = Array.from({ length: 12 }, (_, i) => {
        const e = p.faireNaitre('ancien', p.joueur.x + 85 * Math.cos((i * Math.PI) / 6), p.joueur.y + 85 * Math.sin((i * Math.PI) / 6));
        e.vie = e.vieMax = 1e7;
        return e;
      });
      laisser(p, 6);
      return cibles.reduce((s, e) => s + e.vieMax - e.vie, 0);
    };
    const [un, cinq, evolue] = [1, NIVEAU_MAX_ARME, NIVEAU_EVOLUE].map(mesurer) as [number, number, number];
    expect(un).toBeGreaterThan(0);
    expect(cinq).toBeGreaterThan(un * 1.8);
    expect(evolue).toBeGreaterThan(cinq * 1.1);
  });

  it('la cloche se tait quand personne n’est là', () => {
    const p = seule('cloche', 1);
    expect(laisser(p, 4).some((e) => e.type === 'cloche')).toBe(false);
    p.faireNaitre('ancien', p.joueur.x + 80, p.joueur.y);
    expect(laisser(p, 1.5).some((e) => e.type === 'cloche')).toBe(true);
  });

  it('aucune ne réveille un Mime qui feint', () => {
    for (const arme of IDS_ARMES) {
      const p = seule(arme, NIVEAU_EVOLUE);
      const mime = p.faireNaitre('mime', p.joueur.x + 100, p.joueur.y);
      laisser(p, 4);
      expect(mime.vie).toBe(mime.vieMax);
      expect(mime.etat).toBe('feinte');
    }
  });
});

describe('les évolutions', () => {
  it('demandent une arme au niveau maximal et l’objet qui lui répond', () => {
    for (const id of IDS_ARMES) {
      const n = { ...niveauxVides(), [id]: NIVEAU_MAX_ARME };
      expect(peutEvoluer(id, n)).toBe(false);
      expect(estProposable(id, n)).toBe(false);
      const pret = { ...n, [ARMES[id].evolution.avec]: 1 };
      expect(peutEvoluer(id, pret)).toBe(true);
      expect(lireCarte(id, pret)).toMatchObject({ genre: 'evolution', nom: ARMES[id].evolution.nom });
      expect(estProposable(id, { ...pret, [id]: NIVEAU_EVOLUE })).toBe(false);
    }
  });

  it('sont toujours proposées dès qu’elles sont prêtes', () => {
    for (let g = 0; g < 20; g++) {
      const p = new Partie(g);
      Object.assign(p, { peupler: () => undefined });
      Object.assign(p.niveaux, { lanterne: NIVEAU_MAX_ARME, huile: 1 });
      p.cireRecue = cirePourNiveau(1);
      p.avancer(PAS, ARRET);
      expect(p.choix).toContain('lanterne');
    }
  });

  it('les cartes annoncent la suite avant qu’on ait à la deviner', () => {
    expect(lireCarte('lanterne', { ...niveauxVides(), lanterne: 4 }).promesse).toContain('Huile de colère');
    expect(lireCarte('huile', { ...niveauxVides(), lanterne: 2 }).promesse).toContain('Petite lampe');
  });

  it('respectent les emplacements : trois armes, trois objets', () => {
    const p = new Partie(9);
    Object.assign(p, { peupler: () => undefined });
    for (let i = 0; i < 60; i++) {
      p.cireRecue = cirePourNiveau(p.niveau);
      p.avancer(PAS, ARRET);
      if (p.phase === 'choix') p.choisir(p.choix[i % p.choix.length]!);
    }
    const portes = IDS_AMELIORATIONS.filter((id) => p.niveaux[id] > 0);
    expect(portes.filter((id) => id in ARMES)).toHaveLength(EMPLACEMENTS.armes);
    expect(portes.filter((id) => !(id in ARMES))).toHaveLength(EMPLACEMENTS.passifs);
  });
});

describe('les coffrets', () => {
  it('sont trois par nuit, et offrent un choix sans prendre de niveau', () => {
    const p = new Partie(4);
    Object.assign(p, { peupler: () => undefined });
    expect(p.coffrets).toHaveLength(COFFRET.nombre);
    const c = p.coffrets[0]!;
    Object.assign(p.joueur, { x: c.x, y: c.y });
    p.avancer(PAS, ARRET);
    expect(p.phase).toBe('choix');
    expect(p.offrande).toBe('coffret');
    p.choisir(p.choix[0]!);
    expect(p.niveau).toBe(1);
    expect(c.pris).toBe(true);
    p.avancer(PAS, ARRET);
    expect(p.phase).toBe('jeu');
  });
});

describe('un coffret à plusieurs flammes', () => {
  it('donne autant de cartes que de flammes, puis la rue reprend', () => {
    const p = new Partie(4);
    Object.assign(p, { peupler: () => undefined });
    const c = p.coffrets[0]!;
    Object.assign(p.joueur, { x: c.x, y: c.y });
    const vrai = p.alea.suivant.bind(p.alea);
    let premier = true;
    p.alea.suivant = () => (premier ? ((premier = false), COFFRET.trois / 2) : vrai());
    p.avancer(PAS, ARRET);
    expect(p.relever().find((e) => e.type === 'niveau')).toMatchObject({ flammes: 3 });
    for (let i = 0; i < 3; i++) {
      expect(p.phase).toBe('choix');
      expect(p.choix.length).toBeGreaterThan(0);
      p.choisir(p.choix[0]!);
    }
    expect(p.phase).toBe('jeu');
    expect(p.niveau).toBe(1);
  });
});

describe('une arme qui évolue', () => {
  it('souffle les ombres autour', () => {
    const p = nuitVide();
    Object.assign(p.niveaux, { lanterne: 5, huile: 1 });
    const e = p.faireNaitre('ancien', p.joueur.x + 120, p.joueur.y);
    Object.assign(p, { phase: 'choix', choix: ['lanterne'] });
    p.choisir('lanterne');
    for (let t = 0; t < 0.8; t += PAS) p.avancer(PAS, ARRET);
    expect(e.vie).toBeLessThan(e.vieMax);
    expect(Math.hypot(e.x - p.joueur.x, e.y - p.joueur.y)).toBeGreaterThan(120); // elle recule au lieu d’avancer
  });
});

describe('les Veuves de suie', () => {
  it('gardent leurs distances, et pleurent des larmes qu’un pas de côté évite', () => {
    const touche = (bouge: boolean): boolean => {
      const p = nuitVide();
      Object.assign(p, { tirer: () => undefined });
      const e = p.faireNaitre('veuve', p.joueur.x, p.joueur.y - 200);
      let blesse = false;
      for (let t = 0; t < 8; t += PAS) {
        p.avancer(PAS, bouge && p.larmes.length && t % 4 < 3 ? { x: 1, y: 0 } : ARRET);
        if (p.vie < p.stats.vieMax) blesse = true;
        if (bouge && blesse) break;
        if (bouge && p.larmes.length === 0 && t > 6) break;
      }
      expect(Math.hypot(e.x - p.joueur.x, e.y - p.joueur.y)).toBeGreaterThan(VEUVE.distance * 0.7);
      return blesse;
    };
    expect(touche(false)).toBe(true);
    expect(touche(true)).toBe(false);
  });

  it('leurs larmes sèchent dans la lumière d’un réverbère qu’on tient', () => {
    const p = nuitVide();
    Object.assign(p, { tirer: () => undefined });
    const r = p.reverberes[1]!;
    Object.assign(p.joueur, { x: r.x + 30, y: r.y + 24, ox: r.x + 30, oy: r.y + 24 });
    for (let i = 0; i < 3; i++) p.faireNaitre('veuve', r.x - 190 + i * 30, r.y + 40 + i * 20);
    const ev = laisser(p, 12);
    expect(ev.some((e) => e.type === 'larme')).toBe(true);
    expect(ev.some((e) => e.type === 'touche')).toBe(false);
  });
});

describe('le Veilleur Creux', () => {
  const combat = (prep: Preparatifs = {}): Partie => {
    const p = nuitVide(prep);
    Object.assign(p, { tirer: () => undefined });
    p.appelerGardien();
    return p;
  };

  it('ne prend aucun coup pendant son entrée, puis marche vers le Lampiste', () => {
    const p = combat();
    const { e } = p.gardien!;
    p.blesser(e, 500, true);
    expect(e.vie).toBe(e.vieMax);
    laisser(p, VEILLEUR.entree + 0.3);
    p.blesser(e, 500, true);
    expect(e.vie).toBe(e.vieMax - 500);
  });

  it('annonce tous ses coups : rien ne blesse qui n’ait d’abord été marqué au sol', () => {
    const p = combat();
    const { e } = p.gardien!;
    p.stats.vieMax = p.vie = 1e6;
    let coups = 0;
    for (let t = 0; t < 45; t += PAS) {
      if (t > 15) e.vie = e.vieMax * (t > 30 ? 0.2 : 0.5);
      const marques = p.dangers.filter((d) => !d.frappe && d.t > 0.7).length;
      p.avancer(PAS, ARRET);
      for (const ev of p.relever()) {
        if (ev.type !== 'fracas') continue;
        coups++;
        expect(marques).toBeGreaterThan(0);
      }
    }
    expect(coups).toBeGreaterThan(10);
  });

  it('change de phase en se vidant', () => {
    const p = combat();
    const v = p.gardien!;
    laisser(p, VEILLEUR.entree + 0.2);
    const phases = [0.9, 0.5, 0.2].map((part) => {
      v.e.vie = v.e.vieMax * part;
      return v.phase;
    });
    expect(phases).toEqual([1, 2, 3]);
  });

  it('perd plus de vie près d’une lampe allumée', () => {
    const p = combat();
    const { e } = p.gardien!;
    laisser(p, VEILLEUR.entree + 0.1);
    const r = p.reverberes[0]!;
    Object.assign(r, { allume: true, reserve: 5 });
    p.blesser(e, 100, true);
    const loin = e.vieMax - e.vie;
    Object.assign(e, { x: r.x + 40, y: r.y });
    const avant = e.vie;
    p.blesser(e, 100, true);
    expect(avant - e.vie).toBeCloseTo(loin * (1 + VEILLEUR.brulure));
  });

  it('vaincu, il laisse venir l’aube', () => {
    const p = combat();
    laisser(p, VEILLEUR.entree + 0.1);
    const g = p.gardien!;
    // d'une phase à l'autre il se referme, et rien ne l'atteint : un seul coup, même énorme, ne suffit pas
    for (const phase of [2, 3]) {
      p.blesser(g.e, 1e9, true);
      expect(g.e.vie).toBeCloseTo(g.e.vieMax * VEILLEUR.phases[phase - 2]!);
      expect(g.intouchable).toBe(true);
      while (g.intouchable) p.avancer(PAS, ARRET);
      expect(g.phase).toBe(phase);
      expect(p.ennemis.some((e) => e.petite)).toBe(true);
    }
    p.blesser(g.e, 1e9, true);
    p.avancer(PAS, ARRET);
    expect(p.phase).toBe('victoire');
    expect(p.relever().map((e) => e.type)).toEqual(expect.arrayContaining(['phase', 'mortGardien', 'victoire']));
  });

  it('a l’ombre plus grande quand la flamme est plus forte', () => {
    const vie = (evoluees: IdArme[]): number => {
      const p = nuitVide();
      for (const id of evoluees) p.niveaux[id] = 6;
      return p.appelerGardien().e.vieMax;
    };
    expect(vie(['lanterne'])).toBeGreaterThan(vie([]));
    expect(vie(['lanterne', 'cloche'])).toBeGreaterThan(vie(['lanterne']) * 1.3);
    expect(vie(['lanterne', 'cloche', 'perche', 'chien', 'cierges'])).toBeGreaterThan(0);
  });

  it('une marque ne touche que ce qu’elle couvre', () => {
    const cone = { forme: 'cone' as const, x: 0, y: 0, r: 200, angle: 0, demi: 0.8, t: 0, delai: 1, degats: 1, frappe: false };
    expect(dansDanger(cone, 150, 0)).toBe(true);
    expect(dansDanger(cone, 0, 150)).toBe(false);
    expect(dansDanger(cone, 230, 0)).toBe(false);
    expect(dansDanger({ ...cone, forme: 'rond' }, 0, 150)).toBe(true);
  });
});

describe('ce qu’on garde entre les nuits', () => {
  it('chaque talent change quelque chose dès le premier rang', () => {
    const base = new Partie(1).stats;
    for (const id of IDS_TALENTS) {
      const p = new Partie(1, { talents: { ...talentsVides(), [id]: 1 } });
      if (id === 'relance') expect(p.relances).toBe(1);
      else if (id === 'souffle') expect(p.souffles).toBe(1);
      else expect(p.stats).not.toEqual(base);
      expect(prixTalent(id, talentsVides())).toBeGreaterThan(0);
      expect(prixTalent(id, { ...talentsVides(), [id]: TALENTS[id].prix.length })).toBeNull();
    }
  });

  it('la Deuxième mèche relève une fois, pas deux', () => {
    const p = nuitVide({ talents: { ...talentsVides(), souffle: 1 } });
    p.toucher(999, 0, 0);
    p.avancer(PAS, ARRET);
    expect(p.phase).toBe('jeu');
    expect(p.vie).toBe(p.stats.vieMax / 2);
    laisser(p, 3);
    p.toucher(999, 0, 0);
    p.avancer(PAS, ARRET);
    expect(p.phase).toBe('defaite');
  });

  it('Autre idée change les trois cartes, une fois', () => {
    const p = nuitVide({ talents: { ...talentsVides(), relance: 1 } });
    p.cireRecue = cirePourNiveau(1);
    p.avancer(PAS, ARRET);
    expect(p.relancer()).toBe(true);
    expect(new Set(p.choix).size).toBe(3);
    expect(p.relancer()).toBe(false);
  });

  it('une nuit perdue rapporte de quoi apprendre, une aube bien plus', () => {
    const perdue = etincellesGagnees({ lampes: 1, ombres: 200, niveau: 7, aube: false, profondeur: 1 });
    expect(perdue).toBeGreaterThanOrEqual(TALENTS.coeur.prix[0]!);
    expect(etincellesGagnees({ lampes: 5, ombres: 2000, niveau: 18, aube: true, profondeur: 1 })).toBeGreaterThan(perdue * 4);
    expect(etincellesGagnees({ lampes: 5, ombres: 2000, niveau: 18, aube: true, profondeur: 2 })).toBeGreaterThan(etincellesGagnees({ lampes: 5, ombres: 2000, niveau: 18, aube: true, profondeur: 1 }));
  });

  it('une nuit plus profonde est plus dure', () => {
    const [un, trois] = [1, 3].map((profondeur) => {
      const p = nuitVide({ profondeur });
      const e = p.faireNaitre('ancien', 500, 500);
      p.toucher(10, 0, 0);
      return { vie: e.vieMax, perte: p.stats.vieMax - p.vie, debit: p.debitActuel().debit };
    }) as Record<string, number>[];
    for (const cle of ['vie', 'perte', 'debit']) expect(trois![cle]).toBeGreaterThan(un![cle]!);
  });

  it('commence avec l’arme choisie', () => {
    const p = new Partie(1, { arme: 'perche' });
    expect(p.niveaux.perche).toBe(1);
    expect(p.niveaux.lanterne).toBe(0);
  });

  it('les Anciens viennent de temps en temps', () => {
    const p = new Partie(2);
    Object.assign(p, { tirer: () => undefined, vie: 1e9 });
    p.stats.vieMax = 1e9;
    p.temps = ANCIEN.premier - 1;
    laisser(p, 3);
    expect(p.ennemis.some((e) => e.type === 'ancien')).toBe(true);
  });
});
