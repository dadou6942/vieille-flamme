import { ENNEMIS } from '../donnees/ennemis';
import { JOUEUR } from '../donnees/lampiste';
import { MANIERES } from '../donnees/passifs';
import { vueLibre } from './geometrie';
import { estLourd } from './jouets';
import type { Partie } from './partie';
import type { Ennemi } from './types';

/*
  Les objets qui ne changent pas un chiffre, mais une façon de tenir la nuit : ramasser, brûler, encaisser, tenir une lampe.
  Chacun a son niveau dans `p.niveaux` ; à zéro, il n'est pas là.
*/

const vivante = (e: Ennemi): boolean => !e.mort && e.etat !== 'feinte' && !e.maitre?.intouchable;

// ───────── briquet : ramasser ─────────

/** Une goutte vient d'être ramassée : une étincelle part vers l'une des ombres les plus proches. */
export function etincelle(p: Partie): void {
  const n = p.niveaux.briquet;
  if (!n) return;
  const B = MANIERES.briquet;
  const { joueur: j, stats, grille, ennemis } = p;
  const portee = stats.halo * B.portee;
  // au hasard parmi les trois plus proches : les étincelles ne s'entassent pas sur la même
  const pres: { e: Ennemi; d: number }[] = [];
  grille.autour(j.x, j.y, portee, (i) => {
    const e = ennemis[i]!;
    if (!vivante(e) || !e.eclaire) return;
    const d = Math.hypot(e.x - j.x, e.y - j.y);
    if (d > portee || (pres.length === 3 && d >= pres[2]!.d)) return;
    pres.push({ e, d });
    pres.sort((a, b) => a.d - b.d);
    if (pres.length > 3) pres.length = 3;
  });
  if (!pres.length) return;
  const { e } = pres[p.alea.entier(pres.length)]!;
  p.evenements.push({ type: 'etincelle', x: j.x, y: j.y - 12, x2: e.x, y2: e.y - 6 });
  p.pousser(e, e.x - j.x, e.y - j.y, 50);
  p.blesser(e, B.degats[n - 1]! * stats.degats, true);
}

// ───────── allumettes : brûler ─────────

/** Un coup vient de porter : il met le feu, une fois sur tant. */
export function craquer(p: Partie, e: Ennemi, degats: number): void {
  const A = MANIERES.allumettes;
  if (p.alea.suivant() >= A.chance * p.niveaux.allumettes) return;
  if (e.brulureReste <= 0) p.evenements.push({ type: 'prendFeu', x: e.x, y: e.y });
  // le coup compte déjà la force : on ne la compte pas deux fois
  p.arsenal.enflammer(e, (degats * A.part) / p.stats.degats / A.duree + A.fond, A.duree);
}

/** Une ombre tombe en brûlant : le feu passe à ses voisines. */
export function propager(p: Partie, e: Ennemi): void {
  const { rayon, nombre } = MANIERES.allumettes.saut;
  let reste: number = nombre;
  p.grille.autour(e.x, e.y, rayon, (i) => {
    const o = p.ennemis[i]!;
    if (o === e || !vivante(o) || o.brulureReste > 0 || Math.hypot(o.x - e.x, o.y - e.y) > rayon) return false;
    o.brulure = e.brulure;
    o.brulureReste = MANIERES.allumettes.duree;
    p.evenements.push({ type: 'prendFeu', x: o.x, y: o.y });
    return --reste <= 0;
  });
}

// ───────── boule à neige : rester ─────────

/** Le froid gagne ce qui reste dans le cercle, puis le prend. Renvoie ce qu'il lui laisse d'allant. */
export function refroidir(p: Partie, e: Ennemi, dt: number, d: number): number {
  const N = MANIERES.neige;
  const n = p.niveaux.neige;
  if (e.froid < 0) e.froid = Math.min(0, e.froid + dt);
  else if (d > p.stats.halo) e.froid = Math.max(0, e.froid - dt);
  else {
    // comme tout ce qui arrête les ombres, il s'use si l'on s'installe
    e.froid += dt * p.prise;
    if (e.froid > N.gel[n - 1]! && e.etat !== 'fonce') {
      e.froid = -N.duree;
      e.fige = Math.max(e.fige, N.duree);
      p.evenements.push({ type: 'gele', x: e.x, y: e.y });
    }
    return 1 - N.pas * n * p.prise;
  }
  return 1;
}

/** Un coup sur une ombre gelée : elle se brise, sauf si elle est trop grande pour ça. Renvoie la force du coup. */
export function briser(p: Partie, e: Ennemi, degats: number): number {
  if (estLourd(e)) return degats * MANIERES.neige.lourd;
  p.evenements.push({ type: 'brise', x: e.x, y: e.y });
  return Math.max(degats, e.vie);
}

// ───────── chardon : encaisser ─────────

/** Pique tout ce qui le touche. Renvoie vrai s'il y avait quelqu'un. */
export function piquer(p: Partie): boolean {
  const C = MANIERES.chardon;
  const { joueur: j, stats, grille, ennemis } = p;
  const degats = (C.degats[p.niveaux.chardon - 1]! + stats.vieMax * C.vie) * stats.degats;
  let touche = false;
  grille.autour(j.x, j.y, JOUEUR.rayon + C.rayon + 40, (i) => {
    const e = ennemis[i]!;
    if (!vivante(e) || e.etat === 'emerge' || Math.hypot(e.x - j.x, e.y - j.y) > ENNEMIS[e.type].rayon * e.taille + JOUEUR.rayon + C.rayon) return;
    touche = true;
    p.pousser(e, e.x - j.x, e.y - j.y, C.recul);
    p.blesser(e, degats, true);
  });
  if (touche) p.evenements.push({ type: 'pique', x: j.x, y: j.y });
  return touche;
}

// ───────── veilleuse : tenir une lampe ─────────

/** Les lampes qui prennent, et celles qui brillent déjà, tirent sur ce qui s'approche. Renvoie vrai si l'une a tiré. */
export function veiller(p: Partie): boolean {
  const V = MANIERES.veilleuse;
  const { joueur: j, stats, grille, ennemis, murs } = p;
  // cinq branches au siège, mais une seule lampe
  const lampes = p.but?.id === 'siege' ? p.reverberes.filter((r) => r.enCours || r.allume).slice(0, 1) : p.reverberes.filter((r) => r.enCours || r.allume);
  let tire = false;
  for (const r of lampes) {
    if (Math.hypot(r.x - j.x, r.y - j.y) > V.veille) continue;
    const portee = V.portee * stats.zone;
    let mieux: Ennemi | null = null;
    let dMin = portee;
    grille.autour(r.x, r.y, portee, (i) => {
      const e = ennemis[i]!;
      if (!vivante(e)) return;
      const d = Math.hypot(e.x - r.x, e.y - r.y);
      if (d < dMin && vueLibre(r.x, r.y, e.x, e.y, murs)) {
        dMin = d;
        mieux = e;
      }
    });
    if (!mieux) continue;
    const { x, y } = mieux as Ennemi;
    p.arsenal.tirer(r.x, r.y - 6, Math.atan2(y - r.y, x - r.x), portee * 1.2, V.degats[p.niveaux.veilleuse - 1]! * stats.degats, true, 'lampe');
    p.evenements.push({ type: 'veilleuse', x: r.x, y: r.y });
    tire = true;
  }
  return tire;
}
