import type { IdLieu } from '../donnees/quartier';
import type { Climat } from './gl/moteur';

/** L'air de chaque quartier : sa brume, l'eau sur ses pierres, la teinte de ses ombres et de ses clairs. */
export const CLIMATS: Record<IdLieu, Climat> = {
  cendres: { brume: 0.34, teinteBrume: [0.62, 0.6, 0.86], mouille: 0.55, ombres: [0.012, 0.004, 0.04], clairs: [0.03, 0.01, -0.03] },
  canaux: { brume: 0.42, teinteBrume: [0.5, 0.78, 0.84], mouille: 1, ombres: [-0.004, 0.014, 0.034], clairs: [0.03, 0.012, -0.03] },
  gare: { brume: 0.4, teinteBrume: [0.7, 0.58, 0.82], mouille: 0.4, ombres: [0.022, 0.002, 0.034], clairs: [0.034, 0.008, -0.03] },
  cloches: { brume: 0.5, teinteBrume: [0.56, 0.78, 0.74], mouille: 0.35, ombres: [-0.002, 0.014, 0.026], clairs: [0.03, 0.014, -0.034] },
  jardins: { brume: 0.34, teinteBrume: [0.74, 0.64, 0.86], mouille: 0.5, ombres: [0.02, 0.002, 0.036], clairs: [0.034, 0.01, -0.024] },
  place: { brume: 0.4, teinteBrume: [0.64, 0.62, 0.9], mouille: 0.8, ombres: [0.014, 0.004, 0.044], clairs: [0.036, 0.012, -0.03] },
};

/** La ville vue du quai : ni brume ni pierre mouillée, le tableau fait tout. */
export const CLIMAT_VILLE: Climat = { brume: 0, teinteBrume: [0.6, 0.6, 0.9], mouille: 0, ombres: [0.01, 0.004, 0.03], clairs: [0.03, 0.01, -0.02] };
