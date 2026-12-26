import { describe, expect, it } from 'vitest';
import { HABITANTS, IDS_HABITANTS, IDS_MONUMENTS, MONUMENTS, type BilanNuit } from '../src/donnees/cite';
import { direPouvoir, direStat, GAGES, GRADE_MAX, IDS_EMPLACEMENTS, IDS_OBJETS, OBJETS, OBJETS_CONFIES, PRIX_COMPLEMENT, type Grade, type IdObjet } from '../src/donnees/objets';
import { IDS_PRESAGES, PRESAGES } from '../src/donnees/presages';
import { Alea } from '../src/moteur/alea';
import {
  ajouter, armeOuverte, citeAppelle, compterNuit, demandeDe, demandePrete, estPorte, estRevenu, fondre, fontesPossibles, gagesDe, malleAppelle, recueilAppelle,
  monumentsPrets, objetsTrouvables, peutFondre, porter, portes, presagesOuverts, prixComplement, prochainMonument, quiConfie, remettre, saluer, trouvailles,
} from '../src/moteur/cite';
import { decoder, sauvegardeVide, type Sauvegarde } from '../src/sauvegarde';

const nuit = (n: Partial<BilanNuit> = {}): BilanNuit => ({
  ombres: 0, veuves: 0, anciens: 0, fioles: 0, coffrets: 0, evolutions: 0, cire: 0, lampes: 0, vieMin: 0, aube: false, profondeur: 1, presage: false, quartier: 'cendres',
  temps: 600, armes: 3, accords: 0, felees: 0, perso: 'noctambre', savoirs: 0, but: 'ronde', intacte: true, rue: 0, coupsDeRue: 0, tues: {}, ...n,
});
const avec = (s: Partial<Sauvegarde>): Sauvegarde => ({ ...sauvegardeVide(), ...s });

describe('la malle', () => {
  it('fait enfiler le premier objet de chaque place, puis garde les autres', () => {
    const s = avec({});
    ajouter(s, { id: 'chapeau', grade: 0 });
    ajouter(s, { id: 'miroir', grade: 1 });
    expect(portes(s)).toEqual([{ id: 'chapeau', grade: 0 }]);
    expect(malleAppelle(s)).toBe(true); // mieux attend dans la malle
    expect(porter(s, { id: 'miroir', grade: 1 })).toBe(true);
    expect(portes(s)).toEqual([{ id: 'miroir', grade: 1 }]);
    expect(malleAppelle(s)).toBe(false);
    expect(porter(s, { id: 'miroir', grade: 2 })).toBe(false); // on n'en a pas
  });

  it('fond trois objets pareils en un du grade suivant, une fois le fondeur rentré', () => {
    const s = avec({});
    for (let i = 0; i < 3; i++) ajouter(s, { id: 'montre', grade: 0 });
    expect(fondre(s, { id: 'montre', grade: 0 })).toBeNull();
    s.lampes = HABITANTS.fondeur.retour;
    expect(fontesPossibles(s)).toEqual([{ id: 'montre', grade: 0 }]);
    expect(fondre(s, { id: 'montre', grade: 0 })).toEqual({ id: 'montre', grade: 1 });
    expect(s.malle.montre).toEqual([0, 1, 0, 0]);
    expect(s.portes.souvenir).toEqual({ id: 'montre', grade: 1 }); // on portait l'un des trois
    expect(s.habitants.fondeur.progres).toBe(1);
  });

  it('le fondeur remplace le troisième contre des étincelles, jamais deux', () => {
    const s = avec({ lampes: 9, etincelles: 50 });
    s.malle.montre = [2, 2, 0, 0];
    s.malle.chapeau = [1, 0, 0, 0];
    s.portes.souvenir = { id: 'montre', grade: 0 };
    expect(prixComplement(s, { id: 'chapeau', grade: 0 })).toBeNull();
    expect(fontesPossibles(s)).toEqual([]); // « tout fondre » ne dépense jamais rien
    expect(fondre(s, { id: 'montre', grade: 1 })).toBeNull(); // trop cher
    expect(fondre(s, { id: 'montre', grade: 0 })).toEqual({ id: 'montre', grade: 1 });
    expect(s.etincelles).toBe(50 - PRIX_COMPLEMENT[0]!);
    expect(s.malle.montre).toEqual([0, 3, 0, 0]);
    expect(s.portes.souvenir).toEqual({ id: 'montre', grade: 1 });
    fondre(s, { id: 'montre', grade: 1 }); // les trois y sont : rien à payer
    expect(s.etincelles).toBe(50 - PRIX_COMPLEMENT[0]!);
  });

  it('ne mélange ni les objets ni les grades, et s’arrête au Soleil', () => {
    const s = avec({ lampes: 99 });
    s.malle.montre = [2, 1, 2, 3];
    s.malle.chapeau = [2, 0, 0, 0];
    expect(fontesPossibles(s)).toEqual([]);
    expect(peutFondre(s, { id: 'montre', grade: GRADE_MAX })).toBe(false);
  });

  it('ne retire jamais au Lampiste un objet d’un meilleur grade', () => {
    const s = avec({ lampes: 99 });
    s.malle.gabardine = [3, 0, 1, 0];
    s.portes.habit = { id: 'gabardine', grade: 2 };
    fondre(s, { id: 'gabardine', grade: 0 });
    expect(s.portes.habit).toEqual({ id: 'gabardine', grade: 2 });
  });

  it('ne porte que ce qu’elle contient, quoi qu’on fonde et dans n’importe quel ordre', () => {
    const alea = new Alea(3);
    const s = avec({ lampes: 200 });
    for (let i = 0; i < 400; i++) {
      const possibles = objetsTrouvables(s);
      ajouter(s, { id: possibles[Math.floor(alea.suivant() * possibles.length)]!, grade: Math.floor(alea.suivant() * 2) as Grade });
      const f = fontesPossibles(s)[0];
      if (f && alea.suivant() < 0.5) fondre(s, f);
      for (const p of portes(s)) {
        expect(s.malle[p.id][p.grade]).toBeGreaterThan(0);
        expect(estPorte(s, p)).toBe(true);
      }
    }
    expect(decoder(JSON.stringify(s))).toEqual(s);
  });

  it('chaque objet vaut mieux à chaque grade, et son pouvoir dort au grade Cendre', () => {
    for (const id of IDS_OBJETS) {
      const o = OBJETS[id];
      for (let g = 1; g <= GRADE_MAX; g++) expect(o.valeurs[g]!).toBeGreaterThan(o.valeurs[g - 1]!);
      expect(o.forces[0]).toBe(0);
      expect(new Set(o.forces).size).toBe(4);
      for (const g of [0, 1, 2, 3] as const) for (const t of [direStat(id, g), direPouvoir(id, g)]) expect(t).not.toMatch(/NaN|undefined|\d\.\d/);
    }
    for (const e of IDS_EMPLACEMENTS) expect(IDS_OBJETS.filter((id) => OBJETS[id].emplacement === e)).toHaveLength(4);
  });
});

describe('ce que la nuit laisse sur le seuil', () => {
  it('même une nuit perdue à la première lampe laisse un objet, et l’aube bien plus', () => {
    const s = avec({});
    expect(trouvailles(new Alea(1), nuit(), s)).toHaveLength(0);
    expect(trouvailles(new Alea(1), nuit({ lampes: 1 }), s)).toHaveLength(1);
    expect(trouvailles(new Alea(1), nuit({ lampes: 3, coffrets: 2 }), s)).toHaveLength(4);
    expect(trouvailles(new Alea(1), nuit({ lampes: 5, coffrets: 3, aube: true }), s, 2)).toHaveLength(10);
  });

  it('l’aube donne au moins une Braise', () => {
    for (let g = 0; g < 60; g++) expect(trouvailles(new Alea(g), nuit({ lampes: 5, aube: true }), avec({}))[0]!.grade).toBeGreaterThanOrEqual(1);
  });

  it('ne laisse pas trouver ce qu’un habitant doit confier', () => {
    const s = avec({});
    const vus = new Set(Array.from({ length: 80 }, (_, g) => trouvailles(new Alea(g), nuit({ lampes: 5, coffrets: 3 }), s)).flat().map((p) => p.id));
    expect(vus.size).toBe(8);
    for (const id of OBJETS_CONFIES) expect(vus.has(id)).toBe(false);
    s.habitants.fondeur.etape = 1; // la clé est confiée
    expect(objetsTrouvables(s)).toContain('cle');
  });

  it('une aube particulière donne son objet, une seule fois, et assez beau pour montrer son pouvoir', () => {
    const s = avec({});
    const gages = (n: Partial<BilanNuit>): string[] => gagesDe(nuit({ lampes: 5, ...n }), s).map((p) => p.id);
    expect(gages({ aube: true })).toEqual([]);
    expect(gages({ aube: false, but: 'escorte', accords: 1 })).toEqual([]);
    expect(gages({ aube: true, but: 'escorte' })).toEqual(['couronne']);
    expect(gages({ aube: true, but: 'siege' })).toEqual(['tisonnier']);
    expect(gages({ aube: true, but: 'chasse', accords: 2 })).toEqual(['dompteur', 'diapason']);
    // il est en tête de ce qu'on trouve au matin, et vaut déjà mieux que Commun
    const [premier] = trouvailles(new Alea(1), nuit({ lampes: 5, aube: true, but: 'escorte' }), s);
    expect(premier).toEqual({ id: 'couronne', grade: 1 });
    expect(objetsTrouvables(s)).not.toContain('couronne');
    s.malle.couronne = [0, 1, 0, 0];
    expect(gages({ aube: true, but: 'escorte' })).toEqual([]);
    expect(objetsTrouvables(s)).toContain('couronne'); // ensuite, il se trouve comme les autres
    for (const id of Object.keys(GAGES) as IdObjet[]) expect(GAGES[id]!.ou.length).toBeGreaterThan(10);
  });

  it('les nuits profondes donnent de meilleurs grades', () => {
    const moyenne = (profondeur: number): number => {
      const t = Array.from({ length: 300 }, (_, g) => trouvailles(new Alea(g), nuit({ lampes: 5, profondeur }), avec({}))).flat();
      return t.reduce((a, p) => a + p.grade, 0) / t.length;
    };
    expect(moyenne(3)).toBeGreaterThan(moyenne(1) * 2);
  });
});

describe('les habitants', () => {
  it('reviennent l’un après l’autre, et la cité prévient', () => {
    const s = avec({ lampes: 1 });
    expect(IDS_HABITANTS.some((id) => estRevenu(s, id))).toBe(false);
    expect(citeAppelle(s)).toBe(false);
    s.lampes = 2;
    expect(estRevenu(s, 'ciriere')).toBe(true);
    expect(estRevenu(s, 'fondeur')).toBe(false);
    expect(citeAppelle(s)).toBe(true);
    s.habitants.ciriere.vu = true;
    expect(citeAppelle(s)).toBe(false);
    // une étoile neuve appelle au recueil, pas à la cité
    expect(recueilAppelle(s)).toBe(false);
    s.etoiles = [0];
    expect(recueilAppelle(s)).toBe(true);
    expect(citeAppelle(s)).toBe(false);
  });

  it('comptent les nuits, remercient une fois, et passent à la demande suivante', () => {
    const s = avec({ lampes: 3 });
    expect(compterNuit(s, nuit({ cire: 500, anciens: 3 }))).toEqual(['ciriere']); // le fondeur n'est pas encore là
    expect(remettre(s, 'ciriere')).toBeNull();
    expect(compterNuit(s, nuit({ cire: 900 }))).toEqual(['ciriere']);
    expect(s.habitants.ciriere.progres).toBe(700); // jamais au-delà
    expect(demandePrete(s, 'ciriere')).toBe(true);
    expect(armeOuverte('cierges', s)).toBe(false);
    remettre(s, 'ciriere');
    expect(armeOuverte('cierges', s)).toBe(true);
    expect(s.habitants.ciriere).toMatchObject({ etape: 1, progres: 0 });
    expect(remettre(s, 'ciriere')).toBeNull();
  });

  it('peuvent tous être satisfaits jusqu’au bout, par une très bonne nuit', () => {
    const s = avec({ lampes: 200 });
    const parfaite = nuit({ ombres: 9999, veuves: 999, anciens: 99, fioles: 99, coffrets: 99, evolutions: 3, cire: 9999, lampes: 5, vieMin: 1, aube: true, profondeur: 9, presage: true, temps: 300, accords: 1, felees: 2, tues: { mime: 20, veilleur: 1 } });
    s.etoiles = Array.from({ length: 10 }, (_, i) => i); // Honoré lit le ciel, et les aubes
    for (const r of Object.values(s.rues)) r.aubes = 1;
    for (let i = 0; i < 4; i++) {
      s.malle.chapeau = [9, 0, 0, 0];
      while (demandeDe(s, 'fondeur')?.fontes && !demandePrete(s, 'fondeur')) fondre(s, { id: 'chapeau', grade: 0 });
      compterNuit(s, parfaite);
      for (let k = 0; k < 3; k++) compterNuit(s, { ...parfaite, quartier: 'canaux' });
      for (const id of IDS_HABITANTS) expect(remettre(s, id)).not.toBeNull();
    }
    for (const id of IDS_HABITANTS) expect(demandeDe(s, id)).toBeUndefined();
    expect(objetsTrouvables(s)).toHaveLength(12);
    expect(compterNuit(s, parfaite)).toEqual([]);
  });

  it('confient chaque arme et chaque objet qu’on ne trouve pas seul', () => {
    expect(quiConfie('cierges')).toBe('ciriere');
    expect(quiConfie('phalenes')).toBe('veuve');
    const confies = IDS_HABITANTS.flatMap((id) => HABITANTS[id].demandes).flatMap((d) => (d.don.type === 'objet' ? [d.don.objet] : []));
    // les autres se méritent au bout d'une aube bien particulière
    for (const id of OBJETS_CONFIES) expect(confies.includes(id), id).toBe(!(id in GAGES));
  });

  it('la veuve du guet lit de plus en plus de présages', () => {
    const s = avec({ lampes: HABITANTS.veuve.retour - 1 });
    expect(presagesOuverts(s)).toEqual([]);
    s.lampes++;
    expect(presagesOuverts(s)).toEqual(['ailes', 'anciens']);
    s.habitants.veuve.etape = 2;
    expect(presagesOuverts(s)).toEqual(IDS_PRESAGES);
    for (const id of IDS_PRESAGES) expect(PRESAGES[id].etincelles).toBeGreaterThan(1);
  });
});

describe('les grandes silhouettes', () => {
  it('se rallument dans l’ordre, et donnent chacune une fois', () => {
    const s = avec({ lampes: 27 });
    expect(monumentsPrets(s)).toEqual(['pont', 'horloge']);
    expect(prochainMonument(s)).toBe('theatre');
    expect(saluer(s, 'theatre')).toBe(false);
    expect(saluer(s, 'pont')).toBe(true);
    expect(saluer(s, 'pont')).toBe(false);
    expect(s.malle.chapeau).toEqual([0, 1, 0, 0]);
    const seuils = IDS_MONUMENTS.map((id) => MONUMENTS[id].lampes);
    expect(seuils).toEqual([...seuils].sort((a, b) => a - b));
  });
});
