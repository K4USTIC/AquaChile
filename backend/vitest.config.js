
const { defineConfig } = require("vitest/config");

module.exports = defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    coverage: {
      provider: "v8",
      include: [
        "config/**/*.js",
        "controllers/**/*.js",
        "middleware/**/*.js",
        "routes/**/*.js",
        "services/**/*.js",
        "validators/**/*.js",
      ],
      exclude: [
        "tests/**",
        "**/*.test.js",
      ],
      reporter: ["text", "html"],
    },
  },
});
