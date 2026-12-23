// Peint l'icône du jeu, avec la même lanterne et les mêmes outils que les illustrations : node outils/icones.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { DESSINS } from './illustrations/dessins.mjs';

const nav = await chromium.launch();
const page = await nav.newPage();
await page.evaluate(() => { window.FINESSE = 2048; });
await page.addScriptTag({ content: readFileSync(new URL('illustrations/atelier.js', import.meta.url), 'utf8') });
await page.evaluate((pieces) => {
  const t = document.createElement('canvas');
  t.width = t.height = window.COTE;
  t.getContext('2d').putImageData(window.peindre(pieces), 0, 0);
  window.lanterne = t;
}, DESSINS.lanterne);

/** `part` : la largeur de la lanterne dans l'icône. Un téléphone Android rogne la sienne en rond : on lui laisse du bord. */
for (const [nom, taille, part] of [['icone-180', 180, 0.98], ['icone-192', 192, 0.98], ['icone-512', 512, 0.98], ['icone-masque-512', 512, 0.74]]) {
  const png = await page.evaluate(([n, part]) => {
    const t = document.createElement('canvas');
    t.width = t.height = n;
    const c = t.getContext('2d');
    c.imageSmoothingQuality = 'high';
    const rond = (x, y, r, arrets) => {
      const g = c.createRadialGradient(x * n, y * n, 0, x * n, y * n, r * n);
      for (const [k, teinte] of arrets) g.addColorStop(k, teinte);
      c.fillStyle = g;
      c.fillRect(0, 0, n, n);
    };
    rond(0.5, 0.3, 0.95, [[0, '#3a55b8'], [0.55, '#1d2c74'], [1, '#0a1030']]);
    rond(0.5, 0.56, 0.58, [[0, 'rgba(255,214,130,1)'], [0.36, 'rgba(255,150,60,0.8)'], [0.7, 'rgba(190,80,70,0.22)'], [1, 'rgba(120,60,120,0)']]);
    // réduire d'un coup de 1024 à 180 pixels ferait scintiller les traits : on descend par moitiés
    let im = window.lanterne;
    while (im.width / 2 > part * n) {
      const m = document.createElement('canvas');
      m.width = m.height = im.width / 2;
      m.getContext('2d').drawImage(im, 0, 0, m.width, m.width);
      im = m;
    }
    const l = part * n;
    c.drawImage(im, (n - l) / 2, (n - l) / 2, l, l);
    return t.toDataURL().split(',')[1];
  }, [taille, part]);
  writeFileSync(`public/icones/${nom}.png`, Buffer.from(png, 'base64'));
}
await nav.close();
