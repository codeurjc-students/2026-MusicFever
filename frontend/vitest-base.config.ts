import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environmentOptions: {
      jsdom: {
        url: 'https://127.0.0.1:8443'
      }
    },
    coverage: {
      reporter: ['text', 'html', 'lcov'],
      exclude: ['**/*.html'],
      excludeAfterRemap: true
    }
  }
});