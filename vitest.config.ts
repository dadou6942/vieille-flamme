import { defineConfig } from 'vitest/config';

export default defineConfig({ define: { __VERSION__: '"essai"' }, test: { include: ['tests/**/*.test.ts'], environment: 'node' } });
