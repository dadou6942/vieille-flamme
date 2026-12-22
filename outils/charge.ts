/**
 * Mesure le temps de calcul et de dessin avec 300 ombres, processeur ralenti comme un téléphone.
 * Usage : npx tsx outils/charge.ts (la version construite doit être servie sur le port 4173)
 */
import { chromium, devices } from '@playwright/test';

const nav = await chromium.launch();
const ctx = await nav.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 2, serviceWorkers: 'block' });
const page = await ctx.newPage();
await page.goto('http://localhost:4173/?essai&qualite=2&graine=5');
await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
await page.waitForTimeout(400);
await page.evaluate('globalThis.__name = (f) => f'); // tsx annote les fonctions, le navigateur l'ignore
const mesurer = (n: number) => page.evaluate((n) => {
  const l = (window as unknown as { lampiste: { partie: import('../src/moteur/partie').Partie; rendu: import('../src/rendu/rendu').Rendu } }).lampiste;
  const p = l.partie;
  p.flamme = 100;
  p.ennemis = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const d = 60 + (i / n) * 330;
    p.faireNaitre(i % 7 ? 'rampant' : 'moucheur', p.joueur.x + Math.cos(a) * d, p.joueur.y + Math.sin(a) * d);
  }
  const pas: number[] = [];
  const dessin: number[] = [];
  const nb = p.ennemis.length;
  for (let i = 0; i < 90; i++) {
    p.flamme = 100;
    let t = performance.now();
    p.vie = 100;
    p.avancer(1 / 60, { x: 0, y: 0, lache: false });
    pas.push(performance.now() - t);
    p.relever();
    if (p.phase === 'choix') p.choisir(p.choix[0]!);
    t = performance.now();
    l.rendu.dessiner(p, 1, 1 / 60, null);
    dessin.push(performance.now() - t);
  }
  const q = (t: number[], k: number): number => Number(t.sort((a, b) => a - b)[Math.floor(t.length * k)]!.toFixed(2));
  return { ombres: `${nb} → ${p.ennemis.length}`, 'règles médiane (ms)': q(pas, 0.5), 'règles 95 %': q(pas, 0.95), 'dessin médiane (ms)': q(dessin, 0.5), 'dessin 95 %': q(dessin, 0.95) };
}, n);
/** Cadence réelle : le jeu tourne seul, on maintient le nombre d'ombres. Ici sans carte graphique : c'est un plancher. */
const cadence = (n: number) => page.evaluate((n) => new Promise<string>((fin) => {
  const { partie: p } = (window as unknown as { lampiste: { partie: import('../src/moteur/partie').Partie } }).lampiste;
  let images = 0;
  const t0 = performance.now();
  const suivre = (): void => {
    p.flamme = 100;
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
await page.screenshot({ path: 'captures/charge.png' });
await nav.close();
