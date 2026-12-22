import { describe, expect, it } from 'vitest';
import { armeOuverte } from '../src/moteur/cite';
import { IDS_OBJETS, OBJETS, OBJETS_CONFIES } from '../src/donnees/objets';
import { decoder, sauvegardeVide, VERSION, type Sauvegarde } from '../src/sauvegarde';

/** Ce qui se compare d'une version à l'autre ; la malle offerte se vérifie à part. */
const sansMalle = ({ malle: _m, portes: _p, ...s }: Sauvegarde) => s;

describe('la sauvegarde', () => {
  it('part de zéro sans rien, ou avec un texte abîmé', () => {
    for (const t of [null, '', '{', '42', 'null', '[]', '"x"']) expect(decoder(t)).toEqual(sauvegardeVide());
  });

  it('se relit telle quelle', () => {
    const s: Sauvegarde = {
      ...sauvegardeVide(), malle: { ...sauvegardeVide().malle, montre: [2, 1, 0, 0] }, portes: { ...sauvegardeVide().portes, souvenir: { id: 'montre', grade: 1 } },
      habitants: { ...sauvegardeVide().habitants, ciriere: { etape: 1, progres: 4, vu: true } }, monuments: ['pont'], presage: 'ailes', son: false, nuits: 4, victoires: 1, record: 3, meilleurTemps: 201.5, indicesVus: ['cire' as const], etincelles: 31, talents: { ...sauvegardeVide().talents, coeur: 2 }, lampes: 18, arme: 'cloche' as const, profondeurMax: 3, profondeur: 2 };
    expect(decoder(JSON.stringify(s))).toEqual(s);
  });

  it('écarte les valeurs impossibles', () => {
    const s = decoder(JSON.stringify({ version: VERSION, son: 'oui', nuits: -3, record: 'x', meilleurTemps: -1, indicesVus: ['cire', 'inconnu', 7] }));
    expect(s).toEqual({ ...sauvegardeVide(), indicesVus: ['cire'] });
  });

  it.each([1, 2])('fait relire les indices à qui a connu les règles de la version %i', (version) => {
    const s = decoder(JSON.stringify({ version, son: false, nuits: 5, victoires: 2, record: 3, meilleurTemps: 80, indicesVus: ['cire', 'coup'] }));
    expect(sansMalle(s)).toEqual(sansMalle({ ...sauvegardeVide(), son: false, nuits: 5, record: 3, lampes: 3, etincelles: 20 }));
  });

  it('garde les réglages de l’étape précédente, et compte ses nuits en étincelles', () => {
    const s = decoder(JSON.stringify({ version: 3, son: false, nuits: 30, victoires: 4, record: 3, meilleurTemps: 91, indicesVus: ['cire'] }));
    expect(sansMalle(s)).toEqual(sansMalle({ ...sauvegardeVide(), son: false, nuits: 30, record: 3, indicesVus: ['cire'], lampes: 3, etincelles: 40 }));
  });

  it('refuse les talents, armes et profondeurs impossibles', () => {
    const s = decoder(JSON.stringify({ version: VERSION, talents: { coeur: 99, poigne: -1, triche: 5 }, lampes: 2, arme: 'perche', profondeurMax: 2, profondeur: 9 }));
    expect(s.talents).toEqual({ ...sauvegardeVide().talents, coeur: 5 });
    expect(s.arme).toBe('lanterne');
    expect(s.profondeur).toBe(2);
  });

  it('ouvre les armes de départ au fil des lampes rallumées', () => {
    const avec = (lampes: number): Sauvegarde => ({ ...sauvegardeVide(), lampes });
    expect(armeOuverte('lanterne', avec(0))).toBe(true);
    expect(armeOuverte('encensoir', avec(2))).toBe(false);
    expect(armeOuverte('encensoir', avec(3))).toBe(true);
    expect(armeOuverte('phalenes', avec(999))).toBe(false); // il faut qu'on te la confie
  });

  it('donne à qui revient de l’étape précédente un objet par nuit déjà jouée', () => {
    const venir = (nuits: number): Sauvegarde => decoder(JSON.stringify({ version: 4, nuits, lampes: 20, etincelles: 12, arme: 'cloche', profondeurMax: 3, talents: { coeur: 2 } }));
    const deux = venir(2);
    expect(Object.values(deux.portes).filter(Boolean)).toHaveLength(2);
    expect(deux).toMatchObject({ lampes: 20, etincelles: 12, arme: 'cloche', profondeurMax: 3, talents: { coeur: 2 } });
    const beaucoup = venir(40);
    expect(Object.values(beaucoup.portes).every((p) => p?.grade === 0)).toBe(true);
    for (const id of IDS_OBJETS) expect(beaucoup.malle[id], OBJETS[id].nom).toEqual([OBJETS_CONFIES.includes(id) ? 0 : 1, 0, 0, 0]);
  });

  it('refuse ce qu’on ne peut pas porter, ni avoir reçu', () => {
    const s = decoder(JSON.stringify({
      version: VERSION, lampes: 3, malle: { chapeau: [1, -2, 'x', 0], triche: [9, 9, 9, 9], montre: 7 },
      portes: { coiffe: { id: 'chapeau', grade: 3 }, habit: { id: 'chapeau', grade: 0 }, souvenir: 'montre' },
      habitants: { ciriere: { etape: 99, progres: 1e9, vu: 'oui' }, voleur: {} }, monuments: ['pont', 'pont', 'donjon'], presage: 'ailes',
    }));
    expect(s.malle).toEqual({ ...sauvegardeVide().malle, chapeau: [1, 0, 0, 0] });
    expect(s.portes).toEqual(sauvegardeVide().portes);
    expect(s.habitants.ciriere).toEqual({ etape: 4, progres: 0, vu: false });
    expect(s.monuments).toEqual(['pont']);
    expect(s.presage).toBeNull(); // la veuve du guet n'est pas rentrée
  });

  it('porte toujours la version courante', () => {
    expect(decoder('{"nuits":2}').version).toBe(VERSION);
  });
});
