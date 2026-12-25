import { ARTIFICE, BOITE, CERCEAU, CERFVOLANT, MARIONNETTES, SOLDATS } from '../donnees/armes';
import { ENNEMIS, NUEE } from '../donnees/ennemis';
import type { Arsenal } from './arsenal';
import { dansRect, ecartSegment, sortirDuRect, vueLibre } from './geometrie';
import type { Partie } from './partie';
import { versLaFoule } from './personnage';
import type { Cerceau, Ennemi } from './types';

/*
  Les jouets restés dans la rue : six armes, et six façons de marcher. Ce qu'elles ont en main est rangé dans l'Arsenal ;
  ici, seulement comment elles jouent. `rang` : le niveau moins un ; moins un : on ne la porte pas.
*/

const TOUR = Math.PI * 2;
const vivante = (e: Ennemi): boolean => !e.mort && e.etat !== 'feinte';
/** Géants, porteurs et gardiens : ce qui les frappe en frappant la foule les frappe de tout son poids. */
export const estLourd = (e: Ennemi): boolean => e.maitre !== null || e.type === 'ancien' || e.type === 'porteur';

// ───────── feu d'artifice : là où l'on se serre ─────────

const poids = (e: Ennemi): number => (e.maitre ? 5 : e.petite ? 0.4 : ENNEMIS[e.type].rayon > 20 ? 3 : 1);

export function tirerFusees(a: Arsenal, p: Partie, rang: number): void {
  if (rang < 0 || a.attente.artifice > 0) return;
  const A = ARTIFICE.niveaux[rang]!;
  const { joueur: j, stats, alea, grille, ennemis } = p;
  const proies = a.cibles(stats.halo * 1.1);
  if (!proies.length) {
    a.attente.artifice = 0.1;
    return;
  }
  a.attente.artifice = A.delai / stats.cadence;
  const r = A.rayon * stats.zone;
  // une douzaine d'ombres prises au hasard suffisent pour trouver où l'on se serre
  const notes = alea.tirer(proies, 12).map(({ e, d }) => {
    let n = 0;
    grille.autour(e.x, e.y, r, (i) => {
      const o = ennemis[i]!;
      if (vivante(o) && Math.hypot(o.x - e.x, o.y - e.y) < r * 0.85) n += poids(o);
    });
    // celles qui te serrent passent avant celles du bord
    return { e, n: n * (1 + (ARTIFICE.proche - 1) * Math.max(0, 1 - d / stats.halo)) };
  }).sort((u, v) => v.n - u.n);
  const visees: { x: number; y: number }[] = [];
  const viser = (e: Ennemi, ecart: number): void => {
    // le temps qu'elle retombe, l'ombre aura fait quelques pas
    const pas = e.maitre || e.fige > 0 ? 0 : ENNEMIS[e.type].vitesse * ARTIFICE.vol * 0.7;
    visees.push({ x: e.x + e.dirX * pas + alea.entre(-ecart, ecart), y: e.y + e.dirY * pas + alea.entre(-ecart, ecart) });
  };
  for (const { e } of notes) if (visees.length < A.fusees && visees.every((v) => Math.hypot(v.x - e.x, v.y - e.y) > r)) viser(e, 0);
  while (visees.length < A.fusees) viser(notes[0]!.e, r * 0.9);
  visees.forEach((v, k) => a.fusees.push({ x0: j.x, y0: j.y - 10, ...v, t: -k * 0.16, vol: ARTIFICE.vol, rayon: r, degats: A.degats * stats.degats, gerbes: A.gerbes, gerbe: false }));
  p.evenements.push({ type: 'fusee', x: j.x, y: j.y });
}

/** Celles qui sont en l'air, jusqu'à leur éclat. */
export function volerFusees(a: Arsenal, p: Partie, dt: number): void {
  if (!a.fusees.length) return;
  const G = ARTIFICE.gerbe;
  for (const f of [...a.fusees]) {
    f.t += dt;
    if (f.t < f.vol) continue;
    p.grille.autour(f.x, f.y, f.rayon + 26, (i) => {
      const e = p.ennemis[i]!;
      if (!vivante(e)) return;
      const d = Math.hypot(e.x - f.x, e.y - f.y) - ENNEMIS[e.type].rayon * e.taille * 0.6;
      if (d > f.rayon) return;
      p.pousser(e, e.x - f.x, e.y - f.y, ARTIFICE.recul);
      p.blesser(e, f.degats * (1 - (1 - ARTIFICE.bord) * Math.max(0, d / f.rayon)), true);
    });
    p.evenements.push({ type: 'eclat', x: f.x, y: f.y, r: f.rayon, gerbe: f.gerbe, grand: f.gerbes > 0 });
    const base = p.alea.entre(0, TOUR);
    for (let k = 0; k < f.gerbes; k++) {
      const angle = base + (k / f.gerbes) * TOUR;
      a.fusees.push({
        x0: f.x, y0: f.y, x: f.x + Math.cos(angle) * f.rayon * G.ecart, y: f.y + Math.sin(angle) * f.rayon * G.ecart,
        t: -k * 0.04, vol: G.vol, rayon: f.rayon * G.rayon, degats: f.degats * G.force, gerbes: 0, gerbe: true,
      });
    }
  }
  a.fusees = a.fusees.filter((f) => f.t < f.vol);
}

// ───────── cerceau : longer les murs ─────────

export function rouler(a: Arsenal, p: Partie, dt: number, rang: number): void {
  if (rang < 0) {
    a.cerceaux.length = 0;
    return;
  }
  const { joueur: j, stats, alea, murs, grille, ennemis } = p;
  const C = CERCEAU.niveaux[rang]!;
  const v = C.vitesse * stats.cadence;
  const taille = C.taille * (1 + (stats.zone - 1) * 0.6);
  const bord = stats.halo * 0.97;
  while (a.cerceaux.length < C.nombre) {
    const angle = alea.entre(0, TOUR);
    a.cerceaux.push({ x: j.x, y: j.y, ox: j.x, oy: j.y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, murs: 0, depuis: 0, touches: new Set(), roule: angle });
  }
  const lancer = (c: Cerceau, angle: number, vitesse: number): void => {
    c.vx = Math.cos(angle) * vitesse;
    c.vy = Math.sin(angle) * vitesse;
  };
  /** Un nouvel élan : il peut renverser de nouveau celles qu'il vient de croiser. */
  const repartir = (c: Cerceau): void => {
    if (c.depuis > 0.16) c.touches.clear();
    c.depuis = 0;
  };
  for (const c of a.cerceaux) {
    c.ox = c.x;
    c.oy = c.y;
    c.depuis += dt;
    c.roule += (v / Math.max(8, taille)) * dt;
    const dx = j.x - c.x;
    const dy = j.y - c.y;
    const d = Math.hypot(dx, dy) || 1;
    const perdu = d > bord * 1.22;
    if (perdu) lancer(c, Math.atan2(dy, dx), v * 1.8); // tu as tourné au coin sans lui : il coupe par les toits
    else if (d > bord - taille * 0.5 && c.vx * dx + c.vy * dy < 0) {
      // le bord du cercle le renvoie vers toi, jamais tout à fait droit
      lancer(c, Math.atan2(dy, dx) + Math.atan2(alea.entre(-1, 1) * CERCEAU.visee, d), v);
      c.murs = 0;
      repartir(c);
    } else {
      const n = v / (Math.hypot(c.vx, c.vy) || 1);
      c.vx *= n;
      c.vy *= n;
    }
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (!perdu) {
      for (const m of murs) {
        const ax = c.x;
        const ay = c.y;
        if (!sortirDuRect(c, taille * 0.7, m)) continue;
        const nx = c.x - ax;
        const ny = c.y - ay;
        const n = Math.hypot(nx, ny);
        const choc = n > 1e-6 ? (c.vx * nx + c.vy * ny) / n : 0;
        if (choc >= 0) continue;
        c.vx -= (2 * choc * nx) / n;
        c.vy -= (2 * choc * ny) / n;
        if (c.depuis > 0.1) {
          c.murs = Math.min(CERCEAU.murs, c.murs + 1);
          p.evenements.push({ type: 'rebond', x: c.x, y: c.y });
        }
        repartir(c);
      }
    }
    grille.autour(c.x, c.y, taille + 28, (i) => {
      const e = ennemis[i]!;
      if (!vivante(e) || c.touches.has(e.id)) return;
      const r = ENNEMIS[e.type].rayon * e.taille + taille * 0.9;
      if ((e.x - c.x) ** 2 + (e.y - c.y) ** 2 > r * r) return;
      c.touches.add(e.id);
      if (C.brulure) a.enflammer(e, C.brulure, CERCEAU.dureeBrulure);
      p.pousser(e, c.vx, c.vy, CERCEAU.recul);
      p.blesser(e, C.degats * stats.degats * (1 + CERCEAU.mur * c.murs), true);
      p.evenements.push({ type: 'cogne', x: e.x, y: e.y });
    });
  }
  if (a.cerceaux.length > C.nombre) a.cerceaux.length = C.nombre;
}

// ───────── cerf-volant : tourner ─────────

export function planer(a: Arsenal, p: Partie, dt: number, rang: number): void {
  if (rang < 0) {
    a.cerfs.length = 0;
    return;
  }
  const { joueur: j, stats, alea, grille, ennemis } = p;
  const K = CERFVOLANT;
  const C = K.niveaux[rang]!;
  const taille = C.taille * (1 + (stats.zone - 1) * 0.6);
  a.vent = j.immobile ? a.vent + K.tourne * dt : Math.atan2(-j.dirY, -j.dirX);
  while (a.cerfs.length < C.nombre) a.cerfs.push({ x: j.x, y: j.y, ox: j.x, oy: j.y, a: a.vent + alea.entre(-0.3, 0.3), w: 0, corde: 24, phase: alea.entre(0, TOUR), corps: [] });
  if (a.cerfs.length > C.nombre) a.cerfs.length = C.nombre;

  const couper = (e: Ennemi, force: number): void => {
    e.fauchee = K.rechute / stats.cadence;
    if (C.brulure) a.enflammer(e, C.brulure, K.dureeBrulure);
    p.pousser(e, e.x - j.x, e.y - j.y, K.recul * force);
    p.blesser(e, C.degats * stats.degats * force * (estLourd(e) ? K.poids : 1), true);
    p.evenements.push({ type: 'cogne', x: e.x, y: e.y });
  };
  const faucher = (x: number, y: number, r0: number, force: number): void => {
    grille.autour(x, y, r0 + 28, (i) => {
      const e = ennemis[i]!;
      if (!vivante(e) || e.fauchee > 0) return;
      const r = ENNEMIS[e.type].rayon * e.taille + r0;
      if ((e.x - x) ** 2 + (e.y - y) ** 2 <= r * r) couper(e, force);
    });
  };

  for (const [k, c] of a.cerfs.entries()) {
    const repos = a.vent + (k - (C.nombre - 1) / 2) * K.ecart;
    c.w += (K.rappel * stats.cadence * Math.sin(repos - c.a) - K.frein * c.w + K.vent * Math.sin(p.temps * 2.3 + c.phase)) * dt;
    c.a += c.w * dt;
    c.corde += (C.corde * stats.zone - c.corde) * Math.min(1, dt * 3);
    c.ox = c.x;
    c.oy = c.y;
    c.x = j.x + Math.cos(c.a) * c.corde;
    c.y = j.y + Math.sin(c.a) * c.corde;
    const force = K.mou + (1 - K.mou) * Math.min(1, Math.hypot(c.x - c.ox, c.y - c.oy) / dt / K.elan);
    faucher(c.x, c.y, taille, force);
    grille.autour((j.x + c.x) / 2, (j.y + c.y) / 2, c.corde / 2 + 28, (i) => {
      const e = ennemis[i]!;
      if (vivante(e) && e.fauchee <= 0 && ecartSegment(e.x, e.y, j.x, j.y, c.x, c.y) < ENNEMIS[e.type].rayon * e.taille + 3) couper(e, force * K.ficelle);
    });
    // chaque anneau du Dragon suit celui d'avant
    let avant: { x: number; y: number } = c;
    for (let i = 0; i < C.anneaux; i++) {
      const q = (c.corps[i] ??= { x: avant.x, y: avant.y, ox: avant.x, oy: avant.y });
      q.ox = q.x;
      q.oy = q.y;
      const dx = q.x - avant.x;
      const dy = q.y - avant.y;
      const d = Math.hypot(dx, dy);
      const pas = K.anneau * stats.zone;
      if (d > pas) {
        q.x = avant.x + (dx / d) * pas;
        q.y = avant.y + (dy / d) * pas;
      }
      faucher(q.x, q.y, taille * 0.72, force * 0.8);
      avant = q;
    }
  }
}

// ───────── boîte à musique : s'éclipser ─────────

export function ouvrirBoites(a: Arsenal, p: Partie, dt: number, rang: number): void {
  for (const b of a.boites) {
    b.t += dt;
    if (b.t < b.duree && b.t >= (b.notes + 0.5) * BOITE.note.tous) {
      p.ondes.push({ x: b.x, y: b.y, r: 8, rMax: b.rayon * BOITE.note.rayon, degats: b.note, recul: 0, touches: new Set(), type: 'note' });
      p.evenements.push({ type: 'note', x: b.x, y: b.y, rang: b.notes++ });
    }
    if (b.faits >= b.coups || b.t < b.duree + b.faits * BOITE.echo) continue;
    p.ondes.push({ x: b.x, y: b.y, r: 10, rMax: b.rayon, degats: b.degats, recul: BOITE.recul, touches: new Set(), fige: b.fige, type: 'boite' });
    p.evenements.push({ type: 'claque', x: b.x, y: b.y, r: b.rayon, echo: b.faits > 0 });
    b.faits++;
  }
  if (a.boites.some((b) => b.faits >= b.coups)) a.boites = a.boites.filter((b) => b.faits < b.coups);
  if (rang < 0 || a.attente.boite > 0) return;
  const { stats } = p;
  if (!a.presence(stats.halo * 1.15)) return;
  const B = BOITE.niveaux[rang]!;
  a.attente.boite = B.joue + B.delai / stats.cadence;
  const { x, y } = versLaFoule(p, B.appel * 1.3, BOITE.pas);
  a.boites.push({ x, y, t: 0, duree: B.joue, sens: 1, appel: B.appel * stats.zone, rayon: B.rayon * stats.zone, degats: B.degats * stats.degats, note: B.note * stats.degats, notes: 0, fige: B.fige, coups: B.coups, faits: 0 });
  p.evenements.push({ type: 'boite', x, y, bal: B.coups > 1 });
}

// ───────── soldats de plomb : tenir une place ─────────

export function monterLaGarde(a: Arsenal, p: Partie, dt: number, rang: number): void {
  if (rang < 0) {
    a.soldats.length = 0;
    return;
  }
  const { joueur: j, stats, alea, murs, grille, ennemis } = p;
  const S = SOLDATS.niveaux[rang]!;
  const ecartDe = (s: { x: number; y: number }): number => Math.hypot(s.x - j.x, s.y - j.y);
  if (a.soldats.some((s) => ecartDe(s) > SOLDATS.loin)) a.soldats = a.soldats.filter((s) => ecartDe(s) <= SOLDATS.loin);

  if (a.attente.soldats <= 0) {
    const libre = (x: number, y: number): boolean => a.soldats.every((s) => Math.hypot(s.x - x, s.y - y) > SOLDATS.ecart) && !p.obstacles.some((m) => dansRect(x, y, m, 8));
    const base = alea.entre(0, TOUR);
    const places = [{ x: j.x, y: j.y }, ...Array.from({ length: 7 }, (_, k) => ({ x: j.x + Math.cos(base + (k / 7) * TOUR) * SOLDATS.ecart * 1.4, y: j.y + Math.sin(base + (k / 7) * TOUR) * SOLDATS.ecart * 1.4 }))];
    const poste = places.find((q) => libre(q.x, q.y));
    // au complet, c'est le plus loin de toi qu'on relève ; s'ils sont tous là, personne ne bouge
    const loin = a.soldats.reduce<(typeof a.soldats)[number] | null>((m, s) => (!m || ecartDe(s) > ecartDe(m) ? s : m), null);
    const complet = a.soldats.length >= S.nombre;
    if (poste && (!complet || ecartDe(loin!) > SOLDATS.ecart * 3)) {
      a.attente.soldats = S.delai / stats.cadence;
      if (complet) a.soldats.splice(a.soldats.indexOf(loin!), 1);
      a.soldats.push({ ...poste, t: 0, tir: 0.25, a: Math.atan2(j.dirY, j.dirX), coup: 9 });
      p.evenements.push({ type: 'soldat', ...poste });
    } else a.attente.soldats = 0.3;
  }

  const portee = S.portee * stats.zone;
  /** La plus proche des ombres qu'aucun mur ne lui cache. */
  const cible = (s: { x: number; y: number }): Ennemi | null => {
    let mieux: Ennemi | null = null;
    let dMin = portee;
    grille.autour(s.x, s.y, portee, (i) => {
      const e = ennemis[i]!;
      if (!vivante(e) || e.maitre?.intouchable) return;
      const d = Math.hypot(e.x - s.x, e.y - s.y) - (e.maitre ? ENNEMIS[e.type].rayon : 0);
      if (d >= dMin || !vueLibre(s.x, s.y, e.x, e.y, murs)) return;
      dMin = d;
      mieux = e;
    });
    return mieux;
  };
  const tirer = (s: (typeof a.soldats)[number], e: Ennemi): void => {
    s.a = Math.atan2(e.y - s.y, e.x - s.x);
    s.coup = 0;
    a.tirer(s.x, s.y - 8, s.a, portee * SOLDATS.balle, S.degats * stats.degats * a.dressage, S.perce, 'soldat');
  };
  for (const s of a.soldats) {
    s.t += dt;
    s.coup += dt;
    s.tir -= dt * stats.cadence;
  }
  if (S.perce) {
    // la Petite armée attend le même ordre
    const [chef] = a.soldats;
    if (!chef || chef.tir > 0) return;
    const visees = a.soldats.map((s) => [s, cible(s)] as const).filter((q): q is readonly [typeof q[0], Ennemi] => q[1] !== null);
    for (const [s, e] of visees) tirer(s, e);
    for (const s of a.soldats) s.tir = visees.length ? S.tir : 0.12;
    if (visees.length) p.evenements.push({ type: 'plomb', x: visees[0]![0].x, y: visees[0]![0].y, volee: true });
    return;
  }
  for (const s of a.soldats) {
    if (s.tir > 0) continue;
    const e = cible(s);
    s.tir = e ? S.tir : 0.12;
    if (!e) continue;
    tirer(s, e);
    p.evenements.push({ type: 'plomb', x: s.x, y: s.y, volee: false });
  }
}

// ───────── marionnettes : vaincre, pour être plus nombreux ─────────

export function jouerLaTroupe(a: Arsenal, p: Partie, dt: number, rang: number): void {
  if (rang < 0) {
    a.marionnettes.length = 0;
    return;
  }
  const { joueur: j, stats } = p;
  const M = MARIONNETTES.niveaux[rang]!;
  for (let n = a.marionnettes.filter((m) => m.duree === Infinity).length; n < M.restent; n++) entrer(a, p, j.x, j.y, Infinity);
  let proies: Ennemi[] | null = null;
  const prises = new Set(a.marionnettes.map((m) => m.cible));
  for (const [k, m] of a.marionnettes.entries()) {
    m.ox = m.x;
    m.oy = m.y;
    m.t += dt;
    m.coup += dt;
    m.repos -= dt * stats.cadence;
    if (m.cible && (m.cible.mort || !m.cible.eclaire)) m.cible = null;
    if (!m.cible && m.repos <= 0) {
      proies ??= a.cibles(stats.halo * 1.08).map((q) => q.e);
      const libres = proies.filter((e) => !prises.has(e));
      m.cible = (libres.length ? libres : proies).reduce<Ennemi | null>((q, e) => (!q || Math.hypot(e.x - m.x, e.y - m.y) < Math.hypot(q.x - m.x, q.y - m.y) ? e : q), null);
      if (m.cible) prises.add(m.cible);
      else m.repos = 0.12;
    }
    // sans personne à frapper, elles te suivent en file
    const angle = m.phase + k * 2.4;
    const bx = m.cible ? m.cible.x : j.x - j.dirX * 30 + Math.cos(angle) * 40;
    const by = m.cible ? m.cible.y : j.y - j.dirY * 30 + Math.sin(angle) * 30;
    const dx = bx - m.x;
    const dy = by - m.y;
    const d = Math.hypot(dx, dy) || 1;
    const v = m.cible ? MARIONNETTES.vitesse * stats.cadence : Math.min(MARIONNETTES.vitesse * 1.2, Math.max(0, d - 8) * 5);
    const vire = Math.min(1, dt * 10);
    m.vx += ((dx / d) * v - m.vx) * vire;
    m.vy += ((dy / d) * v - m.vy) * vire;
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.duree === Infinity && Math.hypot(m.x - j.x, m.y - j.y) > stats.halo * MARIONNETTES.laisse) Object.assign(m, { x: j.x, y: j.y, ox: j.x, oy: j.y, cible: null });
    const e = m.cible;
    if (!e || Math.hypot(e.x - m.x, e.y - m.y) > ENNEMIS[e.type].rayon * e.taille + 13) continue;
    p.pousser(e, e.x - m.x, e.y - m.y, MARIONNETTES.recul);
    p.blesser(e, M.degats * stats.degats * a.dressage, true);
    p.evenements.push({ type: 'tape', x: e.x, y: e.y });
    m.cible = null;
    m.repos = MARIONNETTES.repos;
    m.coup = 0;
  }
  if (!a.marionnettes.some((m) => m.t >= m.duree)) return;
  const A = MARIONNETTES.adieu;
  for (const m of a.marionnettes) {
    if (m.t < m.duree || !M.adieu) continue;
    p.ondes.push({ x: m.x, y: m.y, r: 8, rMax: A.rayon * stats.zone, degats: M.degats * A.degats * stats.degats * a.dressage, recul: A.recul, touches: new Set(), type: 'adieu' });
  }
  a.marionnettes = a.marionnettes.filter((m) => m.t < m.duree);
}

function entrer(a: Arsenal, p: Partie, x: number, y: number, duree: number): void {
  a.marionnettes.push({ x, y, ox: x, oy: y, vx: 0, vy: 0, cible: null, repos: 0.25, t: 0, duree, genre: a.marionnettes.length % 3, phase: p.alea.entre(0, TOUR), coup: 9 });
}

/** Une ombre vient de tomber : de temps en temps, elle se relève de ton côté. */
export function rallier(a: Arsenal, p: Partie, e: Ennemi): void {
  const rang = p.niveaux.marionnettes - 1;
  if (rang < 0 || e.maitre) return;
  const M = MARIONNETTES.niveaux[rang]!;
  a.credit = Math.min(M.une, a.credit + (e.petite ? NUEE.poids : 1));
  if (a.credit < M.une || a.marionnettes.length >= M.troupe) return;
  a.credit = 0;
  entrer(a, p, e.x, e.y, M.joue);
  p.evenements.push({ type: 'ralliee', x: e.x, y: e.y });
}
