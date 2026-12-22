import { describe, expect, it } from 'vitest';
import { decoder, sauvegardeVide, VERSION } from '../src/sauvegarde';

describe('la sauvegarde', () => {
  it('part de zéro sans rien, ou avec un texte abîmé', () => {
    for (const t of [null, '', '{', '42', 'null', '[]', '"x"']) expect(decoder(t)).toEqual(sauvegardeVide());
  });

  it('se relit telle quelle', () => {
    const s = { ...sauvegardeVide(), son: false, nuits: 4, victoires: 1, record: 3, meilleurTemps: 201.5, indicesVus: ['yeux' as const] };
    expect(decoder(JSON.stringify(s))).toEqual(s);
  });

  it('écarte les valeurs impossibles', () => {
    const s = decoder(JSON.stringify({ version: 1, son: 'oui', nuits: -3, record: 'x', meilleurTemps: -1, indicesVus: ['yeux', 'inconnu', 7] }));
    expect(s).toEqual({ ...sauvegardeVide(), indicesVus: ['yeux'] });
  });

  it('porte toujours la version courante', () => {
    expect(decoder('{"nuits":2}').version).toBe(VERSION);
  });
});
