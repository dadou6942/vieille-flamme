import { CHASSE, ESCORTE, SIEGE } from '../donnees/buts';
import { REVERBERE } from '../donnees/quartier';
import { Chasse, type Pie } from '../moteur/chasse';
import { Escorte } from '../moteur/escorte';
import { borner, melanger } from '../moteur/geometrie';
import type { Partie } from '../moteur/partie';
import { Siege } from '../moteur/siege';
import type { Evenement } from '../moteur/types';
import type { Eclats } from './eclats';
import type { Regard } from './effets';
import type { CarteLumiere } from './lumiere';
import { AMBRE, AMBRE_CLAIR, ENCRE, FROID, type Pinceau } from './outils';
import type { Particules } from './particules';
import { FEUILLE, poserMorceau, type Morceau } from './planche';
import { BRANCHES_FEUX } from './silhouettes';

const T = Math.PI * 2;
/** Une lampe ordinaire brûle à cette hauteur, et une pie se pose à celle-ci. */
const TETE = -71;
const CIME = 91;

/** Pose un morceau par son pivot (px, py) sur la feuille ; `dx`, `dy` le déplacent. `k` : unités du monde par unité de la feuille, dont les pieds sont en (ax, ay). */
function placer(c: Pinceau, nom: Morceau, k: number, ax: number, ay: number, px: number, py: number, dx: number, dy: number, tour = 0, ex = 1, ey = 1): void {
  c.save();
  c.translate((px - ax) * k + dx, (py - ay) * k + dy);
  if (tour) c.rotate(tour);
  if (ex !== 1 || ey !== 1) c.scale(ex, ey);
  poserMorceau(c, nom, -px * k, -py * k, FEUILLE * k);
  c.restore();
}

// ───────────────────────── Lou ─────────────────────────

export interface PoseLou {
  sens: number;
  /** De -1 à 1 : où elle en est de son demi-tour. */
  volte: number;
  marche: number;
  allure: number;
  balancier: number;
  souffle: number;
  /** Elle s'est réveillée. */
  eveil: boolean;
  /** Son lampion ne brûle plus. */
  eteint: boolean;
}

const KL = 0.66;
const LAMPION = 21.5 * KL;
/** Le bout de son bâton, où pend le lampion. */
const BATON = { x: (54.2 - 27) * KL, y: (24.7 - 61) * KL };

/** Où brûle son lampion, depuis ses pieds. */
export const lampion = (p: PoseLou): { x: number; y: number } => ({ x: BATON.x * p.volte + Math.sin(p.balancier) * 3 * p.sens, y: BATON.y + LAMPION * 0.45 });

/** Lou, en chemise de nuit, sa couverture sur la tête : tout au fond, deux paupières closes. */
export function dessinerLou(c: Pinceau, p: PoseLou): void {
  const pas = Math.sin(p.marche) * p.allure;
  const leve = Math.cos(p.marche) * p.allure;
  const haut = Math.abs(leve) * (p.eveil ? 2.4 : 1.1);
  const berce = p.eveil ? 0 : Math.sin(p.souffle * 1.7);
  const penche = p.eveil ? 0.14 * p.allure : 0.025 * berce;
  const poser = (nom: Morceau, px: number, py: number, dx = 0, dy = 0, tour = 0, ex = 1, ey = 1): void => placer(c, nom, KL, 27, 61, px, py, dx, dy, tour, ex, ey);
  c.save();
  c.scale(Math.abs(p.volte) < 0.25 ? 0.25 * p.sens : p.volte, 1);
  poser('louPied', 21, 54, 5.5 - pas * 4.6, 0.4 - Math.max(0, -leve) * 2.6, leve * 0.3);
  poser('louPied', 21, 54, 0.6 + pas * 4.6, 0.4 - Math.max(0, leve) * 2.6, -leve * 0.3);
  c.rotate(penche);
  poser('louCorps', 27.5, 35, 0, -haut, pas * 0.05, 1 + Math.abs(pas) * 0.05, 1);
  // sa couverture traîne derrière elle, un temps en retard ; elle s'envole un peu quand elle court
  poser('louCouverture', 27.5, 30, 0, -haut, (p.eveil ? 0.13 : 0.05) * p.allure + Math.sin(p.marche - 0.8) * 0.05 * p.allure + berce * 0.015, 1 + Math.abs(pas) * 0.05, 1);
  poser(p.eveil ? 'louEveil' : 'louTete', 28, 36, 0, -haut, p.eveil ? 0 : berce * 0.05);
  // le lampion pend devant son bâton ; éteint, il baisse avec le bras
  poser('louBras', 28, 39, 0, -haut * 0.7, p.eteint ? 0.34 : 0.03 * Math.sin(p.souffle * 2.3) + pas * 0.05);
  c.save();
  c.translate(BATON.x, BATON.y - haut * 0.7 + (p.eteint ? 7 : 0));
  c.rotate(-Math.sin(p.balancier) * 0.3 * Math.sign(p.volte || 1) * Math.sign(p.sens));
  poserMorceau(c, p.eteint ? 'louLampionEteint' : 'louLampion', -LAMPION / 2, -LAMPION * 0.09, LAMPION);
  c.restore();
  c.restore();
}

// ───────────────────────── les pies ─────────────────────────

const KP = 0.54;
/** Le bout de son bec, posée puis en vol, depuis ses pattes ou le milieu de son corps. */
const BEC = { posee: { x: (60 - 34) * KP, y: (22.5 - 60) * KP }, vol: { x: (60.5 - 34) * KP, y: (28.5 - 33) * KP } };

function dessinerPie(c: Pinceau, pie: Pie, t: number): void {
  const poser = (nom: Morceau, ax: number, ay: number, px: number, py: number, dx = 0, dy = 0, tour = 0, ex = 1, ey = 1): void => placer(c, nom, KP, ax, ay, px, py, dx, dy, tour, ex, ey);
  c.save();
  c.scale(pie.sens, 1);
  if (pie.etat === 'vol') {
    const bat = Math.sin(t * 23);
    // l'aile du fond, le corps, l'aile de devant : elles s'attachent à l'épaule
    poser('pieAile', 34, 33, 33, 45, 2, -8.4, 0.24, 0.86, 0.28 + 0.58 * bat);
    poser('pieVol', 34, 33, 34, 33, 0, bat * -1.6, -0.05);
    poser('pieAile', 34, 33, 33, 45, -1, -7, 0, 1, 0.24 + 0.76 * bat);
  } else {
    const lasse = pie.etat === 'lasse';
    const halete = Math.sin(t * (lasse ? 11 : 8)) * 0.045 * (lasse ? 1 : 1 - pie.souffle);
    const saut = pie.etat === 'surprise' ? Math.sin(Math.min(1, pie.t / CHASSE.hesite) * Math.PI * 2) ** 2 * 5 : 0;
    if (pie.etat === 'surprise') poser('pieAile', 34, 60, 33, 45, -2, 6 - saut, -0.5, 0.7, 0.3 + 0.25 * Math.sin(t * 40));
    // épuisée, elle pend un peu sur le côté
    poser('piePosee', 34, 60, 34, 60, 0, -saut, lasse ? 0.16 : pie.etat === 'surprise' ? -0.12 : 0, 1 - halete, 1 + halete);
  }
  c.restore();
}

/** Où elle est vraiment : posée en haut de sa lampe, ou en l'air au-dessus de la rue. */
function situer(pie: Pie, alpha: number): { x: number; y: number; h: number } {
  const f = pie.etat === 'vol' ? borner(pie.t / pie.duree, 0, 1) : 0;
  return { x: melanger(pie.ox, pie.x, alpha), y: melanger(pie.oy, pie.y, alpha), h: CIME + Math.sin(f * Math.PI) * 56 };
}
const bec = (pie: Pie, q: { x: number; y: number; h: number }): { x: number; y: number } => {
  const b = pie.etat === 'vol' ? BEC.vol : BEC.posee;
  return { x: q.x + b.x * pie.sens, y: q.y - q.h + b.y };
};

/** Une flamme seule, qui danse. */
function langue(c: Pinceau, x: number, y: number, h: number, t: number): void {
  const p = Math.sin(t * 13 + x) * h * 0.12;
  c.beginPath();
  c.moveTo(x - h * 0.3, y);
  c.quadraticCurveTo(x - h * 0.36 + p * 0.4, y - h * 0.5, x + p, y - h);
  c.quadraticCurveTo(x + h * 0.42 + p * 0.3, y - h * 0.4, x + h * 0.3, y);
  c.quadraticCurveTo(x, y + h * 0.18, x - h * 0.3, y);
  c.fill();
}

/** Le verre qu'un voisin a posé sur une branche de la Grande Lampe, et son reflet. */
function verre(c: Pinceau, x: number, y: number, k: number, force: number): void {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.beginPath();
  c.moveTo(-6, 10);
  c.bezierCurveTo(-19, 3, -14, -14, -5.5, -25);
  c.lineTo(5.5, -25);
  c.bezierCurveTo(14, -14, 19, 3, 6, 10);
  c.closePath();
  c.globalAlpha = 0.2 * force;
  c.fillStyle = '#cfe0ff';
  c.fill();
  c.globalAlpha = 0.95 * force;
  c.strokeStyle = ENCRE;
  c.lineWidth = 1.9;
  c.stroke();
  c.strokeStyle = '#fff';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-10, 0);
  c.quadraticCurveTo(-11.5, -7, -7.5, -15);
  c.stroke();
  c.restore();
}

// ───────────────────────── ce que montre une nuit à but ─────────────────────────

/** Le cercle gradué d'une lampe qu'on tient. */
export type Cadran = (x: number, y: number, r: number, presence: number, progres: number, dedans: boolean, couleur: string) => void;
/** Une lueur posée dans la rue. */
type Lueur = (x: number, y: number, r: number, force: number, froid: boolean) => void;

/** Ce qui reste d'une flamme, en une barre : la même que la vie, sous les pieds de qui la porte. */
function jauge(c: Pinceau, x: number, y: number, l: number, part: number, alarme: number): void {
  c.globalAlpha = 1;
  c.fillStyle = ENCRE;
  c.fillRect(x - l / 2 - 1.5, y - 1.5, l + 3, 7);
  c.fillStyle = alarme > 0.05 ? '#fff6e0' : AMBRE;
  c.fillRect(x - l / 2, y, l * part, 4);
}

/** Tout ce qu'une nuit à but met dans la rue, et de quoi savoir où aller. */
export class VueBut {
  readonly lou: PoseLou = { sens: 1, volte: 1, marche: 0, allure: 0, balancier: 0, souffle: 0, eveil: false, eteint: false };
  private balancierV = 0;
  /** Les pas que Lou va faire. */
  private pas: { x: number; y: number }[] = [];
  private aTracer = 0;
  /** 1 quand on vient de toucher à la flamme qu'on garde, puis 0. */
  alarme = 0;

  recommencer(): void {
    Object.assign(this.lou, { sens: 1, volte: 1, marche: 0, allure: 0, balancier: 0, souffle: 0 });
    this.balancierV = 0;
    this.pas = [];
    this.aTracer = 0;
    this.alarme = 0;
  }

  /** Où brûle la lampe `i` : en haut de son fût, ou au bout d'une des branches de la Grande Lampe. */
  tete(p: Partie, i: number): { x: number; y: number } {
    const r = p.reverberes[i]!;
    if (!(p.but instanceof Siege)) return { x: r.x, y: r.y + TETE };
    const [x, y] = BRANCHES_FEUX[i]!;
    return { x: r.x + x, y: r.y + y };
  }

  /** Toutes les lampes ordinaires plantées cette nuit : aussi celles où une pie pourrait se poser. */
  lampes(p: Partie): readonly { x: number; y: number; allume: boolean }[] {
    if (p.but instanceof Siege) return [];
    if (p.but instanceof Chasse) return [...p.reverberes, ...p.but.perchoirs.map(({ x, y }) => ({ x, y, allume: false }))];
    return p.reverberes;
  }

  /** D'où part la flamme qui va vers une lampe : du lampion de Lou, ou de la lanterne qu'on porte. */
  source(p: Partie, sienne: { x: number; y: number }): { x: number; y: number } {
    if (!(p.but instanceof Escorte)) return sienne;
    const l = lampion(this.lou);
    return { x: p.but.garde.x + l.x, y: p.but.garde.y + l.y };
  }

  // ── d'une image à l'autre

  avancer(dt: number, p: Partie, P: Particules): void {
    const b = p.but;
    this.alarme = Math.max(0, this.alarme - dt * 2.4);
    if (b instanceof Escorte) this.animerLou(dt, b, P);
    if (b instanceof Siege && b.porte && b.etape === 'huile' && Math.hypot(p.joueur.vx, p.joueur.vy) > 20 && Math.random() < dt * 7) P.naitre('braise', p.joueur.x, p.joueur.y - 12, 0, 6, 0.9, 3);
    if (b instanceof Chasse) for (const pie of b.pies) {
      if (pie.etat !== 'vol' || Math.random() > dt * 50) continue;
      const q = bec(pie, situer(pie, 1));
      P.naitre('braise', q.x, q.y, (Math.random() - 0.5) * 30, 26, 0.7, 4);
    }
  }

  private animerLou(dt: number, b: Escorte, P: Particules): void {
    const L = this.lou;
    const g = b.garde;
    L.eveil = b.eveillee;
    L.eteint = g.flamme <= 0;
    L.sens = b.sens;
    L.volte += (L.sens - L.volte) * Math.min(1, dt * 12);
    L.allure = b.allure;
    L.marche += dt * (L.eveil ? 13 : 6.4) * b.allure;
    L.souffle += dt;
    this.balancierV += (-L.balancier * 40 - this.balancierV * 2.6 + Math.sin(L.marche) * 12 * L.allure) * Math.min(dt, 0.033);
    L.balancier += this.balancierV * Math.min(dt, 0.033);
    if (!L.eteint && Math.random() < dt * 5) {
      const l = lampion(L);
      P.naitre('braise', g.x + l.x, g.y + l.y - 6, (Math.random() - 0.5) * 16, -22, 0.8, 2.2);
    }
    // ses pas à venir : inutile de les chercher soixante fois par seconde
    this.aTracer -= dt;
    if (this.aTracer > 0) return;
    this.aTracer = 0.2;
    this.pas = b.etape === 'abri' || b.etape === 'rentree' ? [] : b.tracer(330, 22);
  }

  recevoir(e: Evenement, p: Partie, P: Particules, E: Eclats): void {
    const b = p.but;
    // là où brûle ce qu'on garde
    const feu = (): { x: number; y: number } => (b instanceof Escorte ? this.source(p, p.joueur) : this.tete(p, Math.max(0, p.nbAllumes - 1)));
    switch (e.type) {
      case 'mord': {
        const q = feu();
        this.alarme = Math.min(1, this.alarme + 0.3 + e.force * 6);
        P.gerbe('braise', q.x, q.y, 2 + Math.round(e.force * 50), 110, 0.5, 3.6);
        P.gerbe('froid', q.x, q.y, 1 + Math.round(e.force * 24), 80, 0.4, 4);
        break;
      }
      case 'soufflee': {
        const q = feu();
        P.gerbe('encre', q.x, q.y, 22, 80, 1.3, 14);
        for (const [r, t] of [[60, 0.5], [120, 0.9]] as const) E.naitre('anneau', e.x, e.y - 14, r, t, 'froid');
        break;
      }
      case 'rallumee': {
        const q = feu();
        P.gerbe('braise', q.x, q.y, 34, 200, 0.9, 5);
        E.naitre('anneau', e.x, e.y, ESCORTE.lumiere.rayon, 0.6);
        E.naitre('colonne', e.x, e.y, 20, 0.7);
        break;
      }
      case 'reveilLou':
        for (const [r, t] of [[70, 0.5], [150, 0.9]] as const) E.naitre('anneau', e.x, e.y - 16, r, t);
        E.naitre('etoile', e.x, e.y - 40, 40, 0.35);
        P.gerbe('braise', e.x, e.y - 30, 30, 180, 0.9, 5);
        break;
      case 'huile':
        P.gerbe('braise', e.x, e.y - 16, 36, 190, 0.9, 5);
        E.naitre('anneau', e.x, e.y, 90, 0.5);
        E.naitre('colonne', e.x, e.y, 24, 0.9);
        break;
      case 'envol':
        P.gerbe('encre', e.x, e.y - CIME, 9, 110, 0.9, 7);
        // son cri, qui réveille la rue
        for (const [r, t] of [[46, 0.35], [150, 0.7]] as const) E.naitre('anneau', e.x, e.y - CIME, r, t, 'froid');
        break;
      case 'piePrise':
        P.gerbe('encre', e.x, e.y - CIME, 12, 150, 1, 7);
        P.gerbe('braise', e.x, e.y - CIME, 40, 230, 1, 5);
        E.naitre('etoile', e.x, e.y - CIME, 54, 0.3);
        E.naitre('anneau', e.x, e.y, 110, 0.6);
        break;
      default:
    }
  }

  // ── debout, chacun à sa place dans la rue

  /** `relevee` : Lou déjà peinte à part, pour que son bord accroche la lumière. */
  debout(R: Regard, ajouter: (y: number, f: () => void) => void, poserGrandeLampe: (x: number, y: number) => void, relevee?: (c: Pinceau) => void): void {
    const { c, p, alpha, t, visible } = R;
    const b = p.but;
    const ombre = (x: number, y: number, l: number, force: number): void => {
      c.globalAlpha = force;
      c.fillStyle = '#080614';
      c.beginPath();
      c.ellipse(x, y, l, l * 0.38, 0, 0, T);
      c.fill();
      c.globalAlpha = 1;
    };
    if (b instanceof Escorte) {
      const { x: mx, y: my } = b.maison;
      if (visible(mx, my - 26, 46)) ajouter(my - 1, () => poserMorceau(c, b.etape === 'porte' || b.etape === 'rentree' ? 'louPorteOuverte' : 'louPorte', mx - 28, my - 54, 56));
      const x = melanger(b.garde.ox, b.garde.x, alpha);
      const y = melanger(b.garde.oy, b.garde.y, alpha);
      // rentrée, elle s'efface dans la lumière de sa porte
      const la = b.etape === 'rentree' ? 1 - b.t * 2.2 : 1;
      if (la > 0 && visible(x, y - 18, 40)) ajouter(y, () => {
        ombre(x, y + 0.5, 9 * la, 0.5 * la);
        c.save();
        c.translate(x, y - (1 - la) * 5);
        c.globalAlpha = la;
        if (relevee) relevee(c);
        else dessinerLou(c, this.lou);
        c.restore();
      });
    } else if (b instanceof Siege) {
      const { x, y } = b.garde;
      if (visible(x, y - 80, 110)) ajouter(y, () => {
        poserGrandeLampe(x, y);
        // chaque branche perdue a fait sortir un voisin : les autres brûlent sous verre
        if (b.verres) p.reverberes.forEach((r, i) => {
          const q = this.tete(p, i);
          if (r.allume) verre(c, q.x, q.y, i ? 1 : 1.4, Math.min(1, 0.6 + 0.2 * b.verres));
        });
      });
      const J = b.jarre;
      if (J && visible(J.x, J.y, 60)) ajouter(J.y, () => {
        ombre(J.x, J.y, 17, 0.55);
        poserMorceau(c, 'jarre', J.x - 22, J.y - 41, 44);
      });
    } else if (b instanceof Chasse) for (const pie of b.pies) {
      if (pie.etat === 'prise') continue;
      const q = situer(pie, alpha);
      if (!visible(q.x, q.y - q.h, 40) && !visible(q.x, q.y, 14)) continue;
      const vole = pie.etat === 'vol';
      ajouter(q.y + (vole ? 260 : 1), () => {
        if (vole) ombre(q.x, q.y, 8, 0.36);
        c.save();
        c.translate(q.x, q.y - q.h);
        dessinerPie(c, pie, t);
        c.restore();
      });
    }
  }

  /** L'huile, sur le dos de qui la porte. `c` est déjà à ses pieds. */
  porter(c: Pinceau, p: Partie, sens: number, haut: number): void {
    if (p.but instanceof Siege && p.but.porte) poserMorceau(c, 'jarre', -14 - sens * 14, -45 - haut, 28);
  }

  // ── lumière

  eclairer(L: CarteLumiere, p: Partie, alpha: number, t: number): void {
    const b = p.but;
    if (b instanceof Escorte) {
      const x = melanger(b.garde.ox, b.garde.x, alpha);
      const y = melanger(b.garde.oy, b.garde.y, alpha);
      const l = lampion(this.lou);
      if (b.lumiere) L.point(x + l.x * 0.4, y - 6, b.lumiere * 1.34 * (1 + 0.02 * Math.sin(t * 8.3)), 0.98);
      else L.point(x, y - 14, 74, 0.8, true); // éteinte, une lueur froide : on ne doit pas la perdre
      const { x: mx, y: my } = b.maison;
      const ouverte = b.etape === 'porte' || b.etape === 'rentree';
      L.point(mx, my + (ouverte ? 24 : -20), ouverte ? 170 : 64, ouverte ? 1 : 0.75);
    } else if (b instanceof Siege) {
      if (b.jarre) L.point(b.jarre.x, b.jarre.y - 14, 92, 0.95);
      const force = this.vigueur(b, t);
      p.reverberes.forEach((r, i) => {
        const q = this.tete(p, i);
        if (r.allume) L.point(q.x, q.y + 26, 104, 0.6 * force);
      });
    } else if (b instanceof Chasse) for (const pie of b.pies) {
      if (pie.etat === 'prise') continue;
      const q = bec(pie, situer(pie, alpha));
      L.point(q.x, q.y + (pie.etat === 'vol' ? 14 : 34), 84 + 4 * Math.sin(t * 9 + q.x), 0.95);
    }
  }

  /** L'éclat de la Grande Lampe : il baisse avec sa flamme, et vacille quand elle va s'éteindre. */
  vigueur(b: Siege, t: number): number {
    const f = b.etape === 'gardien' ? 1 : b.garde.flamme;
    return (0.42 + 0.58 * f) * (f < 0.35 ? 0.8 + 0.2 * Math.sin(t * 21) : 1);
  }

  /** Les flammes elles-mêmes : à dessiner en composition additive. */
  lueurs({ c, p, alpha, t, visible }: Regard, poser: Lueur): void {
    const b = p.but;
    const feu = (x: number, y: number, h: number): void => {
      c.globalAlpha = 1;
      c.fillStyle = AMBRE_CLAIR;
      langue(c, x, y, h + Math.sin(t * 17 + x) * h * 0.1, t);
    };
    if (b instanceof Escorte) {
      const x = melanger(b.garde.ox, b.garde.x, alpha);
      const y = melanger(b.garde.oy, b.garde.y, alpha);
      const l = lampion(this.lou);
      const { flamme } = b.garde;
      if (flamme > 0 && b.etape !== 'rentree') {
        const vif = (0.5 + 0.5 * flamme) * (flamme < 0.35 ? 0.75 + 0.25 * Math.sin(t * 23) : 1);
        poser(x + l.x, y + l.y, 32 + Math.sin(t * 11) * 1.5, 0.6 * vif, false);
        poser(x + l.x, y + l.y, 9, 0.7 * vif, false);
      }
      const { x: mx, y: my } = b.maison;
      const ouverte = b.etape === 'porte' || b.etape === 'rentree';
      poser(mx, my - 26, ouverte ? 74 : 17, ouverte ? 0.9 : 0.7, false);
      if (!this.lou.eveil && b.etape !== 'noir' && visible(x, y - 50, 30)) dessinerSommeil(c, x - 5 * this.lou.sens, y - (flamme < 0.995 ? 60 : 41), t);
    } else if (b instanceof Siege) {
      const J = b.jarre;
      if (J && visible(J.x, J.y, 260)) {
        const pouls = 0.5 + 0.5 * Math.sin(t * 4);
        poser(J.x, J.y - 18, 62, 0.34 + 0.14 * pouls, false);
        // un trait de lumière, qu'on voit de loin ; il s'efface avant de la noyer
        const g = c.createLinearGradient(0, J.y - 250, 0, J.y - 26);
        g.addColorStop(0, 'rgba(255,200,120,0)');
        g.addColorStop(0.6, 'rgba(255,210,140,0.5)');
        g.addColorStop(1, 'rgba(255,210,140,0)');
        c.globalAlpha = 0.6 + 0.2 * pouls;
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(J.x - 5, J.y - 250);
        c.lineTo(J.x + 5, J.y - 250);
        c.lineTo(J.x + 15, J.y - 26);
        c.lineTo(J.x - 15, J.y - 26);
        c.fill();
        c.globalAlpha = 0.9;
        c.strokeStyle = AMBRE;
        c.lineWidth = 2;
        c.setLineDash([8, 7]);
        c.lineDashOffset = -t * 18;
        c.beginPath();
        c.ellipse(J.x, J.y, SIEGE.jarre.ramassage + pouls * 2, (SIEGE.jarre.ramassage + pouls * 2) * 0.5, 0, 0, T);
        c.stroke();
        c.setLineDash([]);
      }
    } else if (b instanceof Chasse) for (const pie of b.pies) {
      if (pie.etat === 'prise') continue;
      const q = bec(pie, situer(pie, alpha));
      if (!visible(q.x, q.y, 40)) continue;
      poser(q.x, q.y - 4, 36 + Math.sin(t * 12 + q.x) * 2, 0.95, false);
      poser(q.x, q.y - 4, 12, 1, false);
      feu(q.x, q.y + 2, 12);
    }
    c.globalAlpha = 1;
  }

  // ── ce qui reste net : le chemin, les cercles à tenir, les jauges

  /** Les pas que Lou va faire, l'un après l'autre, pieds nus ; une lueur les parcourt dans le sens où elle va. */
  private dessinerPas(c: Pinceau, x: number, y: number, t: number, jx: number, jy: number): void {
    let ax = x;
    let ay = y;
    this.pas.forEach((q, i) => {
      const a = Math.atan2(q.y - ay, q.x - ax);
      ax = q.x;
      ay = q.y;
      // déjà franchis, ou cachés : derrière elle et son lampion, sous les bottes de qui l'accompagne
      const cache = (px: number, py: number, l: number, h: number): boolean => Math.abs(q.x - px) < l && q.y > py - h && q.y < py + 5;
      if (Math.hypot(q.x - x, q.y - y) < 15 || cache(x, y, 28, 36) || cache(jx, jy, 17, 46)) return;
      const s = i % 2 ? 1 : -1;
      const onde = 0.5 + 0.5 * Math.cos((i / 7 - t * 0.9) * T);
      const k = Math.cos(a);
      const n = Math.sin(a);
      const px = q.x - n * 5.4 * s;
      const py = q.y + k * 4.2 * s;
      const la = (0.62 + 0.38 * onde ** 2) * (1 - i / this.pas.length) ** 0.6;
      // l'empreinte, et l'ombre qui la détache du pavé
      for (const [encre, force, bord, bas] of [['#140f24', 0.5, 1.1, 0.9], ['#f3f6ff', 1, 0, 0]] as const) {
        c.globalAlpha = la * force;
        c.fillStyle = encre;
        c.beginPath();
        c.ellipse(px + k * 2.8, py + n * 2.8 + bas, 4.3 + bord, 2.8 + bord, a, 0, T);
        c.ellipse(px - k * 4.2, py - n * 4.2 + bas, 2.4 + bord, 2.1 + bord, a, 0, T);
        c.fill();
      }
    });
    c.globalAlpha = 1;
  }

  net({ c, p, alpha, t, jx, jy, visible }: Regard, cadran: Cadran): void {
    const b = p.but;
    if (b instanceof Escorte) {
      const x = melanger(b.garde.ox, b.garde.x, alpha);
      const y = melanger(b.garde.oy, b.garde.y, alpha);
      this.dessinerPas(c, x, y, t, jx, jy);
      if (b.etape === 'noir') cadran(x, y, ESCORTE.rallumer.rayon, 1, b.reprise, Math.hypot(jx - x, jy - y) < ESCORTE.rallumer.rayon, AMBRE_CLAIR);
      const r = p.reverberes[Math.min(p.nbAllumes, p.reverberes.length - 1)]!;
      if (b.etape === 'lampe' || (r.progres > 0 && !r.allume)) cadran(r.x, r.y, 40, 0.8, r.progres, false, FROID);
      // on s'éloigne : là où elle ne nous sentira plus à côté d'elle
      const d = Math.hypot(jx - x, jy - y);
      const loin = b.etape === 'marche' || b.etape === 'course' || b.etape === 'lampe' ? borner((d - ESCORTE.compagnie + 55) / 45, 0, 1) : 0;
      if (loin) {
        c.globalAlpha = loin * (b.accompagnee ? 0.6 : 0.75 + 0.25 * Math.sin(t * 6));
        c.strokeStyle = AMBRE;
        c.lineWidth = 2;
        c.setLineDash([10, 9]);
        c.beginPath();
        c.arc(x, y, ESCORTE.compagnie, 0, T);
        c.stroke();
        c.setLineDash([]);
      }
      // au-dessus de sa tête : sous ses pieds, on la prendrait pour la vie du Lampiste
      if (b.garde.flamme > 0 && b.garde.flamme < 0.995 && b.etape !== 'porte' && b.etape !== 'rentree') jauge(c, x, y - 53, 36, b.garde.flamme, this.alarme);
    } else if (b instanceof Siege) {
      const { x, y, flamme } = b.garde;
      const r = p.reverberes[p.nbAllumes];
      if (r && b.porte) cadran(x, y, REVERBERE.rayonTenue, borner((420 - Math.hypot(jx - x, jy - y)) / 120, 0, 1), r.progres, r.enCours, AMBRE_CLAIR);
      if (p.nbAllumes && b.etape !== 'gardien' && p.blanche === null) jauge(c, x, y + 13, 92, flamme, this.alarme);
    } else if (b instanceof Chasse) b.pies.forEach((pie, i) => {
      const r = p.reverberes[i]!;
      if (pie.etat === 'prise') {
        if (!r.allume) cadran(r.x, r.y, REVERBERE.rayonTenue, borner((420 - Math.hypot(jx - r.x, jy - r.y)) / 120, 0, 1), r.progres, r.enCours, FROID);
        return;
      }
      if (!visible(r.x, r.y - 50, 90)) return;
      const lasse = pie.etat === 'lasse';
      const attrapable = lasse || (pie.etat === 'posee' && pie.souffle < 1);
      if (pie.etat !== 'vol') {
        // le pied de sa lampe : ambre tant qu'on peut l'attraper, et ce qu'il lui faut encore pour reprendre son souffle
        const pouls = lasse ? 0.75 + 0.25 * Math.sin(t * 7) : 1;
        c.globalAlpha = (attrapable ? 0.9 : 0.4) * pouls;
        c.strokeStyle = attrapable ? AMBRE_CLAIR : FROID;
        c.lineWidth = attrapable ? 2 : 1.4;
        c.setLineDash(attrapable ? [] : [6, 7]);
        c.beginPath();
        c.arc(r.x, r.y, CHASSE.prise, 0, T);
        c.stroke();
        c.setLineDash([]);
        if (attrapable) {
          c.globalAlpha = 0.16 * pouls;
          c.fillStyle = AMBRE_CLAIR;
          c.beginPath();
          c.arc(r.x, r.y, CHASSE.prise, 0, T);
          c.fill();
          c.globalAlpha = 1;
          c.strokeStyle = AMBRE;
          c.lineWidth = 6;
          c.beginPath();
          c.arc(r.x, r.y, CHASSE.prise, -Math.PI / 2, -Math.PI / 2 + (lasse ? 1 : 1 - pie.souffle) * T);
          c.stroke();
        }
      }
      // les envols qu'il lui reste
      const q = situer(pie, alpha);
      const n = b.restants(pie);
      for (let k = 0; k < n; k++) {
        const x = q.x + (k - (n - 1) / 2) * 8;
        const y = q.y - q.h - 32;
        c.globalAlpha = 0.95;
        c.fillStyle = ENCRE;
        c.beginPath();
        c.arc(x, y, 3.6, 0, T);
        c.fill();
        c.fillStyle = AMBRE_CLAIR;
        c.beginPath();
        c.arc(x, y, 2.3, 0, T);
        c.fill();
      }
    });
    c.globalAlpha = 1;
  }
}

/** Deux z qui montent : elle dort. */
function dessinerSommeil(c: Pinceau, x: number, y: number, t: number): void {
  c.strokeStyle = '#dbe6ff';
  for (let i = 0; i < 2; i++) {
    const u = (t * 0.42 + i * 0.5) % 1;
    const s = 2.2 + u * 2.8;
    const zx = x + Math.sin(u * 5 + i) * 4;
    const zy = y - u * 22;
    c.globalAlpha = Math.sin(u * Math.PI) * 0.8;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(zx - s, zy - s);
    c.lineTo(zx + s, zy - s);
    c.lineTo(zx - s, zy + s);
    c.lineTo(zx + s, zy + s);
    c.stroke();
  }
  c.globalAlpha = 1;
}
