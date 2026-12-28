import { cpSync } from 'node:fs';
import { defineConfig } from 'tsup';
// Lab bundles the production entrypoint only.
export default defineConfig({
  entry: ['src/main.ts'],
  outDir: 'dist',
  splitting: false,
  sourcemap: false,
  clean: true,
  format: ['cjs'],
  onSuccess: async () => cpSync('src/utils/translations', 'dist/translations', { recursive: true }),
  loader: { '.json': 'file', '.yml': 'file' },
});
