// Produit les icônes PNG à partir du SVG : node outils/icones.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('public/icones/icone.svg', 'utf8');
const nav = await chromium.launch();
for (const [nom, taille, marge] of [['icone-180', 180, 0], ['icone-192', 192, 0], ['icone-512', 512, 0], ['icone-masque-512', 512, 0.1]]) {
  const page = await nav.newPage({ viewport: { width: taille, height: taille } });
  const m = Math.round(taille * marge);
  await page.setContent(`<body style="margin:0;background:#070a16"><div style="padding:${m}px;width:${taille - 2 * m}px">${svg.replace('<svg ', '<svg style="display:block" ')}</div>`);
  await page.screenshot({ path: `public/icones/${nom}.png` });
  await page.close();
}
await nav.close();
