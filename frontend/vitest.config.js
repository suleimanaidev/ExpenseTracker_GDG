import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: false,
    maxWorkers: 2,
    // Client-side tests only. The API lives in `server/` and has its own
    // Node-environment config (`server/vitest.config.js`).
    include: ['src/**/*.test.{js,jsx}'],
    exclude: ['server/**', 'node_modules/**', '.next/**'],
  },
});
