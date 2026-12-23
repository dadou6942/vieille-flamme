// Photographie le jeu pour les liens partagés et la fiche d'installation : npm run build, npm run preview, puis node outils/vitrine.mjs [adresse]
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const adresse = process.argv[2] ?? 'http://localhost:4173/';
const rue = (nuits, aubes) => ({ nuits, aubes });
const partie = {
  version: 9, son: false, nuits: 34, victoires: 11, lampes: 168, etincelles: 420, profondeur: 3, profondeurMax: 6, quartier: 'cendres', fin: 0,
  rues: { cendres: rue(9, 4), canaux: rue(8, 3), gare: rue(6, 2), cloches: rue(6, 1), jardins: rue(5, 1) },
  monuments: ['pont', 'horloge', 'theatre', 'moulin', 'phare', 'observatoire', 'eglise'],
  indicesVus: ['marcher', 'lueur', 'cire', 'rencontre', 'fiole', 'coffret', 'coup', 'reverbere', 'refuge', 'moucheur', 'ailleurs', 'marchand'],
};
const nav = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
const ouvrir = async (width, height, deviceScaleFactor) => {
  const c = await nav.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: true, serviceWorkers: 'block' });
  const page = await c.newPage();
  page.setDefaultTimeout(20_000);
  await page.addInitScript((s) => localStorage.setItem('dernier-lampiste', JSON.stringify(s)), partie);
  await page.goto(`${adresse}?essai&graine=7&rendu=gl&qualite=2`);
  await page.waitForSelector('#attente', { state: 'detached' });
  return page;
};
mkdirSync('public/vues', { recursive: true });

/** L'image d'un lien partagé : la ville allumée, le titre, et le héros en grand. */
async function partage() {
  const page = await ouvrir(620, 1000, 2);
  await page.addStyleTag({ content: '#interface { visibility: hidden; }' });
  await page.waitForTimeout(1200);
  const ville = (await page.screenshot({ type: 'jpeg', quality: 95, clip: { x: 0, y: 40, width: 620, height: 460 } })).toString('base64');
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.evaluate((ville) => {
    const e = document.createElement('div');
    e.innerHTML = `<style>
      .partage { position: fixed; inset: 0; z-index: 99; background: #080d22; color: #e9effe; }
      .partage .ville { position: absolute; right: 0; top: 0; width: 850px; height: 630px; background: url(data:image/jpeg;base64,${ville}) center top / cover; mask-image: linear-gradient(90deg, transparent, #000 38%); }
      .partage .nuit { position: absolute; inset: 0; background: radial-gradient(circle at 60% 108%, rgba(8,13,34,.96) 12%, transparent 46%); }
      .partage .figure { left: 700px; bottom: -14px; width: 330px; }
      .partage h1 { position: absolute; left: 60px; top: 150px; margin: 0; font: 400 112px/1 var(--titre); }
      .partage h1 b { font-weight: 400; color: var(--ambre); }
      .partage p { position: absolute; left: 64px; top: 286px; margin: 0; font: italic 400 36px/1.3 var(--recit); }
      .partage small { position: absolute; left: 65px; top: 448px; font: 700 23px var(--service); color: var(--brume); }
    </style><div class="partage"><div class="ville"></div><div class="nuit"></div><h1>Noct<b>ambre</b></h1><p>Le soleil est mort.<br>Il reste des lampes à rallumer,<br>et toi pour le faire.</p><small>Dans le navigateur, d’un seul pouce.</small><span class="figure immobile"><i class="lueur"></i><i class="corps"></i><i class="lampe"></i></span></div>`;
    document.body.append(e);
  }, ville);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'public/partage.jpg', type: 'jpeg', quality: 88, scale: 'css' });
  await page.close();
}

/** Trois vues de téléphone, comme les demande la fiche d'installation d'Android. */
async function vues() {
  const page = await ouvrir(393, 852, 2);
  const prendre = (nom) => page.screenshot({ path: `public/vues/${nom}.jpg`, type: 'jpeg', quality: 82 });
  await page.waitForTimeout(900);
  await prendre('bourg');
  await page.getByRole('button', { name: 'Entrer dans la Nuit' }).tap();
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    const p = window.lampiste.partie;
    const j = p.joueur;
    p.temps = 166;
    p.niveau = 8;
    p.reverberes[0].allume = p.reverberes[1].allume = true;
    Object.assign(p.niveaux, { lanterne: 6, encensoir: 4, cierges: 3 });
    for (let i = 0; i < 44; i++) p.faireNaitre(i % 9 === 4 ? 'veuve' : i % 5 === 2 ? 'moucheur' : 'rampant', j.x + Math.cos(i * 2.4) * (120 + i * 5), j.y + Math.sin(i * 2.4) * (120 + i * 5));
    p.faireNaitre('ancien', j.x - 150, j.y - 110);
  });
  await page.waitForTimeout(1700);
  await prendre('nuit');
  await page.evaluate(() => { const p = window.lampiste.partie; p.ennemis = p.ennemis.slice(0, 12); p.cireRecue = 1000; });
  await page.waitForSelector('.carte');
  await page.evaluate(() => { window.lampiste.partie.cireRecue = 0; });
  await page.waitForTimeout(900);
  await prendre('cartes');
  await page.close();
}
const seule = process.argv[3]; // « partage » ou « vues »
await Promise.all([seule !== 'vues' && partage(), seule !== 'partage' && vues()]);
await nav.close();
