/**
 * Joue des nuits sans affichage pour régler l'équilibrage.
 * Usage : npm run equilibrage [nuits par style] [style] [première graine]
 * Pour aller vite, lancer un processus par style.
 */
import { Partie, PAS } from '../src/moteur/partie';
import type { Entree } from '../src/moteur/types';
import { Pilote, REACTION, voir, type Style } from './pilote';

const N = Number(process.argv[2] ?? 40);
const STYLES: Style[] = process.argv[3] ? [process.argv[3] as Style] : ['novice', 'promeneur', 'curieux', 'moyen', 'presse', 'fuyard', 'immobile', 'campeur'];
const DEBUT = Number(process.argv[4] ?? 1000);
const LIMITE = 420;

const mediane = (t: number[]): number => [...t].sort((a, b) => a - b)[Math.floor(t.length / 2)] ?? NaN;
const moy = (t: number[]): number => t.reduce((a, b) => a + b, 0) / t.length;
const f = (v: number, l = 8): string => (Number.isFinite(v) ? v.toFixed(0) : '–').padStart(l);

if (!process.argv[3]) console.log('style     gagnées %  durée(v)  durée(d)  niveau  ombres  vie moy.  lampes  max  sans bouger  vie perdue par lampe tenue');
for (const style of STYLES) {
  const s = { v: [] as number[], d: [] as number[], niveau: [] as number[], ombres: [] as number[], vie: [] as number[], lampes: [] as number[], max: [] as number[], tenu: [] as number[], perte: [[], [], []] as number[][] };
  for (let n = 0; n < N; n++) {
    const p = new Partie(DEBUT + n);
    const pilote = new Pilote(style, n);
    let entree: Entree = { x: 0, y: 0 };
    let somme = 0;
    let pas = 0;
    let max = 0;
    let arret = 0; // instant du dernier mouvement
    let subi = 0; // vie perdue dans le cercle du réverbère en cours
    while (p.temps < LIMITE && p.phase !== 'defaite' && p.phase !== 'victoire') {
      if (p.phase === 'choix') p.choisir(p.choix[0]!);
      if (pas % REACTION[style] === 0) entree = pilote.decider(voir(p));
      if (entree.x || entree.y) arret = p.temps;
      p.avancer(PAS, entree);
      somme += Math.max(0, p.vie) / p.stats.vieMax;
      max = Math.max(max, p.ennemis.length);
      pas++;
      for (const e of p.relever()) {
        if (e.type === 'touche' && p.reverberes.some((r) => r.enCours)) subi += e.perte;
        if (e.type === 'allume') {
          s.perte[p.nbAllumes - 1]!.push(subi);
          subi = 0;
        }
      }
    }
    (p.phase === 'victoire' ? s.v : s.d).push(p.temps);
    s.niveau.push(p.niveau);
    s.ombres.push(p.bilan.ombres);
    s.vie.push((100 * somme) / pas);
    s.lampes.push(p.nbAllumes);
    s.max.push(max);
    s.tenu.push(p.temps - arret);
  }
  console.log(`${style.padEnd(9)} ${f((100 * s.v.length) / N, 6)} % ${f(mediane(s.v))} s ${f(mediane(s.d))} s ${f(moy(s.niveau), 6)} ${f(mediane(s.ombres))} ${f(moy(s.vie))} ${moy(s.lampes).toFixed(1).padStart(8)} ${f(moy(s.max), 5)} ${f(mediane(s.tenu), 5)} s (max ${Math.max(...s.tenu).toFixed(0)})   ${s.perte.map((t) => (t.length ? moy(t).toFixed(0) : '–')).join(' / ')}`);
}
