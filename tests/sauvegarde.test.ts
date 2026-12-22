import { describe, expect, it } from 'vitest';
import { armeOuverte, decoder, sauvegardeVide, VERSION } from '../src/sauvegarde';

describe('la sauvegarde', () => {
  it('part de zéro sans rien, ou avec un texte abîmé', () => {
    for (const t of [null, '', '{', '42', 'null', '[]', '"x"']) expect(decoder(t)).toEqual(sauvegardeVide());
  });

  it('se relit telle quelle', () => {
    const s = { ...sauvegardeVide(), son: false, nuits: 4, victoires: 1, record: 3, meilleurTemps: 201.5, indicesVus: ['cire' as const], etincelles: 31, talents: { ...sauvegardeVide().talents, coeur: 2 }, lampes: 8, arme: 'cloche' as const, profondeurMax: 3, profondeur: 2 };
    expect(decoder(JSON.stringify(s))).toEqual(s);
  });

  it('écarte les valeurs impossibles', () => {
    const s = decoder(JSON.stringify({ version: VERSION, son: 'oui', nuits: -3, record: 'x', meilleurTemps: -1, indicesVus: ['cire', 'inconnu', 7] }));
    expect(s).toEqual({ ...sauvegardeVide(), indicesVus: ['cire'] });
  });

  it.each([1, 2])('fait relire les indices à qui a connu les règles de la version %i', (version) => {
    const s = decoder(JSON.stringify({ version, son: false, nuits: 5, victoires: 2, record: 3, meilleurTemps: 80, indicesVus: ['cire', 'coup'] }));
    expect(s).toEqual({ ...sauvegardeVide(), son: false, nuits: 5, record: 3, lampes: 3, etincelles: 20 });
  });

  it('garde les réglages de l’étape précédente, et compte ses nuits en étincelles', () => {
    const s = decoder(JSON.stringify({ version: 3, son: false, nuits: 30, victoires: 4, record: 3, meilleurTemps: 91, indicesVus: ['cire'] }));
    expect(s).toEqual({ ...sauvegardeVide(), son: false, nuits: 30, record: 3, indicesVus: ['cire'], lampes: 3, etincelles: 40 });
  });

  it('refuse les talents, armes et profondeurs impossibles', () => {
    const s = decoder(JSON.stringify({ version: VERSION, talents: { coeur: 99, poigne: -1, triche: 5 }, lampes: 2, arme: 'perche', profondeurMax: 2, profondeur: 9 }));
    expect(s.talents).toEqual({ ...sauvegardeVide().talents, coeur: 5 });
    expect(s.arme).toBe('lanterne');
    expect(s.profondeur).toBe(2);
  });

  it('ouvre les armes de départ au fil des lampes rallumées', () => {
    expect(armeOuverte('lanterne', 0)).toBe(true);
    expect(armeOuverte('encensoir', 2)).toBe(false);
    expect(armeOuverte('encensoir', 3)).toBe(true);
    expect(armeOuverte('phalenes', 999)).toBe(false); // ne se trouve qu'en chemin
  });

  it('porte toujours la version courante', () => {
    expect(decoder('{"nuits":2}').version).toBe(VERSION);
  });
});
