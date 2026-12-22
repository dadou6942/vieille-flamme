/**
 * Joue la vraie version construite, au toucher, dans un navigateur au format téléphone.
 * Usage : npm run build && npm run preview &  puis  npx tsx outils/jouer.ts [style] [graine] [durée max en s] [dossier]
 */
import { mkdirSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';
import { Pilote, type Style, type Vue } from './pilote';

const style = (process.argv[2] ?? 'moyen') as Style;
const graine = process.argv[3] ?? '7';
const limite = Number(process.argv[4] ?? 40);
const dossier = process.argv[5] ?? 'captures';
mkdirSync(dossier, { recursive: true });

const nav = await chromium.launch();
const ctx = await nav.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 2, serviceWorkers: 'block' });
const page = await ctx.newPage();
const erreurs: string[] = [];
page.on('pageerror', (e) => erreurs.push(String(e)));
page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
await page.goto(`http://localhost:4173/?essai&qualite=2&graine=${graine}`);
await page.waitForTimeout(900);
await page.screenshot({ path: `${dossier}/00-seuil.png` });
await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();

const cdp = await ctx.newCDPSession(page);
const { width, height } = page.viewportSize()!;
const base = { x: width / 2, y: height * 0.76 };
let pose = false;
const pilote = new Pilote(style);
let n = 1;
const prises = new Set<string>();
const prendre = async (nom: string): Promise<void> => {
  if (prises.has(nom)) return;
  prises.add(nom);
  await page.screenshot({ path: `${dossier}/${String(n++).padStart(2, '0')}-${nom}.png` });
};

interface Instantane extends Vue { etat: string; phase: string; temps: number; flamme: number; frappe: boolean; progres: number; inspire: boolean; reveil: boolean; onde: boolean; morts: number; allumes: number }
const lire = (): Promise<Instantane> => page.evaluate(() => {
  const l = (window as unknown as { lampiste: { partie: import('../src/moteur/partie').Partie; etat: string } }).lampiste;
  const p = l.partie;
  return {
    etat: l.etat, phase: p.phase, temps: p.temps, niveau: p.niveau,
    x: p.joueur.x, y: p.joueur.y, vie: p.vie / p.stats.vieMax, pleine: p.pleine, flamme: p.flamme,
    ennemis: p.ennemis.map(({ x, y, type, etat, viseX, viseY }) => ({ x, y, type, etat, viseX, viseY })),
    cires: p.cires.map(({ x, y }) => ({ x, y })),
    reverberes: p.reverberes.map(({ x, y, allume, progres }) => ({ x, y, allume, progres })),
    mains: p.mains.map(({ x, y, frappe }) => ({ x, y, frappe })), frappe: p.mains.some((m) => m.frappe && m.t < 1.2),
    progres: Math.max(...p.reverberes.map((r) => (r.allume ? 0 : r.progres))),
    inspire: p.ennemis.some((e) => e.etat === 'inspire' && e.t > 0.45), reveil: p.ennemis.some((e) => e.type === 'mime' && e.etat !== 'feinte' && Math.hypot(e.x - p.joueur.x, e.y - p.joueur.y) < 150),
    onde: p.ondes.some((o) => o.type === 'embrasement' && o.r > 70), morts: p.bilan.ombres, allumes: p.nbAllumes,
  };
});

const toucher = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0): Promise<unknown> =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });

const debut = Date.now();
let v = await lire();
while ((Date.now() - debut) / 1000 < limite) {
  v = await lire();
  if (v.etat === 'fin') break;
  if (v.etat === 'choix') {
    if (pose) { await toucher('touchEnd'); pose = false; }
    await page.waitForTimeout(650);
    await prendre('choix');
    await page.locator('.carte').first().tap();
    continue;
  }
  const d = pilote.decider(v);
  if (d.lache) {
    // l'embrasement demande un pouce posé, puis levé
    if (!pose) await toucher('touchStart', base.x, base.y);
    await prendre('pleine');
    await toucher('touchEnd');
    pose = false;
    if (!prises.has('embrasement')) {
      await page.waitForTimeout(110);
      await prendre('embrasement');
    }
  } else if (d.x || d.y) {
    if (!pose) { await toucher('touchStart', base.x, base.y); pose = true; }
    await toucher('touchMove', base.x + d.x * 40, base.y + d.y * 40);
  } else if (pose) { await toucher('touchEnd'); pose = false; }
  if (v.temps > 3) await prendre('marche');
  if (v.progres > 0.5) await prendre('tenue');
  if (v.allumes > 0) await prendre('allume');
  if (v.inspire) await prendre('moucheur');
  if (v.reveil) await prendre('mime');
  if (v.mains.some((m) => !m.frappe)) await prendre('mains-avertissement');
  if (v.frappe) await prendre('mains');
  if (v.vie < 0.3) await prendre('vie-basse');
  if (v.ennemis.length > 45) await prendre('foule');
  if (v.allumes > 1) await prendre('deux-lampes');
  await page.waitForTimeout(70);
}
if (pose) await toucher('touchEnd');
await prendre('dernier-instant');
if (v.etat === 'fin') { await page.waitForTimeout(4200); await prendre(`fin-${v.phase}`); }
console.log(JSON.stringify({ phase: v.phase, etat: v.etat, temps: Math.round(v.temps), niveau: v.niveau, vie: Math.round(v.vie * 100), flamme: Math.round(v.flamme), ombres: v.morts, allumes: v.allumes, erreurs }));
await nav.close();
