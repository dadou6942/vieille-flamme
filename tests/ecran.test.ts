import { expect, test } from 'vitest';
import { manque } from '../src/ecran';

test('la bande qu’iOS oublie en bas est reconnue, et elle seule', () => {
  expect(manque(true, 393, 793, 852, 59)).toBe(59); // iPhone 15 Pro, jeu installé : il manque la barre d'état
  expect(manque(true, 402, 812, 874, 62)).toBe(62);
  expect(manque(true, 393, 852, 852, 59)).toBe(0); // la page couvre déjà tout l'écran
  expect(manque(true, 393, 793, 852, 0)).toBe(0); // la barre d'état a sa propre place
  expect(manque(true, 852, 393, 852, 0)).toBe(0); // couché
  expect(manque(false, 393, 659, 852, 0)).toBe(0); // dans Safari, ce sont ses barres
  expect(manque(true, 393, 500, 852, 59)).toBe(0); // un clavier ouvert
});
