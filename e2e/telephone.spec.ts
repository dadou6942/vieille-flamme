import { expect, test, type Page } from '@playwright/test';
import type { Partie } from '../src/moteur/partie';
import { VERSION, type Sauvegarde } from '../src/sauvegarde';

type Prise = Window & { lampiste: { partie: Partie; etat: string; save: Sauvegarde } };

interface Etat { etat: string; phase: string; x: number; y: number; vie: number; immobile: boolean; ondes: number; allumes: number; niveau: number; temps: number }

const lire = (page: Page): Promise<Etat> => page.evaluate(() => {
  const { partie: p, etat } = (window as unknown as Prise).lampiste;
  return { etat, phase: p.phase, x: p.joueur.x, y: p.joueur.y, vie: p.vie, immobile: p.joueur.immobile, ondes: p.ondes.length, allumes: p.nbAllumes, niveau: p.niveau, temps: p.temps };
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

/** Un doigt ne choisit pas en moins d'un tiers de seconde : le jeu ignore exprès les touches si rapides. */
async function choisir(page: Page, carte = '.carte'): Promise<void> {
  await expect(page.locator(carte).first()).toBeVisible();
  await page.waitForTimeout(380);
  await page.locator(carte).first().tap();
}

async function commencer(page: Page): Promise<void> {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.goto('./?essai&graine=11');
  await expect(page.getByRole('heading', { name: 'Noctambre' })).toBeVisible();
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  expect(erreurs).toEqual([]);
}

test('glisser fait marcher, lâcher arrête, et rien de plus', async ({ page }) => {
  await commencer(page);
  const avant = await lire(page);
  const d = await doigt(page);
  await d.glisser(0, -60);
  await expect.poll(async () => (await lire(page)).y).toBeLessThan(avant.y - 90);
  await d.lacher();
  await expect.poll(async () => (await lire(page)).immobile).toBe(true);
  await page.waitForTimeout(250);
  const arret = await lire(page);
  await page.waitForTimeout(400);
  const apres = await lire(page);
  expect(Math.abs(apres.y - arret.y)).toBeLessThan(2);
  expect(apres.ondes).toBe(0);
  expect(apres.vie).toBe(100);
});

test('la barre de cire annonce le niveau, et se vide quand on choisit', async ({ page }) => {
  await commencer(page);
  await expect(page.getByLabel('Niveau 1', { exact: true })).toBeVisible();
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.cireRecue = 4; });
  await expect(page.locator('.jauge.cire')).toHaveAttribute('aria-valuenow', '80');
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.cireRecue = 5; });
  await expect(page.getByRole('heading', { name: 'Niveau 2' })).toBeVisible();
  await choisir(page);
  await expect(page.getByLabel('Niveau 2', { exact: true })).toBeVisible();
  await expect(page.locator('.jauge.cire')).toHaveAttribute('aria-valuenow', '0');
});

test('la nuit se voit : plus d’écran noir, même blessé', async ({ page }) => {
  await commencer(page);
  await page.evaluate(() => { const { partie } = (window as unknown as Prise).lampiste; partie.vie = 12; });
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

test('tenir près d’une lampe la rallume, puis on choisit une amélioration', async ({ page }) => {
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
  await expect(cartes.first()).toContainText(/Arme|Objet/);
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
  expect(record).toMatchObject({ version: VERSION, nuits: 1 });
  await page.getByRole('button', { name: 'Rallumer la mèche' }).tap();
  await expect.poll(async () => (await lire(page)).phase).toBe('jeu');
});

/** Ouvre le jeu avec une sauvegarde déjà avancée. */
async function revenirAvec(page: Page, save: object): Promise<void> {
  await page.addInitScript((s) => { if (!localStorage.getItem('dernier-lampiste')) localStorage.setItem('dernier-lampiste', s); }, JSON.stringify({ version: 5, nuits: 3, ...save }));
  await page.goto('./?essai&graine=11');
  await expect(page.locator('#attente:not(.parti)')).toHaveCount(0); // l'écran de chargement ne prend plus le doigt
}

/** Un doigt qui balaie l'écran, d'un point à un autre, puis se lève. */
async function balayer(page: Page, [x0, y0]: [number, number], [x1, y1]: [number, number], arret = 0): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const envoyer = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await envoyer('touchStart', x0, y0);
  for (let i = 1; i <= 8; i++) {
    await envoyer('touchMove', x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8);
    await page.waitForTimeout(12);
  }
  if (arret) await page.waitForTimeout(arret);
  await envoyer('touchEnd');
}

/** Les cinq lieux entre deux nuits, sous le pouce ; le départ au milieu. */
const onglet = (page: Page, nom: 'Jouer' | 'Talents' | 'Armoire' | 'Bourg' | 'Album') => page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${nom}`) });

test('les onglets mènent partout, et une feuille ouverte se referme', async ({ page }) => {
  await revenirAvec(page, { lampes: 9, etincelles: 30 });
  await expect(onglet(page, 'Jouer')).toHaveAttribute('aria-current', 'page');
  await onglet(page, 'Armoire').tap();
  await expect(page.getByRole('heading', { name: 'L’armoire' })).toBeVisible();
  await onglet(page, 'Talents').tap();
  await expect(page.getByRole('heading', { name: 'Les talents' })).toBeVisible();
  await onglet(page, 'Jouer').tap();
  const feuille = page.getByRole('dialog', { name: 'Partir avec' });
  for (const fermer of [() => page.keyboard.press('Escape'), () => page.touchscreen.tap(200, 40), () => page.locator('.feuille .fermer').tap()]) {
    await page.getByRole('button', { name: /^Arme de départ/ }).tap();
    await expect(feuille).toBeVisible();
    await fermer();
    await expect(feuille).toHaveCount(0);
  }
  // rien ne passe sous la barre d'onglets : le bouton principal reste entier
  const bouton = await page.getByRole('button', { name: 'Entrer dans la Nuit' }).boundingBox();
  const barre = await page.getByRole('navigation').boundingBox();
  expect(bouton!.y + bouton!.height).toBeLessThanOrEqual(barre!.y);
  // le départ est au milieu de l'écran
  const partir = await onglet(page, 'Jouer').boundingBox();
  expect(Math.abs(partir!.x + partir!.width / 2 - page.viewportSize()!.width / 2)).toBeLessThan(2);
});

test('on passe d’un lieu à l’autre en glissant de côté', async ({ page }) => {
  await revenirAvec(page, { version: VERSION, lampes: 9 });
  const ici = (nom: Parameters<typeof onglet>[1]) => expect(onglet(page, nom)).toHaveAttribute('aria-current', 'page');
  await ici('Jouer');
  await balayer(page, [320, 300], [60, 310]);
  await ici('Bourg');
  await expect(page.locator('.ecran')).toHaveCount(1); // l'écran quitté ne reste pas derrière
  await balayer(page, [320, 200], [60, 205]);
  await ici('Album');
  await expect(page.locator('.ecran')).toHaveCount(1);
  await balayer(page, [320, 200], [60, 205]); // plus rien de ce côté
  await ici('Album');
  await balayer(page, [100, 200], [150, 200], 200); // un doigt qui hésite ne tourne pas la page
  await ici('Album');
  await balayer(page, [60, 200], [320, 205]);
  await ici('Bourg');
});

test('la feuille de la cité se tire jusqu’en haut, puis se rabat', async ({ page }) => {
  await revenirAvec(page, { version: VERSION, lampes: 58, nuits: 20 });
  await onglet(page, 'Bourg').tap();
  const haut = () => page.locator('.plan').evaluate((e) => Math.round(e.getBoundingClientRect().top));
  const ecran = page.viewportSize()!.height;
  await expect.poll(haut).toBeGreaterThan(ecran * 0.3);
  await expect(page.getByRole('button', { name: 'Agrandir' })).toHaveAttribute('aria-expanded', 'false');
  await page.locator('.cite').evaluate((e) => Promise.all(e.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)));
  await balayer(page, [200, ecran * 0.7], [200, ecran * 0.35]);
  await expect.poll(haut).toBeLessThan(30);
  // en haut, le doigt fait défiler la liste
  await balayer(page, [200, ecran * 0.7], [200, ecran * 0.35], 150);
  await expect.poll(() => page.locator('.gens').evaluate((e) => e.scrollTop)).toBeGreaterThan(80);
  expect(await haut()).toBeLessThan(30);
  // la poignée la rabat, et la touche aussi
  await balayer(page, [200, 30], [200, ecran * 0.6]);
  await expect.poll(haut).toBeGreaterThan(ecran * 0.3);
  await page.getByRole('button', { name: 'Agrandir' }).tap();
  await expect.poll(haut).toBeLessThan(30);
  await expect(page.getByRole('button', { name: 'Réduire' })).toBeVisible();
});

test('un téléphone couché garde une image et tous ses boutons', async ({ page }) => {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.setViewportSize({ width: 740, height: 360 });
  await revenirAvec(page, { lampes: 9 });
  await onglet(page, 'Bourg').tap();
  await onglet(page, 'Jouer').tap();
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(() => page.evaluate(() => (window as unknown as Prise).lampiste.partie.temps)).toBeGreaterThan(0.3);
  // l'écran est bas : ni titre ni jauge du gardien ne tombent sur le personnage, au milieu
  const titre = await page.locator('.lieu.la').boundingBox();
  expect(titre!.y).toBeGreaterThan(360 * 0.6);
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.appelerGardien(); });
  await expect(page.locator('.gardien')).toBeVisible();
  const jauge = await page.locator('.gardien').boundingBox();
  expect(jauge!.y + jauge!.height).toBeLessThan(360 * 0.25);
  expect(jauge!.x + jauge!.width).toBeLessThan((await page.getByRole('button', { name: 'Pause' }).boundingBox())!.x);
  expect(erreurs).toEqual([]);
});

/** Un iPhone, jeu installé, dont Safari perd les annonces de rotation et mesure la page trop courte de la barre d'état. */
async function installerSurIphone(page: Page): Promise<(debout: boolean) => Promise<void>> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true });
    Object.defineProperty(screen, 'height', { get: () => 852 });
    const ajouter = window.addEventListener.bind(window);
    window.addEventListener = ((type: string, f: EventListener, o?: AddEventListenerOptions) => { if (type !== 'resize') ajouter(type, f, o); }) as typeof window.addEventListener;
  });
  const cdp = await page.context().newCDPSession(page);
  return async (debout) => {
    await page.setViewportSize(debout ? { width: 393, height: 793 } : { width: 852, height: 393 });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: debout ? { top: 59, bottom: 34, left: 0, right: 0 } : { top: 0, bottom: 21, left: 59, right: 59 } });
  };
}

test('tourner l’iPhone n’étire jamais l’image, même si Safari se trompe', async ({ page }) => {
  const tourner = await installerSurIphone(page);
  /** Rapport entre l'étirement en largeur et en hauteur : 1 quand un rond reste rond. */
  const etirement = () => page.evaluate(() => {
    const t = document.querySelector<HTMLCanvasElement>('#scene')!;
    return Math.abs(t.clientWidth / t.width / (t.clientHeight / t.height) - 1);
  });
  await tourner(false);
  await revenirAvec(page, { lampes: 9 });
  await expect.poll(etirement).toBeLessThan(0.01);
  await tourner(true);
  await expect.poll(etirement).toBeLessThan(0.01);
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  for (const debout of [false, true]) {
    await tourner(debout);
    await expect.poll(etirement).toBeLessThan(0.01);
  }
  // la rue couvre la bande du bas, et les jauges restent sous la barre d'état
  expect(await page.locator('#scene').evaluate((t) => t.clientHeight)).toBe(852);
  expect((await page.locator('.medaille').boundingBox())!.y).toBeGreaterThan(59 + 10);
});

test('l’atelier vend un talent, qui compte dès la nuit suivante', async ({ page }) => {
  await revenirAvec(page, { etincelles: 20 });
  await onglet(page, 'Talents').tap();
  await expect(page.getByRole('heading', { name: 'Les talents' })).toBeVisible();
  await page.getByRole('button', { name: /^Vie :/ }).tap();
  await expect(page.getByRole('button', { name: /^Vie :/ })).toBeDisabled(); // 8 lucioles ne suffisent plus
  await onglet(page, 'Jouer').tap();
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(async () => (await lire(page)).vie).toBe(110);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('dernier-lampiste')!));
  expect(save).toMatchObject({ etincelles: 8, talents: { coeur: 1 } });
});

test('l’arme de départ se choisit, et une arme fermée dit comment l’ouvrir', async ({ page }) => {
  await revenirAvec(page, { lampes: 5 });
  await page.getByRole('button', { name: 'Arme de départ : Petite lampe. Changer' }).tap();
  const cloche = page.getByRole('button', { name: /^Cloche/ });
  await expect(cloche).toContainText('Encore 2 lampes à rallumer');
  await cloche.tap({ force: true });
  await expect(cloche).toBeVisible(); // la feuille reste ouverte : rien n'a été choisi
  await page.getByRole('button', { name: /^Le Manège/ }).tap();
  await expect(page.getByRole('button', { name: 'Arme de départ : Le Manège. Changer' })).toBeVisible();
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(() => page.evaluate(() => (window as unknown as Prise).lampiste.partie.niveaux.encensoir)).toBe(1);
});

test('un habitant rentré prend la lampe, et part avec son arme et sa façon de jouer', async ({ page }) => {
  await revenirAvec(page, { version: VERSION, nuits: 9, lampes: 40, habitants: { veuve: { etape: 1, progres: 0, vu: true } } });
  await page.getByRole('button', { name: 'Personnage : Noctambre. Changer' }).tap();
  const feuille = page.getByRole('dialog', { name: 'Qui porte la lampe' });
  await expect(feuille).toBeVisible();
  // un absent se regarde, mais ne se prend pas
  await feuille.getByRole('button', { name: /^Jules/ }).tap();
  await expect(feuille.getByRole('heading', { name: 'Jules' })).toBeVisible();
  await expect(feuille.getByRole('button', { name: /^Partir avec/ })).toHaveCount(0);
  await feuille.getByRole('button', { name: /^Rose/ }).tap();
  await feuille.getByRole('button', { name: 'Partir avec Rose' }).tap();
  await expect(feuille).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('dernier-lampiste')!).perso)).toBe('veuve');
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  expect(await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.cireRecue = 1000;
    return [p.perso.id, p.niveaux.phalenes, p.niveaux.lanterne];
  })).toEqual(['veuve', 1, 0]);
  await expect(page.locator('.carte')).toHaveCount(4);
});

test('la cinquième lampe fait venir le Veilleur, et sa fin fait venir l’aube', async ({ page }) => {
  await commencer(page);
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.ennemis = [];
    p.reverberes.forEach((r, i) => { r.allume = i > 0; });
    const r = p.reverberes[0]!;
    r.progres = 0.99;
    Object.assign(p.joueur, { x: r.x + 30, y: r.y + 24 });
  });
  await expect(page.getByText('Cœur-Creux')).toBeVisible({ timeout: 8000 });
  await expect.poll(() => page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.vie = p.stats.vieMax;
    p.cireRecue = 0;
    if (p.gardien && !p.gardien.intouchable) p.blesser(p.gardien.e, 1e9, true);
    return p.phase;
  }), { timeout: 30_000 }).toBe('victoire'); // il se referme deux fois avant de céder
  await expect(page.getByRole('heading', { name: 'L’aube' })).toBeVisible({ timeout: 9000 });
  await expect(page.getByText(/lucioles rapportées/)).toBeVisible();
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('dernier-lampiste')!));
  expect(save).toMatchObject({ victoires: 1, record: 5, lampes: 5, profondeurMax: 2 });

  // l'aube laisse des objets, et la cité se rallume : Blanche est rentrée
  expect(await page.locator('.seuil-laisse .objet').count()).toBeGreaterThanOrEqual(5);
  await expect(page.getByText('De retour sur le quai : Alice, la marchande de bougies')).toBeVisible();
  await page.getByRole('button', { name: 'Revenir au bourg' }).tap();
  await onglet(page, 'Bourg').tap();
  await expect(page.getByRole('heading', { name: 'Alice, la marchande de bougies' })).toBeVisible();
  await expect(page.getByText('Encore 1 lampe, et quelqu’un rentrera.')).toBeVisible();
});

const lireSave = (page: Page): Promise<Record<string, unknown>> => page.evaluate(() => JSON.parse(localStorage.getItem('dernier-lampiste')!));

test('dans la malle, trois objets pareils en font un meilleur, qu’on porte la nuit suivante', async ({ page }) => {
  await revenirAvec(page, { lampes: 8, malle: { gabardine: [3, 0, 0, 0], chapeau: [1, 1, 0, 0] }, portes: { habit: { id: 'gabardine', grade: 0 }, coiffe: { id: 'chapeau', grade: 0 } } });
  await onglet(page, 'Armoire').tap();
  await page.locator('.casier [data-objet=gabardine]').tap();
  await page.getByRole('button', { name: 'Fondre les trois' }).tap();
  // la fiche dit à quelle place va l'objet
  await expect(page.getByRole('button', { name: /^Manteau\. Voir les manteaux/ })).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('Rare');
  await page.locator('.feuille .fermer').tap();
  await expect(page.getByRole('button', { name: 'Manteau : Manteau ciré, Rare. Changer' })).toBeVisible();
  // une place ouvre tout ce qui peut y aller, et rien d'autre
  await page.getByRole('button', { name: 'Chapeau : Chapeau du Revenant, Commun. Changer' }).tap();
  const coiffes = page.getByRole('dialog', { name: 'Chapeaux' });
  await expect(coiffes.locator('li')).toHaveCount(5); // deux chapeaux, puis trois coiffes pas encore trouvées
  await expect(coiffes).not.toContainText('Manteau');
  await expect(coiffes).toContainText('Pas encore trouvé');
  await coiffes.getByRole('button', { name: 'Porter : Chapeau du Revenant, Rare' }).tap();
  await expect(coiffes.locator('li').first()).toContainText('Porté');
  await expect(coiffes.locator('li').first()).toContainText('Rare');
  await page.locator('.feuille .fermer').tap();
  await expect(page.getByRole('button', { name: 'Chapeau : Chapeau du Revenant, Rare. Changer' })).toBeVisible();
  expect(await lireSave(page)).toMatchObject({ malle: { gabardine: [0, 1, 0, 0], chapeau: [1, 1, 0, 0] }, portes: { coiffe: { id: 'chapeau', grade: 1 } } });
  await onglet(page, 'Jouer').tap();
  // depuis le départ aussi, on touche une place et on choisit
  await page.getByRole('button', { name: /^Talisman : / }).tap();
  await expect(page.getByRole('dialog', { name: 'Talismans' })).toContainText('Pas encore trouvé');
  await page.locator('.feuille .fermer').tap();
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(async () => (await lire(page)).vie).toBe(136); // 100, 16 du chapeau, 20 de la gabardine
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.toucher(30, 0, 0); });
  expect((await lire(page)).vie).toBe(136); // le chapeau a arrêté le coup
});

test('dans la cité, un habitant remercie, et la veuve du guet lit un présage', async ({ page }) => {
  await revenirAvec(page, { lampes: 17, habitants: { ciriere: { etape: 0, progres: 700, vu: true } } });
  const armes = page.getByRole('button', { name: /^Arme de départ/ });
  await armes.tap();
  await expect(page.getByRole('button', { name: /^Bougies oubliées/ })).toContainText('Alice, la marchande de bougies, peut te l’apprendre');
  await page.locator('.feuille .fermer').tap();
  await onglet(page, 'Bourg').tap();
  await page.locator('[data-saluer=pont]').tap();
  await page.locator('[data-remettre=ciriere]').tap();
  await expect(page.getByText('Brise 25 fioles d’huile')).toBeVisible();
  await page.getByRole('button', { name: 'Nuit des Souffleurs' }).tap();
  await expect(page.getByRole('button', { name: 'Nuit des Souffleurs' })).toHaveAttribute('aria-pressed', 'true');
  await onglet(page, 'Jouer').tap();
  await expect(page.locator('.destination')).toContainText('Nuit des Souffleurs');
  await armes.tap();
  await page.getByRole('button', { name: /^Bougies oubliées/ }).tap();
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(() => page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    return [p.niveaux.cierges, p.nuit.presage, p.pieces.length];
  })).toEqual([1, true, 1]); // le chapeau reçu au pont, enfilé aussitôt
});

test('on choisit où descendre, et chaque quartier a sa rue et son gardien', async ({ page }) => {
  await revenirAvec(page, { version: VERSION, lampes: 50, nuits: 12, rues: { cendres: { nuits: 12, aubes: 3 } } });
  const ou = page.locator('.destination');
  await expect(ou).toContainText('Cendrefond');
  await ou.tap();
  await expect(page.locator('[data-quartier=cendres]')).toContainText('3 aubes');
  await expect(page.locator('[data-quartier=cloches]')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('[data-quartier=cloches]')).toContainText('25');
  await page.locator('[data-quartier=cloches]').tap({ force: true });
  await expect(page.locator('.feuille')).toBeVisible(); // fermé : rien ne se passe
  await page.locator('[data-quartier=gare]').tap();
  await expect(page.locator('.feuille')).toHaveCount(0);
  await expect(ou).toContainText('Sifflenoir');
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(() => page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    return [p.quartier.id, p.train?.rames.length, p.maree === null];
  })).toEqual(['gare', 3, true]);
  await expect(page.getByText('Le dernier train est parti plein.')).toBeVisible();
  // le gardien d'ici, puis son aube, qui ouvre le quartier d'après
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.appelerGardien(); });
  await expect(page.locator('.jauge-gardien, .gardien').first()).toContainText('Le Maître des Rails');
});

test('la nuit change de but : on le choisit, il se nomme, et l’aube en propose un autre', async ({ page }) => {
  await revenirAvec(page, { version: VERSION, nuits: 8, lampes: 30, but: 'ronde' });
  const partir = page.locator('.destination');
  await partir.tap();
  const feuille = page.getByRole('dialog', { name: 'Cette nuit' });
  await feuille.locator('[data-but=ronde]').tap(); // c'est déjà elle : la feuille est montée, et rien ne change
  await expect(feuille.locator('[data-but=ronde]')).toHaveAttribute('aria-pressed', 'true');
  await feuille.locator('[data-but=chasse]').tap({ force: true }); // pas encore ouverte : rien ne se passe
  await expect(feuille.locator('[data-but=chasse]')).toContainText('Dans 1 nuit');
  await expect(feuille.locator('[data-but=ronde]')).toHaveAttribute('aria-pressed', 'true');
  await feuille.locator('[data-but=escorte]').tap();
  await expect(feuille.locator('[data-but=escorte]')).toHaveAttribute('aria-pressed', 'true');
  await feuille.locator('.fermer').tap();
  await expect(partir).toContainText('L’escorte');
  expect(await lireSave(page)).toMatchObject({ but: 'escorte' });

  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect(page.getByText('Lou marche en dormant. Ramène-la chez elle.')).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).tap();
  await expect(page.locator('.ecran')).toContainText('L’escorte');
  await page.getByRole('button', { name: 'Reprendre' }).tap();

  // elle est chez elle : c'est l'aube, sans autre combat
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.ennemis = [];
    p.reverberes.forEach((r) => { r.allume = true; r.progres = 1; });
    Object.assign(p.but!, { etape: 'rentree', t: 9 });
  });
  await expect(page.getByText('Demain, elle dira qu’elle a rêvé de toi.')).toBeVisible({ timeout: 9000 });
  // la neuvième nuit en ouvre une autre : c'est elle qu'on propose
  await expect(page.getByText('Une nouvelle nuit s’ouvre : La chasse')).toBeVisible();
  // rien d'autre à trouver ce soir : le bilan dit ce qui vient, et n'en montre que l'ombre
  await expect(page.locator('.a-venir')).toContainText('Encore une nuit avant un nouvel objet');
  expect(await lireSave(page)).toMatchObject({ nuits: 9, victoires: 1, but: 'chasse', buts: { escorte: { nuits: 1, aubes: 1 }, ronde: { nuits: 0, aubes: 0 } } });
  await expect(page.locator('[data-jouer]')).toContainText('Prochaine nuit : La chasse');
});

test('le son se coupe et le choix est retenu', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Couper le son' }).tap();
  await expect(page.getByRole('button', { name: 'Remettre le son' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Remettre le son' })).toBeVisible();
});

test('les réglages se retiennent, et un code rend la partie', async ({ page }) => {
  await page.goto('./?essai&graine=11');
  await page.evaluate(() => localStorage.setItem('dernier-lampiste', JSON.stringify({ version: 6, nuits: 12, lampes: 31, etincelles: 77, indicesVus: [] })));
  await page.reload();
  await page.getByRole('button', { name: 'Réglages' }).tap();
  const grands = page.getByRole('switch', { name: /Grands textes/ });
  await grands.tap();
  await expect(grands).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'Copier le code' }).tap();
  // le code se relit sur une partie vide
  const code = await page.evaluate(async () => {
    const saisie = document.querySelector('[data-copier]');
    return saisie ? (window as unknown as Prise & { lampiste: { code(): Promise<string> } }).lampiste.code() : '';
  });
  expect(code).toMatch(/^LAMPE\./);
  await page.evaluate(() => localStorage.setItem('dernier-lampiste', JSON.stringify({ version: 6, nuits: 1, lampes: 2, etincelles: 3, indicesVus: [], reglages: { grandsTextes: true } })));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-grand', '');
  await page.getByRole('button', { name: 'Réglages' }).tap();
  await page.getByRole('button', { name: 'Coller un code' }).tap();
  await page.getByRole('textbox').fill('n’importe quoi');
  await expect(page.getByText('Ce code est incomplet')).toBeVisible();
  await page.getByRole('textbox').fill(code);
  await expect(page.getByText('12 nuits, 31 lampes')).toBeVisible();
  await page.getByRole('button', { name: 'Reprendre cette partie' }).tap();
  await expect(page.getByRole('status', { name: '77 lucioles' })).toBeVisible();
  // et la partie d'avant reste à portée
  await page.getByRole('button', { name: 'Réglages' }).tap();
  await page.getByRole('button', { name: 'Coller un code' }).tap();
  await expect(page.getByRole('button', { name: /Revenir à la partie d’avant/ })).toContainText('2 lampes');
});

test('la mesure joue de vrais combats, puis rend son texte ; on l’arrête quand on veut', async ({ page }) => {
  test.setTimeout(75_000);
  const mesurer = async (): Promise<void> => {
    await page.getByRole('button', { name: 'Réglages' }).tap();
    await page.getByRole('button', { name: /Mesurer ce téléphone/ }).tap();
  };
  await page.goto('./?essai');
  await mesurer();
  await expect(page.locator('.mesurage')).toContainText('300 ombres', { timeout: 15_000 });
  await page.getByRole('button', { name: 'Arrêter' }).tap();
  await expect(page.getByRole('button', { name: 'Entrer dans la Nuit' })).toBeVisible();
  await mesurer();
  await expect(page.locator('.mesurage')).toContainText('180 ombres', { timeout: 20_000 });
  const texte = page.locator('.resultat pre');
  await expect(texte).toContainText('MESURE de Noctambre', { timeout: 45_000 });
  await expect(texte).toContainText(/combat à Noyelune, 180 ombres et un gardien \(\d+×\d+\) : \d+ images\/s/);
  await expect(texte).toContainText('en jeu depuis le lancement');
});

test('un coffre s’ouvre sur ses flammes, et une évolution se montre avant de reprendre', async ({ page }) => {
  await commencer(page);
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    Object.assign(p, { peupler: () => undefined });
    const vrai = p.alea.suivant.bind(p.alea);
    let premier = true;
    p.alea.suivant = () => (premier ? ((premier = false), 0.2) : vrai());
    p.ennemis.length = 0;
    p.coffrets.push({ x: p.joueur.x, y: p.joueur.y, pris: false });
  });
  await expect(page.getByText('Deux flammes')).toBeVisible();
  for (const reste of ['Choisis, puis encore une', 'La dernière flamme du coffre']) {
    await expect(page.getByText(reste)).toBeVisible();
    await choisir(page);
  }
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    Object.assign(p.niveaux, { lanterne: 5, huile: 1 });
    p.cireRecue = 5;
  });
  await choisir(page, '.carte.evolution');
  await expect(page.locator('.scene strong')).toHaveText('Phare du bout du monde');
  await page.waitForTimeout(1500);
  await page.locator('.scene').tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
});

test('le jeu s’ouvre et se joue hors ligne', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBe(1);
  await context.setOffline(true);
  await page.goto('./?essai');
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  expect(await page.evaluate(() => ['italic 20px "IM Fell English"', '20px "IM Fell English SC"', '700 20px "Bricolage Grotesque"'].map((f) => document.fonts.check(f)))).toEqual([true, true, true]);
});

/** Une nuit déjà connue, sans personne dans la rue : on y pose ce qu'on veut voir. */
async function nuitCalme(page: Page): Promise<void> {
  await revenirAvec(page, { version: VERSION, nuits: 4, lampes: 8, but: 'ronde' });
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    Object.assign(p, { peupler: () => undefined });
    p.ennemis = [];
    p.rencontres.congedier();
  });
}

test('le marchand se paie en vie, ou se laisse sur place', async ({ page }) => {
  await nuitCalme(page);
  const aborder = (): Promise<void> => page.evaluate(() => (window as unknown as Prise).lampiste.partie.ouvrirEtal(['plan', 'fioles', 'veille']));
  await aborder();
  await expect(page.getByRole('heading', { name: 'Le marchand' })).toBeVisible();
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: 'Passer mon chemin' }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  expect((await lire(page)).vie).toBe(100);
  await aborder();
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: /Un plan à moitié brûlé/ }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  expect((await lire(page)).vie).toBe(80);
});

test('deux armes évoluées en réveillent une troisième', async ({ page }) => {
  await nuitCalme(page);
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    Object.assign(p.niveaux, { lanterne: 6, cloche: 5, manteau: 1, meche: 1, verre: 1 });
    p.cireRecue = 1000;
  });
  await expect(page.locator('.carte')).toHaveCount(3);
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.cireRecue = 0; });
  await choisir(page, '.carte.evolution');
  await expect(page.getByText('Ton arme se souvient')).toBeVisible();
  await page.waitForTimeout(1500);
  await page.locator('.scene').tap();
  await expect(page.getByText('Deux armes se répondent')).toBeVisible();
  await expect(page.locator('.scene strong')).toHaveText('Midi');
  await page.waitForTimeout(1500);
  await page.locator('.scene').tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  await page.getByRole('button', { name: 'Pause' }).tap();
  await expect(page.locator('.eveils')).toContainText('Midi');
});

test('un jouet se prend au départ, on sait avec quoi il évolue, et la fin annonce le suivant', async ({ page }) => {
  await revenirAvec(page, { version: VERSION, nuits: 2, lampes: 80, but: 'ronde' });
  await page.getByRole('button', { name: /^Arme de départ/ }).tap();
  await expect(page.getByRole('button', { name: /^Marionnettes/ })).toContainText('Encore 30 lampes à rallumer');
  await page.getByRole('button', { name: /^Cerf-volant/ }).tap();
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    Object.assign(p, { peupler: () => undefined });
    p.ennemis = [];
    p.rencontres.congedier();
  });
  // la pause dit la recette, et la coche quand l'objet est là
  await page.getByRole('button', { name: 'Pause' }).tap();
  const recette = page.locator('.recettes li');
  await expect(recette).toHaveCount(1);
  await expect(recette).toContainText('Cerf-volant');
  await expect(recette).toContainText('évolue avec : Bonnes semelles');
  await expect(recette).not.toHaveClass(/la/);
  await expect(page.locator('.porte ul').first().locator('li')).toHaveCount(3);
  await page.getByRole('button', { name: 'Reprendre' }).tap();
  await page.evaluate(() => { Object.assign((window as unknown as Prise).lampiste.partie.niveaux, { semelles: 1, bandouliere: 1 }); });
  await page.getByRole('button', { name: 'Pause' }).tap();
  await expect(recette).toHaveClass(/la/);
  await expect(page.locator('.porte ul').first().locator('li')).toHaveCount(4); // la Bandoulière porte une quatrième arme
  await page.getByRole('button', { name: 'Reprendre' }).tap();
  // la troisième nuit vécue en ouvre un de plus : le bilan le montre, et dit ce qu'il fait
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.toucher(999, 0, 0); });
  const neuf = page.locator('.decouverte');
  await expect(neuf).toHaveCount(1);
  await expect(neuf).toContainText('À trouver dès la prochaine nuit');
  await expect(neuf).toContainText('Chien');
  await expect(neuf).toContainText('Court devant, mord les ombres, et revient');
});

test('le ciel, le carnet et le vitrail s’ouvrent dans le recueil, et un verre se pose', async ({ page }) => {
  await revenirAvec(page, { version: VERSION, lampes: 96, nuits: 20, victoires: 4, etincelles: 200, talents: { coeur: 5, poigne: 5, optique: 5, jambes: 5 }, carnet: { rampant: 4000, mime: 3 }, vitrail: [0] });
  // ce qui était déjà fait a rallumé ses étoiles
  await onglet(page, 'Album').tap();
  await expect(page.locator('[data-page=ciel]')).toContainText(/[1-9]\d* défis? réussis? sur 48/);
  await page.locator('[data-page=ciel]').tap();
  await expect(page.getByRole('heading', { name: 'La Lanterne' })).toBeVisible();
  await expect(page.locator('.feuille')).toContainText('Premier matin');
  await page.locator('.feuille .fermer').tap();
  await page.locator('[data-page=carnet]').tap();
  await expect(page.getByRole('heading', { name: 'Le Rôdeur' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Le Souffleur' })).toHaveCount(0); // pas encore croisé
  await page.locator('.feuille .fermer').tap();
  await page.locator('[data-page=vitrail]').tap();
  const poser = page.getByRole('button', { name: /^Poser ce verre/ });
  await expect(poser).toBeVisible();
  // le bouton se touche sans défiler
  await poser.evaluate((b) => Promise.all(b.closest('.feuille')!.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)));
  const boite = (await poser.boundingBox())!;
  expect(boite.y + boite.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await poser.tap();
  await expect(page.locator('.feuille')).toContainText('2 verres sur 25');
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('dernier-lampiste')!));
  expect(save.vitrail).toHaveLength(2);
});

test('après l’aube, on peut rester dehors, et le temps tenu se retient', async ({ page }) => {
  await revenirAvec(page, { version: VERSION, lampes: 40, nuits: 6, indicesVus: ['marcher', 'lueur', 'cire'] });
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.reverberes.forEach((r) => { r.allume = true; r.progres = 1; });
    p.appelerGardien();
  });
  await expect.poll(() => page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.vie = p.stats.vieMax;
    if (p.gardien && !p.gardien.intouchable) p.blesser(p.gardien.e, 1e9, true);
    return p.phase;
  }), { timeout: 30_000 }).toBe('victoire'); // il se referme deux fois avant de céder
  await page.getByRole('button', { name: /^Mode sans fin/ }).tap({ timeout: 9000 });
  await expect(page.getByText('Mode sans fin')).toBeVisible();
  await expect.poll(async () => (await lire(page)).phase).toBe('jeu');
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.blanche = 65;
    p.joueur.repit = 0;
    p.souffles = 0;
    p.toucher(9999, 0, 0);
  });
  await expect(page.getByRole('heading', { name: 'Va dormir, maintenant' })).toBeVisible({ timeout: 8000 });
  await expect(page.locator('strong', { hasText: '1:05' })).toBeVisible();
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('dernier-lampiste')!));
  // l'aube n'est comptée qu'une fois
  expect(save).toMatchObject({ nuits: 7, victoires: 1 });
  expect(Math.floor(save.blanche)).toBe(65);
});

test('la dernière nuit : on y est appelé, on pose sa lampe, et le jour se lève', async ({ page }) => {
  test.setTimeout(60_000);
  const rue = { nuits: 4, aubes: 1 };
  await revenirAvec(page, { version: VERSION, lampes: 120, nuits: 30, victoires: 5, monuments: ['pont', 'horloge', 'theatre', 'moulin', 'phare', 'observatoire', 'eglise'], habitants: Object.fromEntries(['ciriere', 'fondeur', 'veuve', 'actrice', 'astronome'].map((k) => [k, { etape: 4, progres: 0, vu: true }])), rues: { cendres: rue, canaux: rue, gare: rue, cloches: rue, jardins: rue } });
  await page.getByRole('button', { name: /^Cette nuit, personne ne dort/ }).tap();
  await expect(page.locator('.destination')).toContainText('L’Âtre');
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  // toutes les lampes, puis le Veilleur
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.reverberes.forEach((r, i) => { r.allume = true; r.progres = 1; p.derniere!.allumee(i); });
    p.derniere!.gardienTombe('veilleur');
    Object.assign(p.joueur, { x: 1300, y: 1420, ox: 1300, oy: 1420 });
  });
  await expect(page.getByText('La porte n’est pas fermée à clé')).toBeVisible();
  // le reste se fait au pouce : monter vers le poteau, et s'y tenir
  const { width, height } = page.viewportSize()!;
  const cdp = await page.context().newCDPSession(page);
  const doigt = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: width / 2, y }] });
  await doigt('touchStart', height * 0.75);
  await doigt('touchMove', height * 0.75 - 50);
  await expect.poll(() => page.evaluate(() => (window as unknown as Prise).lampiste.partie.joueur.y), { intervals: [50] }).toBeLessThan(1320);
  await doigt('touchEnd');
  await expect.poll(async () => (await lire(page)).phase, { timeout: 8000 }).toBe('victoire');
  await expect(page.getByText('Tu poses la tienne.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'La ville n’a plus besoin de toi' })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Rentrer' }).tap({ timeout: 15_000 });
  await expect(page.locator('.objectif')).toContainText('La ville veille toute seule');
  await expect(page.locator('.destination')).toContainText('Cendrefond');
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('dernier-lampiste')!));
  expect(save).toMatchObject({ fin: 1, veilles: 0, victoires: 6, nuits: 31 });
  expect(save.rues.place).toBeUndefined();
});

test('le téléphone ferme le jeu en pleine nuit : on la retrouve où on l’avait laissée', async ({ page }) => {
  await commencer(page);
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.reverberes[0]!.allume = true;
    p.vie = 61;
    p.temps = 95;
    p.faireNaitre('rampant', p.joueur.x + 200, p.joueur.y);
  });
  // regarder ailleurs suffit : le navigateur prévient que la page se cache, puis il peut la fermer à tout moment
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const ici = await lire(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'La nuit t’attend' })).toBeVisible();
  await expect(page.getByText(/^Cendrefond, 1 lampe sur 5/)).toBeVisible();
  const la = await lire(page);
  expect(la.vie).toBe(ici.vie);
  expect(la.temps).toBe(ici.temps);
  await page.getByRole('button', { name: 'Reprendre' }).tap();
  await expect.poll(async () => (await lire(page)).temps).toBeGreaterThan(ici.temps);
  // une nuit finie ne revient pas
  await page.getByRole('button', { name: 'Pause' }).tap();
  await page.getByRole('button', { name: 'Souffler la mèche' }).tap();
  await expect(page.getByRole('button', { name: 'Revenir au bourg' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Entrer dans la Nuit' })).toBeVisible();
});

/** Trois quartiers rouverts : l'expédition l'est aussi. */
const PRET = {
  version: VERSION, nuits: 14, lampes: 60, victoires: 6, but: 'ronde', indicesVus: ['marcher', 'lueur', 'cire'],
  rues: { cendres: { nuits: 6, aubes: 3 }, canaux: { nuits: 5, aubes: 2 }, gare: { nuits: 3, aubes: 1 } },
};
const expedition = (page: Page) => page.getByRole('button', { name: /^L’expédition/ });
/** La carte d'une expédition toute neuve. */
async function partirEnExpedition(page: Page): Promise<void> {
  await revenirAvec(page, PRET);
  await expedition(page).tap();
  await page.getByRole('button', { name: 'Partir en expédition' }).tap();
  await expect(page.getByRole('heading', { name: 'Étape 1 sur 7' })).toBeVisible();
}
/** Entre dans l'étape choisie, et prend les deux cartes d'avance de la première nuit. */
async function entrerDansLaRue(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Y aller' }).tap();
  await expect(page.getByRole('heading', { name: 'Niveau 2' })).toBeVisible();
  await choisir(page);
  await expect(page.getByRole('heading', { name: 'Niveau 3' })).toBeVisible();
  await choisir(page);
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  await page.evaluate(() => { (window as unknown as Prise).lampiste.partie.cires = []; }); // plus de gouttes : aucune carte ne viendra couper l'essai
}

test('avant le troisième quartier, pas encore d’expédition', async ({ page }) => {
  await revenirAvec(page, { ...PRET, lampes: 21, rues: { cendres: { nuits: 5, aubes: 1 } } });
  await expect(page.getByRole('button', { name: 'Entrer dans la Nuit' })).toBeVisible();
  await expect(expedition(page)).toHaveCount(0);
  await onglet(page, 'Album').tap();
  await expect(page.locator('[data-page=lettres]')).toContainText('L’expédition s’ouvrira avec Sifflenoir');
});

test('en expédition, on choisit son chemin, et ce qu’on porte suit d’une nuit à l’autre', async ({ page }) => {
  await partirEnExpedition(page);
  // plus haut, on regarde ce qui attend, sans pouvoir y aller
  await page.locator('.etape.gardien').first().tap();
  await expect(page.locator('.dit')).toContainText('le dernier combat');
  await expect(page.getByRole('button', { name: 'Pas encore' })).toBeDisabled();
  await page.locator('.voie').first().tap();
  await entrerDansLaRue(page);
  const portees = await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.vie = 63;
    p.attendreLeGardien(); // la dernière lampe est rallumée : personne n'attend dessous, l'étape est franchie
    return Object.values(p.niveaux).filter((n) => n > 0).length;
  });
  await expect(page.locator('.expedition h3', { hasText: 'Étape franchie' })).toBeVisible({ timeout: 9000 });
  await page.getByRole('button', { name: /^(Prendre|Ouvrir le coffre)$/ }).tap();
  // ce que la nuit laisse peut être une carte à choisir
  await expect.poll(async () => {
    if ((await lire(page)).etat === 'escale' && (await page.locator('.carte').count())) await page.locator('.carte').first().tap();
    return page.locator('.expedition h2').textContent({ timeout: 500 }).catch(() => '');
  }, { timeout: 12_000 }).toBe('Étape 2 sur 7');
  const vie = await page.locator('.sante').innerText();
  expect(Number(vie.split('/')[0])).toBeGreaterThanOrEqual(63);
  expect(Number(vie.split('/')[0])).toBeLessThan(100);

  // fermer le jeu ne coûte rien : on retrouve la même carte, et les mêmes blessures
  await page.reload();
  await expect(page.locator('#attente:not(.parti)')).toHaveCount(0);
  await expect(expedition(page)).toContainText('1/7');
  await expedition(page).tap();
  await expect(page.getByRole('heading', { name: 'Étape 2 sur 7' })).toBeVisible();
  expect(await page.locator('.sante').innerText()).toBe(vie);
  await page.getByRole('button', { name: 'Ce que tu portes' }).tap();
  await expect(page.locator('.sac .porte li:not(.vide)').first()).toBeVisible();
  expect(await page.locator('.sac .porte li:not(.vide)').count()).toBeGreaterThanOrEqual(portees);

  await page.getByRole('button', { name: 'Arrêter l’expédition ici' }).tap();
  await page.getByRole('button', { name: /^Oui, rentrer au bourg/ }).tap();
  await expect(page.getByRole('heading', { name: 'Tu redescends' })).toBeVisible();
  await page.getByRole('button', { name: 'Revenir au bourg' }).tap();
  await expect(expedition(page)).not.toContainText('/7');
  // ce n'était pas une nuit de l'histoire
  expect(await lireSave(page)).toMatchObject({ nuits: 14, victoires: 6, expedition: null, expeditions: { parties: 1, reussies: 0 } });
});

test('une étape interrompue se reprend où elle en était, ou s’arrête là', async ({ page }) => {
  await partirEnExpedition(page);
  await page.locator('.voie').first().tap();
  await entrerDansLaRue(page);
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.vie = 47;
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'La nuit t’attend' })).toBeVisible();
  expect((await lire(page)).vie).toBe(47);
  await page.getByRole('button', { name: 'Reprendre' }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
  await page.getByRole('button', { name: 'Pause' }).tap();
  await page.getByRole('button', { name: 'Arrêter l’expédition' }).tap();
  await page.getByRole('button', { name: /^Oui, rentrer au bourg/ }).tap();
  await expect(page.getByRole('heading', { name: 'Tu redescends' })).toBeVisible();
  await page.reload();
  await expect(expedition(page)).toBeVisible();
  await expect(expedition(page)).not.toContainText('/7');
});

test('tout en haut du bourg : un gardien, un objet à garder, et une lettre', async ({ page }) => {
  test.setTimeout(60_000);
  await partirEnExpedition(page);
  await page.evaluate(() => {
    const x = (window as unknown as Prise).lampiste.save.expedition!;
    let k = x.carte.find((e) => e.genre === 'gardien')!;
    while (k.rang > 0) x.chemin.unshift((k = x.carte.find((e) => e.vers.includes(k.id))!).id);
  });
  await page.getByRole('button', { name: 'Revenir à l’accueil' }).tap();
  await expect(expedition(page)).toContainText('6/7');
  await expedition(page).tap();
  await expect(page.getByRole('heading', { name: 'Étape 7 sur 7' })).toBeVisible();
  await page.locator('.voie').first().tap();
  await entrerDansLaRue(page);
  await page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.reverberes.forEach((r) => { r.allume = true; r.progres = 1; });
    p.appelerGardien();
  });
  await expect.poll(() => page.evaluate(() => {
    const { partie: p } = (window as unknown as Prise).lampiste;
    p.vie = p.stats.vieMax;
    if (p.gardien && !p.gardien.intouchable) p.blesser(p.gardien.e, 1e9, true);
    return p.phase;
  }), { timeout: 30_000 }).toBe('victoire');
  await expect(page.getByRole('heading', { name: 'Un seul te suivra' })).toBeVisible({ timeout: 12_000 });
  await expect(page.locator('.carte')).toHaveCount(3);
  await choisir(page);
  await expect(page.getByRole('heading', { name: 'Tout en haut' })).toBeVisible();
  await expect(page.locator('.lettre')).toContainText('À ma sœur, à Sifflenoir');
  await page.getByRole('button', { name: 'Revenir au bourg' }).tap();
  expect(await lireSave(page)).toMatchObject({ nuits: 14, victoires: 6, expedition: null, expeditions: { parties: 1, reussies: 1, medailles: { noctambre: 1 }, butin: [] } });
  await onglet(page, 'Album').tap();
  await expect(page.locator('[data-page=lettres]')).toContainText('1 lettre sur 12');
  await page.locator('[data-page=lettres]').tap();
  await expect(page.locator('.feuille')).toContainText('Viens quand même');
});

test('une panne ne fige pas l’écran : le jeu le dit, et repart', async ({ page }) => {
  await commencer(page);
  await page.getByRole('button', { name: 'Pause' }).tap(); // la nuit est rangée
  const tomber = async (): Promise<void> => {
    await page.evaluate(() => { (window as unknown as { lampiste: { rendu: { dessiner(): void } } }).lampiste.rendu.dessiner = () => { throw new Error('essai de panne'); }; });
    await expect(page.getByRole('heading', { name: 'La flamme a vacillé' })).toBeVisible();
    await page.getByRole('button', { name: 'Relancer le jeu' }).tap();
  };
  await tomber();
  await expect(page.getByRole('heading', { name: 'La nuit t’attend' })).toBeVisible();
  // si la même nuit le fait tomber encore, on ne la rouvre pas une troisième fois
  await tomber();
  await expect(page.getByRole('button', { name: 'Entrer dans la Nuit' })).toBeVisible();
});

test('à propos : ce que le jeu garde, et les licences lisibles sans quitter le jeu', async ({ page }) => {
  await page.goto('./?essai');
  await page.getByRole('button', { name: 'Réglages' }).tap();
  await page.getByRole('button', { name: /^À propos/ }).tap();
  await expect(page.getByText(/ne quitte ton téléphone/)).toBeVisible();
  await page.getByRole('button', { name: /^Earcut/ }).tap();
  await expect(page.locator('.licence')).toContainText('ISC License');
  await page.getByRole('button', { name: 'Retour' }).tap();
  await expect(page.getByRole('heading', { name: 'À propos' })).toBeVisible();
});

test('un téléphone qui peine : l’image s’allège vite, puis s’en souvient', async ({ page }) => {
  // une carte trop lente pour la pleine finesse : le temps d'une image suit le nombre de pixels peints
  await page.addInitScript(() => {
    const vraie = window.requestAnimationFrame.bind(window);
    let t = 0;
    window.requestAnimationFrame = (f) => vraie(() => {
      const { width } = document.querySelector<HTMLCanvasElement>('#scene')!;
      t = (t || performance.now()) + Math.max(16.7, 26 * (width / (2 * innerWidth)) ** 2);
      f(t);
    });
  });
  const largeur = (): Promise<number> => page.evaluate(() => document.querySelector<HTMLCanvasElement>('#scene')!.width / innerWidth);
  await commencer(page);
  await expect.poll(largeur, { timeout: 15_000 }).toBeLessThan(1.7);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('noctambre-finesse')), { timeout: 15_000 }).toMatch(/\|2\|/);
  await page.reload();
  await expect.poll(largeur).toBeLessThan(1.7);
});

test('en pause, l’image reste à l’écran sans être repeinte sans cesse', async ({ page }) => {
  await commencer(page);
  await page.getByRole('button', { name: 'Pause' }).tap();
  await page.waitForTimeout(400);
  const peintes = await page.evaluate(async () => {
    const { rendu } = (window as unknown as { lampiste: { rendu: { dessiner(...a: unknown[]): void } } }).lampiste;
    const vrai = rendu.dessiner.bind(rendu);
    let n = 0;
    rendu.dessiner = (...a) => { n++; vrai(...a); };
    let images = 0;
    await new Promise<void>((fin) => { const f = (): void => { if (++images < 60) requestAnimationFrame(f); else fin(); }; requestAnimationFrame(f); });
    return n;
  });
  expect(peintes).toBeLessThan(6);
  await page.getByRole('button', { name: 'Reprendre' }).tap();
  await expect.poll(async () => (await lire(page)).etat).toBe('jeu');
});
