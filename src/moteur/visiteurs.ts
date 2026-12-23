import { ENNEMIS, JUMELLES, SONNEUR } from '../donnees/ennemis';
import { JOUEUR } from '../donnees/lampiste';
import { vueLibre } from './geometrie';
import type { Partie } from './partie';
import type { Ennemi } from './types';

/** Distance du point (x, y) au fil tendu entre a et b, et où elle est atteinte. */
export function distanceAuFil(a: Ennemi, b: Ennemi, x: number, y: number): { d: number; x: number; y: number } {
  const lx = b.x - a.x;
  const ly = b.y - a.y;
  const t = Math.min(1, Math.max(0, ((x - a.x) * lx + (y - a.y) * ly) / (lx * lx + ly * ly || 1)));
  const px = a.x + lx * t;
  const py = a.y + ly * t;
  return { d: Math.hypot(x - px, y - py), x: px, y: py };
}

/** Le Sonneur tient ses distances et sonne. Renvoie vrai s'il ne marche pas pendant ce pas. */
export function jouerSonneur(p: Partie, e: Ennemi, dt: number, dx: number, dy: number, d: number): boolean {
  if (e.etat === 'sonne') {
    if (e.t < SONNEUR.preavis) return true;
    e.etat = 'marche';
    e.t = 0;
    e.repos = SONNEUR.delai;
    p.grille.autour(e.x, e.y, SONNEUR.portee, (i) => {
      const a = p.ennemis[i]!;
      if (a.mort || a.maitre || a.type === 'sonneur' || a.etat === 'feinte') return;
      if (Math.hypot(a.x - e.x, a.y - e.y) < SONNEUR.portee) a.hate = SONNEUR.duree;
    });
    p.evenements.push({ type: 'glas', x: e.x, y: e.y, r: SONNEUR.portee });
    return true;
  }
  e.repos -= dt;
  if (e.repos <= 0 && d < SONNEUR.portee * 1.3) {
    e.etat = 'sonne';
    e.t = 0;
    return true;
  }
  if (!e.vueLibre || d > SONNEUR.approche) return false;
  e.dirX = dx / d;
  e.dirY = dy / d;
  if (d < SONNEUR.recule) {
    const v = ENNEMIS.sonneur.vitesse * dt;
    e.x -= e.dirX * v;
    e.y -= e.dirY * v;
  }
  return true;
}

/** Les Jumelles : l'aînée décide pour les deux. Renvoie vrai si elle ne marche pas pendant ce pas. */
export function jouerJumelle(p: Partie, e: Ennemi, dt: number): boolean {
  const s = e.lien;
  if (!s) return false;
  const J = JUMELLES;
  const j = p.joueur;
  const ainee = e.id < s.id;
  const cx = (e.x + s.x) / 2;
  const cy = (e.y + s.y) / 2;
  const vx = j.x - cx;
  const vy = j.y - cy;
  const v = Math.hypot(vx, vy) || 1;
  const detendre = (repos: number): void => {
    for (const q of [e, s]) {
      q.etat = 'marche';
      q.t = 0;
      q.repos = repos;
    }
  };
  switch (e.etat) {
    case 'tend': {
      if (ainee && e.t < J.preavis - 0.3) for (const q of [e, s]) {
        q.viseX = vx / v;
        q.viseY = vy / v;
      }
      // chacune gagne son bout du fil
      const cote = ainee ? -1 : 1;
      const bx = cx - e.viseY * cote * (J.ecart / 2) - e.x;
      const by = cy + e.viseX * cote * (J.ecart / 2) - e.y;
      const b = Math.hypot(bx, by) || 1;
      const pas = Math.min(b, 170 * dt);
      e.x += (bx / b) * pas;
      e.y += (by / b) * pas;
      if (ainee && e.t >= J.preavis) for (const q of [e, s]) {
        q.etat = 'balaie';
        q.t = 0;
      }
      return true;
    }
    case 'balaie': {
      if (s.fige <= 0) {
        e.x += e.viseX * J.vitesse * dt;
        e.y += e.viseY * J.vitesse * dt;
      }
      if (!ainee) return true;
      const fil = distanceAuFil(e, s, j.x, j.y);
      if (fil.d < J.rayon + JOUEUR.rayon - 2 && vueLibre(e.x, e.y, s.x, s.y, p.murs) && p.toucher(J.degats, fil.x, fil.y)) detendre(J.repit);
      else if (e.t >= J.balayage) detendre(J.repit);
      return true;
    }
    default:
  }
  if (ainee) {
    e.repos -= dt;
    if (e.repos <= 0 && v < J.distance && e.vueLibre && s.vueLibre && e.fige <= 0 && s.fige <= 0 && s.etat === 'marche' && !p.protege) {
      for (const q of [e, s]) {
        q.etat = 'tend';
        q.t = 0;
        q.viseX = vx / v;
        q.viseY = vy / v;
      }
      p.evenements.push({ type: 'tend', x: cx, y: cy });
      return true;
    }
  }
  // elles vont de front, sans se perdre
  const dx = e.x - s.x;
  const dy = e.y - s.y;
  const d = Math.hypot(dx, dy) || 1;
  const pousse = d < 110 ? 46 : d > 230 ? -70 : 0;
  e.x += (dx / d) * pousse * dt;
  e.y += (dy / d) * pousse * dt;
  return e.repos > J.repit - 0.9; // le fil retombe, elles soufflent
}
