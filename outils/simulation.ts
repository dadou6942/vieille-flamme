/**
 * Joue des centaines de nuits sans affichage pour régler l'équilibrage.
 * Usage : npm run equilibrage [nuits par style] [style] [première graine]
 * Pour aller vite, lancer un processus par style.
 */
import { Partie, PAS } from '../src/moteur/partie';
import { Pilote, type Style, type Vue } from './pilote';

const N = Number(process.argv[2] ?? 60);
const STYLES: Style[] = process.argv[3] ? [process.argv[3] as Style] : ['presse', 'moyen', 'prudent', 'fuyard', 'immobile'];
const LIMITE = 420;
const DEBUT = Number(process.argv[4] ?? 1000);

/** Un humain ne réagit pas à 60 Hz : le pilote décide 7 fois par seconde. */
const REACTION = 9;

const vue = (p: Partie): Vue => ({
  x: p.joueur.x, y: p.joueur.y, flamme: p.flamme, flammeMax: p.stats.flammeMax,
  ennemis: p.ennemis, cires: p.cires, reverberes: p.reverberes,
});

const mediane = (t: number[]): number => [...t].sort((a, b) => a - b)[Math.floor(t.length / 2)] ?? NaN;
const f = (v: number): string => (Number.isFinite(v) ? v.toFixed(0) : '–').padStart(6);

if (!process.argv[3]) console.log('style      victoires  durée(v)  durée(d)  niveau  ombres  flamme moy.  basse  <30 %  lampes  ennemis max');
for (const style of STYLES) {
  const victoires: number[] = [];
  const defaites: number[] = [];
  const s = { niveau: [] as number[], ombres: [] as number[], moyenne: [] as number[], basse: [] as number[], sombre: [] as number[], lampes: [] as number[], max: [] as number[] };
  for (let n = 0; n < N; n++) {
    const p = new Partie(DEBUT + n);
    const pilote = new Pilote(style);
    let dir = { x: 0, y: 0 };
    let somme = 0;
    let sombre = 0;
    let pas = 0;
    let max = 0;
    while (p.temps < LIMITE && p.phase !== 'defaite' && p.phase !== 'victoire') {
      if (p.phase === 'choix') p.choisir(p.choix[0]!);
      if (pas % REACTION === 0) dir = pilote.decider(vue(p));
      p.avancer(PAS, dir);
      somme += p.flamme;
      if (p.flamme < 30) sombre++;
      max = Math.max(max, p.ennemis.length);
      pas++;
      p.relever();
    }
    if (p.phase === 'victoire') victoires.push(p.temps);
    else defaites.push(p.temps);
    s.niveau.push(p.niveau);
    s.ombres.push(p.bilan.ombres);
    s.moyenne.push(somme / pas);
    s.basse.push(p.bilan.flammeBasse);
    s.sombre.push((100 * sombre) / pas);
    s.lampes.push(p.nbAllumes);
    s.max.push(max);
  }
  const moy = (t: number[]): number => t.reduce((a, b) => a + b, 0) / t.length;
  console.log(
    `${style.padEnd(10)} ${f((100 * victoires.length) / N)} %  ${f(mediane(victoires))} s  ${f(mediane(defaites))} s ${f(moy(s.niveau))}  ${f(mediane(s.ombres))}       ${f(moy(s.moyenne))} ${f(moy(s.basse))} ${f(moy(s.sombre))}  ${moy(s.lampes).toFixed(1).padStart(6)}  ${f(moy(s.max))}`,
  );
}
