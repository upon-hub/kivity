import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Vitest configuration — replaces the former react-scripts (CRA) test runner.
// The app is built with Vite, so Vitest is the natural, fast, ESM-native
// test runner and reuses the existing Vite config / React plugin.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: [],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
});
