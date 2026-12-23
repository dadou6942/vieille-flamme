import { describe, expect, it } from 'vitest';
import { BOURDONS, MAREE, STATUES, TRAIN } from '../src/donnees/fleaux';
import { IDS_QUARTIERS, QUARTIERS, type IdQuartier } from '../src/donnees/quartier';
import { Champ } from '../src/moteur/champ';
import { distanceAux } from '../src/moteur/fleaux';
import { dansRect } from '../src/moteur/geometrie';
import { Partie, PAS } from '../src/moteur/partie';

describe.each(IDS_QUARTIERS.map((id) => [id, QUARTIERS[id]] as const))('le quartier %s', (id, q) => {
  const pleins = [...q.batiments, ...(q.eaux ?? [])];
  const champ = new Champ(q.largeur, q.hauteur, pleins);
  champ.viser(q.depart.x, q.depart.y);
  const atteint = (x: number, y: number): boolean => champ.direction(x, y, { x: 0, y: 0 });
  const lieux = [...q.reverberes, ...q.coffrets, ...q.mimes, ...q.porches, ...q.reverberes.map((r) => r.fiole)];

  it('laisse tout atteindre à pied', () => {
    for (const l of lieux) {
      expect(pleins.some((m) => dansRect(l.x, l.y, m, 4)), `${l.x},${l.y} dans un mur ou dans l'eau`).toBe(false);
      expect(atteint(l.x, l.y), `${l.x},${l.y} hors d'atteinte`).toBe(true);
    }
    expect(q.reverberes.length).toBeGreaterThanOrEqual(12);
    expect(new Set(q.reverberes.map((r) => r.nom)).size).toBe(q.reverberes.length);
  });

  it('garde ses maisons hors de l’eau, et les unes des autres', () => {
    q.batiments.forEach((a, i) => {
      for (const b of [...q.batiments.slice(i + 1), ...(q.eaux ?? [])]) {
        const touche = a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
        expect(touche, `${a.x},${a.y} sur ${b.x},${b.y}`).toBe(false);
      }
    });
  });

  it('allume cinq lampes différentes, et fait venir son gardien', () => {
    const p = new Partie(7, { quartier: id });
    expect(p.reverberes).toHaveLength(5);
    (p as unknown as { peupler: () => number }).peupler = () => 0;
    const g = p.appelerGardien();
    expect(g.e.type).toBe(q.gardien);
    expect(pleins.some((m) => dansRect(g.e.x, g.e.y, m, 0))).toBe(false);
    p.vie = p.stats.vieMax = 1e6;
    const gestes = new Set<string>();
    let hors = 0;
    for (let i = 0; i < 45 / PAS; i++) {
      // le Lampiste piétine autour du départ, et le gardien perd sa vie peu à peu
      g.e.vie = Math.max(1, g.e.vieMax * (1 - (i * PAS) / 45));
      if (p.phase === 'choix') p.choisir(p.choix[0]!);
      p.avancer(PAS, { x: Math.sin(i / 40), y: Math.cos(i / 55) });
      for (const e of p.relever()) if (e.type === 'geste') gestes.add(e.geste);
      if (!Number.isFinite(g.e.x + g.e.y)) hors++;
      if (p.phase === 'victoire') break;
    }
    expect(hors).toBe(0);
    expect(gestes.size).toBeGreaterThanOrEqual(3);
  }, 20000);
});

/** Une nuit sans ombres : il ne reste que le quartier. */
const vide = (quartier: IdQuartier): Partie => {
  const p = new Partie(3, { quartier });
  (p as unknown as { peupler: () => number }).peupler = () => 0;
  p.ennemis = [];
  return p;
};
/** Laisse passer du temps sans mourir, et rend ce qui est arrivé. */
const attendre = (p: Partie, secondes: number): ReturnType<Partie['relever']> => {
  const vu: ReturnType<Partie['relever']> = [];
  for (let i = 0; i < secondes / PAS; i++) {
    p.vie = p.stats.vieMax;
    p.avancer(PAS, { x: 0, y: 0 });
    vu.push(...p.relever());
  }
  return vu;
};

describe('les Canaux', () => {
  const neuve = (): Partie => vide('canaux');

  it('l’eau monte à heures fixes, s’annonce, et redescend', () => {
    const p = neuve();
    const annonces: number[] = [];
    let haut = 0;
    for (let i = 0; i < 100 / PAS; i++) {
      p.vie = p.stats.vieMax;
      p.avancer(PAS, { x: 0, y: 0 });
      for (const e of p.relever()) if (e.type === 'maree') annonces.push(p.temps);
      haut = Math.max(haut, p.maree!.niveau);
      if (p.temps < MAREE.premier) expect(p.maree!.niveau).toBe(0);
    }
    expect(haut).toBe(1);
    expect(annonces.map((t) => Math.round(t))).toEqual([MAREE.premier - MAREE.annonce, MAREE.premier - MAREE.annonce + MAREE.periode]);
  });

  it('personne ne marche sur l’eau, mais les ponts restent au sec', () => {
    const p = neuve();
    const q = p.quartier;
    for (const dir of [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: -1 }]) {
      for (const e of q.eaux!) {
        const quai = { x: e.x + e.l / 2, y: e.y - 20 };
        if (quai.y < 0 || distanceAux(q.eaux!, quai.x, quai.y) === 0) continue; // un canal qui se jette dans l'autre
        Object.assign(p.joueur, quai);
        p.vie = p.stats.vieMax;
        for (let i = 0; i < 40; i++) p.avancer(PAS, dir);
        expect(distanceAux(q.eaux!, p.joueur.x, p.joueur.y)).toBeGreaterThan(0);
      }
    }
    p.maree!.niveau = 1;
    for (const b of q.ponts!) expect(p.maree!.noye(b.x + b.l / 2, b.y + b.h / 2)).toBe(false);
  });

  it('qui longe l’eau réveille des mains ; qui tient une lampe, non', () => {
    const p = neuve();
    const e = p.quartier.eaux![0]!;
    const mains = (): number => {
      let n = 0;
      for (let i = 0; i < 6 / PAS; i++) {
        p.vie = p.stats.vieMax;
        p.avancer(PAS, { x: 0, y: 0 });
        n += p.relever().filter((v) => v.type === 'main').length;
      }
      return n;
    };
    expect(mains()).toBe(0);
    Object.assign(p.joueur, { x: e.x + 60, y: e.y - 22 });
    expect(mains()).toBeGreaterThan(0);
  });
});

describe('la Gare morte', () => {
  it('le train est à l’heure, prévient, emporte les ombres et jette de côté', () => {
    const p = vide('gare');
    const v = p.quartier.voies![0]!;
    Object.assign(p.joueur, { x: 1400, y: v.c });
    const avant = attendre(p, TRAIN.premier - TRAIN.annonce - 0.5);
    expect(avant.some((e) => e.type === 'sifflet' || e.type === 'touche')).toBe(false);
    const annonce = attendre(p, TRAIN.annonce);
    expect(annonce.filter((e) => e.type === 'sifflet')).toHaveLength(1);
    expect(annonce.some((e) => e.type === 'touche')).toBe(false);
    const ombre = p.faireNaitre('rampant', 1500, v.c);
    ombre.etat = 'marche';
    const passage = attendre(p, 4);
    expect(passage.filter((e) => e.type === 'touche')).toHaveLength(1);
    expect(Math.abs(p.joueur.y - v.c)).toBeGreaterThan(TRAIN.demi);
    expect(ombre.mort).toBe(true);
  });

  it('chaque voie a son heure, et personne n’y est pris sans signal', () => {
    const p = vide('gare');
    const heures = p.train!.rames.map((r) => r.prochain);
    expect(new Set(heures).size).toBe(heures.length);
    const signal = new Map<number, number>();
    for (let i = 0; i < 90 / PAS; i++) {
      p.vie = p.stats.vieMax;
      p.avancer(PAS, { x: 0, y: 0 });
      p.train!.rames.forEach((r, k) => {
        if (r.annonce && !signal.has(k)) signal.set(k, p.temps);
        if (r.tete !== null) expect(p.temps - signal.get(k)!).toBeGreaterThan(TRAIN.annonce - 0.1);
        if (!r.annonce) signal.delete(k);
      });
    }
  });
});

describe('le Champ des cloches', () => {
  it('une cloche répond quand assez d’ombres sont tombées près d’elle, et n’épargne personne', () => {
    const p = vide('cloches');
    const c = p.bourdons!.cloches[0]!;
    Object.assign(p.joueur, { x: c.x + 90, y: c.y });
    const tomber = (n: number): void => {
      for (let i = 0; i < n; i++) p.blesser(p.faireNaitre('rampant', c.x - 80, c.y + 60), 9999, true);
    };
    tomber(BOURDONS.seuil - 1);
    expect(p.dangers).toHaveLength(0);
    tomber(1);
    expect(p.dangers).toHaveLength(1);
    const ombre = p.faireNaitre('rampant', c.x, c.y + 100);
    ombre.etat = 'marche';
    const vu = attendre(p, BOURDONS.preavis + 0.1);
    expect(vu.some((e) => e.type === 'touche')).toBe(true);
    expect(ombre.mort).toBe(true);
    // elle reprend son souffle
    tomber(BOURDONS.seuil * 2);
    expect(p.dangers.filter((d) => !d.frappe)).toHaveLength(0);
  });
});

describe('les Hauts Jardins', () => {
  const seule = (): { p: Partie; s: NonNullable<Partie['statues']>['statues'][number] } => {
    const p = vide('jardins');
    const s = p.statues!.statues[0]!;
    p.statues!.statues.splice(1);
    return { p, s };
  };

  it('une statue ne bouge jamais dans la lumière, et vient dans le noir', () => {
    const { p, s } = seule();
    Object.assign(p.joueur, { x: s.x, y: s.y + p.stats.halo - 6 });
    attendre(p, 3);
    expect([s.x, s.y]).toEqual([s.x0, s.y0]);
    Object.assign(p.joueur, { x: s.x0, y: s.y0 + 330 });
    attendre(p, 2);
    expect(s.y).toBeGreaterThan(s.y0 + 60);
    // elle s'arrête au bord du cercle
    attendre(p, 8);
    expect(Math.hypot(s.x - p.joueur.x, s.y - p.joueur.y)).toBeGreaterThan(p.stats.halo - 5);
  });

  it('jamais plus de quatre ne le suivent à la fois', () => {
    const p = vide('jardins');
    Object.assign(p.joueur, { x: 1400, y: 860 });
    attendre(p, 6);
    expect(p.statues!.statues.filter((s) => Math.hypot(s.x - s.x0, s.y - s.y0) > 40).length).toBeLessThanOrEqual(STATUES.meute + 1);
  });

  it('de près elle frappe après avoir levé le bras, et une lampe la renvoie', () => {
    const { p, s } = seule();
    Object.assign(p.joueur, { x: s.x, y: s.y + 60 });
    const vu = attendre(p, STATUES.premier + 0.2);
    expect(vu.some((e) => e.type === 'pierre' && e.frappe)).toBe(true);
    expect(vu.some((e) => e.type === 'touche')).toBe(false);
    expect(attendre(p, STATUES.preavis + 0.1).some((e) => e.type === 'touche')).toBe(true);
    s.x += 120;
    p.statues!.renvoyer(s.x, s.y, 200);
    expect([s.x, s.y]).toEqual([s.x0, s.y0]);
  });
});
