/**
 * Mesure le temps de calcul et de dessin avec 300 ombres, processeur ralenti comme un téléphone.
 * Usage : npx tsx outils/charge.ts [quartier] (la version construite doit être servie sur le port 4173, ou PORT)
 */
import { chromium, devices } from '@playwright/test';

const nav = await chromium.launch();
const ctx = await nav.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 2, serviceWorkers: 'block' });
const page = await ctx.newPage();
const quartier = process.argv[2] ?? 'cendres';
const connue = { nuits: 9, aubes: 3 };
await page.addInitScript((s) => localStorage.setItem('dernier-lampiste', s), JSON.stringify({ version: 9, son: false, nuits: quartier === 'cendres' ? 0 : 40, lampes: quartier === 'cendres' ? 0 : 200, quartier, rues: { cendres: connue, canaux: connue, gare: connue, cloches: connue, jardins: connue } }));
await page.goto(`http://localhost:${process.env.PORT ?? 4173}/?essai&qualite=2&graine=5`);
await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
await page.waitForTimeout(400);
await page.evaluate('globalThis.__name = (f) => f'); // tsx annote les fonctions, le navigateur l'ignore
const mesurer = (n: number, armes: object = {}, veilleur = false) => page.evaluate(({ n, armes, veilleur }) => {
  const l = (window as unknown as { lampiste: { partie: import('../src/moteur/partie').Partie; rendu: import('../src/rendu/rendu').Rendu } }).lampiste;
  const p = l.partie;
  p.ennemis = [];
  // le pire cas : trois armes évoluées, et le Veilleur
  Object.assign(p.niveaux, armes);
  if (veilleur && !p.gardien) p.appelerGardien();
  else if (p.gardien) p.ennemis.push(p.gardien.e);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const d = 60 + (i / n) * 330;
    p.faireNaitre(i % 7 ? 'rampant' : 'moucheur', p.joueur.x + Math.cos(a) * d, p.joueur.y + Math.sin(a) * d);
  }
  const pas: number[] = [];
  const dessin: number[] = [];
  const nb = p.ennemis.length;
  for (let i = 0; i < 90; i++) {
    let t = performance.now();
    p.vie = 100;
    p.larmes = [];
    p.avancer(1 / 60, { x: 0, y: 0 });
    pas.push(performance.now() - t);
    p.relever();
    if (p.phase === 'choix') p.choisir(p.choix[0]!);
    t = performance.now();
    l.rendu.dessiner(p, 1, 1 / 60, null);
    dessin.push(performance.now() - t);
  }
  const q = (t: number[], k: number): number => Number(t.sort((a, b) => a - b)[Math.floor(t.length * k)]!.toFixed(2));
  return { ombres: `${nb} → ${p.ennemis.length}`, 'règles médiane (ms)': q(pas, 0.5), 'règles 95 %': q(pas, 0.95), 'dessin médiane (ms)': q(dessin, 0.5), 'dessin 95 %': q(dessin, 0.95) };
}, { n, armes, veilleur });
/** Cadence réelle : le jeu tourne seul, on maintient le nombre d'ombres. Ici sans carte graphique : c'est un plancher. */
const cadence = (n: number) => page.evaluate((n) => new Promise<string>((fin) => {
  const { partie: p } = (window as unknown as { lampiste: { partie: import('../src/moteur/partie').Partie } }).lampiste;
  let images = 0;
  const t0 = performance.now();
  const suivre = (): void => {
    p.vie = 100;
    p.cireRecue = 0;
    for (let i = p.ennemis.length; i < n; i++) {
      const a = i * 2.4;
      const d = 90 + ((i * 7) % 300);
      p.faireNaitre('rampant', p.joueur.x + Math.cos(a) * d, p.joueur.y + Math.sin(a) * d);
    }
    images++;
    if (performance.now() - t0 < 3000) requestAnimationFrame(suivre);
    else fin(`${((images * 1000) / (performance.now() - t0)).toFixed(0)} images/s avec ${p.ennemis.length} ombres`);
  };
  requestAnimationFrame(suivre);
}), n);
console.log(await cadence(20));
console.log(await cadence(300));
const cdp = await ctx.newCDPSession(page);
for (const ralenti of [1, 4]) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: ralenti });
  for (const n of [100, 300]) console.log(`processeur ÷${ralenti}`, JSON.stringify(await mesurer(n)));
}
console.log('processeur ÷4, trois armes évoluées et le Veilleur', JSON.stringify(await mesurer(300, { encensoir: 6, phalenes: 6, cierges: 6 }, true)));
await page.screenshot({ path: 'captures/charge.png' });
await nav.close();
