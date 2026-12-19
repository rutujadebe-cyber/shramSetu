const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
  test: {
    globals: true,
    environment: 'node',
    testTimeout: 20000,
    hookTimeout: 30000,
    // Suites share one MongoDB test database, so run them one at a time.
    fileParallelism: false,
  },
});
