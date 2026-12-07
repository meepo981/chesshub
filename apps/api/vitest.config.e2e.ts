import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    setupFiles: ['reflect-metadata'],
    fileParallelism: false,
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
