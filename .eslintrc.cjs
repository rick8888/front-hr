/* eslint-env node */
module.exports = {
  root: true,
  env: { browser: true, es2022: true, node: true },
  parserOptions: { ecmaVersion: "latest", sourceType: "module" },
  extends: ["eslint:recommended", "plugin:vue/vue3-essential"],
  ignorePatterns: ["dist/", "node_modules/", "public/", "coverage/", "test-results/", "playwright-report/"],
  rules: {
    // Bloquant : vraies erreurs (variables non définies, code mort dangereux…).
    "no-undef": "error",
    // Signalé sans bloquer : dette existante à résorber progressivement.
    "no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" }],
    "no-empty": ["warn", { allowEmptyCatch: true }],
    "vue/multi-word-component-names": "off",
    "vue/no-mutating-props": "warn",
    "vue/no-unused-components": "warn",
    "vue/no-unused-vars": "warn",
  },
  overrides: [
    {
      files: ["**/*.test.js", "**/*.spec.js", "tests/**/*.js"],
      env: { node: true },
      globals: { vi: "readonly", describe: "readonly", it: "readonly", expect: "readonly", beforeEach: "readonly", afterEach: "readonly" },
    },
  ],
};
