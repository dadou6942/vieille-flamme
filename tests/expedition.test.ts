import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IDS_AMELIORATIONS } from '../src/donnees/ameliorations';
import { IDS_ARMES, NIVEAU_EVOLUE } from '../src/donnees/armes';
import { IDS_BUTS } from '../src/donnees/buts';
import { HABITANTS } from '../src/donnees/cite';
import { CONSTELLATIONS } from '../src/donnees/etoiles';
import { estHalte, ETAL, EXPEDITION, IDS_PRIX, PACTES, PRIX, PRIX_RUDES, RANG_FINAL, RANGS, REPOS, type IdPrix, type Noeud } from '../src/donnees/expedition';
import { IDS_FELEES } from '../src/donnees/felees';
import { LETTRES } from '../src/donnees/lettres';
import { IDS_PASSIFS, PASSIFS } from '../src/donnees/passifs';
import { IDS_PERSOS } from '../src/donnees/personnages';
import { IDS_PRESAGES } from '../src/donnees/presages';
import { IDS_QUARTIERS } from '../src/donnees/quartier';
import type { IdOffre } from '../src/donnees/rencontres';
import { TALENTS } from '../src/donnees/talents';
import { Alea } from '../src/moteur/alea';
import { butsOuverts, quartiersOuverts } from '../src/moteur/cite';
import {
  accessibles, arrivee, butinDe, carteJuste, entrer, escaleDe, etapeIci, expeditionOuverte, garderDuButin, lettresLues, nuitDe, objetPromis, offresDe, partir,
  profiterDeLaHalte, quantite, rangerSac, rapporter, recevoirPrix, rentrer, repartir, tracerCarte, vieDuRepos, type Expedition,
} from '../src/moteur/expedition';
import { graver, reprendre } from '../src/moteur/memoire';
import { PAS, Partie } from '../src/moteur/partie';
import type { Evenement } from '../src/moteur/types';
import { decoder, ecrireCode, lireCode, nuitRangee, rangerNuit, sauvegardeVide, VERSION, type Sauvegarde } from '../src/sauvegarde';
import { jouerExpedition } from '../outils/expedition';

const ARRET = { x: 0, y: 0 };
const GRAINES = Array.from({ length: 300 }, (_, i) => 1 + i * 7919);

/** Quelqu'un qui a ouvert assez de rues pour partir. */
function voyageur(quartiers = 3): Sauvegarde {
  const s = sauvegardeVide();
  Object.assign(s, { nuits: 18, lampes: 60, profondeur: 2, profondeurMax: 2, acquis: IDS_QUARTIERS.slice(0, quartiers) });
  return s;
}
/** Le jeu se ferme, et se rouvre. */
const rouvrir = (s: Sauvegarde): Sauvegarde => decoder(JSON.stringify(s));
/** Gagne la nuit sans la jouer : seul compte ce qu'elle laisse. */
const gagner = (p: Partie): void => (p as unknown as { vaincre(): void }).vaincre();
const plein = (p: Partie): number => p.stats.vieMax;

/** Fait le chemin jusqu'à une étape qui convient, sans rien prendre en route. Faux si ce chemin n'y mène pas. */
function aller(x: Expedition, s: Sauvegarde, but: (k: Noeud) => boolean): boolean {
  /** Les étapes d'où l'on peut encore l'atteindre. */
  const mene = (id: number): boolean => but(x.carte[id]!) || x.carte[id]!.vers.some(mene);
  for (;;) {
    const k = accessibles(x).find((n) => mene(n.id));
    if (!k) return false;
    entrer(x, k.id);
    if (but(k)) return true;
    passer(x, s);
  }
}
/** Sort de l'étape où l'on est, gagnée et sans rien y prendre. */
function passer(x: Expedition, s: Sauvegarde): void {
  if (!estHalte(etapeIci(x)!.genre)) {
    const p = nuitDe(x, s);
    gagner(p);
    rapporter(x, s, p);
  }
  repartir(x, escaleDe(x, s));
}
/** Une expédition arrêtée juste à l'entrée d'une étape qui convient. */
function devant(but: (k: Noeud) => boolean, s = voyageur()): { s: Sauvegarde; x: Expedition; k: Noeud } {
  for (const g of GRAINES) {
    const copie = structuredClone(s);
    const x = partir(copie, g);
    if (aller(x, copie, but)) return { s: copie, x, k: etapeIci(x)! };
  }
  throw new Error('aucune carte n’y mène');
}
/** Tout prend fin : on arrive en haut, et le gardien tombe. */
function finir(x: Expedition, s: Sauvegarde): void {
  aller(x, s, (k) => k.genre === 'gardien');
  passer(x, s);
}

describe('la carte', () => {
  it.each([3, 4, 5])('tient debout, quelle que soit la graine : %i quartiers', (n) => {
    const ouverts = IDS_QUARTIERS.slice(0, n);
    for (const g of GRAINES) {
      const carte = tracerCarte(new Alea(g), ouverts, IDS_BUTS);
      expect(carteJuste(carte), `graine ${g}`).toBe(true);
      const rangs = RANGS.map((_, r) => carte.filter((k) => k.rang === r));
      carte.forEach((k, i) => expect(k.id).toBe(i));
      expect(rangs.map((r) => r.length)).toEqual([3, expect.any(Number), 3, expect.any(Number), 3, 3, 2]);
      for (const r of rangs) {
        expect(r.length).toBeGreaterThanOrEqual(2);
        expect(r.length).toBeLessThanOrEqual(3);
        for (const [i, k] of r.entries()) {
          if (k.rang < RANG_FINAL) expect(k.vers.length).toBeGreaterThan(0);
          for (const v of k.vers) expect(carte[v]!.rang).toBe(k.rang + 1);
          // deux chemins ne se croisent jamais
          const suivant = r[i + 1];
          if (suivant && k.vers.length) expect(Math.max(...k.vers)).toBeLessThanOrEqual(Math.min(...suivant.vers));
          if (suivant) expect(suivant.x - k.x).toBeGreaterThan(0.6);
          if (k.rang > 0) expect(carte.some((a) => a.vers.includes(k.id))).toBe(true);
        }
      }
      for (const k of carte) {
        expect(Math.abs(k.x)).toBeLessThanOrEqual(1);
        if (estHalte(k.genre)) expect([k.quartier, k.but, k.prix, k.presage]).toEqual([undefined, undefined, undefined, undefined]);
        else expect(ouverts).toContain(k.quartier);
        if (k.genre === 'rude') {
          expect(IDS_PRESAGES).toContain(k.presage);
          expect(PRIX_RUDES).toContain(k.prix);
        }
        if (k.genre === 'nuit') expect(k.presage).toBeUndefined();
      }
      // à peine parti, on n'a rien à soigner ; et tout en haut, deux gardiens différents
      expect(rangs[0]!.map((k) => k.prix)).not.toContain('soin');
      expect(rangs[RANG_FINAL]![0]!.quartier).not.toBe(rangs[RANG_FINAL]![1]!.quartier);
      // juste avant lui, chacun peut passer se reposer, et personne n'y est obligé
      const repos = rangs[5]![1]!;
      expect(repos.genre).toBe('repos');
      for (const k of rangs[4]!) expect(k.vers).toContain(repos.id);
      expect(rangs[4]!.some((k) => k.vers.length > 1)).toBe(true);
    }
  });

  it('demande trois à cinq nuits avant le gardien, selon le chemin', () => {
    const vues = new Set<number>();
    for (const g of GRAINES) {
      const carte = tracerCarte(new Alea(g), IDS_QUARTIERS, IDS_BUTS);
      const nuits = (id: number): number[] => {
        const k = carte[id]!;
        const moi = k.genre === 'nuit' || k.genre === 'rude' ? 1 : 0;
        return k.vers.length ? k.vers.flatMap(nuits).map((n) => n + moi) : [0];
      };
      for (const k of carte.filter((c) => c.rang === 0)) for (const n of nuits(k.id)) vues.add(n);
    }
    expect([...vues].sort()).toEqual([3, 4, 5]);
  });

  it('n’est jamais deux fois la même, sauf si l’on repart de la même graine', () => {
    const texte = (g: number): string => JSON.stringify(tracerCarte(new Alea(g), IDS_QUARTIERS, IDS_BUTS));
    expect(new Set(GRAINES.map(texte)).size).toBe(GRAINES.length);
    expect(texte(77)).toBe(texte(77));
  });

  it('ne mène que là où l’on peut déjà aller', () => {
    const s = voyageur();
    for (const g of GRAINES.slice(0, 40)) {
      const { carte } = partir(s, g);
      for (const k of carte) {
        if (k.quartier) expect(quartiersOuverts(s)).toContain(k.quartier);
        if (k.but) expect(butsOuverts(s)).toContain(k.but);
      }
    }
  });
});

describe('en route', () => {
  it('s’ouvre avec le troisième quartier, et ne se referme plus', () => {
    const s = sauvegardeVide();
    expect(expeditionOuverte(s)).toBe(false);
    s.acquis = IDS_QUARTIERS.slice(0, EXPEDITION.ouverture - 1);
    expect(expeditionOuverte(s)).toBe(false);
    s.acquis = IDS_QUARTIERS.slice(0, EXPEDITION.ouverture);
    expect(expeditionOuverte(s)).toBe(true);
    s.acquis = [];
    s.expeditions.parties = 1;
    expect(expeditionOuverte(s)).toBe(true);
  });

  it('n’avance que de proche en proche', () => {
    const s = voyageur();
    const x = partir(s, 5);
    expect(s.expeditions.parties).toBe(1);
    expect(accessibles(x).map((k) => k.rang)).toEqual([0, 0, 0]);
    expect(entrer(x, x.carte.find((k) => k.rang === 1)!.id)).toBe(false);
    const premier = accessibles(x)[1]!;
    expect(entrer(x, premier.id)).toBe(true);
    // dedans, on ne va nulle part ailleurs
    expect(accessibles(x)).toEqual([]);
    expect(entrer(x, accessibles(x)[0]?.id ?? 0)).toBe(false);
    passer(x, s);
    expect(x.chemin).toEqual([premier.id]);
    expect(accessibles(x).map((k) => k.id)).toEqual(premier.vers);
    expect(arrivee(x)).toBe(false);
  });

  it('chaque nuit est bien celle que la carte annonçait', () => {
    const vus = new Set<string>();
    for (const g of GRAINES.slice(0, 40)) {
      const s = voyageur(5);
      const x = partir(s, g);
      while (!arrivee(x)) {
        const suite = accessibles(x);
        entrer(x, suite[g % suite.length]!.id);
        const k = etapeIci(x)!;
        if (!estHalte(k.genre)) {
          const p = nuitDe(x, s);
          vus.add(`${k.genre} ${k.but}`);
          expect(p.quartier.id).toBe(k.quartier);
          expect(p.but?.id ?? 'ronde').toBe(k.but ?? 'ronde');
          expect(p.presage.nom !== undefined).toBe(k.presage !== undefined);
          expect(p.reverberes).toHaveLength(k.genre === 'gardien' ? EXPEDITION.finale : EXPEDITION.lampes[k.but!]);
          expect(p.rencontres.marchand).toBeNull();
          // la même, si le jeu s'est fermé entre-temps
          const s2 = rouvrir(s);
          expect(JSON.stringify(graver(nuitDe(s2.expedition!, s2)))).toBe(JSON.stringify(graver(p)));
        }
        passer(x, s);
      }
    }
    expect([...vus].sort()).toEqual(expect.arrayContaining(['gardien undefined', 'nuit chasse', 'nuit escorte', 'nuit ronde', 'nuit siege', 'rude ronde']));
  });

  it('la Nuit se fâche à mesure qu’on monte, et davantage dans une nuit rude', () => {
    const ici = (rang: number, genre: Noeud['genre']): Partie => {
      const { x, s } = devant((k) => k.rang === rang && k.genre === genre);
      return nuitDe(x, s);
    };
    const [bas, milieu, rude, haut] = [ici(0, 'nuit'), ici(2, 'nuit'), ici(2, 'rude'), ici(6, 'gardien')];
    expect(bas.heure).toBeLessThan(milieu.heure);
    expect(milieu.heure).toBeLessThan(rude.heure);
    expect(rude.heure).toBeLessThan(haut.heure);
    const vie = (p: Partie): number => p.faireNaitre('rampant', 0, 0).vieMax;
    expect(vie(bas)).toBeLessThan(vie(milieu));
    expect(vie(milieu)).toBeLessThan(vie(haut));
  });

  it('deux cartes se choisissent dès les premiers pas, une fois seulement', () => {
    const s = voyageur();
    const x = partir(s, 9);
    entrer(x, 0);
    const p = nuitDe(x, s);
    let choix = 0;
    for (let i = 0; i < 30; i++) {
      while (p.phase === 'choix') {
        choix++;
        p.choisir(p.choix[0]!);
      }
      p.cires = [];
      p.ennemis = [];
      p.avancer(PAS, ARRET);
    }
    expect(choix).toBe(EXPEDITION.avance);
    gagner(p);
    rapporter(x, s, p);
    repartir(x, escaleDe(x, s));
    entrer(x, accessibles(x)[0]!.id);
    const suivante = estHalte(etapeIci(x)!.genre) ? escaleDe(x, s) : nuitDe(x, s);
    suivante.avancer(PAS, ARRET);
    expect(suivante.phase).toBe('jeu');
  });

  it('une nuit s’arrête à sa dernière lampe ; tout en haut, un gardien attend', () => {
    const { x, s } = devant((k) => k.genre === 'nuit' && k.but === 'ronde');
    const p = nuitDe(x, s);
    p.cires = [{ x: 0, y: 0, vx: 0, vy: 0, valeur: 7, age: 0 } as unknown as Partie['cires'][number]];
    const cire = p.bagage.cire;
    for (let i = 0; i < p.reverberes.length; i++) p.allumer(i);
    const vu = p.relever().map((e: Evenement) => e.type);
    expect(p.phase).toBe('victoire');
    expect(vu).toContain('franchie');
    expect(vu).not.toContain('victoire');
    expect(p.gardien).toBeNull();
    // ce qui traînait encore n'est pas perdu
    expect(p.bagage.cire).toBeCloseTo(cire + 7 * p.stats.cire, 6);
    // ce n'est pas une aube : aucun défi, aucune demande n'en profite
    expect(p.nuit.aube).toBe(false);
    expect(p.rester()).toBe(false);

    const haut = devant((k) => k.genre === 'gardien');
    const f = nuitDe(haut.x, haut.s);
    for (let i = 0; i < f.reverberes.length; i++) f.allumer(i);
    expect(f.phase).toBe('jeu');
    expect(f.silence).toBe(true);
    for (let i = 0; i < 60 * 6 && !f.gardien; i++) {
      f.vie = plein(f);
      if (f.phase === 'choix') f.choisir(f.choix[0]!);
      f.avancer(PAS, ARRET);
    }
    expect(f.gardien).not.toBeNull();
    f.relever();
    gagner(f);
    expect(f.relever().map((e) => e.type)).toContain('victoire');
  });
});

describe('ce qui suit d’une nuit à l’autre', () => {
  it('les armes, les pactes, les savoir-faire, les relances et les blessures', () => {
    const { x, s } = devant((k) => k.rang === 0 && k.genre === 'nuit');
    const p = nuitDe(x, s);
    Object.assign(p.niveaux, { lanterne: 6, cloche: 3, [IDS_PASSIFS[0]!]: 2 });
    p.felees = ['loupe'];
    p.niveau = 9;
    p.cireRecue = 4;
    p.relances = 3;
    p.souffles = 1;
    p.vie = 41.3;
    gagner(p);
    rapporter(x, s, p);
    const n = escaleDe(rouvrir(s).expedition!, s);
    expect(n.niveaux).toEqual(p.niveaux);
    expect(n.stats.degats).toBeGreaterThan(p.stats.degats); // le second niveau de son objet compte dès la halte
    expect([n.felees, n.niveau, n.relances, n.souffles, n.vie]).toEqual([['loupe'], 9, 3, 1, 42]);
    repartir(x, n);
    entrer(x, accessibles(x)[0]!.id);
    if (!estHalte(etapeIci(x)!.genre)) {
      const suite = nuitDe(x, s);
      expect([suite.niveaux, suite.vie, suite.niveau]).toEqual([p.niveaux, 42, 9]);
    }
  });

  it('un plan et des fioles ne servent que la nuit d’après', () => {
    const { x, s } = devant((k) => k.genre === 'marchand');
    const h = escaleDe(x, s);
    h.ouvrirEtal(['plan', 'fioles', 'souffle']);
    h.choisir('fioles');
    h.ouvrirEtal(['plan']);
    h.choisir('plan');
    repartir(x, h);
    expect([x.bagage!.plan, x.bagage!.fioles]).toEqual([true, 3]);
    aller(x, s, (k) => !estHalte(k.genre));
    const avec = nuitDe(x, s);
    const sans = nuitDe({ ...x, bagage: { ...x.bagage!, plan: false, fioles: 0 } }, s);
    expect(avec.fioles.length).toBe(sans.fioles.length + 3);
    expect(avec.coffrets.length).toBe(sans.coffrets.length + 1);
    gagner(avec);
    rapporter(x, s, avec);
    expect([x.bagage!.plan, x.bagage!.fioles]).toEqual([false, 0]);
  });

  it('la vie gagnée ou cédée en route compte jusqu’au bout', () => {
    const { x, s } = devant((k) => k.rang === 0);
    const p = nuitDe(x, s);
    gagner(p);
    rapporter(x, s, p);
    const h = escaleDe(x, s);
    const avant = plein(h);
    h.fortifier(25);
    expect(plein(h)).toBe(avant + 25);
    repartir(x, h);
    expect(plein(escaleDe(rouvrir(s).expedition!, s))).toBe(avant + 25);
  });

  it('ses dernières gouttes valent un niveau, qu’il choisit devant la carte, et chacun a son propre tirage', () => {
    const { x, s } = devant((k) => k.rang === 0);
    const p = nuitDe(x, s);
    p.cireRecue = 400;
    gagner(p);
    rapporter(x, s, p);
    repartir(x, escaleDe(x, s));
    const graines = new Set<number>();
    let niveaux = 0;
    for (;;) {
      const h = escaleDe(x, s);
      if (!h.solder()) break;
      // refermer le jeu ici ne change pas les cartes
      const h2 = escaleDe(rouvrir(s).expedition!, s);
      h2.solder();
      expect(h2.choix).toEqual(h.choix);
      graines.add(h.graine);
      h.choisir(h.choix[0]!);
      rangerSac(x, h);
      niveaux++;
    }
    expect(niveaux).toBeGreaterThan(2);
    expect(graines.size).toBe(niveaux);
    expect(x.ici).toBeNull();
  });
});

describe('les haltes', () => {
  it('chez Alice, on dort ou l’on veille : jamais les deux', () => {
    const { x, s } = devant((k) => k.genre === 'repos');
    x.bagage!.vie = 20;
    const p = escaleDe(x, s);
    expect(profiterDeLaHalte(x, p, true)).toBe(false);
    expect(p.vie).toBe(20 + vieDuRepos(p));
    expect(vieDuRepos(p)).toBe(Math.round(plein(p) * REPOS.dormir.part));
    const q = escaleDe(x, s);
    expect(profiterDeLaHalte(x, q, false)).toBe(true);
    expect(q.choix.length).toBeGreaterThan(1);
    expect(q.vie).toBe(20);
    repartir(x, q);
    expect(x.bilan.repos).toBe(1);
  });

  it('le marchand étale trois offres différentes, toujours les mêmes à cette halte ; on peut passer son chemin', () => {
    const { x, s } = devant((k) => k.genre === 'marchand');
    const p = escaleDe(x, s);
    expect(profiterDeLaHalte(x, p)).toBe(true);
    expect(new Set(p.choix).size).toBe(ETAL);
    expect(p.choix).toEqual(offresDe(rouvrir(s).expedition!));
    const vie = plein(p);
    p.refuser();
    expect([p.phase, plein(p)]).toEqual(['jeu', vie]);
  });

  it('Rose retourne trois pactes, qu’on ne peut pas changer mais qu’on peut laisser', () => {
    const { x, s } = devant((k) => k.genre === 'pacte');
    x.bagage!.relances = 5;
    const p = escaleDe(x, s);
    expect(profiterDeLaHalte(x, p)).toBe(true);
    expect(p.choix).toHaveLength(PACTES);
    expect(p.choix.every((id) => (IDS_FELEES as string[]).includes(id))).toBe(true);
    expect(p.relancer()).toBe(false);
    p.refuser();
    expect([p.phase, p.felees]).toEqual(['jeu', []]);
    const q = escaleDe(x, s);
    profiterDeLaHalte(x, q);
    q.choisir(q.choix[0]!);
    repartir(x, q);
    expect(x.bagage!.felees).toHaveLength(1);
  });

  it('un coffre n’est jamais vide : quand il n’y a plus rien à prendre, il soigne', () => {
    const { x, s } = devant((k) => k.genre === 'coffre');
    for (const id of IDS_AMELIORATIONS) x.bagage!.niveaux[id] = id in PASSIFS ? PASSIFS[id as keyof typeof PASSIFS].niveauMax : NIVEAU_EVOLUE;
    x.bagage!.vie = 30;
    const p = escaleDe(x, s);
    expect(profiterDeLaHalte(x, p)).toBe(false);
    expect(p.vie).toBe(30 + EXPEDITION.plein.coffre);
  });

  it('revenir à la même halte rend les mêmes cartes', () => {
    for (const genre of ['repos', 'coffre', 'pacte'] as const) {
      const { x, s } = devant((k) => k.genre === genre);
      const p = escaleDe(x, s);
      profiterDeLaHalte(x, p);
      const s2 = rouvrir(s);
      const q = escaleDe(s2.expedition!, s2);
      profiterDeLaHalte(s2.expedition!, q);
      expect(q.choix).toEqual(p.choix);
    }
  });
});

describe('ce qu’une nuit laisse', () => {
  /** La nuit est gagnée, et promettait ceci. */
  function gagnee(prix: IdPrix, genre: 'nuit' | 'rude' = 'nuit'): { x: Expedition; s: Sauvegarde; p: Partie; n: number; avant: number } {
    const { x, s, k } = devant((n) => n.genre === genre && n.rang > 0);
    k.prix = prix;
    const nuit = nuitDe(x, s);
    nuit.vie = 40;
    gagner(nuit);
    rapporter(x, s, nuit);
    const p = escaleDe(x, s);
    const avant = plein(p); // un manteau trouvé cette nuit-là se porte aussitôt
    const n = quantite(prix, k, x, avant);
    recevoirPrix(x, s, p);
    return { x, s, p, n, avant };
  }

  it('tient chaque promesse, en plus gros au bout d’une nuit rude', () => {
    for (const genre of ['nuit', 'rude'] as const) {
      const i = genre === 'rude' ? 1 : 0;
      const temoin = devant((n) => n.genre === genre && n.rang > 0);
      const base = escaleDe(temoin.x, temoin.s);
      expect(gagnee('coffre', genre).p.flammes).toBe(PRIX.coffre.flammes[i] - 1);
      expect(gagnee('coffre', genre).p.phase).toBe('choix');
      const soin = gagnee('soin', genre);
      expect(soin.p.vie).toBe(Math.min(soin.avant, 40 + soin.n));
      expect(soin.n).toBe(Math.round(soin.avant * PRIX.soin.part[i]));
      const vie = gagnee('vie', genre);
      expect(plein(vie.p)).toBe(vie.avant + PRIX.vie.valeur[i]);
      expect(gagnee('relances', genre).p.relances).toBe(base.relances + PRIX.relances.nombre[i]);
      expect(gagnee('souffle', genre).p.souffles).toBe(base.souffles + 1);
      const { s, x, p, n } = gagnee('lucioles', genre);
      expect(n).toBeGreaterThanOrEqual(PRIX.lucioles.nombre[i]);
      const avant = [s.etincelles, x.bilan.etincelles];
      recevoirPrix(x, s, p);
      expect([s.etincelles, x.bilan.etincelles]).toEqual(avant.map((v) => v + n));
    }
    expect(IDS_PRIX).toHaveLength(7); // un prix de plus demande un essai de plus
  });

  it('l’objet montré est celui qu’on reçoit, même si le jeu s’est fermé entre-temps', () => {
    for (const genre of ['nuit', 'rude'] as const) {
      const { x, s, k } = devant((n) => n.genre === genre && n.rang > 0);
      k.prix = 'objet';
      const nuit = nuitDe(x, s);
      gagner(nuit);
      rapporter(x, s, nuit);
      const promis = objetPromis(x, s)!;
      const s2 = rouvrir(s);
      expect(objetPromis(s2.expedition!, s2)).toEqual(promis);
      const avant = s.malle[promis.id][promis.grade]!;
      recevoirPrix(x, s, escaleDe(x, s));
      expect(x.bilan.objets.at(-1)).toEqual(promis);
      expect(s.malle[promis.id][promis.grade]).toBe(avant + 1);
      expect(promis.grade).toBeGreaterThanOrEqual(genre === 'rude' ? 1 : 0);
    }
  });

  it('les demandes avancent de ce qui s’est vraiment passé : vaincre Cœur-Creux tout en haut compte, une aube du bourg non', () => {
    const s = voyageur(5);
    s.lampes = 200;
    s.habitants.veuve = { etape: 1, progres: 0, vu: true };
    s.habitants.fondeur = { etape: 3, progres: 0, vu: true };
    const { x, s: ici } = devant((k) => k.genre === 'gardien' && k.quartier === 'cendres', s);
    const p = nuitDe(x, ici);
    p.bilan.tues.veilleur = 1;
    gagner(p);
    rapporter(x, ici, p);
    expect(HABITANTS.veuve.demandes[1]!.texte).toContain('Cœur-Creux');
    expect(ici.habitants.veuve.progres).toBe(1);
    expect(HABITANTS.fondeur.demandes[3]!.aube).toBe(true);
    expect(ici.habitants.fondeur.progres).toBe(0);
  });

  it('la ville compte ses lampes, ses lucioles et ses ombres, mais pas ses nuits', () => {
    const { x, s } = devant((k) => k.genre === 'nuit' && k.but === 'ronde');
    const avant = structuredClone(s);
    const p = nuitDe(x, s);
    p.bilan.ombres = 200;
    p.bilan.tues.rampant = 200;
    p.temps = 80;
    p.allumer(0);
    p.allumer(1);
    p.phase = 'defaite';
    rapporter(x, s, p);
    expect(s.lampes).toBe(avant.lampes + 2);
    expect(s.etincelles).toBeGreaterThan(avant.etincelles);
    expect(s.etincelles - avant.etincelles).toBe(p.etincelles);
    expect(s.carnet.rampant).toBe((avant.carnet.rampant ?? 0) + 200);
    expect([s.nuits, s.victoires, s.record, s.rues, s.buts]).toEqual([avant.nuits, avant.victoires, avant.record, avant.rues, avant.buts]);
    expect(x.prix).toBe(false);
    // rentrer après une chute ne reprend rien, et ne donne ni médaille ni lettre
    const { etincelles, lampes } = s;
    const retour = rentrer(s);
    expect(retour).toEqual({ reussie: false, profondeur: false, medaille: false, lettre: null });
    expect([s.etincelles, s.lampes, s.expedition]).toEqual([etincelles, lampes, null]);
    expect(s.expeditions).toMatchObject({ parties: avant.expeditions.parties, reussies: 0, butin: [] });
  });
});

describe('le bout du chemin', () => {
  it('ouvre la difficulté suivante, donne une médaille, une lettre, et trois objets dont on garde un', () => {
    const s = voyageur();
    const x = partir(s, 12);
    finir(x, s);
    expect(arrivee(x)).toBe(true);
    const butin = butinDe(x, s);
    const retour = rentrer(s);
    expect(retour).toEqual({ reussie: true, profondeur: true, medaille: true, lettre: 0 });
    expect(s.profondeurMax).toBe(3);
    expect(s.expeditions.medailles).toMatchObject({ fondeur: 0, noctambre: 2 });
    expect(s.expeditions.butin).toEqual(butin);
    expect(new Set(butin.map((o) => o.id)).size).toBe(EXPEDITION.butin);
    for (const o of butin) expect(o.grade).toBeGreaterThanOrEqual(1);
    // le jeu se ferme avant qu'on ait choisi : ils attendent
    const s2 = rouvrir(s);
    expect(s2.expeditions.butin).toEqual(butin);
    const o = garderDuButin(s2, 1)!;
    expect(o).toEqual(butin[1]);
    expect(s2.malle[o.id][o.grade]).toBe(s.malle[o.id][o.grade]! + 1);
    expect(s2.expeditions.butin).toEqual([]);
    expect(garderDuButin(s2, 0)).toBeNull();

    // refaite plus bas, elle rapporte sa lettre, et rien de plus
    s2.profondeur = 1;
    finir(partir(s2, 13), s2);
    expect(rentrer(s2)).toEqual({ reussie: true, profondeur: false, medaille: false, lettre: 1 });
    expect([s2.profondeurMax, s2.expeditions.medailles.noctambre, lettresLues(s2)]).toEqual([3, 2, 2]);
  });

  it('les lettres arrivent dans l’ordre, puis il n’y en a plus', () => {
    const s = voyageur();
    s.expeditions.reussies = LETTRES.length - 1;
    finir(partir(s, 3), s);
    expect(rentrer(s).lettre).toBe(LETTRES.length - 1);
    finir(partir(s, 4), s);
    expect(rentrer(s).lettre).toBeNull();
    expect(lettresLues(s)).toBe(LETTRES.length);
    for (const { a, texte, de } of LETTRES) expect([a, texte, de].every((t) => t.length > 2)).toBe(true);
    expect(new Set(LETTRES.map((l) => l.texte)).size).toBe(LETTRES.length);
  });

  it('retient ce qu’elle a eu de remarquable, et le ciel aussi', () => {
    const ladder = CONSTELLATIONS.findIndex((c) => c.nom === 'L’Échelle');
    const s = voyageur(5);
    const x = partir(s, 21);
    finir(x, s);
    x.bilan.repos = 0;
    x.bilan.rudes = 2;
    x.bilan.quartiers = [...IDS_QUARTIERS];
    for (const id of IDS_ARMES.slice(0, 3)) x.bagage!.niveaux[id] = NIVEAU_EVOLUE;
    rentrer(s);
    expect(s.expeditions.exploits).toEqual(['sansRepos', 'cinqQuartiers', 'deuxRudes', 'troisFlammes']);
    expect(s.etoiles.filter((i) => Math.floor(i / 6) === ladder).map((i) => i % 6)).toEqual([0, 1, 2, 3, 4]);
    for (const id of IDS_PERSOS) s.expeditions.medailles[id] ||= 1;
    finir(partir(s, 22), s);
    rentrer(s);
    expect(s.etoiles).toContain(ladder * 6 + 5);
  });

  it('une expédition ordinaire n’a rien de remarquable', () => {
    const s = voyageur();
    const x = partir(s, 21);
    finir(x, s);
    x.bilan.repos = 1;
    x.bilan.rudes = 1;
    rentrer(s);
    expect(s.expeditions.exploits).toEqual([]);
  });
});

describe('le jeu se ferme en route', () => {
  it('à n’importe quel moment, elle reprend là où elle en était', () => {
    for (const g of GRAINES.slice(0, 60)) {
      let s = voyageur(3 + (g % 3));
      partir(s, g);
      const relire = (): Expedition => {
        const s2 = rouvrir(s);
        expect(s2).toEqual(s);
        s = s2;
        return s.expedition!;
      };
      while (!arrivee(s.expedition!)) {
        let x = relire();
        const suite = accessibles(x);
        entrer(x, suite[(g >> 3) % suite.length]!.id);
        x = relire();
        if (!estHalte(etapeIci(x)!.genre)) {
          const p = nuitDe(x, s);
          p.cireRecue += g % 60;
          p.vie = 10 + (g % 70);
          gagner(p);
          rapporter(x, s, p);
          if (etapeIci(x)!.genre === 'gardien') {
            repartir(x, p);
            break; // du bout du chemin, on rentre aussitôt : on ne s'y arrête pas
          }
          x = relire();
          const e = escaleDe(x, s);
          recevoirPrix(x, s, e);
          while (e.phase === 'choix') e.choisir(e.choix[0]!);
          repartir(x, e);
        } else {
          const p = escaleDe(x, s);
          profiterDeLaHalte(x, p, g % 2 === 0);
          // le marchand ne vend qu'à qui peut payer
          if (p.offrande === 'marchand' && !p.choix.some((id) => p.peutPayer(id as IdOffre))) p.refuser();
          while (p.phase === 'choix') p.choisir([...p.choix].reverse().find((id) => p.offrande !== 'marchand' || p.peutPayer(id as IdOffre))!);
          repartir(x, p);
        }
        relire();
      }
      expect(rentrer(s).reussie).toBe(true);
      relire0(s);
    }
  });
  const relire0 = (s: Sauvegarde): void => expect(rouvrir(s)).toEqual(s);

  it('une expédition abîmée s’oublie, et n’emporte rien d’autre', () => {
    const { s, x } = devant((k) => k.rang === 3);
    const bon = JSON.parse(JSON.stringify(x)) as Record<string, unknown>;
    const casser = (f: (v: Record<string, never>) => void): Sauvegarde => {
      const v = structuredClone(bon) as Record<string, never>;
      f(v);
      return decoder(JSON.stringify({ ...s, expedition: v }));
    };
    const { expedition: _x, ...reste } = s;
    const casses: ((v: any) => void)[] = [
      (v) => delete v.carte, (v) => (v.carte = []), (v) => (v.carte[4].vers = [0]), (v) => (v.carte[2].quartier = 'lune'), (v) => (v.carte[1].x = 'a'), (v) => (v.carte[0].id = 5),
      (v) => (v.chemin = [0, 0]), (v) => (v.chemin = [99]), (v) => (v.ici = 99), (v) => (v.ici = -1), (v) => (v.perso = 'personne'), (v) => (v.arme = 'craie'), (v) => (v.profondeur = 0),
      (v) => delete v.bagage, (v) => (v.bagage = null), (v) => (v.bagage.vie = 0), (v) => (v.bagage.niveaux.lanterne = 'six'), (v) => (v.bagage.felees = ['rien']), (v) => (v.bagage.cire = -1),
      (v) => delete v.bilan, (v) => (v.bilan.temps = null), (v) => (v.bilan.objets = [{ id: 'x', grade: 0 }]), (v) => (v.graine = 'g'),
    ];
    for (const [i, f] of casses.entries()) {
      const lue = casser(f);
      expect(lue.expedition, `n° ${i}`).toBeNull();
      expect(lue).toEqual({ ...reste, expedition: null });
    }
    // un niveau impossible se ramène à ce qui existe, et le reste tient
    expect(casser((v: any) => (v.bagage.niveaux.lanterne = 40)).expedition!.bagage!.niveaux.lanterne).toBe(NIVEAU_EVOLUE);
    expect(decoder(JSON.stringify({ ...s, expeditions: { parties: -3, reussies: 'x', medailles: { noctambre: 2, lune: 9 }, exploits: ['volé', 'sansRepos'], butin: [{}] } })).expeditions)
      .toEqual({ parties: 0, reussies: 0, medailles: { ...sauvegardeVide().expeditions.medailles, noctambre: 2 }, exploits: ['sansRepos'], butin: [] });
  });

  it('qui jouait avant l’expédition ne perd rien', () => {
    const s = { ...voyageur(), etincelles: 71, victoires: 9 };
    const { expedition: _x, expeditions: _e, ...ancienne } = s;
    expect(decoder(JSON.stringify({ ...ancienne, version: 12 }))).toEqual(s);
    expect(VERSION).toBe(13);
  });

  it('le code de sauvegarde l’emporte aussi', async () => {
    const { s } = devant((k) => k.genre === 'rude');
    expect(await lireCode(await ecrireCode(s))).toEqual(s);
  });

  describe('au milieu d’une nuit', () => {
    const memoire = new Map<string, string>();
    beforeEach(() => {
      memoire.clear();
      vi.stubGlobal('localStorage', { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => void memoire.delete(k) });
    });
    const marcher = (p: Partie, secondes: number): void => {
      for (let i = 0; i < secondes / PAS; i++) {
        p.vie = plein(p);
        if (p.phase === 'choix') p.choisir(p.choix[0]!);
        p.avancer(PAS, { x: Math.cos(i / 40), y: Math.sin(i / 55) });
        p.relever();
      }
    };

    it.each(['ronde', 'escorte', 'siege', 'chasse'] as const)('la nuit reprend au pas près : %s', (but) => {
      const { x, s } = devant((k) => k.but === but && k.rang > 0);
      const p = nuitDe(x, s);
      marcher(p, 12);
      const texte = JSON.stringify(graver(p));
      const r = reprendre(JSON.parse(texte));
      expect(r.etape).toEqual(p.etape);
      expect(JSON.stringify(graver(r))).toBe(texte);
      marcher(p, 5);
      marcher(r, 5);
      expect(JSON.stringify(graver(r))).toBe(JSON.stringify(graver(p)));
    });

    it('elle ne se confond ni avec une autre étape, ni avec une nuit du bourg', () => {
      const { x, s } = devant((k) => k.rang === 1 && !estHalte(k.genre));
      const p = nuitDe(x, s);
      rangerNuit(s, graver(p));
      expect(nuitRangee(rouvrir(s))).not.toBeNull();
      // l'étape est franchie : cette nuit-là est finie
      const apres = rouvrir(s);
      gagner(p);
      rapporter(apres.expedition!, apres, p);
      expect(nuitRangee(apres)).toBeNull();
      // une autre expédition, au même endroit
      rangerNuit(s, graver(p));
      const autre = rouvrir(s);
      autre.expedition!.graine++;
      expect(nuitRangee(autre)).toBeNull();
      // plus d'expédition du tout
      rangerNuit(s, graver(p));
      expect(nuitRangee({ ...rouvrir(s), expedition: null })).toBeNull();
      // une nuit du bourg reste une nuit du bourg, même avec une expédition en route
      rangerNuit(s, graver(new Partie(4, { nuits: s.nuits })));
      expect(nuitRangee(rouvrir(s))?.preparatifs.etape).toBeUndefined();
    });
  });
});

describe('jouée pour de vrai', () => {
  it('quelqu’un de bien équipé va du quai jusqu’au gardien, et rentre', () => {
    const s = voyageur();
    s.profondeur = s.profondeurMax = 1;
    for (const id of Object.keys(TALENTS) as (keyof typeof TALENTS)[]) s.talents[id] = TALENTS[id].prix.length;
    const { x, journal } = jouerExpedition(s, 4, 'curieux');
    expect(arrivee(x)).toBe(true);
    expect(journal.length).toBe(RANGS.length);
    const minutes = x.bilan.temps / 60;
    expect(minutes).toBeGreaterThan(3);
    expect(minutes).toBeLessThan(18);
    expect(rentrer(s).reussie).toBe(true);
    expect(s.lampes).toBe(60 + x.bilan.lampes);
    expect(rouvrir(s)).toEqual(s);
  }, 120_000);
});
