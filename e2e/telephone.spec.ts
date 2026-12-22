import { expect, test, type Page } from '@playwright/test';
import type { Partie } from '../src/moteur/partie';

type Prise = Window & { lampiste: { partie: Partie; etat: string } };

interface Etat { etat: string; phase: string; x: number; y: number; flamme: number; halo: number; concentration: number; allumes: number; niveau: number }

const lire = (page: Page): Promise<Etat> => page.evaluate(() => {
  const { partie: p, etat } = (window as unknown as Prise).lampiste;
  return { etat, phase: p.phase, x: p.joueur.x, y: p.joueur.y, flamme: p.flamme, halo: p.halo, concentration: p.joueur.concentration, allumes: p.nbAllumes, niveau: p.niveau };
});

/** Un vrai doigt, par le protocole du navigateur. */
async function doigt(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const envoyer = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  return {
    glisser: async (dx: number, dy: number) => {
      await envoyer('touchStart', 200, 640);
      for (let i = 1; i <= 4; i++) await envoyer('touchMove', 200 + (dx * i) / 4, 640 + (dy * i) / 4);
    },
    lacher: () => envoyer('touchEnd'),
  };
}

async function commencer(page: Page): Promise<void> {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.goto('./?essai&graine=11');
  await expect(page.getByRole('heading', { name: 'Le Dernier Lampiste' })).toBeVisible();
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  expect(erreurs).toEqual([]);
}

test('glisser fait marcher, lâcher concentre la lumière', async ({ page }) => {
  await commencer(page);
  const avant = await lire(page);
  const d = await doigt(page);
  await d.glisser(0, -60);
  await expect.poll(async () => (await lire(page)).y).toBeLessThan(avant.y - 90);
  const enMarche = await lire(page);
  expect(enMarche.concentration).toBe(0);
  expect(enMarche.flamme).toBeLessThan(avant.flamme);

  await d.lacher();
  await expect.poll(async () => (await lire(page)).concentration).toBe(1);
  const repos = await lire(page);
  await expect.poll(async () => (await lire(page)).flamme).toBeGreaterThan(repos.flamme + 1);
  const apres = await lire(page);
  expect(apres.halo).toBeLessThan(enMarche.halo);
  expect(Math.abs(apres.y - repos.y)).toBeLessThan(3);
});

test('tenir près d’un réverbère le rallume, puis on choisit une amélioration', async ({ page }) => {
  await commencer(page);
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    const r = p.reverberes[0]!;
    Object.assign(p.joueur, { x: r.x + 30, y: r.y + 24 });
    p.ennemis = [];
    p.flamme = 95;
  });
  await expect.poll(async () => (await lire(page)).flamme).toBeLessThan(90);
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.reverberes[0]!.progres = 0.97;
  });
  await expect.poll(async () => (await lire(page)).allumes).toBe(1);

  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.cireRecue = 999; });
  const cartes = page.locator('.carte');
  await expect(cartes).toHaveCount(3);
  await expect(cartes.first()).toContainText('Gain');
  await expect(cartes.first()).toContainText('Prix');
  // les trois cartes tiennent à l'écran, sans défiler
  const bas = await cartes.last().boundingBox();
  expect(bas!.y + bas!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.cireRecue = 0; });
  await page.waitForTimeout(400);
  await cartes.first().tap();
  await expect(cartes).toHaveCount(0);
  expect((await lire(page)).niveau).toBe(2);
});

test('perdre la flamme termine la nuit, et l’on peut repartir', async ({ page }) => {
  await commencer(page);
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.toucher(999, 0, 0); });
  await expect(page.getByRole('heading', { name: 'La mèche fume encore' })).toBeVisible();
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('dernier-lampiste')!));
  expect(record).toMatchObject({ version: 1, nuits: 1 });
  await page.getByRole('button', { name: 'Rallumer la mèche' }).tap();
  await expect.poll(async () => (await lire(page)).phase).toBe('jeu');
});

test('le son se coupe et le choix est retenu', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Couper le son' }).tap();
  await expect(page.getByRole('button', { name: 'Remettre le son' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Remettre le son' })).toBeVisible();
});

test('le jeu s’ouvre et se joue hors ligne', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBe(1);
  await context.setOffline(true);
  await page.goto('./?essai');
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  expect(await page.evaluate(() => document.fonts.check('20px "IM Fell English"'))).toBe(true);
});
