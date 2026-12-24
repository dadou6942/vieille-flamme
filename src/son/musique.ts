import { COMBAT, majeur, PHRASES, TEMPO, type Mesure } from '../donnees/musique';

/** Ce que joue la boîte : l'air de la cité, celui de la rue, le combat, l'aube, ou rien. */
export type Air = 'seuil' | 'nuit' | 'combat' | 'aube' | 'rien';

export interface Humeur {
  /** Réverbères allumés : chacun rend une voix à l'air. */
  lampes: number;
  /** On tient une lampe : l'air se presse. */
  tenue: boolean;
  /** Phase du gardien (1 à 3). */
  phase: number;
  /** 0 → 1 : la vie s'en va, la boîte se dérègle. */
  mal: number;
  /** Pendant une pause ou un choix, l'air s'entend de derrière une porte. */
  loin: boolean;
}

const hz = (n: number): number => 440 * 2 ** ((n - 69) / 12);
/** On écrit les notes un peu à l'avance (s) : l'air ne tremble pas quand une image tarde. */
const AVANCE = 0.32;

/** Ce qui se calcule avant le premier son : une dent aiguë, une grave (les autres notes s'en déduisent), et du souffle. */
export interface Matieres { taux: number; dents: { base: number; onde: Float32Array<ArrayBuffer> }[]; souffle: Float32Array<ArrayBuffer> }

/** Une dent pincée : la fondamentale tient, les partiels d'acier s'éteignent vite. */
function forger(n: number, base: number, chute: number, duree: number): Matieres['dents'][number] {
  const d = new Float32Array(Math.floor(n * duree));
  const w = 2 * Math.PI * hz(base);
  for (let i = 0; i < d.length; i++) {
    const t = i / n;
    const e = Math.min(1, t / 0.003) * Math.min(1, (duree - t) / 0.2);
    d[i] = e * (Math.exp(-chute * t) * Math.sin(w * t) + 0.16 * Math.exp(-5 * t) * Math.sin(w * 3.01 * t)
      + 0.06 * Math.exp(-11 * t) * Math.sin(w * 5.4 * t) + 0.03 * Math.exp(-24 * t) * Math.sin(w * 8.2 * t));
  }
  return { base, onde: d };
}

/**
 * Trois cent mille échantillons : au premier toucher, ils arrêtaient l'image un instant. On les calcule pendant le chargement.
 * `taux` : si l'appareil en préfère un autre, il convertit de lui-même.
 */
export function preparerMatieres(taux = 48000): Matieres {
  const souffle = new Float32Array(taux * 3);
  for (let i = 0; i < souffle.length; i++) souffle[i] = Math.random() * 2 - 1;
  return { taux, dents: [forger(taux, 74, 2.1, 3), forger(taux, 50, 1.5, 3.4)], souffle };
}

export function enBande(ctx: BaseAudioContext, onde: Float32Array<ArrayBuffer>, taux: number): AudioBuffer {
  const son = ctx.createBuffer(1, onde.length, taux);
  son.copyToChannel(onde, 0);
  return son;
}

/** Une boîte à musique synthétisée : un peigne d'acier, un ressort qui faiblit, quelqu'un qui le remonte. */
export class Musique {
  private readonly filtre: BiquadFilterNode;
  private readonly volume: GainNode;
  private readonly echo: GainNode;
  /** Une dent aiguë et une dent grave ; les autres notes s'en déduisent. */
  private readonly dents: { base: number; son: AudioBuffer }[];
  private readonly bruit: AudioBuffer;
  /** Sortie de l'air en cours : on l'éteint en douceur quand il change. */
  private voix!: GainNode;
  private air: Air = 'rien';
  private prochaine = 0;
  private mesure = 0;

  constructor(private readonly ctx: BaseAudioContext, sortie: AudioNode, bruit: AudioBuffer, { dents, taux }: Matieres) {
    this.bruit = bruit;
    this.volume = ctx.createGain();
    this.filtre = ctx.createBiquadFilter();
    this.filtre.type = 'lowpass';
    this.filtre.frequency.value = 7000;
    this.filtre.connect(this.volume).connect(sortie);
    this.echo = ctx.createGain();
    const retard = ctx.createDelay(1);
    retard.delayTime.value = 0.38;
    const retour = ctx.createGain();
    retour.gain.value = 0.42;
    const doux = ctx.createBiquadFilter();
    doux.type = 'lowpass';
    doux.frequency.value = 1700;
    this.echo.connect(retard).connect(doux).connect(retour).connect(retard);
    doux.connect(this.filtre);
    this.dents = dents.map(({ base, onde }) => ({ base, son: enBande(ctx, onde, taux) }));
    this.ouvrir();
  }

  regler(volume: number): void {
    this.volume.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.05);
  }

  private ouvrir(): void {
    this.voix = this.ctx.createGain();
    this.voix.connect(this.filtre);
    const e = this.ctx.createGain();
    e.gain.value = 0.5;
    this.voix.connect(e).connect(this.echo);
  }

  /** À appeler à chaque image. */
  suivre(air: Air, h: Humeur): void {
    const t = this.ctx.currentTime;
    if (air !== this.air) {
      const vieille = this.voix;
      vieille.gain.setTargetAtTime(0, t, air === 'rien' ? 0.5 : 0.35);
      setTimeout(() => vieille.disconnect(), 4000);
      this.ouvrir();
      this.air = air;
      this.mesure = 0;
      this.prochaine = t + (air === 'aube' ? 2.4 : air === 'nuit' ? 2 : 0.5);
    }
    this.filtre.frequency.setTargetAtTime(h.loin ? 900 : 7000 - 5200 * h.mal, t, 0.12);
    if (air === 'rien') return;
    if (this.prochaine < t) this.prochaine = t + 0.05; // on revient d'une veille : on reprend, sans rattraper
    while (this.prochaine - t < AVANCE) this.prochaine += this.jouer(this.prochaine, h);
  }

  /** Écrit une mesure à l'instant `t`. Renvoie sa durée. */
  private jouer(t: number, h: Humeur): number {
    const i = this.mesure++;
    if (this.air === 'combat') return this.combattre(t, i, h);
    if (this.air === 'nuit') return this.errer(t, i, h);
    if (this.air === 'aube') {
      const m = PHRASES[(Math.floor(i / 8) * 2) % 4]![i % 8]!;
      this.valse(t, { accord: m.accord.map(majeur) as unknown as Mesure['accord'], chant: m.chant.map(([q, n]) => [q, majeur(n)] as const) }, TEMPO.aube, { basse: 1, accords: 1, corde: 0.8, octave: 0.35, mal: 0 });
      return TEMPO.aube * 3;
    }
    // au seuil : quatre phrases, puis le ressort faiblit, s'arrête, et quelqu'un le remonte
    const TOUR = 40;
    const k = i % (TOUR + 1);
    if (k === TOUR) {
      this.remonter(t + 3.6);
      return 6.4;
    }
    const fatigue = [1.04, 1.1, 1.22, 1.45][k - (TOUR - 4)] ?? 1;
    const b = TEMPO.seuil * fatigue;
    this.valse(t, PHRASES[Math.floor(k / 8) % 4]![k % 8]!, b, { basse: 0.9, accords: 0.85, corde: 0, octave: 0, mal: 0 });
    return b * 3;
  }

  /** Dans la rue : une phrase, un silence. Chaque lampe rend une voix à l'air. */
  private errer(t: number, i: number, h: Humeur): number {
    const repos = h.tenue ? 0 : TEMPO.silences[Math.min(h.lampes, TEMPO.silences.length - 1)]!;
    const b = h.tenue ? TEMPO.tenue : TEMPO.nuit;
    const tour = 8 + repos;
    const k = i % tour;
    const m = PHRASES[Math.floor(i / tour) % 4]![Math.min(k, 7)]!;
    const l = h.lampes;
    if (k < 8) this.valse(t, m, b, { basse: l > 0 || h.tenue ? 0.9 : 0, accords: l > 1 || h.tenue ? 0.75 : 0, corde: l > 2 ? 0.7 : 0, octave: l > 3 ? 0.3 : 0, mal: h.mal });
    if (h.tenue) {
      this.battre(t, 0.2);
      for (let q = 0; q < 6; q++) this.dent(t + q * b * 0.5, m.accord[q % 3]! + 12, 0.05, h.mal);
    }
    return b * 3;
  }

  private combattre(t: number, i: number, h: Humeur): number {
    const b = TEMPO.combat * (1 - 0.07 * (h.phase - 1));
    const m = COMBAT[i % COMBAT.length]!;
    m.ronde.forEach((n, q) => this.dent(t + q * b * 0.5, n, q ? 0.075 : 0.12, h.mal));
    this.dent(t, m.fond, 0.2, h.mal);
    this.battre(t, 0.4);
    this.battre(t + b * 2, 0.2);
    if (h.phase > 1) this.battre(t + b, 0.16);
    this.dent(t, m.chant - 12, 0.13, h.mal);
    if (i >= COMBAT.length) this.dent(t, m.chant, 0.16, h.mal);
    if (h.phase > 2) this.dent(t + b * 1.5, m.chant + 12, 0.07, h.mal);
    this.corde(t, m.fond + 12, b * 3, 0.05);
    return b * 3;
  }

  private valse(t: number, m: Mesure, b: number, v: { basse: number; accords: number; corde: number; octave: number; mal: number }): void {
    m.accord.forEach((n, q) => this.dent(t + q * b, n, q ? 0.075 * v.accords : 0.14 * v.basse, v.mal));
    for (const [q, n] of m.chant) {
      this.dent(t + q * b, n, 0.2, v.mal);
      if (v.octave) this.dent(t + q * b + 0.012, n + 12, 0.2 * v.octave, v.mal);
    }
    if (v.corde) this.corde(t, m.accord[2], b * 3, 0.035 * v.corde);
  }

  /** Une note du peigne, jamais tout à fait à l'heure ni tout à fait juste. */
  private dent(t: number, n: number, volume: number, mal: number): void {
    if (volume <= 0.004) return;
    const { ctx } = this;
    const { base, son } = this.dents[n < 61 ? 1 : 0]!;
    const s = ctx.createBufferSource();
    s.buffer = son;
    const faux = (Math.random() - 0.5) * (6 + 70 * mal);
    s.playbackRate.value = 2 ** ((n - base) / 12 + faux / 1200);
    const g = ctx.createGain();
    g.gain.value = volume * (0.9 + Math.random() * 0.2);
    s.connect(g).connect(this.voix);
    s.start(Math.max(ctx.currentTime, t + (Math.random() - 0.5) * 0.014));
    s.onended = () => g.disconnect();
  }

  /** Une tenue, très en dessous : quelqu'un fredonne avec la boîte. */
  private corde(t: number, n: number, duree: number, volume: number): void {
    const { ctx } = this;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + duree * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + duree * 1.15);
    f.connect(g).connect(this.voix);
    for (const k of [1, 1.004]) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = hz(n) * k;
      o.connect(f);
      o.start(t);
      o.stop(t + duree * 1.2);
      o.onended = () => g.disconnect();
    }
  }

  /** Un coup sourd, plus bas que l'air. */
  private battre(t: number, volume: number): void {
    const { ctx } = this;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(82, t);
    o.frequency.exponentialRampToValueAtTime(41, t + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(this.voix);
    o.start(t);
    o.stop(t + 0.32);
    o.onended = () => g.disconnect();
  }

  /** La clé tourne : quatorze crans, puis l'air repart. */
  private remonter(t: number): void {
    const { ctx } = this;
    for (let i = 0; i < 14; i++) {
      const s = ctx.createBufferSource();
      s.buffer = this.bruit;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 2300 + (i % 2) * 500;
      f.Q.value = 6;
      const g = ctx.createGain();
      const q = t + i * 0.1 + (i > 6 ? 0.5 : 0); // deux tours de clé
      g.gain.setValueAtTime(0.0001, q);
      g.gain.linearRampToValueAtTime(0.3, q + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, q + 0.035);
      s.connect(f).connect(g).connect(this.voix);
      s.start(q, Math.random() * 2, 0.05);
    }
  }
}
