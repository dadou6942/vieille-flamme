/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Écrit sw.js avec la liste exacte des fichiers construits : tout le jeu tient hors ligne. */
function horsLigne(): Plugin {
  return {
    name: 'hors-ligne',
    apply: 'build',
    generateBundle(_, lot) {
      const publics = readdirSync('public', { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => join(f.parentPath, f.name).replace(/\\/g, '/').replace(/^public\//, ''))
        // l'image des liens partagés et les vues de la fiche d'installation ne servent qu'en ligne
        .filter((f) => !/^(partage|vues\/)/.test(f));
      // les .woff ne servent qu'aux navigateurs trop vieux pour le jeu
      const fichiers = [...Object.keys(lot).filter((f) => !f.endsWith('.woff')), ...publics].sort();
      const h = createHash('sha256');
      for (const f of Object.values(lot)) h.update(f.type === 'chunk' ? f.code : f.source);
      for (const f of publics) h.update(readFileSync(join('public', f)));
      const source = readFileSync('src/sw.js', 'utf8')
        .replace('__VERSION__', h.digest('hex').slice(0, 12))
        .replace('__FICHIERS__', JSON.stringify(['./', ...fichiers.map((f) => `./${f}`)]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

export default defineConfig({
  // la limite n'est là que contre un essai qui ne finirait jamais : la machine en ligne est deux à trois fois plus lente
  test: { testTimeout: 30_000 },
  define: { __VERSION__: JSON.stringify(version) },
  // chemins relatifs : le jeu marche à la racine comme sous /vieille-flamme/
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0 },
  plugins: [horsLigne()],
});
