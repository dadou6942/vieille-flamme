import { describe, expect, it } from 'vitest';
import { aVenir, connues, DERNIERE_DECOUVERTE, estArme, IDS_AMELIORATIONS, nouvelles, type IdAmelioration } from '../src/donnees/ameliorations';
import { ARMES, IDS_ARMES } from '../src/donnees/armes';
import { BUTS, IDS_BUTS, type IdBut } from '../src/donnees/buts';
import { MONUMENTS } from '../src/donnees/cite';
import { VISITEURS } from '../src/donnees/ennemis';
import { PASSIFS } from '../src/donnees/passifs';
import { IDS_QUARTIERS, QUARTIERS, type IdQuartier } from '../src/donnees/quartier';
import { IDS_TALENTS, TALENTS } from '../src/donnees/talents';
import { TEXTES } from '../src/donnees/textes';
import { Alea } from '../src/moteur/alea';
import { armesOuvertes, butsOuverts, decouvertes, quartierAvant, quartierOuvert, quartiersOuverts } from '../src/moteur/cite';
import { Partie } from '../src/moteur/partie';
import { decoder, sauvegardeVide, type Sauvegarde } from '../src/sauvegarde';

/* Les découvertes s'étalent sur toute l'histoire. Qui avait commencé avant n'y perd rien. */

const des = (id: IdAmelioration): number => (estArme(id) ? ARMES[id].des : PASSIFS[id].des) ?? 0;
/** Une nuit ordinaire allume presque toujours ses cinq lampes. */
const PAR_NUIT = 5;

describe('les découvertes, du premier soir à la dernière nuit', () => {
  it('commencent dès la première nuit, et vont jusqu’au bout de l’histoire', () => {
    expect(nouvelles(1).length).toBeGreaterThan(0);
    expect(DERNIERE_DECOUVERTE).toBeGreaterThanOrEqual(20);
    expect(DERNIERE_DECOUVERTE).toBeLessThan(MONUMENTS.eglise.lampes / PAR_NUIT); // tout se trouve avant que la dernière nuit s'ouvre
  });

  it('jamais deux nuits de suite sans rien de neuf, d’une aube à l’autre', () => {
    const lampes = [...IDS_ARMES.map((id) => ARMES[id].depart ?? 0), ...Object.values(MONUMENTS).map((m) => m.lampes), ...IDS_QUARTIERS.map((id) => QUARTIERS[id].apresAube)];
    const soirs = new Set([
      ...IDS_AMELIORATIONS.map(des), ...IDS_BUTS.map((id) => BUTS[id].ouverture), ...Object.values(VISITEURS.des), ...lampes.map((n) => Math.ceil(n / PAR_NUIT)),
    ]);
    for (let n = 1; n < DERNIERE_DECOUVERTE; n++) expect(soirs.has(n) || soirs.has(n + 1), `nuits ${n} et ${n + 1}`).toBe(true);
    // et une seule arme ou un seul objet de nuit à la fois : chacun a son soir
    for (let n = 1; n <= DERNIERE_DECOUVERTE; n++) expect(nouvelles(n).length, `nuit ${n}`).toBeLessThanOrEqual(1);
  });

  it('une arme n’arrive jamais avant l’objet qui la fait évoluer', () => {
    for (const id of IDS_ARMES) expect(des(ARMES[id].evolution.avec), id).toBeLessThanOrEqual(des(id));
  });

  it('on a trouvé une arme en chemin avant de pouvoir partir avec', () => {
    for (const id of IDS_ARMES) if (ARMES[id].des && ARMES[id].depart) expect(ARMES[id].depart! / PAR_NUIT, id).toBeGreaterThanOrEqual(des(id));
  });

  it('disent ce qui vient, et dans combien de nuits', () => {
    for (let n = 0; n < DERNIERE_DECOUVERTE; n++) {
      const { id, dans } = aVenir(n)!;
      expect(dans).toBeGreaterThan(0);
      expect(connues(n)).not.toContain(id);
      expect(nouvelles(n + dans)).toContain(id);
      for (let k = 1; k < dans; k++) expect(nouvelles(n + k)).toEqual([]);
    }
    expect(aVenir(DERNIERE_DECOUVERTE)).toBeNull();
    expect(TEXTES.aVenir(true, 3)).toBe('Encore 3 nuits avant une nouvelle arme');
    expect(TEXTES.aVenir(false, 1)).toBe('Encore une nuit avant un nouvel objet');
  });

  it('les visiteurs viennent un par un, et suivent les découvertes, pas les nuits vécues', () => {
    const qui = (nuits: number, d?: number): string[] => [...((new Partie(3, { nuits, decouvertes: d }) as unknown as { visiteurs: string[] }).visiteurs ?? [])].sort();
    expect(qui(1)).toEqual(['sonneur']);
    expect(qui(VISITEURS.des.jumelle)).toEqual(['jumelle', 'sonneur']);
    expect(qui(VISITEURS.des.porteur)).toEqual(['jumelle', 'porteur', 'sonneur']);
    expect(qui(1, 21)).toEqual(['jumelle', 'porteur', 'sonneur']);
  });

  it('les talents se paient jusqu’au bout de l’histoire, et chaque rang coûte plus que le précédent', () => {
    for (const id of IDS_TALENTS) TALENTS[id].prix.forEach((p, i, t) => i && expect(p, id).toBeGreaterThan(t[i - 1]!));
    const total = IDS_TALENTS.reduce((n, id) => n + TALENTS[id].prix.reduce((a, b) => a + b, 0), 0);
    expect(total).toBeGreaterThan(4000);
    // les deux premiers rangs de tout : la première nuit en paie déjà une bonne part
    expect(IDS_TALENTS.reduce((n, id) => n + TALENTS[id].prix[0]!, 0)).toBeLessThan(260);
  });
});

describe('les quartiers', () => {
  const avec = (lampes: number, aubes: Partial<Record<IdQuartier, number>> = {}): Sauvegarde => {
    const s = { ...sauvegardeVide(), lampes };
    for (const id of IDS_QUARTIERS) s.rues[id] = { nuits: aubes[id] ?? 0, aubes: aubes[id] ?? 0 };
    return s;
  };

  it('s’ouvrent plus tôt après une aube sur le précédent, mais l’un après l’autre', () => {
    for (const id of IDS_QUARTIERS.slice(1)) {
      const avant = quartierAvant(id)!;
      const { ouverture, apresAube } = QUARTIERS[id];
      expect(apresAube).toBeLessThan(ouverture);
      expect(apresAube).toBeGreaterThan(QUARTIERS[avant].apresAube);
      expect(quartierOuvert(avec(ouverture - 1), id)).toBe(false);
      expect(quartierOuvert(avec(ouverture), id)).toBe(true);
      expect(quartierOuvert(avec(apresAube - 1, { [avant]: 9 }), id)).toBe(false);
      expect(quartierOuvert(avec(apresAube, { [avant]: 1 }), id)).toBe(true);
    }
  });

  it('la première aube ouvre toujours Noyelune', () => {
    expect(quartiersOuverts(avec(PAR_NUIT, { cendres: 1 }))).toEqual(['cendres', 'canaux']);
  });

  it('disent ce qu’il manque', () => {
    const { ferme } = TEXTES.ou;
    expect(ferme(35, 'à Noyelune', 17)).toBe('Encore 35 lampes, ou 17 après une aube à Noyelune');
    expect(ferme(8, 'à Noyelune', -10)).toBe('Encore 8 lampes, ou une aube à Noyelune');
    expect(ferme(1)).toBe('Encore 1 lampe');
  });
});

describe('qui jouait déjà ne perd rien', () => {
  /** Quand tout se découvrait en quatre nuits (jusqu'à la 2.5). */
  const AVANT: Partial<Record<IdAmelioration, number>> = {
    soufflet: 1, chien: 1, artifice: 2, cerceau: 2, cerfvolant: 3, boite: 3, soldats: 4, marionnettes: 4,
    briquet: 1, neige: 1, allumettes: 2, bouillotte: 2, chardon: 3, veilleuse: 3, bandouliere: 4, poches: 4,
  };
  const BUTS_AVANT: Record<IdBut, number> = { ronde: 0, escorte: 2, siege: 4, chasse: 6 };
  const SEUILS: Record<IdQuartier, number> = { cendres: 0, canaux: 20, gare: 45, cloches: 75, jardins: 110 };
  const venir = (s: object): Sauvegarde => decoder(JSON.stringify({ ...sauvegardeVide(), avance: undefined, acquis: undefined, version: 11, ...s }));

  it.each([0, 1, 2, 3, 4, 5, 6, 12, 20, 21, 60])('après %i nuits, ce qui se trouvait se trouve encore', (nuits) => {
    const s = venir({ nuits });
    const trouvables = connues(decouvertes(s));
    for (const id of IDS_AMELIORATIONS) if ((AVANT[id] ?? 0) <= nuits) expect(trouvables, id).toContain(id);
    for (const id of IDS_BUTS) if (BUTS_AVANT[id] <= nuits) expect(butsOuverts(s), id).toContain(id);
    const croises = (['sonneur', 'jumelle', 'porteur'] as const).filter((_, i) => i < nuits);
    for (const id of croises) expect(VISITEURS.des[id], id).toBeLessThanOrEqual(decouvertes(s));
    expect(s.nuits).toBe(nuits); // l'avance ne s'invente pas de nuits
  });

  it('qui n’a encore rien joué découvre tout à son heure', () => {
    expect(venir({ nuits: 0 })).toMatchObject({ avance: 0, acquis: [] });
    expect(decoder(null)).toMatchObject({ avance: 0, acquis: [] });
  });

  it('un quartier ouvert le reste, par ses lampes comme par une aube', () => {
    const alea = new Alea(12);
    for (let i = 0; i < 400; i++) {
      const lampes = Math.floor(alea.suivant() * 130);
      const rues = Object.fromEntries(IDS_QUARTIERS.map((id) => [id, { nuits: 5, aubes: Math.floor(alea.suivant() * 2) }])) as Sauvegarde['rues'];
      const ouverts = IDS_QUARTIERS.filter((id, k) => !k || lampes >= SEUILS[id] || rues[IDS_QUARTIERS[k - 1]!].aubes > 0);
      const s = venir({ nuits: 9, lampes, rues });
      expect(quartiersOuverts(s)).toEqual(ouverts);
      // et l'on peut toujours y être resté
      for (const quartier of ouverts) expect(venir({ nuits: 9, lampes, rues, quartier }).quartier).toBe(quartier);
    }
  });

  it('garde ses armes de départ et ses talents, et tout se relit à l’identique', () => {
    const s = venir({ nuits: 14, lampes: 96, talents: { coeur: 5, poigne: 4, relance: 3, souffle: 1 } });
    expect(armesOuvertes(s)).toEqual(armesOuvertes({ ...sauvegardeVide(), lampes: 96 }));
    expect(s.talents).toMatchObject({ coeur: 5, poigne: 4, relance: 3, souffle: 1 });
    expect(decoder(JSON.stringify(s))).toEqual(s);
  });
});
