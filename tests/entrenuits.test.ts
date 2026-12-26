import { describe, expect, it } from 'vitest';
import { BLANCHE } from '../src/donnees/blanche';
import { CARNET } from '../src/donnees/carnet';
import { HABITANTS, IDS_HABITANTS, type BilanNuit } from '../src/donnees/cite';
import { ENNEMIS } from '../src/donnees/ennemis';
import { CONSTELLATIONS, etoile, NOMBRE_ETOILES, PRIX_ETOILE } from '../src/donnees/etoiles';
import { IDS_QUARTIERS } from '../src/donnees/quartier';
import { TALENTS } from '../src/donnees/talents';
import { appuis, COEUR, DONS_VERRE, donsVitrail, effetsVitrail, prixVerre, VERRES, VITRAIL_OUVERT } from '../src/donnees/vitrail';
import { constellationPleine, demandePrete, avanceeDe, peutPoser, poserVerre, rangsAppris, releverEtoiles, remplirCarnet, verrePosable, vitrailOuvert } from '../src/moteur/cite';
import { Partie, PAS } from '../src/moteur/partie';
import { decoder, sauvegardeVide, VERSION } from '../src/sauvegarde';

const nuit = (n: Partial<BilanNuit> = {}): BilanNuit => ({
  ombres: 0, veuves: 0, anciens: 0, fioles: 0, coffrets: 0, evolutions: 0, cire: 0, lampes: 0, vieMin: 0.3, aube: false, profondeur: 1, presage: false, quartier: 'cendres',
  temps: 600, armes: 3, accords: 0, felees: 0, perso: 'noctambre', savoirs: 0, but: 'ronde', intacte: true, rue: 0, coupsDeRue: 3, tues: {}, ...n,
});
const instruite = () => {
  const s = sauvegardeVide();
  Object.assign(s.talents, { coeur: 5, poigne: 5, optique: 5, jambes: 5 });
  s.etincelles = 1_000_000;
  return s;
};

describe('le vitrail', () => {
  it('a seize verres au bord, huit pétales et un cœur, tous avec un effet', () => {
    expect(VERRES.map((v) => v.anneau).join('')).toBe('0'.repeat(16) + '1'.repeat(8) + '2');
    expect(new Set(VERRES.map((v) => v.image)).size).toBe(VERRES.length);
    for (const v of VERRES) expect(Boolean(v.effets) !== Boolean(v.don)).toBe(true);
    expect(donsVitrail(VERRES.map((_, i) => i)).size).toBe(9);
  });

  it('attend que l’atelier soit bien avancé', () => {
    const s = sauvegardeVide();
    s.etincelles = 9999;
    expect(vitrailOuvert(s)).toBe(false);
    expect(poserVerre(s, 0)).toBe(false);
    s.talents.coeur = 5;
    s.talents.poigne = 5;
    s.talents.optique = 5;
    s.talents.jambes = VITRAIL_OUVERT - 16;
    expect(vitrailOuvert(s)).toBe(false);
    s.talents.jambes++;
    expect(rangsAppris(s)).toBe(VITRAIL_OUVERT);
    expect(peutPoser(s)).toBe(true);
  });

  it('se remonte du bord vers le cœur, chaque verre un peu plus cher', () => {
    const s = instruite();
    expect(verrePosable(s, 16)).toBe(false);
    expect(poserVerre(s, 0)).toBe(true);
    expect(s.etincelles).toBe(1_000_000 - prixVerre(0));
    expect(poserVerre(s, 0)).toBe(false);
    expect(verrePosable(s, 16)).toBe(false);
    poserVerre(s, 1);
    expect(verrePosable(s, 16)).toBe(true);
    expect(verrePosable(s, COEUR)).toBe(false);
    for (let i = 2; i < COEUR; i++) expect(poserVerre(s, i)).toBe(true);
    expect(poserVerre(s, COEUR)).toBe(true);
    expect(peutPoser(s)).toBe(false);
    expect(prixVerre(5)).toBeGreaterThan(prixVerre(4));
  });

  it('sans les moyens, rien ne bouge', () => {
    const s = instruite();
    s.etincelles = prixVerre(0) - 1;
    expect(poserVerre(s, 3)).toBe(false);
    expect(s.vitrail).toEqual([]);
    expect(s.etincelles).toBe(prixVerre(0) - 1);
  });

  it('les petits effets s’ajoutent, les grands se sentent dans la nuit', () => {
    const tous = VERRES.map((_, i) => i);
    expect(effetsVitrail([0, 8])).toEqual({ vieMax: 16 });
    const nue = new Partie(4);
    const p = new Partie(4, { vitrail: tous });
    expect(p.stats.vieMax).toBe(nue.stats.vieMax + 16);
    expect(p.stats.degats).toBeCloseTo(nue.stats.degats + 0.06);
    expect(p.fioles).toHaveLength(nue.fioles.length + 1);
    expect(p.coffrets).toHaveLength(nue.coffrets.length + 1);
    expect(p.relances).toBe(nue.relances + 1);
    // le cœur : chaque lampe rallumée fait frapper plus fort
    p.reverberes[0]!.progres = 0.999;
    Object.assign(p.joueur, { x: p.reverberes[0]!.x + 30, y: p.reverberes[0]!.y });
    p.avancer(PAS, { x: 0, y: 0 });
    expect(p.nbAllumes).toBe(1);
    expect(p.stats.degats).toBeCloseTo(nue.stats.degats + 0.06 + DONS_VERRE.soleil);
  });

  it('ne pèse pas plus lourd que les talents', () => {
    const e = effetsVitrail(VERRES.map((_, i) => i));
    for (const v of Object.values(e)) expect(v).toBeLessThanOrEqual(20);
    expect(e.degats).toBeLessThan((TALENTS.poigne.effets?.degats ?? 0) * 5 + 0.2);
  });
});

describe('les étoiles', () => {
  it('sont quarante-huit, en huit constellations bien reliées', () => {
    expect(NOMBRE_ETOILES).toBe(48);
    for (const c of CONSTELLATIONS) {
      expect(c.etoiles).toHaveLength(6);
      expect(c.places).toHaveLength(6);
      expect(new Set(c.traits.flat())).toEqual(new Set([0, 1, 2, 3, 4, 5].filter((i) => c.nom !== 'La Lanterne' || i !== 3)));
    }
    expect(new Set(Array.from({ length: NOMBRE_ETOILES }, (_, i) => etoile(i).nom)).size).toBe(NOMBRE_ETOILES);
  });

  it('une partie neuve n’en a aucune, une nuit parfaite en donne beaucoup', () => {
    const s = sauvegardeVide();
    expect(releverEtoiles(s, null)).toEqual([]);
    s.victoires = 1;
    const n = nuit({ aube: true, temps: 300, vieMin: 0.6, profondeur: 6, evolutions: 3, accords: 1, felees: 1, armes: 1, coffrets: 6, ombres: 8400, quartier: 'gare', rue: 60, coupsDeRue: 0 });
    const neuves = releverEtoiles(s, n).map((i) => etoile(i).nom);
    expect(neuves).toEqual(expect.arrayContaining(['Premier matin', 'D’un bon pas', 'Presque sans trembler', 'Au fond de la Nuit', 'À deux voix', 'Un seul outil', 'Un grand ménage', 'La rue s’en charge', 'Pied sûr']));
    expect(neuves).not.toContain('Une dernière goutte');
    expect(s.etincelles).toBe(neuves.length * PRIX_ETOILE.une);
    // la même nuit ne les donne pas deux fois
    expect(releverEtoiles(s, n)).toEqual([]);
  });

  it('la sixième d’une constellation rapporte la prime, une seule fois', () => {
    const s = sauvegardeVide();
    s.etoiles = [0, 1, 2, 3, 4];
    expect(constellationPleine(s, 0)).toBe(false);
    expect(releverEtoiles(s, nuit({ aube: true, profondeur: 5, coupsDeRue: 1 }))).toEqual([5]);
    expect(constellationPleine(s, 0)).toBe(true);
    expect(s.etincelles).toBe(PRIX_ETOILE.une + PRIX_ETOILE.constellation);
  });

  it('sans aube, les défis d’aube ne comptent pas', () => {
    const s = sauvegardeVide();
    const noms = releverEtoiles(s, nuit({ temps: 100, vieMin: 0, profondeur: 9, armes: 1, felees: 2 })).map((i) => etoile(i).nom);
    expect(noms).toEqual([]);
  });
});

describe('le carnet', () => {
  it('a une page par ombre du jeu, et rien d’autre', () => {
    expect(new Set(CARNET.map((p) => p.type))).toEqual(new Set(Object.keys(ENNEMIS)));
    expect(CARNET).toHaveLength(Object.keys(ENNEMIS).length);
  });

  it('s’ouvre à la première rencontre, puis compte', () => {
    const s = sauvegardeVide();
    expect(remplirCarnet(s, { rampant: 40, mime: 1, veuve: 0 })).toEqual(['rampant', 'mime']);
    expect(remplirCarnet(s, { rampant: 2, ancien: 1 })).toEqual(['ancien']);
    expect(s.carnet).toEqual({ rampant: 42, mime: 1, ancien: 1 });
  });
});

describe('Séraphine et Honoré', () => {
  it('rentrent avec le théâtre et l’observatoire, et demandent quatre choses', () => {
    expect(HABITANTS.actrice.retour).toBe(38);
    expect(HABITANTS.astronome.retour).toBe(90);
    for (const id of IDS_HABITANTS) expect(HABITANTS[id].demandes).toHaveLength(4);
  });

  it('Honoré lit le ciel et les aubes, pas le compte d’une nuit', () => {
    const s = sauvegardeVide();
    s.lampes = 90;
    s.etoiles = Array.from({ length: 9 }, (_, i) => i);
    expect(avanceeDe(s, 'astronome')).toBe(9);
    expect(demandePrete(s, 'astronome')).toBe(false);
    s.etoiles.push(9);
    expect(demandePrete(s, 'astronome')).toBe(true);
    s.habitants.astronome.etape = 3;
    for (const id of IDS_QUARTIERS) s.rues[id].aubes = 1;
    expect(avanceeDe(s, 'astronome')).toBe(5);
    expect(demandePrete(s, 'astronome')).toBe(true);
  });
});

describe('la nuit blanche', () => {
  const aube = (quartier: (typeof IDS_QUARTIERS)[number] = 'cendres', graine = 5): Partie => {
    const p = new Partie(graine, { quartier, nuits: 3 });
    for (const r of p.reverberes) Object.assign(r, { allume: true, progres: 1, allumeDepuis: Math.random() * 100 });
    const g = p.appelerGardien();
    g.e.vie = 0;
    g.e.mort = true;
    p.avancer(PAS, { x: 0, y: 0 });
    return p;
  };
  const tenir = (p: Partie, s: number, agir?: () => void): void => {
    for (let i = 0; i < s * 60 && p.phase !== 'defaite'; i++) {
      if (p.phase === 'choix') p.choisir(p.choix[0]!);
      p.vie = p.stats.vieMax;
      const a = p.temps * 0.8;
      p.avancer(PAS, { x: Math.cos(a), y: Math.sin(a) });
      agir?.();
    }
  };

  it('ne s’ouvre qu’après l’aube, et une seule fois', () => {
    const p = new Partie(1);
    expect(p.rester()).toBe(false);
    const q = aube();
    expect(q.phase).toBe('victoire');
    const { etincelles, nuit: bilan } = q;
    expect(bilan.aube).toBe(true);
    expect(q.rester()).toBe(true);
    expect(q.phase).toBe('jeu');
    expect(q.rester()).toBe(false);
    expect(etincelles).toBeGreaterThan(0);
  });

  it('souffle les lampes une à une, et on peut les rallumer', () => {
    const p = aube();
    p.rester();
    tenir(p, BLANCHE.extinction + 1);
    expect(p.nbAllumes).toBe(4);
    const eteinte = p.reverberes.find((r) => !r.allume)!;
    eteinte.progres = 0.999;
    for (let i = 0; i < 9 && !eteinte.allume; i++) {
      if (p.phase === 'choix') p.choisir(p.choix[0]!);
      Object.assign(p.joueur, { x: eteinte.x + 30, y: eteinte.y });
      p.avancer(PAS, { x: 0, y: 0 });
    }
    expect(p.nbAllumes).toBe(5);
    expect(p.gardien).toBeNull(); // la cinquième n'appelle plus personne
    expect(p.phase).toBe('jeu');
  });

  it.each(IDS_QUARTIERS)('%s : tous les gardiens s’y battent, sans jamais rendre l’aube', (quartier) => {
    const p = aube(quartier, 9);
    p.rester();
    for (const type of ['veilleur', 'passeur', 'chef', 'bourdon', 'tailleuse', 'mere'] as const) {
      if (p.gardien ?? p.mere) throw new Error('le précédent est encore là');
      const { e } = type === 'mere' ? p.appelerMere() : p.appelerGardien(type);
      const gestes = new Set<string>();
      tenir(p, 14, () => {
        gestes.add(e.maitre!.geste);
        e.vie = e.vieMax * (p.temps % 14 < 7 ? 1 : 0.3); // il montre aussi sa colère
        if (p.ennemis.length > 50) p.ennemis = p.ennemis.filter((o) => o.maitre);
      });
      expect(gestes.size, type).toBeGreaterThan(3);
      for (let i = 0; i < 600 && e.maitre!.intouchable; i++) tenir(p, PAS);
      p.blesser(e, 1e7, false);
      tenir(p, PAS);
      p.gardien = null;
      p.mere = null;
      p.ennemis = [];
    }
    expect(p.phase).not.toBe('victoire');
    expect(p.bilan.tues.veilleur).toBe(1);
    expect(p.bilan.tues.mere).toBe(1);
  }, 20_000);

  it('les gardiens reviennent d’eux-mêmes, chacun plus dur', () => {
    const p = aube();
    p.rester();
    const vies: number[] = [];
    let vu: unknown = null;
    tenir(p, BLANCHE.premierGrand + BLANCHE.intervalle * 2.5, () => {
      if (p.ennemis.length > 50) p.ennemis = p.ennemis.filter((o) => o.maitre);
      const e = (p.gardien ?? p.mere)?.e;
      if (!e || e.maitre!.intouchable) return;
      if (e !== vu) vies.push(e.vieMax / ENNEMIS[e.type].vie);
      vu = e;
      p.blesser(e, 1e7, false);
    });
    expect(vies.length).toBeGreaterThanOrEqual(2);
    expect(vies[1]).toBeGreaterThan(vies[0]!);
    expect(p.phase).not.toBe('victoire');
  });

  it('devient plus rude avec le temps', () => {
    const p = aube();
    p.rester();
    const debut = p.debitActuel().debit;
    p.blanche = 240;
    expect(p.debitActuel().debit).toBeGreaterThan(debut * 2);
    const e = p.faireNaitre('rampant', 400, 400);
    p.blanche = 0;
    expect(e.vieMax).toBeGreaterThan(p.faireNaitre('rampant', 400, 400).vieMax * 1.5);
    p.blanche = 61;
    expect(p.etincellesBlanches).toBe(Math.floor(61 / BLANCHE.etincelle));
  });
});

describe('sauvegarde version 8', () => {
  it('une partie de la version 7 garde tout, le reste est à faire', () => {
    const { vitrail: _v, etoiles: _e, etoilesVues: _u, carnet: _c, armesAube: _a, blanche: _b, ...avant } = { ...sauvegardeVide(), nuits: 12, victoires: 2, lampes: 41, quartier: 'canaux' as const };
    avant.rues.cendres.aubes = 2;
    const s = decoder(JSON.stringify({ ...avant, version: 7 }));
    expect(s.version).toBe(VERSION);
    expect([s.nuits, s.victoires, s.lampes, s.quartier]).toEqual([12, 2, 41, 'canaux']);
    expect([s.vitrail, s.etoiles, s.carnet, s.armesAube, s.blanche]).toEqual([[], [], {}, [], 0]);
    // ce qui est déjà fait se voit dès qu'on lève la tête
    expect(releverEtoiles(s, null).map((i) => etoile(i).nom)).toContain('Premier matin');
  });

  it('un vitrail abîmé perd les verres qui ne tiennent plus', () => {
    const s = decoder(JSON.stringify({ ...sauvegardeVide(), vitrail: [16, 0, 1, 1, 17, 99, 'x', 24], etoiles: [3, 3, 99, -1], carnet: { rampant: 4, inconnu: 9, veuve: -2 }, armesAube: ['cloche', 'épée'], etoilesVues: 12, blanche: 'long' }));
    expect(s.vitrail).toEqual([0, 1, 16]);
    expect(s.etoiles).toEqual([3]);
    expect(s.carnet).toEqual({ rampant: 4 });
    expect(s.armesAube).toEqual(['cloche']);
    expect(s.etoilesVues).toBe(1);
    expect(s.blanche).toBe(0);
    for (const i of s.vitrail) for (const k of appuis(i)) expect(s.vitrail).toContain(k);
  });
});
