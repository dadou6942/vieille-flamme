import { ENNEMIS, MIME, NUEE } from '../donnees/ennemis';
import { PERSONNAGES, REGLES, TIRAGE_SAVOIRS, type IdPerso, type IdSavoir } from '../donnees/personnages';
import type { Effets } from '../donnees/passifs';
import { dansRect, vueLibre } from './geometrie';
import type { Partie } from './partie';
import type { Boite, Doublure, Ennemi } from './types';

/*
  Ce qui distingue un porteur de lampe d'un autre. Des nombres et des listes, posés dans la partie : la mémoire les garde
  comme le reste. Le Noctambre n'a pas de règle à lui, seulement ses savoir-faire.
*/

export interface EtatPerso {
  id: IdPerso;
  savoirs: IdSavoir[];
  /** Savoir-faire déjà proposés, à leur niveau. */
  proposes: number;
  /** Alice : gouttes depuis la dernière bougie. */
  gouttes: number;
  /** Lila, Jules, Hugo : temps avant que leur règle rejoue (s). */
  attente: number;
  /** Hugo : temps restant au rouge (s). */
  rouge: number;
  /** Ce qui change en cours de nuit, tel qu'on l'a compté la dernière fois. */
  cle: string;
}

export const nouvelEtat = (id: IdPerso): EtatPerso => ({ id, savoirs: [], proposes: 0, gouttes: 0, attente: id === 'actrice' ? 6 : 1, rouge: 0, cle: '' });

const sait = (p: Partie, s: IdSavoir): boolean => p.perso.savoirs.includes(s);

/** Ce qu'il est, et ce que ses savoir-faire y ajoutent en ce moment. */
export function effetsDuPerso(p: Partie): Effets {
  const e: Effets = { ...PERSONNAGES[p.perso.id].effets };
  const plus = (k: keyof Effets, v: number): void => { e[k] = (e[k] ?? 0) + v; };
  if (sait(p, 'tour')) plus('degats', REGLES.tour * (p.reverberes ? p.nbAllumes : 0));
  if (sait(p, 'geste')) plus('tenue', REGLES.geste.tenue);
  if (sait(p, 'guet') && blesse(p)) plus('cadence', REGLES.guet.cadence);
  if (p.perso.rouge > 0) plus('degats', REGLES.hugo.rouge.degats);
  if (sait(p, 'coulisses') && p.doublures.length) plus('vitesse', REGLES.lila.coulisses);
  return e;
}
const blesse = (p: Partie): boolean => p.vie < p.stats.vieMax * REGLES.guet.seuil;

/** Ses étoiles, ses chocs et ses doublures ne viennent d'aucune carte : ils grandissent avec la nuit. */
export const elan = (p: Partie): number => (1 + REGLES.elan * p.nbAllumes) * p.stats.degats;

/** Un pas de temps. Renvoie vrai si ses statistiques sont à refaire. */
export function vivre(p: Partie, dt: number): boolean {
  const o = p.perso;
  o.attente -= dt;
  o.rouge = Math.max(0, o.rouge - dt);
  if (o.id === 'actrice') jouerDoublures(p, dt);
  if (o.id === 'astronome' && o.attente <= 0) filer(p);
  if (sait(p, 'veillee') && presDUneBougie(p, p.joueur.x, p.joueur.y)) p.soigner(REGLES.alice.veillee * dt);
  const cle = `${sait(p, 'guet') && blesse(p)}${o.rouge > 0}${p.doublures.length > 0}`;
  if (cle === o.cle) return false;
  o.cle = cle;
  return true;
}

// ───────── Alice ─────────

const presDUneBougie = (p: Partie, x: number, y: number): boolean => p.arsenal.cierges.some((c) => Math.hypot(c.x - x, c.y - y) < Math.max(c.rayon, REGLES.alice.pres));

/** Une goutte ramassée. */
export function goutteRamassee(p: Partie): void {
  const o = p.perso;
  if (o.id !== 'ciriere' || ++o.gouttes < (sait(p, 'fonte') ? REGLES.alice.fonte : REGLES.alice.gouttes)) return;
  o.gouttes = 0;
  p.arsenal.offrirUneBougie();
}
/** Les gouttes qu'une ombre laisse en plus. */
export const gouttesEnPlus = (p: Partie, e: Ennemi): number => (sait(p, 'miel') && presDUneBougie(p, e.x, e.y) && (!e.petite || p.alea.suivant() < NUEE.goutte * 2) ? 1 : 0);

// ───────── Hugo ─────────

/** Un coup vient de l'atteindre. */
export function contrecoup(p: Partie): void {
  const o = p.perso;
  if (o.id !== 'fondeur') return;
  const H = REGLES.hugo;
  if (sait(p, 'rouge')) o.rouge = H.rouge.duree;
  if (o.attente > 0) return;
  o.attente = H.repos;
  const fort = sait(p, 'enclume');
  const { x, y } = p.joueur;
  const r = H.rayon * p.stats.zone * (fort ? H.enclume.rayon : 1);
  p.ondes.push({ x, y, r: 10, rMax: r, degats: H.degats * elan(p) * (fort ? H.enclume.degats : 1), recul: H.recul, touches: new Set(), type: 'choc' });
  p.evenements.push({ type: 'contrecoup', x, y, r });
}
/** Part d'un coup qu'il encaisse. */
export const encaisse = (p: Partie): number => (sait(p, 'cuir') ? 1 - REGLES.hugo.cuir : 1);

// ───────── Lila ─────────

function jouerDoublures(p: Partie, dt: number): void {
  const L = REGLES.lila;
  const o = p.perso;
  const j = p.joueur;
  if (o.attente <= 0) {
    o.attente = sait(p, 'rappel') ? L.rappel : L.delai;
    const { x, y } = versLaFoule(p, L.appel * 1.3, L.pas);
    entrer(p, x, y);
  }
  // les Fausses lampes ne la trompent pas : elles jouaient déjà la comédie
  for (const e of p.ennemis) {
    if (e.mort || e.etat !== 'feinte' || Math.hypot(e.x - j.x, e.y - j.y) > Math.max(L.mime, MIME.distanceReveil + 6)) continue;
    p.dissiper(e);
    entrer(p, e.x, e.y);
  }
  for (const d of p.doublures) {
    d.t += dt;
    if (d.t < d.duree) continue;
    const E = L.eclat;
    const fort = sait(p, 'salut');
    const r = E.rayon * p.stats.zone;
    p.ondes.push({ x: d.x, y: d.y, r: 10, rMax: r, degats: E.degats * elan(p) * (fort ? L.salut.degats : 1), recul: E.recul, touches: new Set(), fige: fort ? L.salut.fige : 0, type: 'choc' });
    p.evenements.push({ type: 'rideau', x: d.x, y: d.y, r });
  }
  if (p.doublures.some((d) => d.t >= d.duree)) p.doublures = p.doublures.filter((d) => d.t < d.duree);
}

/**
 * Où poser ce qui attire les ombres : à quelques pas, du côté d'où vient la foule. À ses pieds, il les attirerait sur celui qui tient une lampe.
 * `portee` : jusqu'où l'on regarde la foule. `pas` : distances à essayer, du plus loin au plus près.
 */
export function versLaFoule(p: Partie, portee: number, pas: readonly number[]): { x: number; y: number } {
  const j = p.joueur;
  let vx = 0;
  let vy = 0;
  for (const e of p.ennemis) {
    const d = Math.hypot(e.x - j.x, e.y - j.y);
    if (e.mort || e.etat === 'feinte' || d > portee || d < 1) continue;
    vx += (e.x - j.x) / d;
    vy += (e.y - j.y) / d;
  }
  const a = vx || vy ? Math.atan2(vy, vx) : Math.atan2(-j.dirY, -j.dirX);
  for (const d of pas) for (const tour of [0, 0.6, -0.6, 1.2, -1.2]) {
    const q = { x: j.x + Math.cos(a + tour) * d, y: j.y + Math.sin(a + tour) * d };
    if (!p.obstacles.some((m) => dansRect(q.x, q.y, m, 16)) && vueLibre(j.x, j.y, q.x, q.y, p.obstacles)) return q;
  }
  return { x: j.x, y: j.y };
}

function entrer(p: Partie, x: number, y: number): void {
  const { duree, rampe } = REGLES.lila;
  p.doublures.push({ x, y, t: 0, duree, sens: p.joueur.dirX < 0 ? -1 : 1 });
  // sans elle, les ombres qu'elle attire échapperaient aux armes de Lila
  p.arsenal.brasiers.push({ x, y, t: 0, duree, rayon: rampe.rayon * p.stats.zone, brulure: rampe.brulure * elan(p), eclat: 0, tic: 0 });
  p.evenements.push({ type: 'doublure', x, y });
}

/** Ce que cette ombre préfère à celui qui porte la lampe : une doublure, ou une boîte à musique qui joue encore. */
export function leurre(p: Partie, e: Ennemi): Doublure | Boite | null {
  let mieux: Doublure | Boite | null = null;
  let dMin = Infinity;
  const voir = (d: Doublure | Boite, appel: number): void => {
    const dist = Math.hypot(d.x - e.x, d.y - e.y);
    if (dist > appel || dist >= dMin || d.t >= d.duree || !vueLibre(e.x, e.y, d.x, d.y, p.obstacles)) return;
    mieux = d;
    dMin = dist;
  };
  for (const d of p.doublures) voir(d, REGLES.lila.appel);
  for (const b of p.arsenal.boites) voir(b, b.appel);
  return mieux;
}

// ───────── Jules ─────────

function filer(p: Partie): void {
  const J = REGLES.jules;
  const j = p.joueur;
  const loin = sait(p, 'longueVue') ? J.loin : p.stats.halo;
  const cibles = p.ennemis
    .filter((e) => !e.mort && e.etat !== 'feinte' && e.etat !== 'emerge' && !e.maitre?.intouchable && (loin > p.stats.halo || e.vueLibre) && Math.hypot(e.x - j.x, e.y - j.y) < loin + ENNEMIS[e.type].rayon)
    .sort((a, b) => b.vie - a.vie);
  if (!cibles.length) return;
  p.perso.attente = J.delai / p.stats.cadence;
  const sol = sait(p, 'terreBrulee');
  for (const e of cibles.slice(0, sait(p, 'carteDuCiel') ? 2 : 1))
    p.arsenal.etoiles.push({ x: e.x, y: e.y, t: 0, rayon: J.rayon, degats: J.degats * (1 + REGLES.elan * p.nbAllumes) * (sait(p, 'longueVue') ? J.longueVue : 1), sol });
}

// ───────── les cartes ─────────

/** Le savoir-faire à proposer à ce niveau, s'il en est l'heure. */
export function savoirDu(p: Partie): IdSavoir | null {
  const o = p.perso;
  const niveau = TIRAGE_SAVOIRS[o.proposes];
  if (niveau === undefined || p.niveau < niveau) return null;
  const libres = PERSONNAGES[o.id].savoirs.filter((s) => !o.savoirs.includes(s));
  o.proposes++;
  return libres.length ? p.alea.tirer(libres, 1)[0]! : null;
}
