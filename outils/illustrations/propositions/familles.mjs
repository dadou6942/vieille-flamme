// Les trois familles proposées pour les cinq habitants et Lou, et de quoi les poser dans le jeu.
import { RUE } from '../dessins.mjs';
import { poser } from './base.mjs';
import { MASQUES } from './masques.mjs';
import { DANS_L_OMBRE } from './ombre.mjs';
import { DE_PROFIL } from './profil.mjs';

export const FAMILLES = { A: DANS_L_OMBRE, B: MASQUES, C: DE_PROFIL };
/** Les noms de la page de choix, et ceux du code. */
export const HABITANTS = { alice: 'ciriere', hugo: 'fondeur', rose: 'veuve', lila: 'actrice', jules: 'astronome' };
/** Une coiffe absente : un point invisible, pour que le morceau existe. */
const RIEN = [{ d: ['M31.99 31.99h.02v.02h-.02z'], m: 'noir', f: 'plat', o: 0.01 }];
const sansSource = (pieces = []) => (pieces ?? []).filter((p) => !p.source);

const pieds = ({ robe, large, pied }) => {
  if (pied === 'lou') return [...poser(RUE.r_louPied, 1, 1, 0), ...poser(RUE.r_louPied, 1, 11.5, 0)];
  if (robe) return [];
  const [arriere, avant] = large ? [-1, 16] : [0.5, 13];
  return [...poser(RUE.r_botte, 1, arriere, 0), ...poser(RUE.r_botte, 1, avant, 0)];
};
/** Le personnage d'un seul tenant, pour le regarder en grand. */
export const dunBloc = (d) => {
  const { p, x, y, l } = d.lampe;
  return [...d.corps.filter((q) => q.source), ...pieds(d), ...sansSource(d.corps), ...sansSource(d.tete), ...sansSource(d.coiffe), ...poser(p, l / 64, x - l / 2, y - l / 2), ...sansSource(d.bras)];
};
/** Les morceaux de la rue, sous les noms de `dessins.mjs`. */
export const morceaux = (f) => {
  const R = {};
  for (const [nom, id] of Object.entries(HABITANTS)) {
    const d = FAMILLES[f][nom + f];
    Object.assign(R, { [`r_${id}Corps`]: d.corps, [`r_${id}Tete`]: d.tete, [`r_${id}Coiffe`]: d.coiffe ?? RIEN, [`r_${id}Bras`]: d.bras, [`r_${id}Lampe`]: d.lampe.p });
  }
  const lou = FAMILLES[f]['lou' + f];
  return Object.assign(R, { r_louCorps: lou.corps, r_louTete: lou.tete, r_louBonnet: lou.coiffe ?? RIEN, r_louBras: lou.bras });
};
