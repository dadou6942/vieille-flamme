import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __VERSION__: '"essai"' },
  // la limite n'est là que contre un essai qui ne finirait jamais : la machine en ligne est deux à trois fois plus lente
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 30_000 },
});
