import { expect, test } from '@playwright/test';
import type { Partie } from '../src/moteur/partie';

test.use({
  // sans carte graphique, le navigateur l'imite : fidèle, mais très lent sur une machine partagée. Une petite page suffit à le prouver.
  viewport: { width: 300, height: 600 },
  deviceScaleFactor: 1,
  actionTimeout: 25_000,
  launchOptions: { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] },
});

type Peintre = { rendu: { cran: number; crans: readonly unknown[]; regler(c: number): void; dessiner(...a: unknown[]): void }; partie: unknown };

test('quand la finesse change en pleine nuit, le personnage garde sa taille et sa place', async ({ page }) => {
  test.setTimeout(90_000);
  // un écran fin, comme celui d’un vrai téléphone : c’est là que les crans diffèrent
  await page.addInitScript(() => Object.defineProperty(window, 'devicePixelRatio', { get: () => 3 }));
  await page.goto('./?essai&graine=7&qualite=0&rendu=gl');
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).click();
  await page.waitForTimeout(600);
  const ecarts = await page.evaluate(() => {
    const { rendu: r, partie: p } = (window as unknown as { lampiste: Peintre }).lampiste;
    window.requestAnimationFrame = () => 0; // le jeu s'arrête : seule la finesse change
    const toile = document.querySelector<HTMLCanvasElement>('#scene')!;
    const petit = document.createElement('canvas');
    petit.width = petit.height = 60;
    const c = petit.getContext('2d', { willReadFrequently: true })!;
    /** Le milieu de l'écran, où se tient le personnage, ramené à la même taille à tout cran. */
    const voir = (cran: number): Uint8ClampedArray => {
      r.regler(cran);
      r.dessiner(p, 1, 0, null);
      const { width: l, height: h } = toile;
      c.drawImage(toile, l * 0.25, h * 0.4 - l * 0.25, l * 0.5, l * 0.5, 0, 0, 60, 60);
      return c.getImageData(0, 0, 60, 60).data;
    };
    /** Part des pixels nettement différents. */
    const ecart = (a: Uint8ClampedArray, b: Uint8ClampedArray): number => {
      let n = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 110) n++;
      return (100 * n) / (a.length / 4);
    };
    // la nuit a commencé au dernier cran : on monte, puis on redescend, d'un cran à son voisin
    const n = r.crans.length - 1;
    const suite = [2, 1, 0, 1, 2].filter((k) => k < n);
    let avant = voir(suite[0]!);
    const premier = avant;
    const dits = suite.slice(1).map((k) => { const v = voir(k); const e = ecart(avant, v); avant = v; return e; });
    return { dits, retour: ecart(premier, avant), taille: toile.width };
  });
  expect(Math.max(...ecarts.dits)).toBeLessThan(1);
  expect(ecarts.retour).toBeLessThan(0.5);
});

test('une fois la nuit prête, ni ombre nouvelle ni gardien ne font attendre la carte', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./?essai&graine=7&qualite=2&rendu=gl');
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).click();
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => {
    const { rendu, partie: p } = (window as unknown as { lampiste: { rendu: Peintre['rendu'] & { prepare: boolean; atelier: { avancer(): void } }; partie: {
      joueur: { x: number; y: number }; faireNaitre(t: string, x: number, y: number): { etat: string }; appelerGardien(): unknown; ennemis: { etat: string; t: number }[]; reverberes: { allume: boolean }[];
    } } }).lampiste;
    window.requestAnimationFrame = () => 0;
    let taches = 0;
    for (; !rendu.prepare && taches < 2000; taches++) rendu.atelier.avancer();
    // tout ce qui coûte : une image envoyée à la carte, une toile dessinée au canevas
    const G = WebGL2RenderingContext.prototype;
    const envoyer = G.texSubImage2D;
    let points = 0;
    let toiles = 0;
    G.texSubImage2D = function (this: WebGL2RenderingContext, ...a: unknown[]) {
      const image = a.at(-1);
      if (image instanceof HTMLCanvasElement) points += image.width * image.height;
      return (envoyer as (...x: unknown[]) => void).apply(this, a);
    } as typeof envoyer;
    const creer = document.createElement.bind(document);
    document.createElement = ((n: string) => { if (n === 'canvas') toiles++; return creer(n); }) as typeof document.createElement;
    ['rampant', 'moucheur', 'mime', 'veuve', 'ancien', 'sonneur', 'jumelle', 'porteur', 'mere'].forEach((t, i) => p.faireNaitre(t, p.joueur.x + Math.cos(i) * 90, p.joueur.y + Math.sin(i) * 90));
    p.appelerGardien();
    for (const e of p.ennemis) e.t = 5;
    for (const l of p.reverberes) l.allume = true;
    for (let i = 0; i < 3; i++) rendu.dessiner(p, 1, 0.1, null);
    return { taches, points, toiles };
  });
  expect(r.taches).toBeGreaterThan(20);
  expect(r.toiles).toBe(0);
  // il reste le droit à quelques lueurs, grandes comme un timbre
  expect(r.points).toBeLessThan(120_000);
});

test('les six jouets, le feu et la glace ne font pas attendre la carte non plus', async ({ page }) => {
  test.setTimeout(90_000);
  const plaintes: string[] = [];
  page.on('pageerror', (e) => plaintes.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' || /GL_INVALID|INVALID_/.test(m.text())) plaintes.push(m.text()); });
  await page.goto('./?essai&graine=7&qualite=2&rendu=gl');
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).click();
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => {
    const { rendu, partie: p } = (window as unknown as { lampiste: {
      rendu: Peintre['rendu'] & { prepare: boolean; atelier: { avancer(): void }; recevoir(e: unknown, p: unknown): void }; partie: Partie;
    } }).lampiste;
    window.requestAnimationFrame = () => 0;
    for (let i = 0; !rendu.prepare && i < 2000; i++) rendu.atelier.avancer();
    const G = WebGL2RenderingContext.prototype;
    const envoyer = G.texSubImage2D;
    let points = 0;
    let toiles = 0;
    G.texSubImage2D = function (this: WebGL2RenderingContext, ...a: unknown[]) {
      const image = a.at(-1);
      if (image instanceof HTMLCanvasElement) points += image.width * image.height;
      return (envoyer as (...x: unknown[]) => void).apply(this, a);
    } as typeof envoyer;
    const creer = document.createElement.bind(document);
    document.createElement = ((n: string) => { if (n === 'canvas') toiles++; return creer(n); }) as typeof document.createElement;
    const vus = new Set<string>();
    for (const niveau of [5, 6]) {
      Object.assign(p.niveaux, { artifice: niveau, cerceau: niveau, cerfvolant: niveau, boite: niveau, soldats: niveau, marionnettes: niveau, briquet: 3, neige: 3, chardon: 3, veilleuse: 3 });
      for (let i = 0; i < 26; i++) p.faireNaitre(i % 9 ? 'rampant' : 'ancien', p.joueur.x + Math.cos(i) * (70 + i * 5), p.joueur.y + Math.sin(i) * (70 + i * 5));
      for (const e of p.ennemis) if (e.type === 'ancien') e.vie = 1e6; // ceux-là restent debout assez longtemps pour geler
      for (let i = 0; i < 300; i++) {
        p.vie = p.stats.vieMax;
        p.cires = []; // pas de niveau en plus : personne n'est là pour choisir
        p.avancer(1 / 60, { x: 0, y: 0 });
        for (const e of p.relever()) rendu.recevoir(e, p);
        for (const nom of ['fusees', 'cerceaux', 'cerfs', 'boites', 'soldats', 'marionnettes'] as const) if (p.arsenal[nom].length) vus.add(nom);
        if (p.ennemis.some((e) => e.froid < 0)) vus.add('glace');
        if (p.ennemis.some((e) => e.brulureReste > 0)) vus.add('feu');
        if (i % 25 === 24) rendu.dessiner(p, 1, 0.1, null);
      }
    }
    return { vus: [...vus].sort(), points, toiles, phase: p.phase };
  });
  expect(r.phase).toBe('jeu');
  expect(r.vus).toEqual(['boites', 'cerceaux', 'cerfs', 'feu', 'fusees', 'glace', 'marionnettes', 'soldats']);
  expect(r.toiles).toBe(0);
  expect(r.points).toBeLessThan(120_000);
  expect(plaintes).toEqual([]);
});

test('ce qui reste à préparer avance aussi pendant une pause', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./?essai&graine=7&qualite=2&rendu=gl');
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).click();
  await page.getByRole('button', { name: 'Pause' }).click();
  const reste = (): Promise<number> => page.evaluate(() => (window as unknown as { lampiste: { rendu: { atelier: { reste: number } } } }).lampiste.rendu.atelier.reste);
  const avant = await reste();
  expect(avant).toBeGreaterThan(40);
  await expect.poll(reste, { timeout: 40_000 }).toBe(0);
  expect(await page.evaluate(() => (window as unknown as { lampiste: { etat: string } }).lampiste.etat)).toBe('pause');
});

test('elle peint la ville et la nuit sans une erreur, et le jeu survit si elle disparaît', async ({ page }, info) => {
  test.setTimeout(90_000);
  const plaintes: string[] = [];
  page.on('pageerror', (e) => plaintes.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID|INVALID_/.test(m.text())) plaintes.push(m.text());
  });
  await page.addInitScript(() => {
    const t: number[] = ((window as unknown as { images: number[] }).images = []);
    const suivre = (): void => { t.push(Math.round(performance.now())); requestAnimationFrame(suivre); };
    requestAnimationFrame(suivre);
  });
  await page.goto('./?essai&graine=7&qualite=0&rendu=gl');
  const moteur = (): Promise<string> => page.evaluate(() => (window as unknown as { lampiste: { rendu: { moteur: string } } }).lampiste.rendu.moteur);
  expect(await moteur()).toBe('carte graphique');
  const images = (): Promise<number[]> => page.evaluate(() => (window as unknown as { images: number[] }).images);
  await expect.poll(async () => (await images()).length, { timeout: 40_000, message: 'la ville doit s’animer' }).toBeGreaterThan(5);
  info.annotations.push({ type: 'premières images (ms)', description: (await images()).slice(0, 12).join(' ') });
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).click();
  await page.waitForTimeout(1200);
  /** Clarté moyenne de l'écran, et combien de clartés différentes on y trouve. */
  const regarder = async (): Promise<{ clarte: number; nuances: number }> => {
    const png = (await page.screenshot({ scale: 'css' })).toString('base64');
    return page.evaluate(async (b) => {
      const im = new Image();
      im.src = `data:image/png;base64,${b}`;
      await im.decode();
      const t = document.createElement('canvas');
      t.width = 40;
      t.height = 80;
      const c = t.getContext('2d')!;
      c.drawImage(im, 0, 0, 40, 80);
      const d = c.getImageData(0, 0, 40, 80).data;
      const l = Array.from({ length: 3200 }, (_, i) => Math.round((d[i * 4]! + d[i * 4 + 1]! + d[i * 4 + 2]!) / 3));
      return { clarte: l.reduce((a, x) => a + x, 0) / l.length, nuances: new Set(l).size };
    }, png);
  };
  // une ombre vaincue ne disparaît pas : elle brûle, avec son propre nuanceur
  const restes = await page.evaluate(() => {
    const { partie: p, rendu: r } = (window as unknown as { lampiste: { partie: { joueur: { x: number; y: number }; ennemis: unknown[]; faireNaitre(t: string, x: number, y: number): void; blesser(e: unknown, d: number, c: boolean): void }; rendu: { recevoir(e: unknown, p: unknown): void; restes: { liste: unknown[] } } } }).lampiste;
    r.recevoir({ type: 'mort', x: p.joueur.x + 50, y: p.joueur.y, ennemi: 'ancien', taille: 1 }, p);
    return r.restes.liste.length;
  });
  expect(restes).toBe(1);
  await page.waitForTimeout(400);
  const vue = await regarder();
  expect(vue.clarte).toBeGreaterThan(40);
  expect(vue.nuances).toBeGreaterThan(60);
  expect(plaintes).toEqual([]);

  // le téléphone reprend sa carte graphique, et ne la rend pas
  await page.evaluate(() => document.querySelector<HTMLCanvasElement>('#scene')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect.poll(moteur, { timeout: 25_000 }).toBe('canevas');
  await page.waitForTimeout(300);
  expect((await regarder()).clarte).toBeGreaterThan(40);
});
