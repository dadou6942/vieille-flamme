import { expect, test, type Page } from '@playwright/test';
import type { Partie } from '../src/moteur/partie';

type Prise = Window & { lampiste: { partie: Partie; etat: string } };

interface Etat { etat: string; phase: string; x: number; y: number; vie: number; flamme: number; embrasements: number; allumes: number; niveau: number }

const lire = (page: Page): Promise<Etat> => page.evaluate(() => {
  const { partie: p, etat } = (window as unknown as Prise).lampiste;
  return { etat, phase: p.phase, x: p.joueur.x, y: p.joueur.y, vie: p.vie, flamme: p.flamme, embrasements: p.bilan.embrasements, allumes: p.nbAllumes, niveau: p.niveau };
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

test('glisser fait marcher, lâcher embrase quand la flamme est pleine', async ({ page }) => {
  await commencer(page);
  const avant = await lire(page);
  const d = await doigt(page);
  await d.glisser(0, -60);
  await expect.poll(async () => (await lire(page)).y).toBeLessThan(avant.y - 90);
  await d.lacher();
  await page.waitForTimeout(150);
  expect((await lire(page)).embrasements).toBe(0); // pas pleine : on s'arrête, sans rien dépenser

  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.flamme = 100; });
  await expect(page.locator('.flamme')).toContainText('Lâche');
  await d.glisser(40, 0);
  expect((await lire(page)).flamme).toBe(100);
  await d.lacher();
  await expect.poll(async () => (await lire(page)).embrasements).toBe(1);
  expect((await lire(page)).flamme).toBeLessThan(50);
});

test('la pause et les choix n’embrasent pas à la place du joueur', async ({ page }) => {
  await commencer(page);
  const d = await doigt(page);
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.flamme = 100; });
  await d.glisser(0, -40);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'La Nuit attend' })).toBeVisible();
  await d.lacher();
  await page.getByRole('button', { name: 'Reprendre' }).tap();
  await page.waitForTimeout(250);
  const e = await lire(page);
  expect(e.etat).toBe('jeu');
  expect(e.embrasements).toBe(0);
});

test('la nuit se voit : plus d’écran noir, même blessé', async ({ page }) => {
  await commencer(page);
  await page.evaluate(() => { const { partie } = (window as unknown as Prise).lampiste; partie.vie = 12; partie.flamme = 0; });
  await page.waitForTimeout(300);
  // clarté moyenne d'une bande de rue loin du halo, en bas de l'écran
  const clarte = await page.evaluate(() => new Promise<number>((fin) => requestAnimationFrame(() => {
    const t = document.querySelector<HTMLCanvasElement>('#scene')!;
    const c = document.createElement('canvas');
    c.width = 40; c.height = 80;
    const x = c.getContext('2d')!;
    x.drawImage(t, 0, 0, 40, 80);
    const d = x.getImageData(4, 60, 32, 14).data;
    let s = 0;
    for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!;
    fin(s / (d.length / 4));
  })));
  expect(clarte).toBeGreaterThan(28);
});

test('tenir près d’un réverbère le rallume, puis on choisit une amélioration', async ({ page }) => {
  await commencer(page);
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    const r = p.reverberes[0]!;
    Object.assign(p.joueur, { x: r.x + 30, y: r.y + 24 });
    p.ennemis = [];
  });
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.reverberes[0]!.progres = 0.97;
  });
  await expect.poll(async () => (await lire(page)).allumes).toBe(1);

  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.cireRecue = 999; });
  const cartes = page.locator('.carte');
  await expect(cartes).toHaveCount(3);
  await expect(cartes.first()).toContainText(/Puissance|Lumière|Vie/);
  // les trois cartes tiennent à l'écran, sans défiler
  const bas = await cartes.last().boundingBox();
  expect(bas!.y + bas!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.cireRecue = 0; });
  await page.waitForTimeout(400);
  await cartes.first().tap();
  await expect(cartes).toHaveCount(0);
  expect((await lire(page)).niveau).toBe(2);
});

test('perdre la vie termine la nuit, et l’on peut repartir', async ({ page }) => {
  await commencer(page);
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.toucher(999, 0, 0); });
  await expect(page.getByRole('heading', { name: 'La mèche fume encore' })).toBeVisible();
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('dernier-lampiste')!));
  expect(record).toMatchObject({ version: 2, nuits: 1 });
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
