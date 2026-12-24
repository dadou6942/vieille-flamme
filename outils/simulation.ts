/**
 * Joue des nuits sans affichage pour régler l'équilibrage.
 * Usage : npm run equilibrage [nuits par style] [style] [première graine] [arme de départ] [rang de tous les talents] [profondeur] [tenue] [présage]
 * La tenue : une lettre (a, b ou c) et un grade de 0 à 3, par exemple a1 ; « - » pour rien.
 * Pour aller vite, lancer un processus par style.
 */
import { IDS_ARMES, NIVEAU_EVOLUE, type IdArme } from '../src/donnees/armes';
import type { IdBut } from '../src/donnees/buts';
import type { BilanNuit } from '../src/donnees/cite';
import type { IdObjet, Grade, Piece } from '../src/donnees/objets';
import type { IdLieu } from '../src/donnees/quartier';
import type { IdPresage } from '../src/donnees/presages';
import { etoile, NOMBRE_ETOILES } from '../src/donnees/etoiles';
import { IDS_TALENTS, TALENTS, type RangsTalents } from '../src/donnees/talents';
import { sauvegardeVide } from '../src/sauvegarde';
import { Partie, PAS } from '../src/moteur/partie';
import type { Entree } from '../src/moteur/types';
import { choisirCarte, Pilote, REACTION, voir, type Style } from './pilote';

const N = Number(process.argv[2] ?? 12);
const STYLES: Style[] = process.argv[3] ? [process.argv[3] as Style] : ['novice', 'promeneur', 'curieux', 'moyen', 'presse', 'fuyard', 'immobile', 'campeur'];
const DEBUT = Number(process.argv[4] ?? 1000);
const arme = (process.argv[5] ?? 'lanterne') as IdArme;
const rang = Number(process.argv[6] ?? 0);
const profondeur = Number(process.argv[7] ?? 1);
const TENUES: Record<string, IdObjet[]> = {
  a: ['chapeau', 'gabardine', 'burette', 'montre'], b: ['miroir', 'redingote', 'mouchettes', 'medaillon'], c: ['capuche', 'tablier', 'cle', 'alliance'],
};
const tenue = process.argv[8] ?? '-';
const pieces: Piece[] = (TENUES[tenue[0]!] ?? []).map((id) => ({ id, grade: Number(tenue[1]) as Grade }));
const presage = (process.argv[9] ?? null) as IdPresage | null;
/** Nuits déjà vécues (variable NUITS) : 0 pour la toute première, sans rien de nouveau. */
const nuits = Number(process.env.NUITS ?? 0);
/** Le quartier où l'on descend (variable QUARTIER). */
const quartier = (process.env.QUARTIER ?? 'cendres') as IdLieu;
/** Ce que la nuit demande (variable BUT), dès la deuxième : ronde, escorte, siege ou chasse. */
const but = (process.env.BUT ?? 'ronde') as IdBut;
/** Verres posés au vitrail (variable VITRAIL, de 0 à 25), et nuit blanche après l'aube (variable BLANCHE). */
const vitrail = Array.from({ length: Number(process.env.VITRAIL ?? 0) }, (_, i) => i);
const rester = process.env.BLANCHE !== undefined;
const LIMITE = 780;

const talents = Object.fromEntries(IDS_TALENTS.map((id) => [id, Math.min(rang, TALENTS[id].prix.length)])) as RangsTalents;
const mediane = (t: number[]): number => [...t].sort((a, b) => a - b)[Math.floor(t.length / 2)] ?? NaN;
const moy = (t: number[]): number => t.reduce((a, b) => a + b, 0) / t.length;
const f = (v: number, l = 6): string => (Number.isFinite(v) ? v.toFixed(0) : '–').padStart(l);

if (!process.argv[3]) console.log('style      aubes %  durée(v) durée(d) niveau ombres  vie% lampes   max étinc. évo | combat (s, vie du Veilleur restante si perdu) | vie perdue par lampe tenue');
for (const style of STYLES) {
  const s = { v: [] as number[], d: [] as number[], niveau: [] as number[], ombres: [] as number[], vie: [] as number[], lampes: [] as number[], max: [] as number[], etinc: [] as number[], combat: [] as number[], reste: [] as number[], arrivee: [] as number[], evo: [] as number[], bilan: [] as BilanNuit[], blanche: [] as number[], perte: [[], [], [], [], []] as number[][] };
  for (let n = 0; n < N; n++) {
    const p = new Partie(DEBUT + n, { arme, talents, profondeur, pieces, presage, nuits, quartier, vitrail, but });
    const pilote = new Pilote(style, n, p.quartier);
    let entree: Entree = { x: 0, y: 0 };
    let somme = 0;
    let pas = 0;
    let max = 0;
    let subi = 0; // vie perdue dans le cercle du réverbère en cours
    let arrivee = 0;
    while (p.temps < LIMITE && p.phase !== 'defaite' && p.phase !== 'victoire') {
      if (p.phase === 'choix') {
        if (p.offrande === 'marchand') p.refuser();
        else p.choisir(choisirCarte(p, style));
      }
      if (pas % REACTION[style] === 0) entree = pilote.decider(voir(p));
      p.avancer(PAS, entree);
      somme += Math.max(0, p.vie) / p.stats.vieMax;
      max = Math.max(max, p.ennemis.length);
      pas++;
      for (const e of p.relever()) {
        if (e.type === 'touche' && p.reverberes.some((r) => r.enCours)) subi += e.perte;
        if (e.type === 'gardien' && e.ennemi !== 'mere') arrivee = p.temps;
        if (e.type === 'allume') {
          s.perte[p.nbAllumes - 1]!.push(subi);
          subi = 0;
        }
      }
    }
    const gagne = p.phase === 'victoire';
    (gagne ? s.v : s.d).push(p.temps);
    if (arrivee) {
      s.arrivee.push(arrivee);
      if (gagne) s.combat.push(p.temps - arrivee);
      else s.reste.push((100 * p.gardien!.e.vie) / p.gardien!.e.vieMax);
    }
    s.bilan.push(p.nuit);
    s.niveau.push(p.niveau);
    s.ombres.push(p.bilan.ombres);
    s.vie.push((100 * somme) / pas);
    s.lampes.push(p.nbAllumes);
    s.max.push(max);
    s.etinc.push(p.etincelles);
    if (rester && p.rester()) {
      while (p.phase !== 'defaite' && p.blanche! < 480) {
        if (p.phase === 'choix') {
          if (p.offrande === 'marchand') p.refuser();
          else p.choisir(choisirCarte(p, style));
        }
        if (pas++ % REACTION[style] === 0) entree = pilote.decider(voir(p));
        p.avancer(PAS, entree);
        p.relever();
      }
      s.blanche.push(p.blanche!);
    }
    s.evo.push(IDS_ARMES.filter((id) => p.niveaux[id] === NIVEAU_EVOLUE).length);
  }
  console.log(`${`${style}/${arme}${rang || ''}${profondeur > 1 ? ` n${profondeur}` : ''}${tenue === '-' ? '' : ` ${tenue}`}${presage ? ` ${presage}` : ''}`.padEnd(27)}${f((100 * s.v.length) / N, 4)} % ${f(mediane(s.v))} s ${f(mediane(s.d))} s ${f(moy(s.niveau), 5)} ${f(mediane(s.ombres))} ${f(moy(s.vie), 5)} ${moy(s.lampes).toFixed(1).padStart(6)} ${f(moy(s.max), 5)} ${f(moy(s.etinc), 5)} ${moy(s.evo).toFixed(1).padStart(4)} | arrivée ${f(mediane(s.arrivee), 4)} s, combat ${f(mediane(s.combat), 4)} s, reste ${s.reste.map((x) => x.toFixed(0)).join(' ') || '–'} | ${s.perte.map((t) => (t.length ? moy(t).toFixed(0) : '–')).join(' / ')}`);
  const parNuit = (cle: 'cire' | 'veuves' | 'anciens' | 'fioles' | 'coffrets'): string => moy(s.bilan.map((b) => b[cle])).toFixed(cle === 'cire' ? 0 : 1);
  console.log(`   par nuit : cire ${parNuit('cire')}, veuves ${parNuit('veuves')}, anciens ${parNuit('anciens')}, fioles ${parNuit('fioles')}, coffrets ${parNuit('coffrets')}, vie jamais sous 25 % : ${s.bilan.filter((b) => b.vieMin >= 0.25).length}/${N}`);
  if (rester) console.log(`   nuit blanche : ${s.blanche.map((t) => t.toFixed(0)).join(' ')} s`);
  const vide = sauvegardeVide();
  const gagnees = Array.from({ length: NOMBRE_ETOILES }, (_, i) => [etoile(i).nom, s.bilan.filter((b) => etoile(i).faite(vide, b)).length] as const).filter(([, n]) => n);
  console.log(`   étoiles : ${gagnees.map(([nom, n]) => `${nom} ${n}`).join(', ') || '–'}`);
}
