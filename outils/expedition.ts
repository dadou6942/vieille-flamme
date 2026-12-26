/**
 * Joue des expéditions entières sans affichage, pour les équilibrer.
 * Usage : npx tsx outils/expedition.ts [expéditions] [style] [première graine] [rang de tous les talents] [difficulté] [tenue]
 * La tenue : une lettre (a, b ou c) et un grade de 0 à 3, par exemple a1 ; « - » pour rien.
 * Variables : NUITS (nuits déjà vécues, 15), QUARTIERS (ouverts, 3), PERSO, ARME.
 */
import { estHalte, type Noeud } from '../src/donnees/expedition';
import { IDS_ARMES, NIVEAU_EVOLUE, type IdArme } from '../src/donnees/armes';
import type { Grade, IdObjet } from '../src/donnees/objets';
import { OBJETS } from '../src/donnees/objets';
import type { IdPerso } from '../src/donnees/personnages';
import { IDS_QUARTIERS } from '../src/donnees/quartier';
import { IDS_TALENTS, TALENTS } from '../src/donnees/talents';
import { accessibles, arrivee, entrer, escaleDe, nuitDe, partir, profiterDeLaHalte, rangerSac, rapporter, recevoirPrix, repartir, type Expedition } from '../src/moteur/expedition';
import { Partie, PAS } from '../src/moteur/partie';
import { sauvegardeVide, type Sauvegarde } from '../src/sauvegarde';
import { choisirCarte, Pilote, REACTION, voir, type Style } from './pilote';

/** Une nuit, jouée jusqu'au bout. */
export function jouerNuit(p: Partie, style: Style, detour: number, limite = 420): void {
  const pilote = new Pilote(style, detour, p.quartier);
  let entree = { x: 0, y: 0 };
  for (let i = 0; p.temps < limite && p.phase !== 'defaite' && p.phase !== 'victoire'; i++) {
    if (p.phase === 'choix') p.choisir(choisirCarte(p, style));
    if (i % REACTION[style] === 0) entree = pilote.decider(voir(p));
    p.avancer(PAS, entree);
    p.relever();
  }
}

/** Prend des cartes tant qu'il y en a. */
function prendre(p: Partie, style: Style): void {
  while (p.phase === 'choix') {
    if (p.offrande === 'pacte') {
      const bon = p.choix.find((id) => id === 'folle' || id === 'percee' || (id === 'dette' && p.stats.vieMax > 130));
      if (bon) p.choisir(bon);
      else p.refuser();
    } else p.choisir(choisirCarte(p, style));
  }
}

/** Par où continuer : se soigner quand on est mal en point, se renforcer sinon. */
function choisirEtape(suite: readonly Noeud[], vie: number, style: Style): Noeud {
  const note = (k: Noeud): number => {
    if (k.genre === 'repos') return vie < 0.6 ? 9 : 3;
    if (k.genre === 'coffre') return 5;
    if (k.genre === 'pacte') return 2;
    if (k.genre === 'marchand') return vie > 0.7 ? 4 : 1;
    if (k.genre === 'gardien') return 1;
    const prix = { coffre: 5, vie: 4, soin: vie < 0.6 ? 7 : 1, relances: 2, lucioles: 1, objet: 2, souffle: 6 }[k.prix!];
    return prix - (k.genre === 'rude' ? (vie > 0.75 && style !== 'novice' ? 0 : 6) : 0) - (vie < 0.45 ? 2 : 0);
  };
  return [...suite].sort((a, b) => note(b) - note(a) || a.id - b.id)[0]!;
}

export interface Journal { rang: number; genre: string; but: string; quartier: string; vie: number; temps: number; niveaux: number; ombres: number; gagne: boolean; max: number }

/** Une expédition, du quai jusqu'au gardien ou à la chute. */
export function jouerExpedition(s: Sauvegarde, graine: number, style: Style): { x: Expedition; journal: Journal[]; vie: number } {
  const x = partir(s, graine);
  const journal: Journal[] = [];
  let vie = 1;
  while (!arrivee(x)) {
    const k = choisirEtape(accessibles(x), vie, style);
    entrer(x, k.id);
    if (estHalte(k.genre)) {
      const p = escaleDe(x, s);
      if (profiterDeLaHalte(x, p, vie < 0.65)) {
        if (p.offrande === 'marchand') {
          // il ne paie que ce qu'il peut vraiment se permettre
          const offre = vie > 0.7 ? p.choix.find((id) => id === 'flamme') : undefined;
          if (offre) p.choisir(offre);
          else p.refuser();
        }
        prendre(p, style);
      }
      vie = p.vie / p.stats.vieMax;
      repartir(x, p);
      journal.push({ rang: k.rang, genre: k.genre, but: '', quartier: '', vie, temps: 0, niveaux: p.niveau, ombres: 0, gagne: true, max: 0 });
      continue;
    }
    const n = nuitDe(x, s);
    jouerNuit(n, style, graine);
    rapporter(x, s, n);
    vie = Math.max(0, n.vie) / n.stats.vieMax;
    journal.push({ rang: k.rang, genre: k.genre, but: k.but ?? 'gardien', quartier: k.quartier!, vie, temps: n.temps, niveaux: n.niveau, ombres: n.bilan.ombres, gagne: n.phase === 'victoire', max: 0 });
    if (n.phase !== 'victoire') break;
    let p = escaleDe(x, s);
    recevoirPrix(x, s, p);
    prendre(p, style);
    repartir(x, p);
    // ses dernières gouttes valent parfois un niveau, ou deux : il les prend devant la carte
    while (!arrivee(x) && (p = escaleDe(x, s)).solder()) {
      prendre(p, style);
      rangerSac(x, p);
    }
    vie = p.vie / p.stats.vieMax;
  }
  return { x, journal, vie };
}

const TENUES: Record<string, IdObjet[]> = {
  a: ['chapeau', 'gabardine', 'burette', 'montre'], b: ['miroir', 'redingote', 'mouchettes', 'medaillon'], c: ['capuche', 'tablier', 'cle', 'alliance'],
};

/** Quelqu'un qui en est là de l'histoire. */
export function quelquUn({ nuits = 15, quartiers = 3, rang = 0, profondeur = 1, tenue = '-', perso = 'noctambre' as IdPerso, arme = 'lanterne' as IdArme } = {}): Sauvegarde {
  const s = sauvegardeVide();
  Object.assign(s, { nuits, lampes: nuits * 5, profondeur, profondeurMax: profondeur, perso, arme, acquis: IDS_QUARTIERS.slice(0, quartiers) });
  for (const id of IDS_TALENTS) s.talents[id] = Math.min(rang, TALENTS[id].prix.length);
  for (const id of TENUES[tenue[0]!] ?? []) {
    const grade = Number(tenue[1]) as Grade;
    s.malle[id][grade] = 1;
    s.portes[OBJETS[id].emplacement] = { id, grade };
  }
  return s;
}

if (process.argv[1]?.endsWith('expedition.ts')) {
  const [n = '12', style = 'moyen', debut = '1000', rang = '0', profondeur = '1', tenue = '-'] = process.argv.slice(2);
  const E = process.env;
  const mediane = (t: number[]): number => [...t].sort((a, b) => a - b)[Math.floor(t.length / 2)] ?? NaN;
  const tout: ReturnType<typeof jouerExpedition>[] = [];
  let lucioles = 0;
  let objets = 0;
  for (let i = 0; i < Number(n); i++) {
    const s = quelquUn({ nuits: Number(E.NUITS ?? 15), quartiers: Number(E.QUARTIERS ?? 3), rang: Number(rang), profondeur: Number(profondeur), tenue, perso: (E.PERSO ?? 'noctambre') as IdPerso, arme: (E.ARME ?? IDS_ARMES[i % 3]) as IdArme });
    const r = jouerExpedition(s, Number(debut) + i, style as Style);
    tout.push(r);
    lucioles += r.x.bilan.etincelles;
    objets += r.x.bilan.objets.length;
    if (E.DETAIL) {
      console.log(`${Number(debut) + i} ${arrivee(r.x) ? 'BOUT' : 'chute'} ${(r.x.bilan.temps / 60).toFixed(1)} min`);
      for (const j of r.journal) console.log(`   ${j.rang} ${j.genre.padEnd(8)} ${j.but.padEnd(8)} ${j.quartier.padEnd(8)} ${j.temps.toFixed(0).padStart(4)} s  vie ${(j.vie * 100).toFixed(0).padStart(3)} %  niveau ${j.niveaux}  ombres ${j.ombres}${j.gagne ? '' : '  TOMBÉ'}`);
    }
  }
  const bout = tout.filter((r) => arrivee(r.x));
  const temps = tout.reduce((a, r) => a + r.x.bilan.temps, 0) / 60;
  const chutes = [0, 1, 2, 3, 4, 5, 6].map((g) => tout.filter((r) => r.journal.at(-1)!.rang === g && !r.journal.at(-1)!.gagne).length);
  const parRang = [0, 1, 2, 3, 4, 6].map((g) => {
    const j = tout.flatMap((r) => r.journal).filter((k) => k.rang === g && k.temps > 0);
    return j.length ? `${g}: ${mediane(j.map((k) => k.temps)).toFixed(0)} s, vie ${(100 * j.reduce((a, k) => a + k.vie, 0) / j.length).toFixed(0)} %, ${(100 * j.filter((k) => k.gagne).length / j.length).toFixed(0)} % gagnées, niv ${mediane(j.map((k) => k.niveaux))}` : `${g}: –`;
  });
  const evo = bout.map((r) => IDS_ARMES.filter((id) => r.x.bagage!.niveaux[id] >= NIVEAU_EVOLUE).length);
  console.log(`${style} t${rang} d${profondeur} ${tenue} : ${bout.length}/${n} au bout (${Math.round((100 * bout.length) / Number(n))} %), ${mediane(tout.map((r) => r.x.bilan.temps / 60)).toFixed(1)} min (au bout ${mediane(bout.map((r) => r.x.bilan.temps / 60)).toFixed(1)}), chutes par rang ${chutes.join(' ')}, évolutions ${evo.length ? (evo.reduce((a, b) => a + b, 0) / evo.length).toFixed(1) : '–'}, lucioles/min ${(lucioles / temps).toFixed(0)}, objets/min ${(objets / temps).toFixed(2)}`);
  console.log(`   ${parRang.join('\n   ')}`);
  const parBut = ['ronde', 'escorte', 'siege', 'chasse', 'gardien'].map((b) => {
    const j = tout.flatMap((r) => r.journal).filter((k) => k.but === b);
    return j.length ? `${b} ${mediane(j.map((k) => k.temps)).toFixed(0)} s ${(100 * j.filter((k) => k.gagne).length / j.length).toFixed(0)} % (${j.length})` : '';
  });
  console.log(`   ${parBut.filter(Boolean).join(' | ')}`);
}
