import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environmentOptions: {
      jsdom: {
        url: 'https://127.0.0.1:8443'
      }
    },
    coverage: {
      exclude: ['**/*.html'],
      excludeAfterRemap: true
    }
  }
});