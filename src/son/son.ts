import { JOUEUR } from '../donnees/lampiste';
import type { Evenement } from '../moteur/types';
import { enBande, Musique, preparerMatieres, type Air, type Humeur, type Matieres } from './musique';

/** Gamme mineure clairsemée (Hz), accordée à la boîte à musique. */
const GAMME = [293.66, 349.23, 392, 440, 523.25, 587.33, 698.46];
/** Ce que joue la Boîte à musique posée dans la rue, par rang dans la gamme. Il manque trois notes. */
const RITOURNELLE = [4, 5, 3, null, 2, 4, 1, null, 0, 2, 3, null];

/** Toute l'ambiance est synthétisée : aucun fichier audio. */
export class Son {
  private ctx: AudioContext | null = null;
  private maitre!: GainNode;
  /** Le volume des bruits du jeu ; la musique a le sien. */
  private effets!: GainNode;
  private musique!: Musique;
  private filtre!: BiquadFilterNode;
  private echo!: GainNode;
  private vent!: GainNode;
  private feu!: GainNode;
  private bruit!: AudioBuffer;
  private prochainCrepitement = 0;
  private prochainBattement = 0;
  private dernierImpact = 0;
  private dernierSouffle = 0;
  private derniereCire = 0;
  private suiteCire = 0;
  private matieres: Matieres | null = null;

  constructor(private actif: boolean, private volumes: { musique: number; effets: number }) {}

  get allume(): boolean {
    return this.actif;
  }

  /** Ce qui est long à calculer, avant que le premier toucher n'en ait besoin. */
  apprendre(): void {
    if (!this.ctx) this.matieres ??= preparerMatieres();
  }

  /** À appeler depuis un geste de l'utilisateur : les navigateurs l'exigent. */
  reveiller(): void {
    if (!this.ctx) this.construire();
    if (this.ctx!.state !== 'running') void this.ctx!.resume();
  }

  /** De retour dans le jeu : seulement si le son avait déjà commencé. */
  reprendre(): void {
    if (this.ctx) this.reveiller();
  }

  endormir(): void {
    if (this.ctx?.state === 'running') void this.ctx.suspend();
  }

  basculer(actif: boolean): void {
    this.actif = actif;
    if (!this.ctx) return;
    this.maitre.gain.setTargetAtTime(actif ? 0.85 : 0, this.ctx.currentTime, 0.05);
  }

  regler(volumes: { musique: number; effets: number }): void {
    this.volumes = { musique: volumes.musique, effets: volumes.effets };
    if (!this.ctx) return;
    this.effets.gain.setTargetAtTime(volumes.effets, this.ctx.currentTime, 0.05);
    this.musique.regler(volumes.musique);
  }

  private construire(): void {
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.maitre = ctx.createGain();
    this.maitre.gain.value = this.actif ? 0.85 : 0;
    const comp = ctx.createDynamicsCompressor();
    this.filtre = ctx.createBiquadFilter();
    this.filtre.type = 'lowpass';
    this.filtre.frequency.value = 9000;
    this.effets = ctx.createGain();
    this.effets.gain.value = this.volumes.effets;
    this.filtre.connect(this.effets).connect(this.maitre).connect(comp).connect(ctx.destination);

    // écho long et sombre : la ville est vide
    this.echo = ctx.createGain();
    const retard = ctx.createDelay(1.5);
    retard.delayTime.value = 0.46;
    const retour = ctx.createGain();
    retour.gain.value = 0.52;
    const sombre = ctx.createBiquadFilter();
    sombre.type = 'lowpass';
    sombre.frequency.value = 1500;
    this.echo.connect(retard).connect(sombre).connect(retour).connect(retard);
    sombre.connect(this.filtre);

    const matieres = this.matieres ?? preparerMatieres();
    this.matieres = null;
    this.bruit = enBande(ctx, matieres.souffle, matieres.taux);

    const boucle = (type: BiquadFilterType, freq: number, q: number, sortie: GainNode): BiquadFilterNode => {
      const s = ctx.createBufferSource();
      s.buffer = this.bruit;
      s.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      s.connect(f).connect(sortie).connect(this.filtre);
      s.start();
      return f;
    };
    this.vent = ctx.createGain();
    this.vent.gain.value = 0.05;
    const fv = boucle('bandpass', 340, 1.6, this.vent);
    const houle = ctx.createOscillator();
    houle.frequency.value = 0.07;
    const ampl = ctx.createGain();
    ampl.gain.value = 170;
    houle.connect(ampl).connect(fv.frequency);
    houle.start();
    this.feu = ctx.createGain();
    this.feu.gain.value = 0.02;
    boucle('lowpass', 190, 0.6, this.feu);

    // bourdon : la Nuit elle-même
    const bourdon = ctx.createGain();
    bourdon.gain.value = 0.05;
    const fb = ctx.createBiquadFilter();
    fb.type = 'lowpass';
    fb.frequency.value = 230;
    for (const f of [73.42, 73.9, 110.2]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(fb);
      o.start();
    }
    fb.connect(bourdon).connect(this.filtre);

    this.musique = new Musique(ctx, this.maitre, this.bruit, matieres);
    this.musique.regler(this.volumes.musique);
  }

  private note(freq: number, type: OscillatorType, volume: number, duree: number, retard = 0, echo = 0.5, glisse = 0): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + retard;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glisse) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * glisse), t + duree);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(this.filtre);
    if (echo > 0) {
      const e = ctx.createGain();
      e.gain.value = echo;
      g.connect(e).connect(this.echo);
    }
    o.start(t);
    o.stop(t + duree + 0.05);
  }

  private souffle(type: BiquadFilterType, f0: number, f1: number, volume: number, duree: number, inverse = false, retard = 0): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + retard;
    const s = ctx.createBufferSource();
    s.buffer = this.bruit;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + duree);
    const g = ctx.createGain();
    if (inverse) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume, t + duree * 0.92);
      g.gain.linearRampToValueAtTime(0, t + duree);
    } else {
      g.gain.setValueAtTime(volume, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    }
    s.connect(f).connect(g).connect(this.filtre);
    s.start(t, Math.random() * 2, duree + 0.05);
  }

  private cloche(freq: number, volume: number): void {
    // partiels inharmoniques d'une cloche de bronze
    for (const [r, v, d] of [[0.5, 0.7, 5], [1, 1, 4.2], [1.19, 0.5, 3], [1.5, 0.34, 2.4], [2, 0.42, 2], [2.74, 0.2, 1.2]] as const) {
      this.note(freq * r, 'sine', volume * v, d, 0, 0.35);
    }
  }

  /** Un savoir pris à l'atelier. */
  acheter(): void {
    if (!this.ctx || !this.actif || this.ctx.state !== 'running') return;
    [440, 587.33].forEach((f, i) => this.note(f, 'triangle', 0.09, 0.9, i * 0.08, 0.5));
  }

  private get muet(): boolean {
    return !this.ctx || !this.actif || this.ctx.state !== 'running';
  }

  /** Dans la cité : un habit qu'on enfile, trois objets dans le four, un don, une fenêtre qui s'allume. */
  enfiler(): void {
    if (!this.muet) this.souffle('bandpass', 900, 500, 0.12, 0.16);
  }

  fondre(): void {
    if (this.muet) return;
    this.souffle('lowpass', 300, 3600, 0.26, 0.7);
    this.cloche(349.23, 0.08);
    [523.25, 698.46].forEach((f, i) => this.note(f, 'triangle', 0.07, 1.4, 0.25 + i * 0.12, 0.6));
  }

  /** L'arme et l'objet se rejoignent, puis tout s'ouvre. */
  evoluer(): void {
    if (this.muet) return;
    this.souffle('bandpass', 260, 2400, 0.22, 0.9, true);
    [220, 246.94, 293.66, 349.23].forEach((f, i) => this.note(f, 'triangle', 0.05, 0.5, i * 0.21, 0.6));
    [293.66, 440, 587.33, 739.99, 880].forEach((f, i) => this.note(f, 'triangle', 0.1, 2.6, 0.92 + i * 0.05, 0.7));
    this.note(146.83, 'sine', 0.2, 2.4, 0.92, 0.3);
  }

  /** Le coffret tremble, la serrure cède, et chaque flamme donne sa note. */
  ouvrirCoffret(n: number): void {
    if (this.muet) return;
    for (let i = 0; i < 5; i++) this.note(i % 2 ? 130 : 146, 'triangle', 0.07, 0.07, 0.28 + i * 0.09, 0.1, 0.8);
    this.note(987.77, 'triangle', 0.06, 0.16, 0.76, 0.3);
    [587.33, 739.99, 880].slice(0, n).forEach((f, i) => {
      this.note(f, 'triangle', 0.11, 1.6, 0.92 + i * 0.3, 0.7);
      this.note(f * 2, 'sine', 0.05, 1.2, 0.94 + i * 0.3, 0.7);
    });
  }

  /** Un verre qu'on enchâsse : un tintement clair, puis la pièce qui résonne. */
  poserVerre(): void {
    if (this.muet) return;
    [1174.66, 1760, 2349.32].forEach((f, i) => this.note(f, 'sine', 0.06, 1.5, i * 0.05, 0.8));
    this.note(293.66, 'triangle', 0.06, 1.8, 0.1, 0.7);
  }

  recevoirDon(): void {
    if (this.muet) return;
    [440, 587.33, 698.46, 880].forEach((f, i) => this.note(f, 'triangle', 0.08, 1.6, i * 0.1, 0.6));
  }

  fenetre(): void {
    if (this.muet || this.ctx!.currentTime - this.derniereCire < 0.09) return;
    this.derniereCire = this.ctx!.currentTime;
    this.note(GAMME[Math.floor(Math.random() * GAMME.length)]! * 2, 'sine', 0.03, 0.7, 0, 0.6);
  }

  recevoir(e: Evenement): void {
    if (!this.ctx || !this.actif || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    switch (e.type) {
      case 'salve':
        this.souffle('bandpass', 1900, 500, 0.07, 0.14);
        break;
      case 'impact':
        if (t - this.dernierImpact < 0.05) return;
        this.dernierImpact = t;
        this.souffle('lowpass', 1300, 200, 0.13, 0.11);
        break;
      case 'mort':
        if (t - this.dernierImpact < 0.03) return;
        this.note(e.petite ? 215 : e.ennemi === 'rampant' ? 150 : 95, 'triangle', e.petite ? 0.055 : 0.09, 0.3, 0, 0.3, 0.4);
        break;
      case 'cire': {
        if (t - this.derniereCire < 0.045) return;
        this.suiteCire = t - this.derniereCire < 0.6 ? Math.min(this.suiteCire + 1, GAMME.length - 1) : 0;
        this.derniereCire = t;
        this.note(GAMME[this.suiteCire]! * 2, 'sine', 0.05, 0.28, 0, 0.35);
        break;
      }
      case 'touche':
        this.souffle('lowpass', e.souffle ? 3400 : 1500, 90, e.souffle ? 0.55 : 0.32, e.souffle ? 0.6 : 0.3);
        this.note(e.souffle ? 82 : 104, 'sine', 0.32, 0.4, 0, 0.1, 0.45);
        break;
      case 'pare':
        this.note(1318.5, 'triangle', 0.08, 0.5, 0, 0.3, 0.92);
        this.souffle('bandpass', 2600, 1200, 0.12, 0.12);
        break;
      case 'arret':
        [659.26, 659.26].forEach((f, i) => this.note(f, 'square', 0.022, 0.07, i * 0.16, 0.3));
        this.souffle('lowpass', 1800, 90, 0.14, 0.5);
        break;
      case 'inspire':
        this.souffle('bandpass', 420, 2500, 0.26, 0.8, true);
        break;
      case 'charge':
        this.souffle('bandpass', 2300, 360, 0.3, 0.45);
        break;
      case 'reveilMime':
        this.note(207, 'sawtooth', 0.07, 0.9, 0, 0.6, 1.5);
        this.note(219, 'sawtooth', 0.07, 0.9, 0, 0.6, 1.42);
        break;
      case 'fioleTombee':
        this.note(1174.66, 'sine', 0.06, 0.5, 0, 0.5);
        this.note(1567.98, 'sine', 0.04, 0.6, 0.06, 0.5);
        break;
      case 'cloche':
        // le bronze, tenu bas : elle sonne souvent
        for (const [k, v] of [[1, 0.075], [1.5, 0.03], [2.02, 0.026]] as const) this.note((e.echo ? 164.81 : 196) * k, 'sine', v, 1.3, 0, 0.15);
        break;
      case 'fauche':
        this.souffle('bandpass', 700, 2600, 0.12, 0.17);
        break;
      case 'cogne':
        if (t - this.dernierImpact < 0.06) return;
        this.dernierImpact = t;
        this.note(330, 'triangle', 0.045, 0.16, 0, 0.1, 0.7);
        this.souffle('lowpass', 900, 200, 0.09, 0.1);
        break;
      case 'larme':
        this.note(880, 'sine', 0.05, 0.7, 0, 0.6, 0.6);
        break;
      case 'coffret':
        [587.33, 698.46, 880].forEach((f, i) => this.note(f, 'sine', 0.07, 1.2, i * 0.1, 0.6));
        this.souffle('lowpass', 500, 120, 0.2, 0.25);
        break;
      case 'evolution':
        this.souffle('lowpass', 240, 4600, 0.4, 0.9);
        this.note(55, 'sine', 0.4, 0.8, 0, 0, 0.6);
        break;
      case 'renaissance':
        this.souffle('lowpass', 200, 5000, 0.5, 1);
        [220, 293.66, 440].forEach((f, i) => this.note(f, 'triangle', 0.12, 2, i * 0.14, 0.6));
        break;
      case 'silence':
        this.souffle('lowpass', 2200, 60, 0.36, 2.4);
        break;
      case 'gardien':
        if (e.ennemi === 'mere') {
          // une plainte, à deux voix qui ne s'accordent pas
          this.note(233.08, 'sawtooth', 0.06, 2.6, 0, 0.8, 0.72);
          this.note(220, 'triangle', 0.12, 3, 0.18, 0.8, 0.7);
          this.note(58.27, 'sine', 0.24, 2.4, 0, 0.3, 0.8);
          break;
        }
        this.cloche(98, 0.26);
        this.note(49, 'sawtooth', 0.16, 3, 0, 0.5, 0.8);
        break;
      case 'geste':
        if (e.geste === 'creux') this.souffle('bandpass', 260, 1900, 0.34, 2, true);
        else if (e.geste === 'larmes') this.note(622.25, 'triangle', 0.08, 1, 0, 0.8, 0.6);
        else if (e.geste === 'voile') this.souffle('bandpass', 700, 180, 0.3, 1.1, true);
        else if (e.geste === 'filles') [311.13, 293.66, 233.08].forEach((f, i) => this.note(f, 'triangle', 0.07, 0.9, i * 0.17, 0.8));
        else if (e.geste === 'rame') this.souffle('bandpass', 300, 1100, 0.24, 0.95, true);
        else if (e.geste === 'nasse') [146.83, 138.59].forEach((f) => this.note(f, 'triangle', 0.11, 1.2, 0, 0.7, 0.8));
        else if (e.geste === 'vagues') this.souffle('lowpass', 200, 1400, 0.3, 1.1, true);
        else if (e.geste === 'plonge') return;
        else if (e.geste === 'taille') [0, 0.3].forEach((r) => { this.note(2093, 'triangle', 0.05, 0.16, r, 0.4, 0.7); this.souffle('highpass', 2600, 5200, 0.14, 0.12, false, r); });
        else if (e.geste === 'ronces' || e.geste === 'haie') this.souffle('bandpass', 180, 900, 0.32, 1.1, true);
        else if (e.geste === 'semis') for (let i = 0; i < 6; i++) this.note(880 + i * 60, 'triangle', 0.035, 0.08, i * 0.08, 0.4, 0.7);
        else if (e.geste === 'glas') [0, 0.42].forEach((r) => this.note(82.41, 'triangle', 0.16, 0.9, r, 0.6));
        else if (e.geste === 'bond') this.souffle('lowpass', 180, 1600, 0.34, 0.9, true);
        else if (e.geste === 'tessons') [415.3, 466.16, 392].forEach((f, i) => this.note(f, 'triangle', 0.07, 0.5, i * 0.1, 0.5, 1.3));
        else if (e.geste === 'repons') this.cloche(155.56, 0.16);
        else if (e.geste === 'sifflet') [1864.66, 1975.53].forEach((f) => this.note(f, 'triangle', 0.06, 0.7, 0, 0.5, 1.02));
        else if (e.geste === 'aiguille') [0, 0.24, 0.48].forEach((r) => this.note(1046.5, 'square', 0.03, 0.05, r, 0.3, 0.8));
        else if (e.geste === 'quai') [392, 493.88, 587.33].forEach((f, i) => this.note(f, 'triangle', 0.07, 0.7, i * 0.16, 0.7));
        else if (e.geste === 'fauche') this.souffle('bandpass', 380, 1500, 0.24, 1, true);
        else this.note(e.geste === 'appel' ? 110 : 164.81, 'sawtooth', 0.08, 1.2, 0, 0.7, 0.7);
        break;
      case 'fracas':
        if (e.genre === 'cloche') {
          this.cloche(73.42, 0.34);
          this.note(110, 'triangle', 0.14, 2.4, 0, 0.7, 0.98);
          break;
        }
        if (e.genre === 'main') {
          this.souffle('bandpass', 1300, 420, 0.24, 0.22);
          this.note(196, 'sine', 0.1, 0.16, 0, 0.2, 0.55);
          break;
        }
        this.souffle('lowpass', 1500, 70, e.r > 100 ? 0.45 : 0.24, 0.4);
        this.note(52, 'sine', e.r > 100 ? 0.34 : 0.18, 0.4, 0, 0, 0.6);
        break;
      case 'maree':
        // un grondement qui gonfle, et une corne au loin
        this.souffle('lowpass', 130, 620, 0.32, 3.4, true);
        this.note(87.31, 'triangle', 0.16, 2.6, 0, 0.8);
        this.note(130.81, 'triangle', 0.07, 2.4, 0.2, 0.8);
        break;
      case 'main':
        // quelque chose affleure
        [523.25, 392, 466.16].forEach((f, i) => this.note(f, 'sine', 0.06, 0.12, i * 0.09, 0.4, 1.5));
        this.souffle('bandpass', 500, 1500, 0.14, 0.6, true);
        break;
      case 'sifflet':
        // le sifflet, loin sur la ligne, puis les rails qui chantent
        [[554.37, 0], [698.46, 0.02], [554.37, 0.5], [698.46, 0.52]].forEach(([f, r]) => this.note(f!, 'triangle', 0.07, r! < 0.4 ? 0.34 : 1.1, r!, 0.9, 0.97));
        this.souffle('bandpass', 2400, 3600, 0.07, 3.6, true);
        break;
      case 'train':
        this.souffle('lowpass', 260, 1500, 0.6, 1.1);
        for (let i = 0; i < 9; i++) this.souffle('lowpass', 420, 90, 0.4, 0.09, false, i * 0.105);
        this.note(46, 'sawtooth', 0.22, 1.2, 0, 0.2, 0.9);
        break;
      case 'frisson':
        // le bronze gronde avant de répondre
        this.souffle('lowpass', 110, 420, 0.3, 1.4, true);
        [146.83, 155.56].forEach((f) => this.note(f, 'triangle', 0.08, 1.5, 0, 0.5));
        break;
      case 'pierre':
        // de la pierre qui racle, ou qui lève le bras
        this.souffle('bandpass', e.frappe ? 320 : 210, e.frappe ? 760 : 150, e.frappe ? 0.34 : 0.2, e.frappe ? 0.6 : 0.42, e.frappe);
        if (e.frappe) this.note(98, 'square', 0.05, 0.3, 0, 0.3, 0.8);
        break;
      case 'plongeon':
        this.souffle('lowpass', 2200, 110, 0.42, 1);
        [196, 155.56, 110].forEach((f, i) => this.note(f, 'sine', 0.12, 0.4, i * 0.12, 0.3, 0.7));
        break;
      case 'ruee':
        // mille petits pas, et un cor étouffé
        this.souffle('lowpass', 90, 420, 0.34, 3.2, true);
        for (let i = 0; i < 14; i++) this.note(62 + (i % 3) * 7, 'triangle', 0.05 + i * 0.006, 0.12, 0.2 + i * 0.19, 0.2, 0.5);
        this.note(98, 'sawtooth', 0.05, 2.4, 0, 0.7);
        this.note(146.83, 'sawtooth', 0.03, 2.2, 0.12, 0.7);
        break;
      case 'rueeRompue':
        [392, 523.25, 659.26, 783.99].forEach((f, i) => this.note(f, 'triangle', 0.09, 1.1, i * 0.07, 0.7));
        break;
      case 'phase':
        this.cloche(116.54, 0.2);
        this.note(58.27, 'sawtooth', 0.12, 2, 0, 0.5, 0.7);
        break;
      case 'glas':
        // une cloche fêlée, sèche : on doit la reconnaître dans la foule
        this.cloche(311.13, 0.1);
        this.note(329.63, 'square', 0.016, 0.7, 0, 0.4);
        break;
      case 'tend':
        this.note(392, 'sawtooth', 0.035, 0.75, 0, 0.3, 2.4);
        this.note(784, 'sine', 0.05, 0.75, 0, 0.3, 1.6);
        break;
      case 'rompu':
        this.note(1396.91, 'triangle', 0.1, 0.35, 0, 0.6, 0.3);
        this.souffle('highpass', 3000, 1600, 0.12, 0.08);
        break;
      case 'cede':
        this.souffle('lowpass', 1600, 120, 0.34, 0.35);
        [92, 69].forEach((f, i) => this.note(f, 'square', 0.05, 0.16, i * 0.09, 0.2, 0.6));
        break;
      case 'souffleFeu':
        this.souffle('lowpass', 420, 1500, 0.13, 0.7);
        break;
      case 'morsure':
        if (t - this.dernierImpact < 0.07) return;
        this.dernierImpact = t;
        this.note(246.94, 'triangle', 0.07, 0.09, 0, 0.1, 0.5);
        this.souffle('bandpass', 1700, 600, 0.1, 0.07);
        break;
      case 'etoile':
        if (t - this.dernierImpact < 0.07) return;
        this.dernierImpact = t;
        this.note(GAMME[Math.floor(Math.random() * GAMME.length)]! * 4, 'sine', 0.025, 0.4, 0, 0.6, 0.8);
        break;
      case 'fusee':
        this.note(560, 'sine', 0.03, 0.6, 0, 0.35, 2.8);
        this.souffle('highpass', 2400, 5400, 0.05, 0.4, true);
        break;
      case 'eclat':
        if (e.gerbe) {
          if (t - this.dernierImpact < 0.06) return;
          this.dernierImpact = t;
          this.souffle('highpass', 2600, 5200, 0.05, 0.2);
          break;
        }
        this.souffle('lowpass', 1700, 110, e.grand ? 0.32 : 0.22, 0.36);
        this.note(72, 'sine', 0.2, 0.3, 0, 0.1, 0.55);
        this.souffle('highpass', 3000, 5600, 0.05, 0.34, false, 0.09); // ce qui retombe crépite
        break;
      case 'rebond':
        if (t - this.dernierImpact < 0.08) return;
        this.dernierImpact = t;
        this.note(415.3, 'triangle', 0.045, 0.13, 0, 0.2, 0.8);
        break;
      case 'boite':
        // trois tours de clé
        for (let i = 0; i < 3; i++) this.note(1760, 'square', 0.01, 0.03, i * 0.07, 0.15, 0.8);
        break;
      case 'note': {
        const k = RITOURNELLE[e.rang % RITOURNELLE.length]!;
        if (k === null) break;
        this.note(GAMME[k]! * 2, 'sine', 0.06, 1, 0, 0.6);
        this.note(GAMME[k]! * 6, 'sine', 0.012, 0.3, 0, 0.4);
        break;
      }
      case 'claque':
        this.souffle('lowpass', 1500, 80, e.echo ? 0.22 : 0.34, 0.26);
        this.note(e.echo ? 98 : 123.47, 'triangle', 0.13, 0.4, 0, 0.5, 0.6);
        break;
      case 'soldat':
        this.note(196, 'triangle', 0.06, 0.07, 0, 0.15, 0.7);
        this.note(1396.91, 'square', 0.009, 0.05, 0.03, 0.2);
        break;
      case 'plomb':
        if (t - this.dernierImpact < 0.05) return;
        this.dernierImpact = t;
        this.souffle('bandpass', 2600, 700, e.volee ? 0.16 : 0.08, 0.08);
        if (e.volee) this.souffle('lowpass', 1000, 130, 0.14, 0.16);
        break;
      case 'ralliee':
        this.note(523.25, 'triangle', 0.05, 0.4, 0, 0.5);
        this.note(783.99, 'triangle', 0.045, 0.5, 0.08, 0.5);
        break;
      case 'tape':
        // du bois sur de l'ombre
        if (t - this.dernierImpact < 0.07) return;
        this.dernierImpact = t;
        this.note(415.3, 'triangle', 0.045, 0.07, 0, 0.1, 0.6);
        break;
      case 'etincelle':
        if (t - this.dernierImpact < 0.05) return;
        this.dernierImpact = t;
        this.souffle('highpass', 3600, 6200, 0.07, 0.06);
        break;
      case 'prendFeu':
        if (t - this.dernierSouffle < 0.14) return;
        this.dernierSouffle = t;
        this.souffle('bandpass', 700, 1900, 0.06, 0.2);
        break;
      case 'gele':
        if (t - this.dernierSouffle < 0.2) return;
        this.dernierSouffle = t;
        this.note(1864.66, 'sine', 0.014, 0.3, 0, 0.6, 1.12);
        break;
      case 'brise':
        // un verre fin, jamais deux fois à la même hauteur
        if (t - this.dernierImpact < 0.06) return;
        this.dernierImpact = t;
        this.note(2093 * (0.88 + 0.3 * Math.random()), 'triangle', 0.028, 0.11, 0, 0.35);
        this.souffle('highpass', 5200, 3400, 0.07, 0.07);
        break;
      case 'pique':
        this.note(659.26, 'triangle', 0.06, 0.14, 0, 0.2, 1.5);
        this.souffle('bandpass', 1900, 900, 0.1, 0.1);
        break;
      case 'veilleuse':
        if (t - this.dernierImpact < 0.05) return;
        this.dernierImpact = t;
        this.note(987.77, 'sine', 0.03, 0.22, 0, 0.4, 0.7);
        break;
      case 'tocsin':
        this.cloche(130.81, 0.14);
        this.souffle('lowpass', 900, 90, 0.2, 0.5);
        break;
      case 'procession':
        // elles chantonnent, bouche fermée
        [[146.83, 0], [174.61, 0.9], [164.81, 1.8], [146.83, 2.7]].forEach(([f, r]) => this.note(f!, 'triangle', 0.09, 1.5, r, 0.8));
        break;
      case 'cierge':
        this.note(GAMME[Math.min(e.rang, GAMME.length) - 1]!, 'triangle', 0.1, 1.3, 0, 0.6);
        break;
      case 'offrande':
        [293.66, 440, 587.33].forEach((f, i) => this.note(f, 'triangle', 0.09, 2, i * 0.12, 0.7));
        break;
      case 'profanation':
        [207.65, 220, 233.08].forEach((f) => this.note(f, 'sawtooth', 0.06, 1.4, 0, 0.7, 1.4));
        this.souffle('bandpass', 500, 2600, 0.3, 0.6, true);
        break;
      case 'marchand':
        [1174.66, 1396.91, 1174.66].forEach((f, i) => this.note(f, 'sine', 0.045, 0.5, i * 0.16, 0.6));
        break;
      case 'etal':
        this.note(1567.98, 'sine', 0.05, 0.35, 0, 0.4);
        this.note(1174.66, 'sine', 0.05, 0.5, 0.09, 0.4);
        break;
      case 'mortGardien':
        this.cloche(146.83, 0.2);
        this.souffle('lowpass', 3000, 60, 0.4, 2.6);
        break;
      case 'sursaut':
        this.note(293.66, 'triangle', 0.1, 1.6, 0, 0.6);
        this.souffle('lowpass', 300, 3400, 0.18, 0.6);
        break;
      case 'embrasement':
        this.souffle('lowpass', 240, 4200, 0.5, 0.8);
        this.note(58, 'sine', 0.45, 0.8, 0, 0, 0.6);
        this.cloche(146.83, 0.05);
        break;
      case 'mord':
        // un souffle sur une flamme : bref, et plus fort quand il emporte plus
        if (t - this.dernierSouffle < 0.09) return;
        this.dernierSouffle = t;
        this.souffle('bandpass', 1500, 420, 0.07 + e.force * 1.2, 0.2);
        break;
      case 'soufflee':
        this.souffle('lowpass', 2000, 80, 0.36, 0.9);
        [349.23, 311.13, 233.08].forEach((f, i) => this.note(f, 'triangle', 0.08, 1.1, i * 0.14, 0.7, 0.9));
        break;
      case 'rallumee':
        this.souffle('lowpass', 260, 3800, 0.22, 0.6);
        [440, 587.33, 698.46].forEach((f, i) => this.note(f, 'triangle', 0.08, 1.2, 0.06 + i * 0.08, 0.6));
        break;
      case 'reveilLou':
        // une boîte à musique qu'on a remontée
        [587.33, 698.46, 880, 698.46, 1174.66].forEach((f, i) => this.note(f, 'sine', 0.08, 1.1, i * 0.13, 0.7));
        this.note(293.66, 'triangle', 0.07, 1.8, 0.52, 0.6);
        break;
      case 'jarre':
        // quelque part, de la terre cuite qu'on fait sonner
        [392, 392, 523.25].forEach((f, i) => { this.note(f, 'triangle', 0.09, 0.9, i * 0.24, 0.8, 0.985); this.note(f * 2.76, 'sine', 0.025, 0.3, i * 0.24, 0.6); });
        break;
      case 'huile':
        // trois gorgées, puis elle est pleine
        [174.61, 220, 293.66].forEach((f, i) => this.note(f, 'sine', 0.16, 0.15, i * 0.11, 0.2, 1.5));
        [587.33, 880].forEach((f, i) => this.note(f, 'triangle', 0.08, 1.3, 0.36 + i * 0.09, 0.6));
        break;
      case 'envol':
        // des ailes, et un rire de crécelle
        for (let i = 0; i < 6; i++) this.souffle('bandpass', 1100, 380, 0.15 - i * 0.018, 0.07, false, i * 0.075);
        for (let i = 0; i < 5; i++) this.note(i % 2 ? 1244.51 : 1396.91, 'sawtooth', 0.02, 0.05, 0.05 + i * 0.07, 0.4, 0.72);
        break;
      case 'piePrise':
        for (let i = 0; i < 3; i++) this.note(1174.66 - i * 160, 'sawtooth', 0.022, 0.07, i * 0.06, 0.3, 0.7);
        this.souffle('lowpass', 300, 4200, 0.2, 0.5);
        [440, 659.26, 880].forEach((f, i) => this.note(f, 'triangle', 0.09, 1.3, 0.1 + i * 0.07, 0.6));
        break;
      case 'debutTenue':
        this.note(146.83, 'triangle', 0.12, 2.2, 0, 0.6);
        this.note(220, 'triangle', 0.07, 2.2, 0.12, 0.6);
        break;
      case 'eteint':
        this.souffle('lowpass', 1600, 120, 0.2, 0.7);
        this.note(174.61, 'triangle', 0.07, 1.4, 0.05, 0.6, 0.8);
        break;
      case 'blanche':
        this.cloche(146.83, 0.2);
        this.souffle('lowpass', 2600, 90, 0.3, 2.6);
        break;
      case 'allume':
        this.cloche(220, 0.17);
        this.souffle('lowpass', 300, 5000, 0.22, 0.9);
        break;
      case 'contrecoup':
        // le marteau, puis l'enclume qui chante
        this.souffle('lowpass', 1400, 80, 0.3, 0.22);
        this.note(523.25, 'triangle', 0.09, 0.9, 0.01, 0.4, 0.985);
        this.note(1396.91, 'sine', 0.04, 0.7, 0.01, 0.4);
        break;
      case 'doublure':
        // les trois coups
        for (let i = 0; i < 3; i++) this.note(110, 'triangle', 0.12, 0.12, i * 0.11, 0.2, 0.6);
        break;
      case 'rideau':
        this.souffle('bandpass', 2400, 500, 0.24, 0.5);
        this.note(196, 'triangle', 0.1, 0.8, 0, 0.5, 0.7);
        break;
      case 'deuxAs':
        [659.26, 987.77, 1318.51].forEach((f, i) => this.note(f, 'triangle', 0.07, 0.6, i * 0.08, 0.5));
        break;
      case 'mimeAllume':
        this.note(587.33, 'triangle', 0.08, 1.6, 0, 0.7);
        this.note(880, 'sine', 0.05, 1.8, 0.09, 0.7);
        break;
      case 'adieu':
        this.cloche(220, 0.12);
        this.note(293.66, 'triangle', 0.08, 3, 0.6, 0.8);
        break;
      case 'pose':
        this.cloche(146.83, 0.2);
        this.souffle('lowpass', 260, 6000, 0.2, 1.6);
        // l'accord de l'aube sonne en même temps ; celui-ci le prolonge
        [739.99, 880, 1174.66].forEach((f, i) => this.note(f, 'triangle', 0.06, 4, 2 + i * 0.5, 0.8));
        break;
      case 'niveau':
        [0, 2, 4].forEach((k, i) => this.note(GAMME[k]!, 'triangle', 0.1, 1.4, i * 0.09, 0.6));
        break;
      case 'defaite':
        this.souffle('lowpass', 2500, 60, 0.42, 2);
        [440, 349.23, 293.66, 220].forEach((f, i) => this.note(f, 'triangle', 0.09, 2.2, 0.5 + i * 0.5, 0.7));
        break;
      case 'franchie':
        // l'accord de l'aube, sans sa dernière note : ce n'est pas fini
        this.cloche(293.66, 0.1);
        [293.66, 369.99, 440].forEach((f, i) => this.note(f, 'triangle', 0.09, 1.7, 0.22 + i * 0.2, 0.6));
        break;
      case 'victoire':
        this.cloche(293.66, 0.15);
        [293.66, 369.99, 440, 587.33].forEach((f, i) => this.note(f, 'triangle', 0.09, 3.4, 0.4 + i * 0.32, 0.7));
        break;
    }
  }

  /** `vie` : plus elle est basse, plus le monde s'étouffe et le cœur s'entend. */
  suivre(vie: number, enJeu: boolean, air: Air, humeur: Omit<Humeur, 'mal'>): void {
    if (!this.ctx || !this.actif || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const alerte = Math.max(0, 1 - vie / JOUEUR.seuilAlerte);
    this.filtre.frequency.setTargetAtTime(enJeu ? 9500 - 7600 * alerte : 5000, t, 0.15);
    this.feu.gain.setTargetAtTime(0.055, t, 0.12);
    this.vent.gain.setTargetAtTime(0.055, t, 0.4);

    if (t > this.prochainCrepitement) {
      this.prochainCrepitement = t + 0.05 + Math.random() * 0.4;
      this.souffle('highpass', 1500 + Math.random() * 2600, 1300, 0.018 + Math.random() * 0.035, 0.03);
    }
    if (this.volumes.musique > 0) this.musique.suivre(air, { ...humeur, mal: enJeu ? alerte : 0 });
    if (enJeu && alerte > 0 && t > this.prochainBattement) {
      this.prochainBattement = t + 1.1 - 0.45 * alerte;
      this.note(56, 'sine', 0.42, 0.16, 0, 0, 0.7);
      this.note(50, 'sine', 0.3, 0.2, 0.17, 0, 0.7);
    }
  }
}
