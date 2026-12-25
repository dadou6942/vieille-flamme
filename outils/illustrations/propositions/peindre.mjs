// node outils/illustrations/propositions/peindre.mjs dossier [noms,…] : chaque personnage proposé, en grand, dans son PNG de 512 pixels.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { dunBloc, FAMILLES } from './familles.mjs';

const [dossier, noms] = process.argv.slice(2);
if (!dossier) throw new Error('Où ranger les images ? node peindre.mjs dossier [noms,…]');
const file = Object.values(FAMILLES).flatMap((f) => Object.entries(f)).filter(([n]) => !noms || noms.split(',').includes(n));
const total = file.length;
mkdirSync(dossier, { recursive: true });
const atelier = readFileSync(new URL('../atelier.js', import.meta.url), 'utf8');
const nav = await chromium.launch();
const peintre = async () => {
  const p = await nav.newPage();
  await p.evaluate(() => { window.FINESSE = 1024; });
  await p.addScriptTag({ content: atelier });
  for (let q = file.shift(); q; q = file.shift()) {
    const image = await p.evaluate((pieces) => { const t = document.createElement('canvas'); t.width = t.height = window.COTE; t.getContext('2d').putImageData(window.peindre(pieces), 0, 0); return t.toDataURL(); }, dunBloc(q[1]));
    writeFileSync(`${dossier}/${q[0]}.png`, Buffer.from(image.split(',')[1], 'base64'));
  }
};
await Promise.all([peintre(), peintre(), peintre()]);
await nav.close();
console.log(total, 'peints');
