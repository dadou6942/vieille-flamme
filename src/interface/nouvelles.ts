import { ARMES } from '../donnees/armes';
import { BUTS } from '../donnees/buts';
import { CARNET } from '../donnees/carnet';
import { HABITANTS } from '../donnees/cite';
import { etoile } from '../donnees/etoiles';
import { OBJETS } from '../donnees/objets';
import { QUARTIERS } from '../donnees/quartier';
import { TEXTES } from '../donnees/textes';
import type { Gains } from './interface';

/** Ce qui s'est ajouté au ciel et au carnet, sans noyer le reste. */
export function direTrouvailles({ etoiles, pages }: Pick<Gains, 'etoiles' | 'pages'>): string[] {
  const { ciel, carnet } = TEXTES;
  return [
    ...(etoiles.length > 1 ? [ciel.neuves(etoiles.length)] : etoiles.map((i) => ciel.neuve(etoile(i).nom))),
    ...(pages.length > 1 ? [carnet.neuves(pages.length)] : pages.map((k) => carnet.neuve(CARNET.find((p) => p.type === k)!.nom))),
  ];
}

export type Nouvelles = Pick<Gains, 'retours' | 'armes' | 'quartiers' | 'buts' | 'etoiles' | 'pages'> & Partial<Pick<Gains, 'gages' | 'profondeur'>>;

/** Ce qu'une nuit vient de changer dans la ville, une phrase pour chaque chose. */
export const direNouvelles = (g: Nouvelles): string[] => [
  ...g.retours.map((id) => TEXTES.cite.rentre(HABITANTS[id].nom, HABITANTS[id].metier)),
  ...g.armes.map((id) => TEXTES.debloquee(ARMES[id].nom)),
  ...(g.gages?.length ? [TEXTES.gage(g.gages.map((id) => OBJETS[id].nom))] : []),
  ...g.quartiers.map((id) => TEXTES.ou.ouvert(QUARTIERS[id].nom)),
  ...g.buts.map((id) => TEXTES.quoi.ouvert(BUTS[id].nom)),
  ...(g.profondeur ? [TEXTES.profondeurOuverte] : []),
  ...direTrouvailles(g),
];
