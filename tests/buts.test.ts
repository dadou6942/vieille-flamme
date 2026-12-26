import { describe, expect, it } from 'vitest';
import { BUTS, CHASSE, ESCORTE, GARDE, IDS_BUTS, SIEGE, type IdBut } from '../src/donnees/buts';
import { IDS_QUARTIERS, QUARTIERS, TIRAGE, type IdQuartier } from '../src/donnees/quartier';
import { Champ } from '../src/moteur/champ';
import { Chasse, type Pie } from '../src/moteur/chasse';
import { butDe, butNeuf, butsOuverts, tournerBut } from '../src/moteur/cite';
import { Escorte } from '../src/moteur/escorte';
import { dansRect } from '../src/moteur/geometrie';
import { PAS, Partie } from '../src/moteur/partie';
import { Siege } from '../src/moteur/siege';
import type { Evenement } from '../src/moteur/types';
import { sauvegardeVide } from '../src/sauvegarde';

const ARRET = { x: 0, y: 0 };

/** Une nuit à but dont la foule ordinaire ne vient pas : il ne reste que ce que ce but appelle. */
function nuit(but: IdBut, quartier: IdQuartier = 'cendres', graine = 5): Partie {
  const p = new Partie(graine, { nuits: 8, quartier, but });
  p.ennemis = [];
  Object.assign(p, { peupler: () => undefined });
  p.rencontres.congedier();
  return p;
}
const escorte = (p: Partie): Escorte => p.but as Escorte;
const siege = (p: Partie): Siege => p.but as Siege;
const chasse = (p: Partie): Chasse => p.but as Chasse;

/** Laisse passer du temps sans mourir, et rend ce qui est arrivé. `chaque` place le Lampiste avant chaque pas. */
function passer(p: Partie, secondes: number, chaque?: () => void, jusqua?: () => boolean): Evenement[] {
  const vu: Evenement[] = [];
  for (let i = 0; i < secondes / PAS && !jusqua?.(); i++) {
    if (p.phase === 'choix') {
      if (p.offrande === 'marchand') p.refuser();
      else p.choisir(p.choix[0]!);
    }
    p.vie = p.stats.vieMax;
    chaque?.();
    p.avancer(PAS, ARRET);
    vu.push(...p.relever());
  }
  return vu;
}
const poser = (p: Partie, x: number, y: number): void => void Object.assign(p.joueur, { x, y, ox: x, oy: y });
const types = (vu: Evenement[]): Set<string> => new Set(vu.map((e) => e.type));
/** Les ombres s'évanouissent avant de toucher quoi que ce soit. */
const vider = (p: Partie): void => {
  for (const e of p.ennemis) if (!e.maitre) e.mort = true;
  if (p.ruee && p.ruee.reste === 0) p.ruee.vaincues = p.ruee.total;
};

describe('ce que la nuit demande', () => {
  it('plus courte qu’une ronde, elle vieillit plus vite quand la difficulté monte ; la ronde, jamais', () => {
    const a = (but: IdBut, profondeur: number): Partie => Object.assign(new Partie(3, { nuits: 8, but, profondeur }), { temps: 200 });
    for (const but of IDS_BUTS) expect(a(but, 1).heure).toBe(200);
    expect(a('ronde', 6).heure).toBe(200);
    for (const but of ['escorte', 'siege', 'chasse'] as const) {
      expect(a(but, 5).heure).toBeGreaterThan(a(but, 2).heure);
      expect(a(but, 2).heure).toBeGreaterThan(200);
      // en difficulté 5, elle n'en est pas plus loin qu'une ronde qui finit
      expect(a(but, 5).heure).toBeLessThan(330);
    }
    // et les ombres qui en naissent sont plus coriaces
    expect(a('chasse', 5).faireNaitre('rampant', 0, 0).vieMax).toBeGreaterThan(a('ronde', 5).faireNaitre('rampant', 0, 0).vieMax);
  });

  it('la première et la dernière n’ont que leur forme à elles', () => {
    for (const but of IDS_BUTS) {
      expect(new Partie(3, { nuits: 0, but }).but).toBeNull();
      expect(new Partie(3, { nuits: 30, quartier: 'place', but }).but).toBeNull();
    }
    expect(new Partie(3, { nuits: 8, but: 'ronde' }).but).toBeNull();
    expect(new Partie(3, { nuits: 8 }).but).toBeNull();
    const s = { ...sauvegardeVide(), but: 'siege' as const };
    expect(butDe({ ...s, nuits: 0 })).toBe('ronde');
    expect(butDe({ ...s, nuits: 9, quartier: 'place' })).toBe('ronde');
    expect(butDe({ ...s, nuits: 9 })).toBe('siege');
  });

  it('s’ouvre au fil des nuits', () => {
    const ouverts = (nuits: number): IdBut[] => butsOuverts({ nuits, avance: 0 });
    expect(ouverts(0)).toEqual(['ronde']);
    expect(ouverts(BUTS.escorte.ouverture)).toEqual(['ronde', 'escorte']);
    expect(ouverts(BUTS.chasse.ouverture)).toEqual(IDS_BUTS);
  });

  it('change après chaque aube ; une nuit perdue se retente', () => {
    const s = { ...sauvegardeVide(), nuits: 20, buts: { ronde: { nuits: 9, aubes: 5 }, escorte: { nuits: 5, aubes: 2 }, siege: { nuits: 3, aubes: 1 }, chasse: { nuits: 3, aubes: 1 } } };
    const vus: IdBut[] = [];
    for (let i = 0; i < 5; i++) {
      vus.push(s.but);
      tournerBut(s, s.but, true);
    }
    expect(vus).toEqual(['ronde', 'escorte', 'siege', 'chasse', 'ronde']);
    const { but } = s;
    tournerBut(s, but, false);
    expect(s.but).toBe(but);
    expect(s.buts[but]).toEqual({ nuits: 7, aubes: 3 });
  });

  it('propose un but dès qu’il s’ouvre, même après une nuit perdue, et d’abord ceux qu’on n’a jamais vécus', () => {
    const s = sauvegardeVide();
    s.nuits = BUTS.escorte.ouverture;
    tournerBut(s, 'ronde', false);
    expect(s.but).toBe('escorte');
    expect(butNeuf(s, 'escorte')).toBe(true);
    // une sauvegarde d'avant : beaucoup de nuits, et rien de vécu
    Object.assign(s, { nuits: 40, but: 'ronde' });
    tournerBut(s, 'ronde', true);
    expect(s.but).toBe('escorte');
    tournerBut(s, 'escorte', true);
    expect(s.but).toBe('siege');
    tournerBut(s, 'siege', true);
    expect(s.but).toBe('chasse');
    tournerBut(s, 'chasse', true);
    expect(s.but).toBe('ronde');
  });

  it.each(IDS_QUARTIERS)('garde cinq lampes à portée de pas, dans tous les quartiers : %s', (quartier) => {
    const q = QUARTIERS[quartier];
    const champ = new Champ(q.largeur, q.hauteur, [...q.batiments, ...(q.eaux ?? [])]);
    champ.viser(q.depart.x, q.depart.y);
    for (const but of IDS_BUTS) for (let g = 1; g <= 12; g++) {
      const p = new Partie(g * 131, { nuits: 8, quartier, but });
      expect(p.reverberes).toHaveLength(TIRAGE.lampes);
      const lieux = [...p.reverberes, ...p.coffrets, ...p.fioles, ...(p.but instanceof Siege ? p.but.jarres : []), ...(p.but instanceof Chasse ? p.but.perchoirs : []), p.joueur];
      for (const l of lieux) {
        expect(champ.direction(l.x, l.y, { x: 0, y: 0 }) || Math.hypot(l.x - q.depart.x, l.y - q.depart.y) < 40, `${but} ${g} : ${l.x},${l.y}`).toBe(true);
        expect(p.obstacles.some((m) => dansRect(l.x, l.y, m, 2)), `${but} ${g} : ${l.x},${l.y}`).toBe(false);
      }
    }
  });
});

describe('l’escorte', () => {
  it.each(IDS_QUARTIERS.flatMap((q) => [[q, 7919], [q, 23757]] as const))('Lou rentre chez elle, si quelqu’un marche avec elle : %s, nuit %i', (quartier, graine) => {
    const p = nuit('escorte', quartier, graine);
    const b = escorte(p);
    // le gardien tombe aussitôt : c'est le chemin qu'on regarde
    p.appelerGardien = () => { b.gardienTombe(p.joueur.x, p.joueur.y); return null as never; };
    let arret = 0;
    let pire = 0;
    let ici = { ...b.garde };
    passer(p, 420, () => {
      vider(p);
      p.ruee = null;
      poser(p, b.garde.x, b.garde.y + 20);
      if (b.etape === 'marche' && Math.hypot(b.garde.x - ici.x, b.garde.y - ici.y) < 6) pire = Math.max(pire, (arret += PAS));
      else {
        arret = 0;
        ici = { ...b.garde };
      }
    }, () => p.phase === 'victoire');
    expect(p.phase).toBe('victoire');
    expect(p.nbAllumes).toBe(5);
    expect(pire).toBeLessThan(6); // un train peut la faire attendre, un mur non
    expect(p.temps).toBeLessThan(330);
    // elle est chez elle : au pied de sa porte
    expect(Math.hypot(b.garde.x - b.maison.x, b.garde.y - b.maison.y)).toBeLessThan(75);
  });

  it('elle ne marche qu’accompagnée', () => {
    const p = nuit('escorte');
    const g = escorte(p).garde;
    const loin = { x: g.x, y: g.y };
    passer(p, 6, () => poser(p, loin.x + ESCORTE.compagnie + 60, loin.y));
    expect(Math.hypot(g.x - loin.x, g.y - loin.y)).toBeLessThan(ESCORTE.marche * ESCORTE.pause);
    const d = { x: g.x, y: g.y };
    passer(p, 6, () => poser(p, g.x, g.y + 40));
    expect(Math.hypot(g.x - d.x, g.y - d.y)).toBeGreaterThan(100);
  });

  it('une lanterne soufflée l’arrête, sans rien faire perdre, et se rallume en restant près d’elle', () => {
    const p = nuit('escorte');
    const b = escorte(p);
    passer(p, 3, () => poser(p, b.garde.x, b.garde.y + 40));
    expect(b.etape).toBe('marche');
    b.garde.flamme = 0.01;
    const e = p.faireNaitre('rampant', b.garde.x + 30, b.garde.y);
    e.etat = 'marche';
    b.mordre(e);
    expect(b.garde.flamme).toBe(0);
    expect(b.etape).toBe('noir');
    expect(b.intacte).toBe(false);
    p.ennemis = [];
    const ou = { x: b.garde.x, y: b.garde.y };
    // loin d'elle, rien ne revient
    expect(types(passer(p, 5, () => poser(p, ou.x + 130, ou.y)))).not.toContain('rallumee');
    expect({ x: b.garde.x, y: b.garde.y }).toEqual(ou);
    const vu = passer(p, ESCORTE.rallumer.duree + 0.3, () => poser(p, ou.x + 40, ou.y));
    expect(types(vu)).toContain('rallumee');
    expect(b.garde.flamme).toBeGreaterThanOrEqual(ESCORTE.rallumer.flamme);
    expect(b.etape).toBe('marche');
    expect(p.phase).toBe('jeu');
  });

  it('les ombres vont à sa lanterne quand elles en sont plus près, et la petite s’y consume', () => {
    const p = nuit('escorte');
    const b = escorte(p);
    passer(p, 2, () => poser(p, b.garde.x - 150, b.garde.y));
    const e = p.naitrePetite(b.garde.x + 60, b.garde.y);
    const f = p.naitrePetite(b.garde.x - 190, b.garde.y);
    const x = b.garde.flamme;
    passer(p, 3, () => {
      if (f.mort) return;
      Object.assign(f, { x: p.joueur.x - 40, y: p.joueur.y, ox: p.joueur.x - 40 }); // elle reste de l'autre côté
      Object.assign(p, { niveaux: { ...p.niveaux, lanterne: 0 } }); // sans arme, on voit où elles vont
    });
    expect(e.mort).toBe(true);
    expect(b.garde.flamme).toBeLessThan(1);
    expect(x - b.garde.flamme).toBeLessThan(GARDE.souffle.rampant);
  });

  it('le gardien vient au milieu du chemin, laisse un coffre, et la fin se court', () => {
    const p = nuit('escorte');
    const b = escorte(p);
    for (let i = 0; i < 3; i++) p.allumer(i);
    expect(b.etape).toBe('abri');
    expect(p.silence).toBe(true);
    passer(p, 4, () => vider(p));
    const plein = new Partie(5, { nuits: 8, quartier: 'cendres' }).appelerGardien().e.vieMax;
    expect(p.gardien!.e.vieMax).toBeCloseTo(plein * ESCORTE.vieGardien, 3);
    const coffres = p.coffrets.length;
    // il se referme entre deux phases : il faut s'y reprendre
    passer(p, 20, () => { vider(p); if (p.gardien) p.blesser(p.gardien.e, 1e9, false); }, () => !p.gardien);
    expect(p.phase).toBe('jeu');
    expect(p.gardien).toBeNull();
    expect(p.coffrets).toHaveLength(coffres + 1);
    expect(b.etape).toBe('marche');
    expect(b.eveillee).toBe(false);
    p.relever();
    p.allumer(3);
    expect(types(p.relever())).toContain('reveilLou');
    expect(b.eveillee).toBe(true);
    // la cinquième est à sa porte : l'aube vient quand elle est rentrée, sans second gardien
    p.allumer(4);
    expect(p.silence).toBe(false);
    Object.assign(b.garde, { x: b.maison.x, y: b.maison.y + 40 });
    passer(p, 6, () => vider(p), () => p.phase === 'victoire');
    expect(p.phase).toBe('victoire');
  });
});

describe('le siège', () => {
  it.each(IDS_QUARTIERS)('cinq branches sur une seule place, et de l’huile à bonne distance : %s', (quartier) => {
    for (let g = 1; g <= 12; g++) {
      const p = new Partie(g * 77, { nuits: 8, quartier, but: 'siege' });
      const { garde, jarres } = siege(p);
      expect(new Set(p.reverberes.map((r) => `${r.x},${r.y}`)).size).toBe(1);
      expect(new Set(p.reverberes.map((r) => r.nom)).size).toBe(5);
      expect(jarres.length).toBeGreaterThanOrEqual(3);
      for (const j of jarres) {
        const d = Math.hypot(j.x - garde.x, j.y - garde.y);
        expect(d).toBeGreaterThanOrEqual(SIEGE.jarre.distance[0]);
        expect(d).toBeLessThanOrEqual(SIEGE.jarre.distance[1]);
      }
      expect(Math.hypot(p.joueur.x - garde.x, p.joueur.y - garde.y)).toBeLessThan(140);
    }
  });

  it('l’huile, la branche, l’assaut, puis une autre jarre', () => {
    const p = nuit('siege');
    const b = siege(p);
    const pres = (): void => poser(p, b.garde.x, b.garde.y + 60);
    expect(b.porte).toBe(true);
    const vu = passer(p, SIEGE.branches[0] + 0.3, pres);
    expect(vu.filter((e) => e.type === 'allume')).toHaveLength(1);
    expect(b.etape).toBe('assaut');
    expect(b.garde.flamme).toBe(1);
    passer(p, SIEGE.attente + 3, pres);
    expect(p.ennemis.length).toBeGreaterThan(8);
    expect(p.ennemis.every((e) => e.assiege)).toBe(true);
    // sans huile, rester sous la lampe n'avance à rien
    const suite = passer(p, 25, () => { pres(); vider(p); }, () => b.jarre !== null);
    expect(types(suite)).toContain('jarre');
    passer(p, 5, () => { pres(); vider(p); });
    expect(p.reverberes[1]!.progres).toBe(0);
    const { x, y } = b.jarre!;
    expect(types(passer(p, 0.1, () => poser(p, x, y)))).toContain('huile');
    expect(b.porte).toBe(true);
    passer(p, 2, () => { pres(); vider(p); });
    expect(p.reverberes[1]!.progres).toBeGreaterThan(0.1);
  });

  it('seules les ombres de l’assaut en veulent à la lampe', () => {
    const p = nuit('siege');
    const b = siege(p);
    p.allumer(0);
    const e = p.faireNaitre('rampant', b.garde.x + 90, b.garde.y);
    expect(b.veut(e, 400)).toBe(false);
    e.assiege = true;
    expect(b.veut(e, 400)).toBe(true);
    // de tout près, le Lampiste les détourne
    expect(b.veut(e, 60)).toBe(false);
  });

  it('une branche perdue coûte un détour, pas la nuit : l’assaut s’arrête, et la rallumer va plus vite', () => {
    const p = nuit('siege');
    const b = siege(p);
    p.allumer(0);
    vider(p);
    p.ruee = null;
    p.allumer(1);
    const pleine = p.ruee!.total;
    passer(p, SIEGE.attente + 2, () => poser(p, b.garde.x + 300, b.garde.y));
    expect(p.nbAllumes).toBe(2);
    b.garde.flamme = 0.001;
    b.garde.calme = 1;
    p.relever();
    b.mordre(p.ennemis.find((e) => e.type === 'rampant')!);
    expect(types(p.relever())).toContain('eteint');
    expect(p.nbAllumes).toBe(1);
    expect(b.intacte).toBe(false);
    expect(b.garde.flamme).toBe(SIEGE.sauvee);
    expect(p.ruee).toBeNull();
    expect(p.ennemis.some((e) => e.assiege)).toBe(false);
    p.ennemis = [];
    passer(p, 0.1);
    expect(b.etape).toBe('sortie');
    expect(b.duree(1)).toBe(SIEGE.branches[1] * SIEGE.encore.duree);
    expect(b.duree(2)).toBe(SIEGE.branches[2]);
    p.allumer(1);
    expect(p.ruee!.total).toBe(Math.round(pleine * SIEGE.encore.ombres));
  });

  it('un assaut rompu l’est pour de bon : la branche perdue ensuite se rallume sans en rappeler un', () => {
    const p = nuit('siege');
    const b = siege(p);
    p.allumer(0);
    passer(p, 30, () => vider(p), () => b.jarre !== null);
    b.jarre = null;
    p.allumer(1);
    expect(p.ruee).not.toBeNull();
    passer(p, 30, () => vider(p), () => b.jarre !== null);
    expect(p.nbAllumes).toBe(2);
    expect(p.ruee).toBeNull();
    b.garde.flamme = 0.001;
    const e = p.faireNaitre('rampant', b.garde.x + 20, b.garde.y);
    e.assiege = true;
    b.garde.calme = 1;
    b.mordre(e);
    expect(p.nbAllumes).toBe(1);
    // la jarre qu'on allait chercher attend toujours
    expect(b.jarre).not.toBeNull();
    p.allumer(1);
    expect(p.ruee).toBeNull();
    passer(p, 0.1);
    expect(b.etape).toBe('sortie');
    p.allumer(2);
    expect(p.ruee).not.toBeNull(); // celui-là n'est jamais venu
  });

  it('un Souffleur n’a qu’un souffle pour la lampe, puis il s’en prend au Lampiste', () => {
    const p = nuit('siege');
    const b = siege(p);
    p.allumer(0);
    const e = p.faireNaitre('moucheur', b.garde.x + 30, b.garde.y);
    Object.assign(e, { assiege: true, etat: 'fonce' });
    b.garde.calme = 1;
    b.mordre(e);
    expect(b.garde.flamme).toBeCloseTo(1 - GARDE.souffle.charge);
    expect(e.assiege).toBe(false);
    expect(b.veut(e, 400)).toBe(false);
    // arrivé pendant qu'une autre soufflait, il n'a rien pris : il garde son souffle
    const f = p.faireNaitre('moucheur', b.garde.x - 30, b.garde.y);
    f.assiege = true;
    b.garde.calme = 0;
    b.mordre(f);
    expect(f.assiege).toBe(true);
  });

  it('chaque branche perdue fait sortir un voisin : sous verre, les autres résistent de mieux en mieux', () => {
    const p = nuit('siege');
    const b = siege(p);
    const souffler = (): number => {
      const e = p.faireNaitre('rampant', b.garde.x + 20, b.garde.y);
      e.assiege = true;
      b.garde.calme = 1;
      const avant = b.garde.flamme;
      b.mordre(e);
      return avant - b.garde.flamme;
    };
    for (const i of [0, 1, 2]) p.allumer(i);
    expect(souffler()).toBeCloseTo(GARDE.souffle.rampant);
    for (let perdues = 1; perdues <= 2; perdues++) {
      b.garde.flamme = 0.001;
      souffler();
      expect(p.nbAllumes).toBe(3 - perdues);
      expect(b.verres).toBe(perdues);
      expect(souffler()).toBeCloseTo(GARDE.souffle.rampant * SIEGE.verre ** perdues);
    }
  });

  it('la cinquième branche fait venir le gardien, et plus rien ne souffle la lampe', () => {
    const p = nuit('siege');
    const b = siege(p);
    for (let i = 0; i < 5; i++) {
      p.ruee = null;
      p.allumer(i);
    }
    expect(b.etape).toBe('gardien');
    expect(p.silence).toBe(true);
    const e = p.faireNaitre('rampant', b.garde.x + 20, b.garde.y);
    e.assiege = true;
    b.mordre(e);
    expect(b.garde.flamme).toBe(1);
  });
});

describe('la chasse', () => {
  const lieu = (o: { x: number; y: number }): string => `${o.x},${o.y}`;
  /** Va se mettre à `d` du perchoir de cette pie. */
  const approcher = (p: Partie, i: number, d: number): void => {
    const r = p.reverberes[i]!;
    poser(p, r.x, r.y + d);
  };

  it('chaque pie est sur sa lampe, et toutes les lampes du quartier restent là', () => {
    const p = nuit('chasse', 'canaux', 9);
    const c = chasse(p);
    const toutes = QUARTIERS.canaux.reverberes.map(lieu).sort();
    const ensemble = (): string[] => [...p.reverberes, ...c.perchoirs].map(lieu).sort();
    expect(ensemble()).toEqual(toutes);
    // on les fait toutes s'envoler, encore et encore
    for (let tour = 0; tour < 12; tour++) {
      const i = tour % 5;
      passer(p, 8, () => vider(p));
      if (c.pies[i]!.etat === 'lasse') continue;
      passer(p, 1, () => { approcher(p, i, CHASSE.guet - 30); vider(p); }, () => c.pies[i]!.etat === 'vol');
      expect(c.pies[i]!.etat).toBe('vol');
      expect(ensemble()).toEqual(toutes);
      expect(new Set(p.reverberes.map((r) => r.nom)).size).toBe(5);
    }
    passer(p, 6, () => vider(p));
    c.pies.forEach((q, i) => expect(lieu(q)).toBe(lieu(p.reverberes[i]!)));
  });

  it('reposée, elle voit venir et change de rue ; son cri réveille les ombres', () => {
    const p = nuit('chasse');
    const pie = chasse(p).pies[0]!;
    const { x, y } = p.reverberes[0]!;
    const e = p.faireNaitre('rampant', x + 200, y);
    approcher(p, 0, 150);
    p.avancer(PAS, ARRET);
    expect(pie.etat).toBe('surprise');
    const vu = passer(p, CHASSE.hesite + 0.1, () => approcher(p, 0, 150), () => pie.etat === 'vol');
    expect(types(vu)).toContain('envol');
    expect(e.hate).toBeGreaterThan(0);
    const vers = p.reverberes[0]!;
    expect(Math.hypot(vers.x - x, vers.y - y)).toBeGreaterThan(CHASSE.vol[0] * 0.5);
    passer(p, pie.duree + 0.1, () => vider(p));
    expect(pie).toMatchObject({ etat: 'posee', envols: 1, x: vers.x, y: vers.y });
  });

  it('attrapée avant d’avoir repris son souffle, elle rend la flamme, et sa lampe se rallume', () => {
    const p = nuit('chasse');
    const c = chasse(p);
    const pie = c.pies[0]!;
    // tant qu'elle est là, la lampe ne prend pas
    expect(c.tient(0)).toBe(false);
    Object.assign(pie, { souffle: 0, envols: 1 });
    approcher(p, 0, 100);
    p.avancer(PAS, ARRET);
    expect(pie.etat).toBe('posee');
    approcher(p, 0, CHASSE.prise - 6);
    const gouttes = p.cires.length;
    p.avancer(PAS, ARRET);
    expect(pie.etat).toBe('prise');
    expect(types(p.relever())).toContain('piePrise');
    expect(p.cires.length).toBeGreaterThan(gouttes);
    const vu = passer(p, CHASSE.lampes[0] + 0.3, () => { approcher(p, 0, 34); vider(p); });
    expect(vu.filter((e) => e.type === 'allume')).toHaveLength(1);
    expect(p.nbAllumes).toBe(1);
  });

  it('à bout d’envols, elle ne bouge plus : on finit toujours par l’avoir', () => {
    const p = nuit('chasse');
    const c = chasse(p);
    const pie: Pie = c.pies[2]!;
    let envols = 0;
    passer(p, 90, () => {
      vider(p);
      // toujours un peu trop loin pour l'attraper
      if (pie.etat !== 'vol') approcher(p, 2, 120);
    }, () => pie.etat === 'lasse');
    envols = pie.envols;
    expect(pie.etat).toBe('lasse');
    expect(envols).toBe(CHASSE.envols[0]);
    expect(c.restants(pie)).toBe(0);
    passer(p, 5, () => { vider(p); approcher(p, 2, 100); });
    expect(pie.etat).toBe('lasse');
    approcher(p, 2, CHASSE.prise - 6);
    p.avancer(PAS, ARRET);
    expect(pie.etat).toBe('prise');
  });
});
