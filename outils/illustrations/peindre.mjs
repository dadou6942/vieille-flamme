// Peint les illustrations : node outils/illustrations/peindre.mjs [planche.png] [nom,nom…]
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { DESSINS, GRANDS, RUE } from './dessins.mjs';

const [planche, seuls] = process.argv.slice(2);
const noms = Object.keys(DESSINS).filter((n) => !seuls || seuls.split(',').includes(n));
const COLONNES = 8;
const nav = await chromium.launch();
const atelier = readFileSync(new URL('atelier.js', import.meta.url), 'utf8');

const images = {};
/** Une page qui peint ce qui reste dans la file. `finesse` : le côté de la feuille, en pixels ; l'image en fait la moitié. */
async function peintre(file, dessins, finesse) {
  const page = await nav.newPage();
  await page.evaluate((f) => { window.FINESSE = f; }, finesse);
  await page.addScriptTag({ content: atelier });
  for (let nom = file.shift(); nom; nom = file.shift()) {
    images[nom] = await page.evaluate((pieces) => {
      const t = document.createElement('canvas');
      t.width = t.height = window.COTE;
      t.getContext('2d').putImageData(window.peindre(pieces), 0, 0);
      return t.toDataURL();
    }, dessins[nom]).catch((e) => { throw new Error(`${nom} : ${e.message}`); });
  }
}
// trois peintres à la fois
const file = [...noms];
const rue = Object.keys(RUE).filter((n) => !seuls || seuls.split(',').includes(n));
const fileRue = [...rue];
const grands = Object.keys(GRANDS).filter((n) => !seuls || seuls.split(',').includes(n));
const FINESSES = { heros: 1536, herosLampe: 512 };
await Promise.all([...[1, 2, 3].map(() => peintre(file, DESSINS, 384)), peintre(fileRue, RUE, 384), ...[1024, 1536, 512].map((f) => peintre(grands.filter((n) => (FINESSES[n] ?? 1024) === f), GRANDS, f))]);

const page = await nav.newPage();
const assembler = (type, qualite, fond, vus) => page.evaluate(async ({ liste, colonnes, type, qualite, fond }) => {
  const ims = await Promise.all(liste.map(async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; }));
  const cote = ims[0].width;
  const t = document.createElement('canvas');
  t.width = colonnes * cote;
  t.height = Math.ceil(ims.length / colonnes) * cote;
  const c = t.getContext('2d');
  ims.forEach((im, i) => {
    const x = (i % colonnes) * cote; const y = Math.floor(i / colonnes) * cote;
    if (fond) { c.fillStyle = ['#7a4b1c', '#26418f', '#5a3b98', '#1b2656'][i % 4]; c.beginPath(); c.roundRect(x + 4, y + 4, cote - 8, cote - 8, 40); c.fill(); c.drawImage(im, x + 20, y + 20, cote - 40, cote - 40); } else c.drawImage(im, x, y);
  });
  return t.toDataURL(type, qualite).split(',')[1];
}, { liste: (vus ?? noms).map((n) => images[n]), colonnes: Math.min(COLONNES, (vus ?? noms).length), type, qualite, fond });

if (planche && noms.length) writeFileSync(planche, Buffer.from(await assembler('image/png', 1, true), 'base64'));
if (planche && rue.length) writeFileSync(planche.replace('.png', '-rue.png'), Buffer.from(await assembler('image/png', 1, true, rue), 'base64'));
if (planche && grands.length) writeFileSync(planche.replace('.png', '-grands.png'), Buffer.from(await assembler('image/png', 1, true, grands), 'base64'));
if (!seuls || seuls === 'rue') {
  const liste = Object.keys(RUE);
  for (const n of liste) if (!images[n]) await peintre([n], RUE, 384);
  writeFileSync('src/rendu/pieces.webp', Buffer.from(await assembler('image/webp', 0.9, false, liste), 'base64'));
  writeFileSync('src/rendu/pieces.ts', `// Écrit par outils/illustrations/peindre.mjs : l'ordre des pièces de la rue, sur ${COLONNES} colonnes.
export const PIECES = [${liste.map((n) => `'${n.slice(2)}'`).join(', ')}] as const;\n`);
}
if (!seuls) {
  for (const n of grands) writeFileSync(`src/interface/${n}.webp`, Buffer.from(await assembler('image/webp', 0.86, false, [n]), 'base64'));
  const webp = Buffer.from(await assembler('image/webp', 0.86, false), 'base64');
  writeFileSync('src/interface/illustrations.webp', webp);
  writeFileSync('src/interface/planche.ts', `// Écrit par outils/illustrations/peindre.mjs : l'ordre des images sur la planche.
export const COLONNES = ${COLONNES};
export const PLANCHE = [\n${noms.map((n) => `  '${n}',`).join('\n')}\n] as const;\n`);
  console.log(`${noms.length} illustrations, ${Math.round(webp.length / 1024)} Ko`);
}
await nav.close();
