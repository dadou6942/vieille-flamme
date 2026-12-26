/**
 * Enchaîne des nuits avec la même sauvegarde, comme un vrai joueur : il porte ce qu'il a de mieux, fond ce qu'il peut,
 * achète le talent le moins cher, reçoit les dons, change de but et descend d'une nuit après chaque aube.
 * Usage : npx tsx outils/carriere.ts [style] [nuits] [première graine]
 */
import { IDS_HABITANTS, MONUMENTS } from '../src/donnees/cite';
import { GRADES, IDS_OBJETS, OBJETS } from '../src/donnees/objets';
import { IDS_TALENTS, prixTalent } from '../src/donnees/talents';
import { Alea } from '../src/moteur/alea';
import { ajouter, armesOuvertes, butDe, compterNuit, decouvertes, estPorte, fondre, fontesPossibles, monumentsPrets, prixComplement, porter, portes, remettre, saluer, tournerBut, trouvailles } from '../src/moteur/cite';
import { Partie, PAS } from '../src/moteur/partie';
import { sauvegardeVide } from '../src/sauvegarde';
import { choisirCarte, Pilote, REACTION, voir, type Style } from './pilote';

const style = (process.argv[2] ?? 'curieux') as Style;
const nuits = Number(process.argv[3] ?? 20);
const debut = Number(process.argv[4] ?? 1);
const s = sauvegardeVide();
let minutes = 0;

for (let n = 1; n <= nuits; n++) {
  const profondeur = s.profondeur;
  const armes = armesOuvertes(s);
  const p = new Partie(debut * 100 + n, { arme: armes[n % armes.length], talents: s.talents, profondeur, pieces: portes(s), nuits: s.nuits, decouvertes: decouvertes(s), but: butDe(s) });
  const pilote = new Pilote(style, n);
  let entree = { x: 0, y: 0 };
  for (let i = 0; p.temps < 780 && p.phase !== 'defaite' && p.phase !== 'victoire'; i++) {
    if (p.phase === 'choix') {
      if (p.offrande === 'marchand') p.refuser();
      else p.choisir(choisirCarte(p, style));
      continue;
    }
    if (i % REACTION[style] === 0) entree = pilote.decider(voir(p));
    p.avancer(PAS, entree);
    p.relever();
  }
  minutes += p.temps / 60;
  const aube = p.phase === 'victoire';
  const dits: string[] = [];
  compterNuit(s, p.nuit);
  const objets = trouvailles(new Alea(debut * 1000 + n), p.nuit, s);
  s.nuits++;
  tournerBut(s, p.nuit.but, aube);
  s.lampes += p.nbAllumes;
  s.etincelles += p.etincelles;
  for (const o of objets) ajouter(s, o);
  if (aube && profondeur === s.profondeurMax) s.profondeur = ++s.profondeurMax;
  else if (!aube && profondeur > 1) s.profondeur--; // il reprend confiance un cran plus haut
  else s.profondeur = Math.min(s.profondeurMax, profondeur + 1);
  for (const id of monumentsPrets(s)) if (saluer(s, id)) dits.push(MONUMENTS[id].nom);
  for (let f = fontesPossibles(s)[0]; f; f = fontesPossibles(s)[0]) fondre(s, f);
  for (const id of IDS_HABITANTS) if (remettre(s, id)) dits.push(`${id} ${s.habitants[id].etape}/4`);
  for (const id of IDS_OBJETS) s.malle[id].forEach((k, g) => {
    const porte = s.portes[OBJETS[id].emplacement];
    if (k && (!porte || g > porte.grade)) porter(s, { id, grade: g as 0 });
  });
  for (;;) {
    const id = IDS_TALENTS.filter((t) => prixTalent(t, s.talents) !== null).sort((a, b) => prixTalent(a, s.talents)! - prixTalent(b, s.talents)!)[0];
    if (!id || prixTalent(id, s.talents)! > s.etincelles) break;
    s.etincelles -= prixTalent(id, s.talents)!;
    s.talents[id]++;
  }
  // l'atelier d'abord, puis ce qu'il reste chez le fondeur, le plus haut grade en premier
  if (IDS_TALENTS.every((t) => (prixTalent(t, s.talents) ?? Infinity) > 90)) {
    for (const grade of [2, 1, 0] as const) for (const id of IDS_OBJETS) if (prixComplement(s, { id, grade }) !== null && estPorte(s, { id, grade })) fondre(s, { id, grade });
  }
  const rangs = IDS_TALENTS.reduce((a, id) => a + s.talents[id], 0);
  console.log(`${style} ${String(n).padStart(2)} | ${p.nuit.but.padEnd(7)} ${profondeur} ${aube ? 'AUBE' : `${p.nbAllumes}/5 `} ${(p.temps / 60).toFixed(1)} min | ${String(objets.length).padStart(2)} objets | porte ${portes(s).map((q) => GRADES[q.grade][0]).join('').padEnd(4)} | talents ${String(rangs).padStart(2)} | lampes ${String(s.lampes).padStart(3)} | ${Math.round(minutes)} min | ✦${s.etincelles} | ${dits.join(', ')}`);
}
