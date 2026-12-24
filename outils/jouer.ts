/**
 * Joue la vraie version construite, au toucher, dans un navigateur au format téléphone.
 * Usage : npm run build && npm run preview &  puis  npx tsx outils/jouer.ts [style] [graine] [durée max en s] [dossier] [sauvegarde JSON]
 */
import { mkdirSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';
import { estFelee } from '../src/donnees/ameliorations';
import { TRAIN } from '../src/donnees/fleaux';
import { QUARTIERS, type IdLieu } from '../src/donnees/quartier';
import { choisirCarte, Pilote, type Style, type Vue } from './pilote';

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
const sauvegarde = process.argv[6];
if (sauvegarde) await ctx.addInitScript((s) => { if (!localStorage.getItem('dernier-lampiste')) localStorage.setItem('dernier-lampiste', s); }, sauvegarde);
await page.goto(`http://localhost:${process.env.PORT ?? 4173}/?essai&qualite=2&graine=${graine}`);
await page.waitForTimeout(900);
await page.screenshot({ path: `${dossier}/00-seuil.png` });
await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();

const cdp = await ctx.newCDPSession(page);
const { width, height } = page.viewportSize()!;
const base = { x: width / 2, y: height * 0.76 };
let pose = false;
const quartier = QUARTIERS[((sauvegarde ? JSON.parse(sauvegarde) : {}) as { quartier?: IdLieu }).quartier ?? 'cendres'];
const pilote = new Pilote(style, 0, quartier);
let n = 1;
const prises = new Set<string>();
const prendre = async (nom: string): Promise<void> => {
  if (prises.has(nom)) return;
  prises.add(nom);
  await page.screenshot({ path: `${dossier}/${String(n++).padStart(2, '0')}-${nom}.png` });
};

interface Instantane extends Vue { etat: string; phase: string; temps: number; progres: number; inspire: boolean; reveil: boolean; onde: boolean; morts: number; allumes: number; carte: { choix: import('../src/donnees/ameliorations').IdCarte[]; niveaux: import('../src/donnees/ameliorations').Niveaux }; geste: string; phaseV: number; evoluee: boolean; rames: number[]; marchand: boolean; procession: boolean; la: string[] }
const lire = (): Promise<Instantane> => page.evaluate(() => {
  const l = (window as unknown as { lampiste: { partie: import('../src/moteur/partie').Partie; etat: string } }).lampiste;
  const p = l.partie;
  const grand = p.gardien ?? p.mere;
  return {
    etat: l.etat, phase: p.phase, temps: p.temps, niveau: p.niveau,
    x: p.joueur.x, y: p.joueur.y, vie: p.vie / p.stats.vieMax,
    ennemis: p.ennemis.map(({ x, y, type, etat, viseX, viseY, assiege }) => ({ x, y, type, etat, viseX, viseY, assiege })),
    cires: p.cires.map(({ x, y }) => ({ x, y })),
    reverberes: p.reverberes.map(({ x, y, allume, progres, reserve }) => ({ x, y, allume, progres, reserve })),
    fioles: p.fioles.map(({ x, y }) => ({ x, y })),
    coffrets: p.coffrets.map(({ x, y, pris }) => ({ x, y, pris })),
    larmes: p.larmes.map(({ x, y, vx, vy }) => ({ x, y, vx, vy })),
    dangers: p.dangers.map((d) => ({ ...d })),
    but: p.but && {
      id: p.but.id, etape: p.but.id === 'chasse' ? '' : p.but.etape as string, x: p.but.garde?.x ?? 0, y: p.but.garde?.y ?? 0,
      vers: p.but.id === 'escorte' ? { ...p.but.but } : null, jarre: p.but.id === 'siege' && p.but.jarre ? { ...p.but.jarre } : null,
      prises: p.but.id === 'chasse' ? p.but.pies.map((q) => q.etat === 'prise') : [],
    },
    poteau: p.apaisee ? { x: 1300, y: 1270 } : null,
    rames: (p.train?.rames ?? []).filter((r) => p.train!.alerte(r) > 0.35).map((r) => r.voie.c),
    fils: p.ennemis.filter((e) => e.lien && e.id < e.lien.id && (e.etat === 'balaie' || e.etat === 'tend')).map((e) => ({ x1: e.x, y1: e.y, x2: e.lien!.x, y2: e.lien!.y, vx: e.viseX, vy: e.viseY })),
    marchand: p.offrande === 'marchand', procession: !!p.rencontres.procession, la: [...new Set(p.ennemis.filter((e) => Math.hypot(e.x - p.joueur.x, e.y - p.joueur.y) < 170).map((e) => e.type))],
    veilleur: grand && !grand.e.mort ? { x: grand.e.x, y: grand.e.y } : null,
    carte: { choix: p.choix, niveaux: p.niveaux }, geste: grand?.geste ?? '',
    phaseV: grand?.phase ?? 0, evoluee: Object.values(p.niveaux).includes(6),
    progres: Math.max(...p.reverberes.map((r) => (r.allume ? 0 : r.progres))),
    inspire: p.ennemis.some((e) => e.etat === 'inspire' && e.t > 0.45), reveil: p.ennemis.some((e) => e.type === 'mime' && e.etat !== 'feinte' && Math.hypot(e.x - p.joueur.x, e.y - p.joueur.y) < 150),
    onde: p.ondes.some((o) => o.type === 'fiole' && o.r > 70), morts: p.bilan.ombres, allumes: p.nbAllumes,
  };
});

const toucher = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0): Promise<unknown> =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });

const debut = Date.now();
let v = await lire();
while ((Date.now() - debut) / 1000 < limite) {
  v = await lire();
  v.dangers.push(...v.rames.map((c) => ({ forme: 'couloir' as const, x: 0, y: c, r: quartier.largeur, demi: TRAIN.demi + 6, angle: 0, t: 1, delai: 2, degats: 1, frappe: false })));
  if (v.rames.length) await prendre('train');
  if (v.etat === 'fin') break;
  if (v.etat === 'choix') {
    if (pose) { await toucher('touchEnd'); pose = false; }
    await page.waitForTimeout(650);
    await prendre('choix');
    if (v.marchand) {
      await prendre('marchand');
      await page.locator('[data-refuser]').tap();
      continue;
    }
    if (!v.carte.choix.length || await page.locator('.scene').count()) {
      // une scène se joue : évolution, accord
      await prendre(await page.locator('.scene.accord').count() ? 'scene-accord' : 'scene-evolution');
      await page.waitForTimeout(700);
      await page.locator('.scene').tap({ timeout: 3000 }).catch(() => undefined);
      continue;
    }
    const id = choisirCarte(v.carte, style);
    if (v.carte.choix.some(estFelee)) await prendre('choix-fele');
    if (id in v.carte.niveaux && v.carte.niveaux[id as 'lanterne'] === 5) await prendre('choix-evolution');
    if (v.niveau >= 6) await prendre('choix-avance');
    await page.locator(`.carte[data-id="${id}"]`).tap();
    continue;
  }
  const d = pilote.decider(v);
  if (d.x || d.y) {
    if (!pose) { await toucher('touchStart', base.x, base.y); pose = true; }
    await toucher('touchMove', base.x + d.x * 40, base.y + d.y * 40);
  } else if (pose) { await toucher('touchEnd'); pose = false; }
  if (v.temps > 3) await prendre('marche');
  if (v.progres > 0.5) await prendre('tenue');
  if (v.allumes > 0) await prendre('allume');
  if (v.inspire) await prendre('moucheur');
  if (v.reveil) await prendre('mime');
  if (v.fioles.some((f) => Math.hypot(f.x - v.x, f.y - v.y) < 120)) await prendre('fiole');
  if (v.onde) await prendre('embrasement');
  if (v.vie < 0.3) await prendre('vie-basse');
  if (v.ennemis.length > 45) await prendre('foule');
  if (v.allumes > 1) await prendre('deux-lampes');
  if (v.coffrets.some((k) => !k.pris && Math.hypot(k.x - v.x, k.y - v.y) < 110)) await prendre('coffret');
  if (v.ennemis.some((e) => e.type === 'ancien' && Math.hypot(e.x - v.x, e.y - v.y) < 180)) await prendre('ancien');
  if (v.larmes.some((l) => Math.hypot(l.x - v.x, l.y - v.y) < 130)) await prendre('veuve');
  if (v.evoluee) await prendre('evolution');
  for (const t of ['sonneur', 'jumelle', 'porteur', 'mere']) if (v.la.includes(t)) await prendre(t);
  if (v.fils.length) await prendre('fil');
  if (v.procession) await prendre('procession');
  if (v.geste === 'entree') await prendre('grand-entree');
  if (v.dangers.some((d) => d.t > d.delai * 0.5 && !d.frappe)) await prendre(`grand-${v.geste}-${v.phaseV}`);
  await page.waitForTimeout(70);
}
if (pose) await toucher('touchEnd');
await prendre('dernier-instant');
if (v.etat === 'fin') { await page.waitForTimeout(4200); await prendre(`fin-${v.phase}`); }
console.log(JSON.stringify({ phase: v.phase, etat: v.etat, temps: Math.round(v.temps), niveau: v.niveau, vie: Math.round(v.vie * 100), ombres: v.morts, allumes: v.allumes, erreurs }));
await nav.close();
