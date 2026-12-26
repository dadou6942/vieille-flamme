import { describe, expect, it } from 'vitest';
import { DERNIERE_DECOUVERTE, ETALAGE, armesVides, connues, estArme, estProposable, etaler, IDS_AMELIORATIONS, lireCarte, niveauxVides, nouvelles, placesDArmes } from '../src/donnees/ameliorations';
import { ARMES, ARTIFICE, BOITE, CERCEAU, CERFVOLANT, IDS_ARMES, MARIONNETTES, NIVEAU_EVOLUE, NIVEAU_MAX_ARME, SOLDATS, type IdArme } from '../src/donnees/armes';
import { IDS_PASSIFS, MANIERES, PASSIFS, type IdPassif } from '../src/donnees/passifs';
import { STAGNATION } from '../src/donnees/vagues';
import { Alea } from '../src/moteur/alea';
import { estLourd } from '../src/moteur/jouets';
import { PAS, Partie, type Preparatifs } from '../src/moteur/partie';
import type { Ennemi, Entree, Evenement } from '../src/moteur/types';

const ARRET: Entree = { x: 0, y: 0 };

/** Une rue sans personne : seulement ce qu'on y met. */
function nuitVide(prep: Preparatifs = {}): Partie {
  const p = new Partie(1, { nuits: 6, ...prep });
  p.ennemis = [];
  p.fioles = [];
  p.coffrets = [];
  Object.assign(p, { peupler: () => undefined });
  return p;
}
/** Seulement ce qu'on veut essayer, au niveau voulu. */
function avec(niveaux: Partial<Record<IdArme | IdPassif, number>>, prep: Preparatifs = {}): Partie {
  const p = nuitVide(prep);
  Object.assign(p.niveaux, niveauxVides());
  porter(p, niveaux);
  // chaque arme est prête tout de suite
  for (const k of Object.keys(p.arsenal.attente) as (keyof typeof p.arsenal.attente)[]) p.arsenal.attente[k] = 0;
  return p;
}
function porter(p: Partie, niveaux: Partial<Record<IdArme | IdPassif, number>>): void {
  Object.assign(p.niveaux, niveaux);
  (p as unknown as { recalculer: () => void }).recalculer();
}
function laisser(p: Partie, secondes: number, entree: Entree = ARRET, chaque?: () => void): Evenement[] {
  for (let i = 0; i < Math.round(secondes / PAS); i++) {
    p.avancer(PAS, entree);
    chaque?.();
  }
  return p.relever();
}
/** Une ombre plantée là, qui ne tombe pas. */
function poser(p: Partie, dx: number, dy: number, type: Ennemi['type'] = 'rampant'): Ennemi {
  const e = p.faireNaitre(type, p.joueur.x + dx, p.joueur.y + dy);
  Object.assign(e, { etat: 'marche', fige: 999, vie: 1e7, vieMax: 1e7 });
  return e;
}
const perdu = (e: Ennemi): number => e.vieMax - e.vie;
const types = (l: Evenement[]): string[] => l.map((e) => e.type);

describe('les armes trouvées en chemin', () => {
  it('le Feu d’artifice tombe là où elles se serrent, pas sur celle qui est seule', () => {
    const p = avec({ artifice: 1 });
    const seule = poser(p, 70, 0);
    const foule = Array.from({ length: 7 }, (_, i) => poser(p, -120 + 6 * (i % 3), -12 + 8 * i));
    expect(types(laisser(p, ARTIFICE.vol + 0.3))).toContain('eclat');
    expect(perdu(seule)).toBe(0);
    for (const e of foule) expect(perdu(e)).toBeGreaterThan(0);
  });

  it('le Bouquet final s’ouvre en gerbes', () => {
    const compter = (niveau: number): number => {
      const p = avec({ artifice: niveau });
      for (let i = 0; i < 6; i++) poser(p, 90, i * 5);
      return laisser(p, 1.6).filter((e) => e.type === 'eclat' && e.gerbe).length;
    };
    expect(compter(NIVEAU_MAX_ARME)).toBe(0);
    expect(compter(NIVEAU_EVOLUE)).toBeGreaterThanOrEqual(ARTIFICE.niveaux[5].gerbes);
  });

  it('le Cerceau rebondit sur les murs, y prend de la force, et ne se perd jamais', () => {
    const p = avec({ cerceau: 2 });
    const mur = p.murs[0]!;
    Object.assign(p.joueur, { x: mur.x + mur.l / 2, y: mur.y + mur.h + 40 });
    let murs = 0;
    let loin = 0;
    const vus = laisser(p, 20, ARRET, () => {
      const [c] = p.arsenal.cerceaux;
      murs = Math.max(murs, c!.murs);
      loin = Math.max(loin, Math.hypot(c!.x - p.joueur.x, c!.y - p.joueur.y));
    });
    expect(types(vus)).toContain('rebond');
    expect(murs).toBeGreaterThan(0);
    expect(murs).toBeLessThanOrEqual(CERCEAU.murs);
    expect(loin).toBeLessThan(p.stats.halo * 1.3);
  });

  it('le Cerf-volant suit quand on marche, et tourne quand on s’arrête', () => {
    const p = avec({ cerfvolant: 1 });
    laisser(p, 2.5, { x: 1, y: 0 });
    expect(p.arsenal.cerfs[0]!.x).toBeLessThan(p.joueur.x - 40);
    let devant = 0;
    let derriere = 0;
    laisser(p, 4, ARRET, () => {
      const dx = p.arsenal.cerfs[0]!.x - p.joueur.x;
      devant = Math.max(devant, dx);
      derriere = Math.min(derriere, dx);
    });
    expect(devant).toBeGreaterThan(40);
    expect(derriere).toBeLessThan(-40);
  });

  it('un grand corps prend toute la voile du Cerf-volant', () => {
    const plusGrosCoup = (type: Ennemi['type']): number => {
      const p = avec({ cerfvolant: 3 });
      const e = poser(p, 100, 0, type);
      let avant = 0;
      let coup = 0;
      laisser(p, 8, ARRET, () => {
        coup = Math.max(coup, perdu(e) - avant);
        avant = perdu(e);
      });
      return coup;
    };
    const petite = plusGrosCoup('rampant');
    expect(petite).toBeGreaterThan(0);
    expect(plusGrosCoup('ancien')).toBeGreaterThan(petite * (CERFVOLANT.poids - 1));
  });

  it('la Boîte à musique détourne les ombres, puis se referme sur elles', () => {
    const p = avec({ boite: 3 });
    const autour = Array.from({ length: 8 }, (_, i) => {
      const e = poser(p, 60 * Math.cos(i / 1.3) + 60, 60 * Math.sin(i / 1.3));
      e.fige = 0;
      return e;
    });
    const geant = poser(p, 80, 20, 'ancien');
    expect(types(laisser(p, 0.4))).toContain('boite');
    const [b] = p.arsenal.boites;
    laisser(p, 0.3);
    for (const e of autour) if (Math.hypot(e.x - b!.x, e.y - b!.y) < b!.appel) expect(e.leurre).toBe(b);
    const pres = autour.filter((e) => e.leurre === b);
    expect(pres.length).toBeGreaterThan(2);
    const loin = (): number => pres.reduce((s, e) => s + Math.hypot(e.x - b!.x, e.y - b!.y), 0);
    const depart = loin();
    laisser(p, 1.2);
    expect(loin()).toBeLessThan(depart);
    const avant = perdu(geant);
    const vus = laisser(p, BOITE.niveaux[2].joue + 0.3);
    expect(types(vus)).toContain('claque');
    expect(perdu(geant) - avant).toBeGreaterThan(BOITE.niveaux[2].degats * (BOITE.poids - 1));
  });

  it('les Soldats de plomb gardent leur place, et tirent sans toi', () => {
    const p = avec({ soldats: 1 });
    laisser(p, 0.6);
    const [s] = p.arsenal.soldats;
    const { x, y } = s!;
    const cible = poser(p, 60, 0);
    p.arsenal.attente.soldats = 99;
    laisser(p, 1.2, { x: 0, y: 1 });
    expect([s!.x, s!.y]).toEqual([x, y]);
    expect(p.arsenal.soldats).toContain(s);
    expect(perdu(cible)).toBeGreaterThan(0);
    // la Petite armée n'attend qu'un ordre : toutes les balles partent ensemble
    const q = avec({ soldats: NIVEAU_EVOLUE });
    laisser(q, 8);
    expect(q.arsenal.soldats.length).toBeGreaterThan(2);
    expect(q.arsenal.soldats.length).toBeLessThanOrEqual(SOLDATS.niveaux[5].nombre);
    poser(q, 50, 0);
    let volee = 0;
    laisser(q, 2, ARRET, () => (volee = Math.max(volee, q.arsenal.projectiles.filter((t) => t.de === 'soldat').length)));
    expect(volee).toBeGreaterThan(2);
  });

  it('un Soldat vise la plus proche de celles qu’il voit, pas celle que cache un mur', () => {
    const p = avec({ soldats: 1 });
    laisser(p, 0.6);
    p.arsenal.attente.soldats = 99;
    const { x, y } = p.arsenal.soldats[0]!;
    Object.assign(p, { murs: [{ x: x + 20, y: y - 40, l: 12, h: 80 }] });
    const cachee = poser(p, 50, 0);
    const visible = poser(p, -80, 0);
    laisser(p, 1.2);
    expect(perdu(cachee)).toBe(0);
    expect(perdu(visible)).toBeGreaterThan(0);
  });

  it('les Marionnettes relèvent une ombre tombée de temps en temps, jamais plus que la troupe', () => {
    const p = avec({ marionnettes: 1 });
    const M = MARIONNETTES.niveaux[0];
    laisser(p, 0.1);
    const depart = p.arsenal.marionnettes.length;
    expect(depart).toBe(M.restent);
    const tomber = (): void => {
      const e = p.faireNaitre('rampant', p.joueur.x + 90, p.joueur.y);
      p.blesser(e, 1e9, true);
    };
    for (let i = 0; i < M.une; i++) tomber();
    expect(types(p.relever())).toContain('ralliee');
    expect(p.arsenal.marionnettes).toHaveLength(depart + 1);
    for (let i = 0; i < M.une * 30; i++) tomber();
    expect(p.arsenal.marionnettes).toHaveLength(M.troupe);
    laisser(p, M.joue + 0.5);
    expect(p.arsenal.marionnettes).toHaveLength(M.restent);
  });
});

describe('les objets qui changent la façon de tenir', () => {
  it('le Briquet : une goutte ramassée lance une étincelle', () => {
    const goutte = (niveau: number): number => {
      const p = avec({ briquet: niveau });
      const e = poser(p, 80, 0);
      laisser(p, 0.3);
      p.cires.push({ x: p.joueur.x, y: p.joueur.y, ox: p.joueur.x, oy: p.joueur.y, valeur: 0, attiree: true, v: 200, age: 1 });
      laisser(p, 0.3);
      return perdu(e);
    };
    expect(goutte(0)).toBe(0);
    expect(goutte(1)).toBeCloseTo(MANIERES.briquet.degats[0], 5);
    expect(goutte(4)).toBeCloseTo(MANIERES.briquet.degats[3], 5);
  });

  describe('la Boule à neige', () => {
    const N = MANIERES.neige;
    /** Laisse une ombre dans le cercle jusqu'à ce qu'elle gèle. */
    const geler = (type: Ennemi['type'] = 'rampant', dx = 90): [Partie, Ennemi] => {
      const p = avec({ neige: 4 });
      const e = poser(p, dx, 0, type);
      laisser(p, N.gel[3] + 0.1);
      return [p, e];
    };

    it('gèle ce qui s’attarde dans le cercle, et rien au-dehors', () => {
      const p = avec({ neige: 4 });
      const dedans = poser(p, 80, 0);
      const dehors = poser(p, p.stats.halo + 60, 0);
      laisser(p, N.gel[3] - 0.1);
      expect(dedans.froid).toBeGreaterThan(0);
      expect(types(laisser(p, 0.2))).toContain('gele');
      expect(dedans.froid).toBeLessThan(0);
      expect(dehors.froid).toBe(0);
      laisser(p, N.duree);
      expect(dedans.froid).toBeGreaterThanOrEqual(0); // la glace lâche, et tout recommence
    });

    it('gelée, une ombre ne mord plus, et se brise au premier coup', () => {
      const [p, e] = geler('rampant', 12);
      p.vie = p.stats.vieMax;
      laisser(p, N.duree - 0.3);
      expect(p.vie).toBe(p.stats.vieMax);
      p.blesser(e, 1, true);
      expect(e.mort).toBe(true);
      expect(types(p.relever())).toContain('brise');
    });

    it('un Géant ne se brise pas, mais le coup compte double', () => {
      const [p, e] = geler('ancien');
      expect(e.froid).toBeLessThan(0);
      p.blesser(e, 10, true);
      expect(perdu(e)).toBeCloseTo(10 * N.lourd, 5);
    });

    it('ne gèle presque plus rien quand on s’installe loin des lampes', () => {
      // sinon, il suffirait de rester planté sous la neige
      const p = avec({ neige: 4 });
      laisser(p, STAGNATION.plein + 1);
      expect(p.stagnation).toBe(1);
      const e = poser(p, 90, 0);
      expect(types(laisser(p, 2 * N.gel[3]))).not.toContain('gele');
      expect(e.froid).toBeGreaterThanOrEqual(0);
    });

    it('ralentit aussi celles qui marchent', () => {
      const pas = (niveau: number): number => {
        const p = avec({ neige: niveau });
        const e = p.faireNaitre('rampant', p.joueur.x + 140, p.joueur.y);
        Object.assign(e, { etat: 'marche', vie: 1e7 });
        const x = e.x;
        laisser(p, 1);
        return x - e.x;
      };
      expect(pas(4)).toBeLessThan(pas(0) * 0.75);
      expect(pas(4)).toBeGreaterThan(0);
    });
  });

  it('la Boîte d’allumettes met le feu, et le feu passe aux voisines', () => {
    const p = avec({ allumettes: 4 });
    const e = poser(p, 100, 0);
    const voisines = Array.from({ length: 5 }, (_, i) => poser(p, 100 + 22 * Math.cos(i), 22 * Math.sin(i)));
    const loin = poser(p, -100, 0);
    laisser(p, PAS);
    for (let i = 0; i < 40 && e.brulureReste <= 0; i++) p.blesser(e, 5, true);
    expect(e.brulureReste).toBeGreaterThan(0);
    e.vie = 1;
    p.blesser(e, 10, false);
    expect(e.mort).toBe(true);
    expect(voisines.filter((v) => v.brulureReste > 0)).toHaveLength(MANIERES.allumettes.saut.nombre);
    expect(loin.brulureReste).toBe(0);
  });

  it('la Bouillotte rend la vie peu à peu, sans dépasser', () => {
    const p = avec({ bouillotte: 4 });
    p.vie = 40;
    laisser(p, 4, { x: 1, y: 0 });
    expect(p.vie).toBeGreaterThan(42);
    p.vie = p.stats.vieMax - 0.1;
    laisser(p, 4, { x: -1, y: 0 });
    expect(p.vie).toBe(p.stats.vieMax);
  });

  it('le Chardon pique qui te touche, d’autant plus que tu as de vie', () => {
    const pique = (enPlus: Partial<Record<IdPassif, number>>): number => {
      const p = avec({ chardon: 2, ...enPlus });
      const e = poser(p, 14, 0);
      expect(types(laisser(p, 0.1))).toContain('pique');
      return perdu(e);
    };
    expect(pique({})).toBeGreaterThan(MANIERES.chardon.degats[1]);
    expect(pique({ manteau: 3 })).toBeGreaterThan(pique({}));
  });

  it('la Veilleuse fait tirer les lampes allumées, si l’on reste auprès', () => {
    const p = avec({ veilleuse: 2 });
    const r = p.reverberes[0]!;
    Object.assign(p.joueur, { x: r.x + 60, y: r.y + 60 });
    const e = p.faireNaitre('rampant', r.x + 90, r.y + 90);
    Object.assign(e, { etat: 'marche', fige: 999, vie: 1e7, vieMax: 1e7 });
    r.allume = true;
    expect(types(laisser(p, 1.5))).toContain('veilleuse');
    expect(perdu(e)).toBeGreaterThan(0);
    Object.assign(p.joueur, { x: r.x + MANIERES.veilleuse.veille + 80, y: r.y });
    laisser(p, 0.5);
    expect(types(laisser(p, 1))).not.toContain('veilleuse');
  });

  it('la Bandoulière ouvre une quatrième place d’arme', () => {
    const n = { ...niveauxVides(), lanterne: 1, cloche: 1, perche: 1 };
    expect(placesDArmes(n)).toBe(3);
    expect(estProposable('cerceau', n)).toBe(false);
    const large = { ...n, bandouliere: 1 };
    expect(placesDArmes(large)).toBe(4);
    expect(estProposable('cerceau', large)).toBe(true);
    expect(estProposable('bandouliere', large)).toBe(false); // elle ne s'agrandit pas deux fois
  });

  it('les Poches vides renforcent ce qu’on a, et ferment les places', () => {
    const p = avec({ lanterne: 1 });
    const nu = p.stats.degats;
    porter(p, { poches: 2 });
    expect(armesVides(p.niveaux)).toBe(2);
    expect(p.stats.degats - nu).toBeCloseTo(MANIERES.poches * 2 * 2, 5);
    for (const id of IDS_ARMES) if (id !== 'lanterne') expect(estProposable(id, p.niveaux)).toBe(false);
  });

  it('on porte la Bandoulière ou les Poches vides, jamais les deux', () => {
    const n = { ...niveauxVides(), lanterne: 1 };
    expect(estProposable('poches', n) && estProposable('bandouliere', n)).toBe(true);
    expect(estProposable('poches', { ...n, bandouliere: 1 })).toBe(false);
    expect(estProposable('bandouliere', { ...n, poches: 1 })).toBe(false);
  });

  it('seuls les Géants, les Porteurs et les gardiens sont lourds', () => {
    const p = nuitVide();
    expect(estLourd(p.faireNaitre('rampant', 0, 0))).toBe(false);
    expect(estLourd(p.faireNaitre('ancien', 0, 0))).toBe(true);
    expect(estLourd(p.appelerGardien().e)).toBe(true);
  });
});

describe('ce qu’une nuit laisse trouver', () => {
  const tirage = (g: number) => {
    const alea = new Alea(g);
    return <T,>(source: readonly T[], n: number): T[] => alea.tirer(source, n);
  };

  it('la première nuit reste celle qu’on connaît, puis les tiroirs s’ouvrent', () => {
    const premier = connues(0);
    for (const id of ['artifice', 'cerceau', 'cerfvolant', 'boite', 'soldats', 'marionnettes', 'briquet', 'neige', 'poches', 'bandouliere'] as const) expect(premier).not.toContain(id);
    expect(nouvelles(0)).toEqual([]);
    const ouvertes = Array.from({ length: DERNIERE_DECOUVERTE }, (_, i) => nouvelles(i + 1)).flat();
    expect([...premier, ...ouvertes].sort()).toEqual([...IDS_AMELIORATIONS].sort());
  });

  it('huit armes et neuf objets, et chaque arme y a de quoi évoluer', () => {
    for (let g = 0; g < 80; g++) for (const nuits of [0, 1, 2, 3, 5, 8, 9, 15, 18, 21, 40]) {
      const depart = IDS_ARMES[g % IDS_ARMES.length]!;
      const ids = etaler(depart, nuits, tirage(g * 10 + nuits));
      expect(new Set(ids).size).toBe(ids.length);
      const armes = ids.filter(estArme);
      expect(armes).toContain(depart);
      expect(armes.length).toBeLessThanOrEqual(ETALAGE.armes);
      for (const id of armes) expect(ids).toContain(ARMES[id].evolution.avec);
      for (const id of nouvelles(nuits)) expect(ids).toContain(id); // ce qui vient de s'ouvrir se montre tout de suite
      // tant qu'il y a de quoi : tout ce qu'on connaît, l'arme avec laquelle on part, et l'objet qui va avec
      const dehors = [...new Set([...connues(nuits), depart, ARMES[depart].evolution.avec])];
      expect(armes.length).toBe(Math.min(ETALAGE.armes, dehors.filter(estArme).length));
      expect(ids.length - armes.length).toBe(Math.min(ETALAGE.objets, dehors.filter((id) => !estArme(id)).length));
    }
  });

  it('les cartes ne proposent que ce qui est étalé', () => {
    for (let g = 0; g < 12; g++) {
      const p = new Partie(g, { nuits: 9 });
      Object.assign(p, { peupler: () => undefined });
      for (let i = 0; i < 25; i++) {
        p.cireRecue = 1e6;
        p.avancer(PAS, ARRET);
        if (p.phase !== 'choix') break;
        for (const id of p.choix) if (IDS_AMELIORATIONS.includes(id as IdArme)) expect(p.etalage).toContain(id);
        p.choisir(p.choix[i % p.choix.length]!);
      }
    }
  });

  it('une carte d’arme dit toujours avec quoi elle évolue, et si on l’a', () => {
    for (const id of IDS_ARMES) {
      const { avec: complice } = ARMES[id].evolution;
      const sans = lireCarte(id, niveauxVides());
      expect(sans.promesse).toBe(`Évolue avec : ${PASSIFS[complice].nom}`);
      expect(sans.complice).toEqual({ id: complice, porte: false });
      expect(lireCarte(id, { ...niveauxVides(), [complice]: 1 }).complice!.porte).toBe(true);
      expect(lireCarte(id, { ...niveauxVides(), [id]: NIVEAU_MAX_ARME - 1, [complice]: 1 }).promesse).toBe('Prête à évoluer');
    }
  });

  it('aucun texte n’est cassé, et aucun nom ne sert deux fois', () => {
    const noms = [...IDS_ARMES.flatMap((id) => [ARMES[id].nom, ARMES[id].evolution.nom]), ...IDS_PASSIFS.map((id) => PASSIFS[id].nom)];
    expect(new Set(noms).size).toBe(noms.length);
    for (const id of IDS_PASSIFS) for (const t of [PASSIFS[id].effet, PASSIFS[id].suite ?? '', PASSIFS[id].texte]) expect(t).not.toMatch(/NaN|undefined|\d\.\d/);
    for (const id of IDS_ARMES) for (const t of [ARMES[id].effet, ...ARMES[id].progres, ARMES[id].evolution.effet]) expect(t).not.toMatch(/NaN|undefined|\d\.\d/);
  });
});
