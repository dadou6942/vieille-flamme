import { describe, expect, it } from 'vitest';
import { DERNIERE, PORTEURS } from '../src/donnees/derniere';
import { IDS_QUARTIERS, QUARTIERS, REVERBERE } from '../src/donnees/quartier';
import { TEXTES } from '../src/donnees/textes';
import { Champ } from '../src/moteur/champ';
import { derniereOuverte, lampesManquantes, lieuOuvert, sansAube } from '../src/moteur/cite';
import { PAS, Partie } from '../src/moteur/partie';
import type { Evenement } from '../src/moteur/types';
import { decoder, sauvegardeVide, VERSION } from '../src/sauvegarde';

const RIEN = { x: 0, y: 0 };
const PLACE = QUARTIERS.place;

const nuit = (veilles = 0): Partie => new Partie(5, { quartier: 'place', nuits: 40, veilles });
const aller = (p: Partie, x: number, y: number): void => void Object.assign(p.joueur, { x, y, ox: x, oy: y });
/** Fait passer le temps sans qu'on puisse mourir, et rend ce qui s'est passé. */
const passer = (p: Partie, s: number, jusqua: (vus: Evenement[]) => boolean = () => false): Evenement[] => {
  const vus: Evenement[] = [];
  for (let i = 0; i < s / PAS && !jusqua(vus) && p.phase !== 'victoire'; i++) {
    p.joueur.repit = 1;
    if (p.phase === 'choix') p.choisir(p.choix[0]!);
    p.avancer(PAS, RIEN);
    vus.push(...p.relever());
  }
  return vus;
};
const allumer = (p: Partie, i: number): Evenement[] => {
  const r = p.reverberes[i]!;
  aller(p, r.x + 30, r.y + 30);
  r.progres = 0.99;
  return passer(p, 2, () => r.allume);
};
/** Il se tait d'un coup : on ne teste pas ici le combat. */
const vaincre = (p: Partie): Evenement[] => {
  const g = p.gardien!;
  const vus: Evenement[] = [];
  // une phase après l'autre : il se referme entre deux
  for (let i = 0; i < 3 && !g.e.mort; i++) {
    p.vie = p.stats.vieMax;
    vus.push(...passer(p, 6, () => !g.intouchable));
    p.blesser(g.e, 1e9, true);
  }
  return [...vus, ...passer(p, 0.1)];
};

describe('la Grand-Place', () => {
  const rayon = 14;
  const champ = new Champ(PLACE.largeur, PLACE.hauteur, PLACE.batiments, 40, rayon);

  it('mène à pied à chaque lampe, chaque coffret, chaque Mime, et au poteau', () => {
    const { depart } = PLACE;
    for (const but of [...PLACE.reverberes, ...PLACE.coffrets, ...PLACE.mimes, ...PLACE.porches, DERNIERE.poteau]) {
      champ.viser(depart.x, depart.y);
      expect(champ.estBloque(but.x, but.y), `(${but.x}, ${but.y}) est dans un mur`).toBe(false);
      expect(champ.direction(but.x, but.y, { x: 0, y: 0 }), `(${but.x}, ${but.y}) est coupé du départ`).toBe(true);
    }
  });

  it('laisse la place de tenir chaque cercle, et celle du poteau est vide', () => {
    for (const q of PLACE.reverberes) for (let a = 0; a < 8; a++) {
      const t = (a / 8) * Math.PI * 2;
      const libre = !champ.estBloque(q.x + Math.cos(t) * 40, q.y + Math.sin(t) * 40);
      expect(libre, q.nom).toBe(true);
    }
    for (const r of PLACE.ronds) expect(Math.hypot(r.x - DERNIERE.poteau.x, r.y - DERNIERE.poteau.y)).toBeGreaterThan(230);
    expect(PLACE.reverberes).toHaveLength(5);
    expect(PORTEURS).toHaveLength(5);
  });
});

describe('quand la dernière nuit s’ouvre', () => {
  const pleine = () => {
    const s = sauvegardeVide();
    s.lampes = 115;
    for (const id of IDS_QUARTIERS) s.rues[id].aubes = 1;
    return s;
  };

  it('demande toute la cité rallumée, et une aube dans chaque quartier', () => {
    expect(derniereOuverte(pleine())).toBe(true);
    const lampes = { ...pleine(), lampes: 114 };
    expect(derniereOuverte(lampes)).toBe(false);
    expect(lampesManquantes(lampes)).toBe(1);
    const aube = pleine();
    aube.rues.gare.aubes = 0;
    expect(derniereOuverte(aube)).toBe(false);
    expect(sansAube(aube)).toEqual(['gare']);
    expect(lieuOuvert(aube, 'place')).toBe(false);
  });

  it('se garde d’une partie à l’autre, et seulement si elle est ouverte', () => {
    const s = { ...pleine(), quartier: 'place' as const, fin: 2, veilles: 3 };
    expect(decoder(JSON.stringify(s))).toMatchObject({ quartier: 'place', fin: 2, veilles: 3 });
    expect(decoder(JSON.stringify({ ...s, lampes: 3 })).quartier).toBe('cendres');
  });

  it('une partie d’avant la fin ne perd rien', () => {
    const { fin: _, veilles: __, ...avant } = pleine();
    const lue = decoder(JSON.stringify({ ...avant, version: 8, lampes: 130, blanche: 61 }));
    expect(lue).toMatchObject({ version: VERSION, fin: 0, veilles: 0, lampes: 130, blanche: 61, quartier: 'cendres' });
  });
});

describe('la dernière nuit', () => {
  it('ne ressemble pas aux autres : mêmes lampes, ni présage, ni visiteurs', () => {
    const p = new Partie(9, { quartier: 'place', nuits: 40, presage: 'voiles', profondeur: 7 });
    expect(p.reverberes.map((r) => r.nom)).toEqual(PLACE.reverberes.map((r) => r.nom));
    expect(p.profondeur).toBe(DERNIERE.profondeur);
    expect(new Partie(9, { quartier: 'cendres', nuits: 40 }).derniere).toBeNull();
    expect(passer(p, 40).some((e) => e.type === 'procession' || e.type === 'marchand')).toBe(false);
  });

  it('fait sortir quelqu’un à chaque lampe, et il suit', () => {
    const p = nuit();
    allumer(p, 2);
    const d = p.derniere!;
    expect(d.compagnons.map((c) => c.id)).toEqual(['veuve']);
    aller(p, 1900, 1240); // de l'autre côté d'une maison
    passer(p, 9);
    const c = d.compagnons[0]!;
    expect(Math.hypot(c.x - p.joueur.x, c.y - p.joueur.y)).toBeLessThan(200);
  });

  it('leur lampe dissipe ce qui s’approche, et rien ne les attaque', () => {
    const p = nuit();
    allumer(p, 0);
    passer(p, 3);
    const c = p.derniere!.compagnons[0]!;
    const e = p.ennemis.find((o) => o.type === 'rampant') ?? (passer(p, 5), p.ennemis.find((o) => o.type === 'rampant')!);
    Object.assign(e, { x: c.x + 20, y: c.y, ox: c.x + 20, oy: c.y });
    const avant = e.vie;
    p.avancer(PAS, RIEN);
    expect(e.vie).toBeLessThan(avant);
  });

  it('allume les Mimes au lieu de les réveiller', () => {
    const p = nuit();
    const m = p.ennemis.find((e) => e.etat === 'feinte')!;
    aller(p, m.x + 90, m.y);
    const vus = passer(p, 0.5);
    expect(vus.some((e) => e.type === 'mimeAllume')).toBe(true);
    expect(vus.some((e) => e.type === 'reveilMime')).toBe(false);
    expect(p.derniere!.lueurs).toHaveLength(1);
    expect(p.bilan.tues.mime ?? 0).toBe(0);
  });

  it('un gardien répond à chaque lampe, un seul à la fois, et le Veilleur vient en dernier', () => {
    const p = nuit();
    for (let i = 0; i < 5; i++) allumer(p, i); // toutes d'affilée : ils attendent leur tour
    aller(p, 1300, 1480);
    const ordre: string[] = [];
    for (let i = 0; i < 5; i++) {
      passer(p, 12, () => !!p.gardien);
      ordre.push(p.gardien!.e.type);
      expect(p.ennemis.filter((e) => e.maitre && !e.mort)).toHaveLength(1);
      expect(p.phase).not.toBe('victoire');
      vaincre(p);
    }
    expect(ordre).toEqual([...DERNIERE.echos, 'veilleur']);
    expect(p.apaisee).toBe(true);
  });

  it('se finit quand il pose sa lampe, pas avant', () => {
    const p = nuit();
    for (let i = 0; i < 5; i++) allumer(p, i);
    aller(p, 1300, 1700);
    for (let i = 0; i < 5; i++) {
      passer(p, 12, () => !!p.gardien);
      vaincre(p);
    }
    const vie = p.vie;
    // le calme : plus rien ne naît, plus rien ne blesse, et les ombres s'en vont
    passer(p, 25);
    p.joueur.repit = 0;
    for (let i = 0; i < 200; i++) p.avancer(PAS, RIEN);
    expect(p.vie).toBeGreaterThanOrEqual(vie);
    expect(p.ennemis.filter((e) => e.etat !== 'feinte')).toHaveLength(0);
    expect(p.phase).toBe('jeu');
    expect(p.derniere!.jour).toBeGreaterThan(0.3);
    // il s'approche, repart, revient : ce qu'il a tenu reste
    const { x, y, duree } = DERNIERE.poteau;
    aller(p, x + 40, y + 20);
    passer(p, duree * 0.6);
    aller(p, x + 300, y + 20);
    passer(p, 1);
    expect(p.derniere!.pose).toBeGreaterThan(0.5);
    aller(p, x + 40, y + 20);
    const vus = passer(p, duree);
    expect(vus.filter((e) => e.type === 'pose')).toHaveLength(1);
    expect(p.phase).toBe('victoire');
    expect(p.rester()).toBe(false); // il n'y a plus de Nuit où rester
  });

  it('après un échec, leurs lampes portent plus loin et les coups portent moins', () => {
    const [une, trois, vingt] = [nuit(0), nuit(3), nuit(20)].map((p) => p.derniere!);
    expect(trois!.lumiere).toBeGreaterThan(une!.lumiere);
    expect(trois!.debit).toBe(une!.debit); // moins d'ombres, ce serait moins de cire
    const perdue = (veilles: number): number => {
      const p = nuit(veilles);
      const avant = p.vie;
      p.joueur.repit = 0;
      p.toucher(20, 0, 0);
      return avant - p.vie;
    };
    expect(perdue(3)).toBeCloseTo(perdue(0) * 0.7);
    expect(perdue(20)).toBeCloseTo(perdue(0) * 0.6);
    expect(vingt!.lumiere).toBe(nuit(DERNIERE.aide.essais).derniere!.lumiere);
  });

  it('chaque écho a ses mots', () => {
    for (const type of [...DERNIERE.echos, 'veilleur'] as const) expect(TEXTES.derniere.echos[type]).toBeTruthy();
    expect(REVERBERE.rayonTenue).toBeGreaterThan(DERNIERE.poteau.rayon); // un cercle plus petit : on s'approche
  });
});
