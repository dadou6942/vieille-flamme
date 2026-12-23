import { expect, test } from '@playwright/test';

test.use({
  // sans carte graphique, le navigateur l'imite : fidèle, mais très lent sur une machine partagée. Une petite page suffit à le prouver.
  viewport: { width: 300, height: 600 },
  deviceScaleFactor: 1,
  actionTimeout: 25_000,
  launchOptions: { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] },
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
