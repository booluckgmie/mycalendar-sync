import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
    // two pages: the public app, and the password-gated /private preview
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), private: resolve(import.meta.dirname, 'private/index.html') } },
  },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
