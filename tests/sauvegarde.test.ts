import { describe, expect, it } from 'vitest';
import { armeOuverte, quartiersOuverts } from '../src/moteur/cite';
import { IDS_OBJETS, OBJETS, OBJETS_CONFIES } from '../src/donnees/objets';
import { decoder, ecrireCode, lireCode, reglagesDeBase, sauvegardeVide, VERSION, type Sauvegarde } from '../src/sauvegarde';

/** Ce qui se compare d'une version à l'autre ; la malle offerte se vérifie à part. */
const sansMalle = ({ malle: _m, portes: _p, ...s }: Sauvegarde) => s;

/** Avant la version 7, toutes les nuits se passaient aux Cendres ; avant la version 11, c'étaient toutes des rondes. */
const auxCendres = (nuits: number): Pick<Sauvegarde, 'rues' | 'but' | 'buts'> => ({
  rues: { ...sauvegardeVide().rues, cendres: { nuits, aubes: 0 } }, but: 'escorte', buts: { ...sauvegardeVide().buts, ronde: { nuits, aubes: 0 } },
});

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
    expect(sansMalle(s)).toEqual(sansMalle({ ...sauvegardeVide(), son: false, nuits: 5, avance: 16, ...auxCendres(5), record: 3, lampes: 3, etincelles: 20 }));
  });

  it('garde les réglages de l’étape précédente, et compte ses nuits en étincelles', () => {
    const s = decoder(JSON.stringify({ version: 3, son: false, nuits: 30, victoires: 4, record: 3, meilleurTemps: 91, indicesVus: ['cire'] }));
    expect(sansMalle(s)).toEqual(sansMalle({ ...sauvegardeVide(), son: false, nuits: 30, ...auxCendres(30), record: 3, indicesVus: ['cire'], lampes: 3, etincelles: 40 }));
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

  it('range les nuits déjà vécues aux Cendres, et n’ouvre que les quartiers gagnés', () => {
    const s = decoder(JSON.stringify({ version: 6, nuits: 9, victoires: 2, lampes: 21 }));
    expect(s.rues).toEqual({ ...sauvegardeVide().rues, cendres: { nuits: 9, aubes: 2 } });
    expect(s.quartier).toBe('cendres');
    expect(quartiersOuverts(s)).toEqual(['cendres', 'canaux']);
    expect(s.acquis).toEqual(['canaux']);
    const choisir = (quartier: string): string => decoder(JSON.stringify({ ...s, quartier })).quartier;
    expect(choisir('canaux')).toBe('canaux');
    expect(choisir('gare')).toBe('cendres');
    expect(choisir('nulle part')).toBe('cendres');
  });

  it('compte les nuits d’avant comme des rondes, et propose d’abord l’escorte', () => {
    const { but: _, buts: __, ...avant } = { ...sauvegardeVide(), nuits: 14, victoires: 5, lampes: 60 };
    avant.rues = { ...avant.rues, cendres: { nuits: 9, aubes: 4 }, canaux: { nuits: 5, aubes: 1 } };
    const s = decoder(JSON.stringify({ ...avant, version: 10 }));
    expect(s.but).toBe('escorte');
    expect(s.buts).toEqual({ ...sauvegardeVide().buts, ronde: { nuits: 14, aubes: 5 } });
    // trop tôt pour elle
    expect(decoder(JSON.stringify({ ...avant, version: 10, nuits: 0 })).but).toBe('ronde');
    // un but fermé, inconnu, ou des comptes impossibles
    const lire = (x: object): Sauvegarde => decoder(JSON.stringify({ ...sauvegardeVide(), ...x }));
    expect(lire({ nuits: 3, but: 'siege' }).but).toBe('ronde');
    expect(lire({ nuits: 30, but: 'promenade' }).but).toBe('ronde');
    expect(lire({ nuits: 30, but: 'chasse', buts: { chasse: { nuits: 4, aubes: 'x' }, promenade: { nuits: 2 } } })).toMatchObject({ but: 'chasse', buts: { ...sauvegardeVide().buts, chasse: { nuits: 4, aubes: 0 } } });
    expect(lire({ nuits: 30, buts: 7 }).buts).toEqual(sauvegardeVide().buts);
  });

  it('porte toujours la version courante', () => {
    expect(decoder('{"nuits":2}').version).toBe(VERSION);
  });
});

describe('les réglages', () => {
  it('arrivent avec leurs valeurs de base, et refusent les impossibles', () => {
    expect(decoder('{"version":5,"nuits":2}').reglages).toEqual(reglagesDeBase());
    const r = decoder(JSON.stringify({ version: VERSION, reglages: { musique: 0, effets: 7, calme: true, grandsTextes: 'oui' } })).reglages;
    expect(r).toEqual({ musique: 0, effets: 1, calme: true, grandsTextes: false, contours: false, leger: false });
  });
});

describe('le code de sauvegarde', () => {
  const pleine: Sauvegarde = {
    ...sauvegardeVide(), nuits: 12, lampes: 31, victoires: 3, etincelles: 77, monuments: ['pont'], talents: { ...sauvegardeVide().talents, coeur: 3 },
    malle: { ...sauvegardeVide().malle, montre: [2, 1, 0, 0] }, reglages: { ...reglagesDeBase(), musique: 0.2, calme: true },
  };

  it('rend la partie entière, sans emporter les réglages du téléphone', async () => {
    const code = await ecrireCode(pleine);
    expect(code).toMatch(/^LAMPE\.[zj]\.[\w-]+\.[a-z0-9]{7}$/);
    expect(code.length).toBeLessThan(900);
    expect(await lireCode(code)).toEqual({ ...pleine, reglages: reglagesDeBase() });
  });

  it('se relit entouré de texte et coupé par des retours à la ligne', async () => {
    const code = await ecrireCode(pleine);
    const coupe = `Ma partie :\n${code.replace(/(.{40})/g, '$1\n')}\n`;
    expect((await lireCode(coupe))?.lampes).toBe(31);
  });

  it('refuse un code abîmé, coupé ou inventé', async () => {
    const code = await ecrireCode(pleine);
    const milieu = Math.floor(code.length / 2);
    const change = code.slice(0, milieu) + (code[milieu] === 'A' ? 'B' : 'A') + code.slice(milieu + 1);
    for (const t of ['', 'bonjour', change, code.slice(0, -9), 'LAMPE.j.e30.0000000']) expect(await lireCode(t)).toBeNull();
  });
});
